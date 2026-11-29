"use strict";

const { query } = require("../config/db");

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MOVEMENT_TYPES = Object.freeze(["TRANSFER_IN", "TRANSFER_OUT"]);

function createServiceError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

/**
 * Strict positive-integer parser. Accepts numbers or plain digit strings only,
 * so "1e3", "0x10", " ", true, [5] and 5.5 are all rejected
 * (Number() would silently accept most of those).
 */
function parsePositiveInteger(value, { message, code }) {
  const text =
    typeof value === "number"
      ? String(value)
      : typeof value === "string"
        ? value.trim()
        : "";

  const parsed = /^\d+$/.test(text) ? Number(text) : NaN;

  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw createServiceError(message, 400, code);
  }
  return parsed;
}

function parseMovementType(value) {
  const text = String(value).trim();
  if (text.toLowerCase() === "all") return "all";

  const upper = text.toUpperCase();
  if (!MOVEMENT_TYPES.includes(upper)) {
    throw createServiceError(
      "movementType must be all, TRANSFER_IN, or TRANSFER_OUT",
      400,
      "INVALID_MOVEMENT_TYPE"
    );
  }
  return upper;
}

// Count and data queries MUST share the same FROM/JOIN/WHERE. Previously the
// count ran on stock_movements alone while the data query inner-joined three
// more tables, so any movement without a matching row made `total` overcount
// and produced phantom empty pages.
const FROM_CLAUSE = `
  FROM stock_movements sm
  JOIN branches b ON b.id = sm.branch_id
  JOIN products p ON p.id = sm.product_id
  LEFT JOIN stock_transfers st ON st.id = sm.transfer_id
`;

async function getActivity(options) {
  const {
    page: rawPage = DEFAULT_PAGE,
    limit: rawLimit = DEFAULT_LIMIT,
    branchId: rawBranchId = null,
    movementType: rawMovementType = "all",
  } = options ?? {};

  const page = parsePositiveInteger(rawPage, {
    message: "page must be a positive integer",
    code: "INVALID_PAGE",
  });

  const limit = parsePositiveInteger(rawLimit, {
    message: `limit must be an integer between 1 and ${MAX_LIMIT}`,
    code: "INVALID_LIMIT",
  });
  if (limit > MAX_LIMIT) {
    throw createServiceError(
      `limit must be an integer between 1 and ${MAX_LIMIT}`,
      400,
      "INVALID_LIMIT"
    );
  }

  const movementType = parseMovementType(rawMovementType);

  const branchId =
    rawBranchId === null || rawBranchId === undefined || rawBranchId === ""
      ? null
      : parsePositiveInteger(rawBranchId, {
          message: "branchId must be a positive integer",
          code: "INVALID_BRANCH_ID",
        });

  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    throw createServiceError("Requested page is too large", 400, "INVALID_PAGE");
  }

  const conditions = [];
  const values = [];

  if (branchId !== null) {
    values.push(branchId);
    conditions.push(`sm.branch_id = $${values.length}`);
  }

  if (movementType !== "all") {
    values.push(movementType);
    conditions.push(`sm.movement_type = $${values.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const limitParam = `$${values.length + 1}`;
  const offsetParam = `$${values.length + 2}`;

  const [countResult, activityResult] = await Promise.all([
    query(
      `SELECT COUNT(*)::INT AS total ${FROM_CLAUSE} ${whereClause}`,
      values
    ),
    query(
      `
        SELECT
          sm.id,
          sm.transfer_id,
          sm.movement_type,
          sm.branch_id,
          b.code  AS branch_code,
          b.name  AS branch_name,
          b.city  AS branch_city,
          sm.product_id,
          p.sku,
          p.name  AS product_name,
          p.category,
          sm.quantity_change,
          sm.on_hand_before,
          sm.on_hand_after,
          sm.created_at,
          st.status AS transfer_status
        ${FROM_CLAUSE}
        ${whereClause}
        ORDER BY sm.created_at DESC, sm.id DESC
        LIMIT ${limitParam}
        OFFSET ${offsetParam}
      `,
      [...values, limit, offset]
    ),
  ]);

  const total = countResult.rows[0].total;
  const totalPages = Math.ceil(total / limit);

  return {
    items: activityResult.rows,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
    filters: { branchId, movementType },
  };
}

// CommonJS export. (The original mixed `require` with ES `export`, which
// throws in both module systems.)
module.exports = { getActivity };