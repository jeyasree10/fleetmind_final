import { createContext, useContext, useState } from "react";

export const AuthContext = createContext(null);



const API_BASE = "http://localhost:4000";

export function AuthProvider({ children }) {
  const [manager, setManager] = useState(null);
  const [token, setToken] = useState(null);
  // No restore-from-localStorage step: every full page load starts logged out.
  const [loading] = useState(false);

  function setSession(token, manager) {
    setToken(token);
    setManager(manager);
  }

  async function login(username, password) {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Login failed");
    }
    setSession(data.token, data.manager);
    return data.manager;
  }

  async function register(fields) {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Registration failed");
    }
    setSession(data.token, data.manager);
    return data.manager;
  }

  async function updateProfile(updates) {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(updates)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Update failed");
    }
    setManager(data);
    return data;
  }

  function logout() {
    setToken(null);
    setManager(null);
  }

  const value = {
    manager,
    token,
    isAuthenticated: !!token,
    loading,
    login,
    register,
    updateProfile,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}