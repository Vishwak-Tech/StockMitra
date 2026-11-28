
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
