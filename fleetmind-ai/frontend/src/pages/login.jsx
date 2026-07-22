import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login({ onSwitchToSignup }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(username, password);
      navigate("/", { replace: true }); // always land on Dashboard, not wherever the URL happened to be
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={styles.page}>
      <form onSubmit={handleSubmit} style={styles.card}>
        <div style={styles.brand}>
          <div style={styles.logoDot} />
          <div>
            <div style={styles.brandTitle}>FleetMind AI</div>
            <div style={styles.brandSub}>FLEET OPS</div>
          </div>
        </div>

        <h1 style={styles.heading}>Fleet Manager Login</h1>
        <p style={styles.subheading}>Sign in to access your fleet dashboard</p>

        <label style={styles.label}>Username</label>
        <input
          style={styles.input}
          type="text"
          value={username}
          onChange={e => setUsername(e.target.value)}
          placeholder="e.g. rohan"
          autoFocus
          required
        />

        <label style={styles.label}>Password</label>
        <input
          style={styles.input}
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />

        {error && <div style={styles.error}>{error}</div>}

        <button style={styles.button} type="submit" disabled={submitting}>
          {submitting ? "Signing in..." : "Sign In"}
        </button>

        {onSwitchToSignup && (
          <p style={styles.switchText}>
            New manager?{" "}
            <span style={styles.switchLink} onClick={onSwitchToSignup}>
              Create an account
            </span>
          </p>
        )}
      </form>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#0A0F1C",
    fontFamily: "system-ui, sans-serif"
  },
  card: {
    width: 360,
    background: "#111827",
    border: "1px solid #1F2937",
    borderRadius: 12,
    padding: 32,
    boxShadow: "0 10px 30px rgba(0,0,0,0.4)"
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginBottom: 24
  },
  logoDot: {
    width: 36,
    height: 36,
    borderRadius: 10,
    background: "linear-gradient(135deg, #3B82F6, #06B6D4)"
  },
  brandTitle: { color: "#fff", fontWeight: 700, fontSize: 15 },
  brandSub: { color: "#6B7280", fontSize: 10, letterSpacing: 1 },
  heading: { color: "#fff", fontSize: 20, margin: "0 0 4px" },
  subheading: { color: "#9CA3AF", fontSize: 13, margin: "0 0 20px" },
  label: { display: "block", color: "#9CA3AF", fontSize: 12, marginBottom: 6, marginTop: 14 },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #374151",
    background: "#0A0F1C",
    color: "#fff",
    fontSize: 14,
    boxSizing: "border-box"
  },
  error: {
    marginTop: 14,
    padding: "8px 12px",
    borderRadius: 8,
    background: "rgba(239, 68, 68, 0.1)",
    border: "1px solid rgba(239, 68, 68, 0.4)",
    color: "#F87171",
    fontSize: 13
  },
  button: {
    width: "100%",
    marginTop: 22,
    padding: "11px 0",
    borderRadius: 8,
    border: "none",
    background: "#3B82F6",
    color: "#fff",
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer"
  },
  switchText: {
    marginTop: 16,
    textAlign: "center",
    color: "#9CA3AF",
    fontSize: 13
  },
  switchLink: {
    color: "#3B82F6",
    cursor: "pointer",
    fontWeight: 600
  }
};