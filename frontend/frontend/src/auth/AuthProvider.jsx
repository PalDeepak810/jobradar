import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "./api";
import { AuthContext } from "./AuthContext.js";

const STORAGE_KEY = "jobradar.auth";

function readSavedSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved?.token && saved?.expiresAt > Date.now()) return saved;
  } catch {
    // Clear unreadable or stale auth data below.
  }
  localStorage.removeItem(STORAGE_KEY);
  return null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSavedSession);
  const [loading, setLoading] = useState(() => Boolean(readSavedSession()));
  const token = session?.token;
  const expiresAt = session?.expiresAt;

  useEffect(() => {
    let active = true;
    if (!token) return () => { active = false; };

    apiRequest("/auth/me", { token })
      .then((user) => {
        if (!active) return;
        setSession((current) => current?.token === token ? { ...current, user } : current);
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, token, expiresAt, user }));
      })
      .catch(() => {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        if (saved?.token === token) localStorage.removeItem(STORAGE_KEY);
        if (active) setSession((current) => current?.token === token ? null : current);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [token, expiresAt]);

  const value = useMemo(() => ({
    token: session?.token ?? null,
    user: session?.user ?? null,
    loading,
    signIn(authResponse) {
      const next = {
        token: authResponse.token,
        user: authResponse.user,
        expiresAt: Date.now() + authResponse.expiresIn * 1000,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSession(next);
    },
    signOut() {
      localStorage.removeItem(STORAGE_KEY);
      setSession(null);
    },
  }), [session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
