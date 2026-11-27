
const { query } = require("../config/db");

async function getInventory({
  page = 1,
  limit = 10,
  search,
  branch,
  category,
  status = "all",
}) {
  const conditions = [];
  const values = [];

  function addParameter(value) {
    values.push(value);
    return `$${values.length}`;
  }

  if (search) {
    const parameter = addParameter(`%${search}%`);

    conditions.push(
      `(sku ILIKE ${parameter} OR product_name ILIKE ${parameter})`
    );
  }

  if (branch) {
    const parameter = addParameter(`%${branch}%`);

    conditions.push(
      `(branch_name ILIKE ${parameter} OR branch_code ILIKE ${parameter})`
    );
  }

  if (category) {
    conditions.push(
      `category ILIKE ${addParameter(category)}`
    );
  }

  const statusConditions = {
    low: "is_low = TRUE",
    dead: "is_dead = TRUE",
    excess: "is_excess = TRUE",
    healthy: `
      is_low = FALSE
      AND is_dead = FALSE
      AND is_excess = FALSE
    `,
  };

  if (status !== "all") {
    conditions.push(statusConditions[status]);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const limitParameter = addParameter(limit);
  const offsetParameter = addParameter((page - 1) * limit);

  const sql = `
    WITH filtered AS (
      SELECT
        branch_id,
        branch_code,
        branch_name,
        city,
        product_id,
        sku,
        product_name,
        category,
        colour,
        fabric,
        unit_cost,
        on_hand,
        reserved,
        safety_stock,
        sales_30d,
        sales_60d,
        available_stock,
        effective_floor,
        target_stock,
        pending_out,
        pending_in,
        transferable,
        unmet_demand,
        is_dead,
        is_excess,
        is_low,
        cover_days,
        blocked_units,
        blocked_cost
      FROM v_inventory_metrics
      ${whereClause}
    ),

    paginated AS (
      SELECT *
      FROM filtered
      ORDER BY branch_id ASC, product_id ASC
      LIMIT ${limitParameter}
      OFFSET ${offsetParameter}
    )

    SELECT
      (SELECT COUNT(*)::INT FROM filtered) AS total,
      COALESCE(
        (
          SELECT JSON_AGG(paginated)
          FROM paginated
        ),
        '[]'::JSON
      ) AS items;
  `;

  const result = await query(sql, values);
  const { total, items } = result.rows[0];

  const totalPages = Math.ceil(total / limit);

  return {
    items,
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
  getInventory,
};
