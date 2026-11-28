
const API_BASE_URL = "/api";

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