const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.PGPOOL_MAX || 5),
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
  options: "-c search_path=public",
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

async function query(text, params) {
  return pool.query(text, params);
}

async function checkDatabaseConnection() {
  const result = await pool.query(`
    SELECT
      NOW() AS database_time,
      current_database() AS database_name,
      current_schema() AS database_schema,
      current_user AS database_user,
      to_regclass('public.v_inventory_metrics') AS inventory_view
  `);

  const row = result.rows[0];

  return {
    connected: true,
    databaseTime: row.database_time,
    databaseName: row.database_name,
    databaseSchema: row.database_schema,
    databaseUser: row.database_user,
    inventoryViewExists: row.inventory_view !== null,
  };
}

module.exports = {
  pool,
  query,
  checkDatabaseConnection,
};
