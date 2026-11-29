
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "/api"
).replace(/\/+$/, "");

export async function getDashboardSummary() {
  const response = await fetch(`${API_BASE_URL}/dashboard`);

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Unable to fetch dashboard data"
    );
  }

  return result.data;
}

export async function getInventory({
  search = "",
  branch = "",
  status = "all",
  page = 1,
  limit = 10,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    status,
  });

  if (search.trim()) params.set("search", search.trim());
  if (branch) params.set("branch", branch);

  const response = await fetch(
    `${API_BASE_URL}/inventory?${params.toString()}`
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Unable to fetch inventory");
  }

  return result.data;
}


export async function getTransfers({
  status = "all",
  page = 1,
  limit = 10,
} = {}) {
  const params = new URLSearchParams({
    status,
    page: String(page),
    limit: String(limit),
  });

  const response = await fetch(
    `${API_BASE_URL}/transfers?${params.toString()}`
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Unable to fetch transfers");
  }

  return result.data;
}

export async function createTransferRecommendation({
  productId,
  sourceBranchId,
  destinationBranchId,
}) {
  const response = await fetch(`${API_BASE_URL}/transfers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      productId,
      ...(sourceBranchId ? { sourceBranchId: Number(sourceBranchId) } : {}),
      ...(destinationBranchId
        ? { destinationBranchId: Number(destinationBranchId) }
        : {}),
    }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    const error = new Error(
      result.message || "Unable to create recommendation"
    );
    error.code = result.code;
    error.status = response.status;
    throw error;
  }

  return result.data;
}

export async function approveTransfer(transferId) {
  const response = await fetch(
    `${API_BASE_URL}/transfers/${transferId}/approve`,
    { method: "POST" }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    const error = new Error(result.message || "Unable to approve transfer");
    error.code = result.code;
    error.status = response.status;
    throw error;
  }

  return result.data;
}

export async function rejectTransfer(transferId) {
  const response = await fetch(
    `${API_BASE_URL}/transfers/${transferId}/reject`,
    { method: "POST" }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    const error = new Error(result.message || "Unable to reject transfer");
    error.code = result.code;
    error.status = response.status;
    throw error;
  }

  return result.data;
}


export async function getActivity({
  page = 1,
  limit = 10,
  branchId = "",
  movementType = "all",
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    movementType,
  });

  if (branchId) {
    params.set("branchId", String(branchId));
  }

  const response = await fetch(
    `${API_BASE_URL}/activity?${params.toString()}`
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Unable to fetch activity"
    );
  }

  return result.data;
}

export async function getBranches() {
  const response = await fetch(`${API_BASE_URL}/branches`);

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Unable to fetch branches"
    );
  }

  return result.data;
}
