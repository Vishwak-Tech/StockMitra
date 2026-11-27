
const express = require("express");
const { checkDatabaseConnection } = require("../config/db");

const router = express.Router();

router.get("/health", async (req, res) => {
  try {
    const database = await checkDatabaseConnection();

    return res.status(200).json({
      success: true,
      code: "HEALTHY",
      message: "StockMitra API is running",
      data: {
        api: "healthy",
        database: "connected",
        databaseTime: database.databaseTime,
      },
    });
  } catch (error) {
    console.error("Health check failed:", error);

    return res.status(503).json({
      success: false,
      code: "DATABASE_UNAVAILABLE",
      message: "Database connection is unavailable",
    });
  }
});

module.exports = router;
