
const { pool } = require("../config/db");

function createServiceError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function validatePositiveInteger(value, fieldName) {
  if (
    !Number.isSafeInteger(Number(value)) ||
    Number(value) <= 0
  ) {
    throw createServiceError(
      `${fieldName} must be a positive integer`,
      400,
      "INVALID_REQUEST"
    );
  }

  return Number(value);
}

function validateOptionalBranchId(value, fieldName) {
  if (value === null || value === undefined) {
    return null;
  }

  return validatePositiveInteger(value, fieldName);
}

async function fetchEnrichedPendingTransfer(dbClient, productId) {
  const result = await dbClient.query(
    `
      SELECT
        st.*,
        p.sku,
        p.name AS product_name,
        p.unit_cost,
        sb.name AS source_branch,
        sb.city AS source_city,
        db.name AS destination_branch,
        db.city AS destination_city
      FROM stock_transfers st
      JOIN products p
        ON p.id = st.product_id
      JOIN branches sb
        ON sb.id = st.source_branch_id
      JOIN branches db
        ON db.id = st.destination_branch_id
      WHERE st.product_id = $1
        AND st.status = 'PENDING'
      LIMIT 1
    `,
    [productId]
  );

  return result.rows[0] || null;
}

function assertBranchConstraints(
  transfer,
  sourceBranchId,
  destinationBranchId
) {
  const sourceMatches =
    sourceBranchId === null ||
    transfer.source_branch_id === sourceBranchId;

  const destinationMatches =
    destinationBranchId === null ||
    transfer.destination_branch_id === destinationBranchId;

  if (!sourceMatches || !destinationMatches) {
    throw createServiceError(
      "A pending recommendation already exists for this product with different branch constraints",
      409,
      "PENDING_TRANSFER_CONFLICT"
    );
  }
}

async function getExistingPendingTransfer({
  dbClient,
  productId,
  sourceBranchId,
  destinationBranchId,
}) {
  const existing = await fetchEnrichedPendingTransfer(
    dbClient,
    productId
  );

  if (!existing) {
    return null;
  }

  assertBranchConstraints(
    existing,
    sourceBranchId,
    destinationBranchId
  );

  return existing;
}

