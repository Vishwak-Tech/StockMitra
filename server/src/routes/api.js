const {
  getDashboardSummary,
} = require("../services/dashboardService");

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

router.get("/dashboard", async (req, res) => {
  try {
    const dashboard = await getDashboardSummary();

    return res.status(200).json({
      success: true,
      code: "DASHBOARD_FETCHED",
      message: "Dashboard data retrieved successfully",
      data: dashboard,
    });
  } catch (error) {
    console.error("Dashboard fetch failed:", error);

    return res.status(500).json({
      success: false,
      code: "DASHBOARD_FETCH_FAILED",
      message: "Unable to retrieve dashboard data",
    });
  }
});

module.exports = router;
