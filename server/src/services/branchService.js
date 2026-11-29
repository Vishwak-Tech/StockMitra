"use strict";

/**
 * Branch summary service.
 *
 * Contract with v_inventory_metrics (verified for StockMitra):
 *  - exactly one row per (branch_id, product_id)
 *  - available_stock is already non-negative
 *  - exposes: branch_id, product_id, on_hand, reserved, available_stock,
 *    unit_cost, blocked_cost, is_low, is_excess, is_dead
 */

const { query } = require("../config/db");

// Static query: built once at load time, not on every call.
// If the view ever fans out (e.g. one row per batch), COUNT(m.product_id)
// would count rows, not positions, and every total below would be inflated.
const BRANCH_SUMMARY_SQL = `
  SELECT
    b.id    AS branch_id,
    b.code  AS branch_code,
    b.name  AS branch_name,
    b.city,

    COUNT(m.product_id)::INT                              AS inventory_positions,
    COALESCE(SUM(m.on_hand), 0)                           AS total_units,
    COALESCE(SUM(m.reserved), 0)                          AS reserved_units,
    COALESCE(SUM(m.available_stock), 0)                   AS available_units,
    COALESCE(SUM(m.on_hand::NUMERIC * m.unit_cost), 0)    AS inventory_value,
    COALESCE(SUM(m.blocked_cost), 0)                      AS blocked_inventory_cost,

    COUNT(m.product_id) FILTER (WHERE m.is_low)::INT      AS low_stock_positions,
    COUNT(m.product_id) FILTER (WHERE m.is_excess)::INT   AS excess_stock_positions,
    COUNT(m.product_id) FILTER (WHERE m.is_dead)::INT     AS dead_stock_positions,

    COUNT(m.product_id) FILTER (
      WHERE NOT COALESCE(m.is_low, FALSE)
        AND NOT COALESCE(m.is_excess, FALSE)
        AND NOT COALESCE(m.is_dead, FALSE)
    )::INT                                                AS healthy_stock_positions

  FROM branches b
  LEFT JOIN v_inventory_metrics m ON m.branch_id = b.id
  GROUP BY b.id
  ORDER BY b.id ASC
`;

/**
 * node-pg returns BIGINT and NUMERIC as strings (to avoid precision loss),
 * while ::INT comes back as a number. Left alone, the API mixes types and
 * `total_units + 1` becomes string concatenation on the client.
 *
 * NUMERIC -> Number can lose precision for extremely large values; that is an
 * accepted display-oriented trade-off for inventory-value figures here.
 */
function toNumber(value, field) {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) {
    throw new Error(`Unexpected non-numeric value for ${field}: ${value}`);
  }
  return n;
}

function toBranchSummary(row) {
  return {
    branch_id: row.branch_id,
    branch_code: row.branch_code,
    branch_name: row.branch_name,
    city: row.city,
    inventory_positions: row.inventory_positions,
    total_units: toNumber(row.total_units, "total_units"),
    reserved_units: toNumber(row.reserved_units, "reserved_units"),
    available_units: toNumber(row.available_units, "available_units"),
    inventory_value: toNumber(row.inventory_value, "inventory_value"),
    blocked_inventory_cost: toNumber(row.blocked_inventory_cost, "blocked_inventory_cost"),
    low_stock_positions: row.low_stock_positions,
    excess_stock_positions: row.excess_stock_positions,
    dead_stock_positions: row.dead_stock_positions,
    healthy_stock_positions: row.healthy_stock_positions,
  };
}

/** @returns {Promise<Array<object>>} one summary per branch, ordered by branch id */
async function getBranches() {
  const result = await query(BRANCH_SUMMARY_SQL);
  return result.rows.map(toBranchSummary);
}

module.exports = { getBranches };