async function createTransferRecommendation({
  productId,
  sourceBranchId = null,
  destinationBranchId = null,
}) {
  productId = validatePositiveInteger(productId, "productId");

  sourceBranchId = validateOptionalBranchId(
    sourceBranchId,
    "sourceBranchId"
  );

  destinationBranchId = validateOptionalBranchId(
    destinationBranchId,
    "destinationBranchId"
  );

  if (
    sourceBranchId !== null &&
    destinationBranchId !== null &&
    sourceBranchId === destinationBranchId
  ) {
    throw createServiceError(
      "Source and destination branches must be different",
      400,
      "INVALID_REQUEST"
    );
  }

  const client = await pool.connect();

  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // 1. Lock all inventory positions for this SKU.
    // Deterministic ordering prevents inconsistent lock acquisition.
    const inventoryResult = await client.query(
      `
        SELECT branch_id
        FROM inventory
        WHERE product_id = $1
        ORDER BY branch_id ASC
        FOR UPDATE
      `,
      [productId]
    );

    if (inventoryResult.rowCount === 0) {
      throw createServiceError(
        "Product inventory not found",
        404,
        "INVENTORY_NOT_FOUND"
      );
    }

    // 2. Check for an existing recommendation.
    const existing = await getExistingPendingTransfer({
      dbClient: client,
      productId,
      sourceBranchId,
      destinationBranchId,
    });

    if (existing) {
      await client.query("COMMIT");
      transactionStarted = false;

      return {
        transfer: existing,
        existing: true,
      };
    }

    // 3. Read fresh metrics.
    // PostgreSQL inventory_metrics() is the single source of truth.
    const metricsResult = await client.query(
      `
        SELECT *
        FROM inventory_metrics()
        WHERE product_id = $1
      `,
      [productId]
    );

    const metrics = metricsResult.rows;

    // 4. Select the best valid source-destination pair.
    const pairResult = await client.query(
      `
        WITH metrics AS (
          SELECT *
          FROM inventory_metrics()
          WHERE product_id = $1
        )

        SELECT
          source.branch_id AS source_branch_id,
          source.branch_code AS source_branch_code,
          source.branch_name AS source_branch,
          source.city AS source_city,

          source.on_hand AS source_on_hand,
          source.reserved AS source_reserved,
          source.available_stock AS source_available,
          source.safety_stock AS source_safety,
          source.sales_30d AS source_sales_30d,
          source.effective_floor AS source_floor,
          source.transferable,

          destination.branch_id AS destination_branch_id,
          destination.branch_code AS destination_branch_code,
          destination.branch_name AS destination_branch,
          destination.city AS destination_city,

          destination.on_hand AS destination_on_hand,
          destination.reserved AS destination_reserved,
          destination.available_stock AS destination_available,
          destination.safety_stock AS destination_safety,
          destination.sales_30d AS destination_sales_30d,
          destination.target_stock AS destination_target,
          destination.unmet_demand,

          LEAST(
            source.transferable,
            destination.unmet_demand
          ) AS transfer_quantity

        FROM metrics source

        CROSS JOIN metrics destination

        WHERE source.branch_id <> destination.branch_id
          AND source.transferable > 0
          AND destination.unmet_demand > 0

          AND (
            $2::INT IS NULL
            OR source.branch_id = $2
          )

          AND (
            $3::INT IS NULL
            OR destination.branch_id = $3
          )

        ORDER BY
          transfer_quantity DESC,
          source.branch_id ASC,
          destination.branch_id ASC

        LIMIT 1
      `,
      [productId, sourceBranchId, destinationBranchId]
    );

    // 5. Handle unavailable transfer opportunities.
    if (pairResult.rowCount === 0) {
      const hasSurplus = metrics.some(
        (item) => BigInt(item.transferable) > 0n
      );

      throw createServiceError(
        hasSurplus
          ? "No branch currently has unmet demand"
          : "No branch has transferable stock",
        409,
        hasSurplus
          ? "NO_UNMET_DEMAND"
          : "NO_SURPLUS"
      );
    }

    const pair = pairResult.rows[0];

    // 6. Persist recommendation without changing inventory.
    const insertResult = await client.query(
      `
        INSERT INTO stock_transfers (
          product_id,
          source_branch_id,
          destination_branch_id,
          quantity,
          status,
          explanation
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          'PENDING',
          $5::JSONB
        )
        RETURNING id
      `,
      [
        productId,
        pair.source_branch_id,
        pair.destination_branch_id,
        pair.transfer_quantity,
        JSON.stringify({
          policy: "15-day inventory cover",
          policy_cover_days: 15,

          formula:
            `MIN(${pair.transferable}, ${pair.unmet_demand}) ` +
            `= ${pair.transfer_quantity}`,

          source: {
            branch_id: pair.source_branch_id,
            branch: pair.source_branch,
            city: pair.source_city,
            on_hand: pair.source_on_hand,
            reserved: pair.source_reserved,
            available_stock: pair.source_available,
            safety_stock: pair.source_safety,
            sales_30d: pair.source_sales_30d,
            effective_floor: pair.source_floor,
            transferable: pair.transferable,
          },

          destination: {
            branch_id: pair.destination_branch_id,
            branch: pair.destination_branch,
            city: pair.destination_city,
            on_hand: pair.destination_on_hand,
            reserved: pair.destination_reserved,
            available_stock: pair.destination_available,
            safety_stock: pair.destination_safety,
            sales_30d: pair.destination_sales_30d,
            target_stock: pair.destination_target,
            unmet_demand: pair.unmet_demand,
          },

          reason: "Largest valid transferable quantity selected",
        }),
      ]
    );

    // 7. Fetch the complete response before committing.
    const created = await fetchEnrichedPendingTransfer(
      client,
      productId
    );

    if (!created || created.id !== insertResult.rows[0].id) {
      throw new Error(
        "Created transfer could not be retrieved"
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return {
      transfer: created,
      existing: false,
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Transfer transaction rollback failed:",
          rollbackError
        );
      }

      transactionStarted = false;
    }

    // Recover from the partial unique index race.
    if (error.code === "23505") {
      const existing = await pool.query(
        `
          SELECT
            st.*,
            p.sku,
            p.name AS product_name,
            p.unit_cost,
            sb.name AS source_branch,
            sb.city AS source_city,
            db.name AS destination_branch,
            db.city AS destination_city
          FROM stock_transfers st
          JOIN products p
            ON p.id = st.product_id
          JOIN branches sb
            ON sb.id = st.source_branch_id
          JOIN branches db
            ON db.id = st.destination_branch_id
          WHERE st.product_id = $1
            AND st.status = 'PENDING'
          LIMIT 1
        `,
        [productId]
      );

      if (existing.rowCount > 0) {
        const transfer = existing.rows[0];

        assertBranchConstraints(
          transfer,
          sourceBranchId,
          destinationBranchId
        );

        return {
          transfer,
          existing: true,
        };
      }
    }

    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  createTransferRecommendation,
};
