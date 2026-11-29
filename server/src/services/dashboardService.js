
const { query } = require("../config/db");

async function getDashboardSummary() {
  const sql = `
    WITH metrics AS (
      SELECT *
      FROM public.v_inventory_metrics
    ),

    inventory_summary AS (
      SELECT
        COUNT(*)::INT AS inventory_positions,

        COALESCE(
          SUM(on_hand::NUMERIC * unit_cost),
          0
        ) AS inventory_value,

        COALESCE(
          SUM(blocked_cost),
          0
        ) AS blocked_inventory_cost,

        COUNT(*) FILTER (
          WHERE blocked_units > 0
        )::INT AS affected_positions,

        COUNT(DISTINCT sku) FILTER (
          WHERE blocked_units > 0
        )::INT AS affected_skus,

        COUNT(*) FILTER (
          WHERE is_dead
        )::INT AS dead_stock_positions,

        COUNT(DISTINCT sku) FILTER (
          WHERE is_dead
        )::INT AS dead_stock_skus,

        COUNT(*) FILTER (
          WHERE is_excess
        )::INT AS excess_stock_positions,

        COUNT(*) FILTER (
          WHERE is_low
        )::INT AS low_stock_positions

      FROM metrics
    ),

    transfer_summary AS (
      SELECT
        COUNT(*)::INT AS pending_transfers,

        COALESCE(
          SUM(quantity),
          0
        )::BIGINT AS pending_transfer_units

      FROM stock_transfers
      WHERE status = 'PENDING'
    )

    SELECT
      inventory_summary.*,
      transfer_summary.*

    FROM inventory_summary
    CROSS JOIN transfer_summary;
  `;

  const result = await query(sql);

  return result.rows[0];
}

module.exports = {
  getDashboardSummary,
};
