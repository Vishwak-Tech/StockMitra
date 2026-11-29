
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  // Keep the pool small for serverless instances.
  max: Number(process.env.PGPOOL_MAX || 5),

  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

async function query(text, params) {
  return pool.query(text, params);
}

async function checkDatabaseConnection() {
  const result = await pool.query("SELECT NOW() AS database_time");

  return {
    connected: true,
    databaseTime: result.rows[0].database_time,
  };
}

module.exports = {
  pool,
  query,
  checkDatabaseConnection,
};
