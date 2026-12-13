import {
  SESSION_EXPIRED_EVENT,
  clearStoredSession,
  getStoredToken,
} from "./authStorage";

const configuredUrl =
  import.meta.env.VITE_API_URL || "http://localhost:4000/api";

export const API_BASE_URL = configuredUrl.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const { auth = true, ...fetchOptions } = options;
  const token = auth ? getStoredToken() : null;
  const headers = { ...(fetchOptions.headers || {}) };

  if (fetchOptions.body !== undefined && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers,
    });
  } catch {
    throw new ApiError(
      "Can't reach the TaskFlow API. Check your connection and try again.",
      { code: "NETWORK_ERROR" },
    );
  }

  if (response.status === 204) return null;

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearStoredSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    throw new ApiError(body?.error?.message || "The request failed.", {
      status: response.status,
      code: body?.error?.code,
      details: body?.error?.details,
    });
  }

  return body;
}
