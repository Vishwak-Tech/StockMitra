const {
  getDashboardSummary,
} = require("../services/dashboardService");

const {
  getInventory,
} = require("../services/inventoryService");

const {
  createTransferRecommendation,
  getTransfers,
  approveTransfer,
  rejectTransfer,
} = require("../services/transferService");

const express = require("express");
const { checkDatabaseConnection } = require("../config/db");
const { getActivity } = require("../services/activityService");
const { getBranches } = require("../services/branchService");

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


router.get("/transfers", async (req, res) => {
  try {
    const {
      status = "all",
      page: rawPage = "1",
      limit: rawLimit = "10",
    } = req.query;

    const allowedStatuses = [
      "all",
      "pending",
      "approved",
      "rejected",
    ];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        code: "INVALID_TRANSFER_STATUS",
        message: "Status must be all, pending, approved, or rejected",
      });
    }

    const page = Number(rawPage);
    const limit = Number(rawLimit);

    if (
      !/^[1-9]\d*$/.test(rawPage) ||
      !Number.isSafeInteger(page)
    ) {
      return res.status(400).json({
        success: false,
        code: "INVALID_PAGE",
        message: "Page must be a positive integer",
      });
    }

    if (
      !/^[1-9]\d*$/.test(rawLimit) ||
      !Number.isSafeInteger(limit) ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        code: "INVALID_LIMIT",
        message: "Limit must be between 1 and 50",
      });
    }

    const data = await getTransfers({ status, page, limit });

    return res.status(200).json({
      success: true,
      code: "TRANSFERS_FETCHED",
      message: "Transfers retrieved successfully",
      data,
    });
  } catch (error) {
    console.error("Transfer fetch failed:", error);

    return res.status(500).json({
      success: false,
      code: "TRANSFERS_FETCH_FAILED",
      message: "Unable to retrieve transfers",
    });
  }
});

router.post("/transfers", async (req, res) => {
  try {
    const {
      productId,
      sourceBranchId,
      destinationBranchId,
    } = req.body || {};

    const result = await createTransferRecommendation({
      productId,
      sourceBranchId,
      destinationBranchId,
    });

    return res.status(result.existing ? 200 : 201).json({
      success: true,
      code: result.existing
        ? "TRANSFER_ALREADY_PENDING"
        : "TRANSFER_CREATED",
      message: result.existing
        ? "A pending recommendation already exists"
        : "Transfer recommendation created successfully",
      data: result,
    });
  } catch (error) {
    console.error("Transfer creation failed:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      code: error.code || "TRANSFER_CREATION_FAILED",
      message: error.message || "Unable to create transfer recommendation",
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

router.get("/activity", async (req, res) => {
  try {
    const {
      page = "1",
      limit = "10",
      branchId,
      movementType = "all",
    } = req.query;

    const data = await getActivity({
      page,
      limit,
      branchId,
      movementType,
    });

    return res.status(200).json({
      success: true,
      code: "ACTIVITY_FETCHED",
      message: "Stock movement history retrieved successfully",
      data,
    });
  } catch (error) {
    console.error("Activity fetch failed:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      code: error.code || "ACTIVITY_FETCH_FAILED",
      message: error.message || "Unable to retrieve activity",
    });
  }
});

router.get("/branches", async (req, res) => {
  try {
    const data = await getBranches();

    return res.status(200).json({
      success: true,
      code: "BRANCHES_FETCHED",
      message: "Branch summaries retrieved successfully",
      data,
    });
  } catch (error) {
    console.error("Branch fetch failed:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      code: error.code || "BRANCHES_FETCH_FAILED",
      message: error.message || "Unable to retrieve branches",
    });
  }
});

module.exports = router;
