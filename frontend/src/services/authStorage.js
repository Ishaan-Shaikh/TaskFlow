const STORAGE_KEY = "taskflow.session.v1";

export function getStoredSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.token !== "string" ||
      !parsed.token ||
      !parsed.user ||
      typeof parsed.user.id !== "string"
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function getStoredToken() {
  return getStoredSession()?.token || null;
}

export function saveStoredSession(session) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // The in-memory session still works when storage is unavailable.
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export const SESSION_EXPIRED_EVENT = "taskflow:session-expired";
