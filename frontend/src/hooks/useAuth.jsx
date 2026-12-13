import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  SESSION_EXPIRED_EVENT,
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
} from "../services/authStorage";
import {
  fetchMe,
  login as loginRequest,
  register as registerRequest,
} from "../services/authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getStoredSession());
  const [status, setStatus] = useState(session ? "loading" : "anonymous");

  useEffect(() => {
    let active = true;

    if (!session?.token) {
      setStatus("anonymous");
      return () => {
        active = false;
      };
    }

    fetchMe()
      .then((user) => {
        if (!active) return;
        const next = { token: session.token, user };
        saveStoredSession(next);
        setSession(next);
        setStatus("authenticated");
      })
      .catch((error) => {
        if (!active) return;

        if (error.status === 401 || error.status === 403) {
          clearStoredSession();
          setSession(null);
          setStatus("anonymous");
        } else {
          // Keep the stored session so a temporary outage does not sign out.
          setStatus("authenticated");
        }
      });

    return () => {
      active = false;
    };
    // Revalidate the stored session once when the app starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function handleExpired() {
      setSession(null);
      setStatus("anonymous");
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginRequest(credentials);
    const next = { token: data.token, user: data.user };
    saveStoredSession(next);
    setSession(next);
    setStatus("authenticated");
    return data.user;
  }, []);

  const register = useCallback(async (values) => {
    const data = await registerRequest(values);
    const next = { token: data.token, user: data.user };
    saveStoredSession(next);
    setSession(next);
    setStatus("authenticated");
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
    setStatus("anonymous");
  }, []);

  const refreshUser = useCallback(async () => {
    const user = await fetchMe();
    setSession((current) => {
      if (!current) return current;
      const next = { ...current, user };
      saveStoredSession(next);
      return next;
    });
    return user;
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      status,
      isAuthenticated: Boolean(session?.user),
      isAdmin: session?.user?.role === "admin",
      login,
      register,
      logout,
      refreshUser,
    }),
    [session, status, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
