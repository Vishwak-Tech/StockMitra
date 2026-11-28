
const { pool, query } = require("../config/db");

function createServiceError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function validatePositiveInteger(value, fieldName) {
  const isValidType =
    typeof value === "number" ||
    (typeof value === "string" && /^[1-9]\d*$/.test(value));

  const numericValue = Number(value);

  if (
    !isValidType ||
    !Number.isSafeInteger(numericValue) ||
    numericValue <= 0
  ) {
    throw createServiceError(
      `${fieldName} must be a positive integer`,
      400,
      "INVALID_REQUEST"
    );
  }

  return numericValue;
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
      JOIN products p ON p.id = st.product_id
      JOIN branches sb ON sb.id = st.source_branch_id
      JOIN branches db ON db.id = st.destination_branch_id
      WHERE st.product_id = $1
        AND st.status = 'PENDING'
      ORDER BY st.created_at DESC, st.id DESC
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

    // 5. Classify unavailable opportunities using the owner's constraints.
    // Check source and destination eligibility independently.
    if (pairResult.rowCount === 0) {
      const hasEligibleSource = metrics.some((item) => {
        const matchesSource =
          sourceBranchId === null ||
          Number(item.branch_id) === sourceBranchId;

        return (
          matchesSource &&
          BigInt(item.transferable) > 0n
        );
      });

      const hasEligibleDestination = metrics.some((item) => {
        const matchesDestination =
          destinationBranchId === null ||
          Number(item.branch_id) === destinationBranchId;

        return (
          matchesDestination &&
          BigInt(item.unmet_demand) > 0n
        );
      });

      if (!hasEligibleSource) {
        throw createServiceError(
          sourceBranchId === null
            ? "No branch has safely transferable stock for this product"
            : "The selected source branch has no safely transferable stock for this product",
          409,
          "NO_SURPLUS"
        );
      }

      if (!hasEligibleDestination) {
        throw createServiceError(
          destinationBranchId === null
            ? "No branch currently has unmet demand for this product"
            : "The selected destination branch has no unmet demand for this product",
          409,
          "NO_UNMET_DEMAND"
        );
      }

      throw createServiceError(
        "No valid source and destination combination is available for this product",
        409,
        "NO_VALID_TRANSFER"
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

    if (
      !created ||
      String(created.id) !== String(insertResult.rows[0].id)
    ) {
      throw new Error("Created transfer could not be retrieved");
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
    }

    // Recover from the partial unique index race.
    if (
      error.code === "23505" &&
      error.constraint === "uq_one_pending_transfer_per_sku"
    ) {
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
          ORDER BY st.created_at DESC, st.id DESC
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

async function fetchTransferById(dbClient, transferId) {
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
      JOIN products p ON p.id = st.product_id
      JOIN branches sb ON sb.id = st.source_branch_id
      JOIN branches db ON db.id = st.destination_branch_id
      WHERE st.id = $1
    `,
    [transferId]
  );

  return result.rows[0] || null;
}

async function approveTransfer(transferId) {
  transferId = validatePositiveInteger(transferId, "transferId");

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // 1. Lock the transfer.
    const transferResult = await client.query(
      `
        SELECT *
        FROM stock_transfers
        WHERE id = $1
        FOR UPDATE
      `,
      [transferId]
    );

    if (transferResult.rowCount === 0) {
      throw createServiceError(
        "Transfer not found",
        404,
        "TRANSFER_NOT_FOUND"
      );
    }

    const transfer = transferResult.rows[0];

    // Duplicate approval must never move inventory again.
    if (transfer.status === "APPROVED") {
      const existing = await fetchTransferById(client, transferId);

      await client.query("COMMIT");
      transactionStarted = false;

      return { transfer: existing, existing: true };
    }

    if (transfer.status !== "PENDING") {
      throw createServiceError(
        "Only pending transfers can be approved",
        409,
        "TRANSFER_NOT_PENDING"
      );
    }

    const branchIds = [
      transfer.source_branch_id,
      transfer.destination_branch_id,
    ].sort((a, b) => a - b);

    // 2. Lock both inventory positions in deterministic order.
    const inventoryResult = await client.query(
      `
        SELECT id, branch_id, on_hand, reserved
        FROM inventory
        WHERE product_id = $1
          AND branch_id = ANY($2::INT[])
        ORDER BY branch_id ASC
        FOR UPDATE
      `,
      [transfer.product_id, branchIds]
    );

    if (inventoryResult.rowCount !== 2) {
      throw createServiceError(
        "Source or destination inventory position not found",
        409,
        "INVENTORY_POSITION_MISSING"
      );
    }

    const sourceInventory = inventoryResult.rows.find(
      (row) => row.branch_id === transfer.source_branch_id
    );

    const destinationInventory = inventoryResult.rows.find(
      (row) => row.branch_id === transfer.destination_branch_id
    );

    // 3. Recalculate fresh metrics, excluding this pending transfer.
    const metricsResult = await client.query(
      `
        SELECT branch_id, transferable, unmet_demand
        FROM inventory_metrics($1::BIGINT)
        WHERE product_id = $2
          AND branch_id = ANY($3::INT[])
      `,
      [transfer.id, transfer.product_id, branchIds]
    );

    const sourceMetrics = metricsResult.rows.find(
      (row) => row.branch_id === transfer.source_branch_id
    );

    const destinationMetrics = metricsResult.rows.find(
      (row) => row.branch_id === transfer.destination_branch_id
    );

    if (!sourceMetrics || !destinationMetrics) {
      throw createServiceError(
        "Unable to recalculate transfer metrics",
        409,
        "TRANSFER_METRICS_UNAVAILABLE"
      );
    }

    const quantity = BigInt(transfer.quantity);
    const transferable = BigInt(sourceMetrics.transferable);
    const unmetDemand = BigInt(destinationMetrics.unmet_demand);

    // 4. Reject stale recommendations without changing their status.
    if (
      quantity > transferable ||
      quantity > unmetDemand
    ) {
      throw createServiceError(
        "Inventory has changed. Reject this recommendation and recalculate.",
        409,
        "TRANSFER_STALE"
      );
    }

    // 5. Decrease source inventory.
    const sourceUpdate = await client.query(
      `
        UPDATE inventory
        SET
          on_hand = on_hand - $1,
          updated_at = NOW()
        WHERE id = $2
          AND on_hand - reserved >= $1
        RETURNING on_hand
      `,
      [transfer.quantity, sourceInventory.id]
    );

    if (sourceUpdate.rowCount !== 1) {
      throw createServiceError(
        "Insufficient available source inventory",
        409,
        "INSUFFICIENT_SOURCE_STOCK"
      );
    }

    // 6. Increase destination inventory.
    const destinationUpdate = await client.query(
      `
        UPDATE inventory
        SET
          on_hand = on_hand + $1,
          updated_at = NOW()
        WHERE id = $2
        RETURNING on_hand
      `,
      [transfer.quantity, destinationInventory.id]
    );

    if (destinationUpdate.rowCount !== 1) {
      throw createServiceError(
        "Unable to update destination inventory",
        409,
        "DESTINATION_UPDATE_FAILED"
      );
    }

    const sourceAfter = sourceUpdate.rows[0].on_hand;
    const destinationAfter = destinationUpdate.rows[0].on_hand;

    // 7. Insert immutable source ledger entry.
    await client.query(
      `
        INSERT INTO stock_movements (
          transfer_id,
          movement_type,
          branch_id,
          product_id,
          quantity_change,
          on_hand_before,
          on_hand_after
        )
        VALUES ($1, 'TRANSFER_OUT', $2, $3, $4, $5, $6)
      `,
      [
        transfer.id,
        transfer.source_branch_id,
        transfer.product_id,
        -transfer.quantity,
        sourceInventory.on_hand,
        sourceAfter,
      ]
    );

    // 8. Insert immutable destination ledger entry.
    await client.query(
      `
        INSERT INTO stock_movements (
          transfer_id,
          movement_type,
          branch_id,
          product_id,
          quantity_change,
          on_hand_before,
          on_hand_after
        )
        VALUES ($1, 'TRANSFER_IN', $2, $3, $4, $5, $6)
      `,
      [
        transfer.id,
        transfer.destination_branch_id,
        transfer.product_id,
        transfer.quantity,
        destinationInventory.on_hand,
        destinationAfter,
      ]
    );

    // 9. Mark transfer approved.
    await client.query(
      `
        UPDATE stock_transfers
        SET
          status = 'APPROVED',
          resolved_at = NOW()
        WHERE id = $1
      `,
      [transfer.id]
    );

    const approvedTransfer = await fetchTransferById(
      client,
      transfer.id
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return {
      transfer: approvedTransfer,
      existing: false,
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Approval rollback failed:", rollbackError);
      }
    }

    throw error;
  } finally {
    client.release();
  }
}

async function rejectTransfer(transferId) {
  transferId = validatePositiveInteger(transferId, "transferId");

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const result = await client.query(
      `
        SELECT id, status
        FROM stock_transfers
        WHERE id = $1
        FOR UPDATE
      `,
      [transferId]
    );

    if (result.rowCount === 0) {
      throw createServiceError(
        "Transfer not found",
        404,
        "TRANSFER_NOT_FOUND"
      );
    }

    const transfer = result.rows[0];

    if (transfer.status === "REJECTED") {
      const existing = await fetchTransferById(client, transferId);

      await client.query("COMMIT");
      transactionStarted = false;

      return { transfer: existing, existing: true };
    }

    if (transfer.status !== "PENDING") {
      throw createServiceError(
        "Only pending transfers can be rejected",
        409,
        "TRANSFER_NOT_PENDING"
      );
    }

    await client.query(
      `
        UPDATE stock_transfers
        SET
          status = 'REJECTED',
          resolved_at = NOW()
        WHERE id = $1
      `,
      [transferId]
    );

    const rejectedTransfer = await fetchTransferById(
      client,
      transferId
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return {
      transfer: rejectedTransfer,
      existing: false,
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rejection rollback failed:", rollbackError);
      }
    }

    throw error;
  } finally {
    client.release();
  }
}

async function getTransfers({
  status = "all",
  page = 1,
  limit = 10,
} = {}) {
  const allowedStatuses = [
    "all",
    "pending",
    "approved",
    "rejected",
  ];

  if (!allowedStatuses.includes(status)) {
    throw createServiceError(
      "Status must be all, pending, approved, or rejected",
      400,
      "INVALID_TRANSFER_STATUS"
    );
  }

  if (!Number.isSafeInteger(page) || page < 1) {
    throw createServiceError(
      "Page must be a positive integer",
      400,
      "INVALID_PAGE"
    );
  }

  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw createServiceError(
      "Limit must be an integer between 1 and 50",
      400,
      "INVALID_LIMIT"
    );
  }

  const offset = (page - 1) * limit;

  if (!Number.isSafeInteger(offset)) {
    throw createServiceError(
      "Requested page is too large",
      400,
      "INVALID_PAGE"
    );
  }

  const statusCondition =
    status === "all" ? "" : "WHERE st.status = $1";

  const values =
    status === "all"
      ? [limit, offset]
      : [status.toUpperCase(), limit, offset];

  const limitPosition = status === "all" ? "$1" : "$2";
  const offsetPosition = status === "all" ? "$2" : "$3";

  const [countResult, transfersResult] = await Promise.all([
    query(
      `
        SELECT COUNT(*)::INT AS total
        FROM stock_transfers st
        ${statusCondition}
      `,
      status === "all" ? [] : [status.toUpperCase()]
    ),

    query(
      `
        SELECT
          st.id,
          st.product_id,
          st.source_branch_id,
          st.destination_branch_id,
          st.quantity,
          st.status,
          st.explanation,
          st.created_at,
          st.resolved_at,
          p.sku,
          p.name AS product_name,
          p.unit_cost,
          sb.name AS source_branch,
          sb.city AS source_city,
          db.name AS destination_branch,
          db.city AS destination_city
        FROM stock_transfers st
        JOIN products p ON p.id = st.product_id
        JOIN branches sb ON sb.id = st.source_branch_id
        JOIN branches db ON db.id = st.destination_branch_id
        ${statusCondition}
        ORDER BY st.created_at DESC, st.id DESC
        LIMIT ${limitPosition}
        OFFSET ${offsetPosition}
      `,
      values
    ),
  ]);

  const total = countResult.rows[0].total;
  const totalPages = Math.ceil(total / limit);

  return {
    items: transfersResult.rows,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

module.exports = {
  createTransferRecommendation,
  getTransfers,
  approveTransfer,
  rejectTransfer,
};
