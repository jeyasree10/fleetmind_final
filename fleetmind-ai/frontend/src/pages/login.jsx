import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [fields, setFields] = useState({
    username: "",
    password: "",
    name: "",
    email: "",
    phone: "",
    region: "",
    depotsManaged: "1",
    employeeId: ""
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFields(prev => ({ ...prev, [name]: value }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isSignup) {
        await register(fields);
      } else {
        await login(fields.username, fields.password);
      }
      navigate("/", { replace: true }); // always land on Dashboard
    } catch (err) {
      setError(err.message || (isSignup ? "Registration failed" : "Login failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={styles.page}>
      <form onSubmit={handleSubmit} style={{ ...styles.card, width: isSignup ? 500 : 360 }}>
        <div style={styles.brand}>
          <div style={styles.logoDot} />
          <div>
            <div style={styles.brandTitle}>FleetMind AI</div>
            <div style={styles.brandSub}>FLEET OPS</div>
          </div>
        </div>

        <h1 style={styles.heading}>{isSignup ? "Create Manager Account" : "Fleet Manager Login"}</h1>
        <p style={styles.subheading}>
          {isSignup ? "Register to start managing your depots and vehicles" : "Sign in to access your fleet dashboard"}
        </p>

        {isSignup ? (
          <div style={styles.grid}>
            <div style={styles.gridItem}>
              <label style={styles.label}>Full Name</label>
              <input
                style={styles.input}
                type="text"
                name="name"
                value={fields.name}
                onChange={handleInputChange}
                placeholder="e.g. Rohan Kulkarni"
                required
              />
            </div>
            <div style={styles.gridItem}>
              <label style={styles.label}>Username</label>
              <input
                style={styles.input}
                type="text"
                name="username"
                value={fields.username}
                onChange={handleInputChange}
                placeholder="e.g. rohan"
                required
              />
            </div>
            <div style={styles.gridItem}>
              <label style={styles.label}>Email Address</label>
              <input
                style={styles.input}
                type="email"
                name="email"
                value={fields.email}
                onChange={handleInputChange}
                placeholder="rohan@fleetmind.ai"
                required
              />
            </div>
            <div style={styles.gridItem}>
              <label style={styles.label}>Phone Number</label>
              <input
                style={styles.input}
                type="tel"
                name="phone"
                value={fields.phone}
                onChange={handleInputChange}
                placeholder="+91 98200 XXXXX"
              />
            </div>
            <div style={styles.gridItem}>
              <label style={styles.label}>Region</label>
              <input
                style={styles.input}
                type="text"
                name="region"
                value={fields.region}
                onChange={handleInputChange}
                placeholder="e.g. Mumbai"
              />
            </div>
            <div style={styles.gridItem}>
              <label style={styles.label}>Depots Managed</label>
              <input
                style={styles.input}
                type="number"
                name="depotsManaged"
                value={fields.depotsManaged}
                onChange={handleInputChange}
                min="0"
                required
              />
            </div>
            <div style={styles.gridItem}>
              <label style={styles.label}>Employee ID</label>
              <input
                style={styles.input}
                type="text"
                name="employeeId"
                value={fields.employeeId}
                onChange={handleInputChange}
                placeholder="e.g. FM-2291"
              />
            </div>
            <div style={styles.gridItem}>
              <label style={styles.label}>Password</label>
              <input
                style={styles.input}
                type="password"
                name="password"
                value={fields.password}
                onChange={handleInputChange}
                placeholder="••••••••"
                required
              />
            </div>
          </div>
        ) : (
          <div>
            <label style={styles.label}>Username</label>
            <input
              style={styles.input}
              type="text"
              name="username"
              value={fields.username}
              onChange={handleInputChange}
              placeholder="e.g. rohan"
              autoFocus
              required
            />

            <label style={styles.label}>Password</label>
            <input
              style={styles.input}
              type="password"
              name="password"
              value={fields.password}
              onChange={handleInputChange}
              placeholder="••••••••"
              required
            />
          </div>
        )}

        {error && <div style={styles.error}>{error}</div>}

        <button style={styles.button} type="submit" disabled={submitting}>
          {submitting ? (isSignup ? "Creating Account..." : "Signing in...") : (isSignup ? "Register" : "Sign In")}
        </button>

        <p style={styles.switchText}>
          {isSignup ? "Already have an account? " : "New manager? "}
          <span 
            style={styles.switchLink} 
            onClick={() => {
              setIsSignup(!isSignup);
              setError("");
            }}
          >
            {isSignup ? "Sign In" : "Create an account"}
          </span>
        </p>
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
    fontFamily: "system-ui, sans-serif",
    padding: "20px"
  },
  card: {
    background: "#111827",
    border: "1px solid #1F2937",
    borderRadius: 12,
    padding: 32,
    boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
    transition: "width 0.3s ease"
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
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "0 16px",
    textAlign: "left"
  },
  gridItem: {},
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