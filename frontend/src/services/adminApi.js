import { apiRequest } from "./apiClient";

export async function fetchAdminStats() {
  const body = await apiRequest("/admin/stats");
  return body.data;
}

export async function fetchAdminUsers({ search = "", role, limit = 100 } = {}) {
  const params = new URLSearchParams({ limit: String(limit), offset: "0" });
  if (search.trim()) params.set("search", search.trim());
  if (role) params.set("role", role);

  const body = await apiRequest(`/admin/users?${params.toString()}`);
  return body;
}

export async function updateUserRole(id, role) {
  const body = await apiRequest(`/admin/users/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
  return body.data;
}

export async function deleteUser(id) {
  await apiRequest(`/admin/users/${id}`, { method: "DELETE" });
}
