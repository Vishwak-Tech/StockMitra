const {
  getDashboardSummary,
} = require("../services/dashboardService");

const {
  getInventory,
} = require("../services/inventoryService");

const {
  approveTransfer,
  rejectTransfer,
} = require("../services/transferService");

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


router.get("/inventory", async (req, res) => {
  try {
    const {
      page: rawPage,
      limit: rawLimit,
      search,
      branch,
      category,
      status = "all",
    } = req.query;

    // Validate positive integer query parameters.
    function parsePositiveInteger(value, defaultValue) {
      if (value === undefined) return defaultValue;

      if (
        typeof value !== "string" ||
        !/^[1-9]\d*$/.test(value)
      ) {
        return null;
      }

      const parsed = Number(value);

      return Number.isSafeInteger(parsed) ? parsed : null;
    }

    const page = parsePositiveInteger(rawPage, 1);
    const limit = parsePositiveInteger(rawLimit, 10);

    if (page === null) {
      return res.status(400).json({
        success: false,
        code: "INVALID_PAGE",
        message: "Page must be a positive integer",
      });
    }

    if (limit === null || limit > 50) {
      return res.status(400).json({
        success: false,
        code: "INVALID_LIMIT",
        message: "Limit must be an integer between 1 and 50",
      });
    }

    const allowedStatuses = [
      "all",
      "low",
      "dead",
      "excess",
      "healthy",
    ];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        code: "INVALID_STATUS",
        message: "Status must be all, low, dead, excess, or healthy",
      });
    }

    const optionalFilters = { search, branch, category };

    for (const [key, value] of Object.entries(optionalFilters)) {
      if (
        value !== undefined &&
        (
          typeof value !== "string" ||
          value.trim().length === 0 ||
          value.length > 100
        )
      ) {
        return res.status(400).json({
          success: false,
          code: "INVALID_FILTER",
          message: `${key} must be a non-empty string of at most 100 characters`,
        });
      }
    }

    const result = await getInventory({
      page,
      limit,
      search: search?.trim(),
      branch: branch?.trim(),
      category: category?.trim(),
      status,
    });

    return res.status(200).json({
      success: true,
      code: "INVENTORY_FETCHED",
      message: "Inventory retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Inventory fetch failed:", error);

    return res.status(500).json({
      success: false,
      code: "INVENTORY_FETCH_FAILED",
      message: "Unable to retrieve inventory",
    });
  }
});


router.post("/transfers/:id/approve", async (req, res) => {
  try {
    const result = await approveTransfer(req.params.id);

    return res.status(200).json({
      success: true,
      code: result.existing
        ? "TRANSFER_ALREADY_APPROVED"
        : "TRANSFER_APPROVED",
      message: result.existing
        ? "Transfer was already approved"
        : "Transfer approved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Transfer approval failed:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      code: error.code || "TRANSFER_APPROVAL_FAILED",
      message: error.message || "Unable to approve transfer",
    });
  }
});

router.post("/transfers/:id/reject", async (req, res) => {
  try {
    const result = await rejectTransfer(req.params.id);

    return res.status(200).json({
      success: true,
      code: result.existing
        ? "TRANSFER_ALREADY_REJECTED"
        : "TRANSFER_REJECTED",
      message: result.existing
        ? "Transfer was already rejected"
        : "Transfer rejected successfully",
      data: result,
    });
  } catch (error) {
    console.error("Transfer rejection failed:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      code: error.code || "TRANSFER_REJECTION_FAILED",
      message: error.message || "Unable to reject transfer",
    });
  }
});


module.exports = router;
