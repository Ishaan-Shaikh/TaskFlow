import { apiRequest } from "./apiClient";

export async function login(credentials) {
  const body = await apiRequest("/auth/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify(credentials),
  });
  return body.data;
}

export async function register(values) {
  const body = await apiRequest("/auth/register", {
    method: "POST",
    auth: false,
    body: JSON.stringify(values),
  });
  return body.data;
}

export async function fetchMe() {
  const body = await apiRequest("/auth/me");
  return body.data;
}
