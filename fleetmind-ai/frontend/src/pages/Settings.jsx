import React, { useState } from 'react';
import { User, Moon, Globe, Bell, Server, LogOut, ShieldCheck, Edit3, Check, X } from 'lucide-react';
import { GlassCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';

function getInitials(name) {
  if (!name) return "??";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Settings() {
  const { manager, updateProfile, logout } = useAuth();
  const [notifs, setNotifs] = useState({ critical: true, warning: true, info: false, email: true });
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [profileForm, setProfileForm] = useState({
    name: manager?.name || '',
    email: manager?.email || '',
    phone: manager?.phone || '',
    region: manager?.region || '',
    depotsManaged: manager?.depotsManaged || '1',
    employeeId: manager?.employeeId || '',
    role: manager?.role || 'Fleet Manager'
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await updateProfile(profileForm);
      setSuccess('Profile updated successfully!');
      setIsEditing(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    }
  };

  const systemStatus = [
    { name: 'Telemetry Ingestion', status: 'Operational' },
    { name: 'AI Prediction Engine', status: 'Operational' },
    { name: 'Charging Network Sync', status: 'Operational' },
    { name: 'Report Generation Service', status: 'Operational' },
    { name: 'Map & Location Service', status: 'Degraded — 1.2s latency' }
  ];

  return (
    <div className="fade-in">
      <div className="grid-2">
        <GlassCard 
          title="Fleet Manager Profile" 
          icon={<User size={16} color="var(--cyan)" />}
          headerRight={
            !isEditing ? (
              <button 
                className="btn btn-ghost btn-sm" 
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', fontSize: 12, cursor: 'pointer' }}
                onClick={() => setIsEditing(true)}
              >
                <Edit3 size={12} /> Edit Profile
              </button>
            ) : null
          }
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div className="avatar" style={{ width: 52, height: 52, fontSize: 18 }}>
              {getInitials(manager?.name)}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{manager?.name || 'Unknown'}</div>
              <div className="text-muted" style={{ fontSize: 12.5 }}>
                {manager?.role || 'Fleet Manager'} · {manager?.region || 'Global'}
              </div>
            </div>
          </div>

          {isEditing ? (
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={styles.label}>Full Name</label>
                  <input
                    style={styles.input}
                    type="text"
                    name="name"
                    value={profileForm.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div>
                  <label style={styles.label}>Role</label>
                  <input
                    style={styles.input}
                    type="text"
                    name="role"
                    value={profileForm.role}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div>
                  <label style={styles.label}>Email</label>
                  <input
                    style={styles.input}
                    type="email"
                    name="email"
                    value={profileForm.email}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div>
                  <label style={styles.label}>Phone</label>
                  <input
                    style={styles.input}
                    type="text"
                    name="phone"
                    value={profileForm.phone}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <label style={styles.label}>Region</label>
                  <input
                    style={styles.input}
                    type="text"
                    name="region"
                    value={profileForm.region}
                    onChange={handleInputChange}
                  />
                </div>
                <div>
                  <label style={styles.label}>Depots Managed</label>
                  <input
                    style={styles.input}
                    type="number"
                    name="depotsManaged"
                    value={profileForm.depotsManaged}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={styles.label}>Employee ID</label>
                  <input
                    style={styles.input}
                    type="text"
                    name="employeeId"
                    value={profileForm.employeeId}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              {error && <div style={styles.error}>{error}</div>}

              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="submit" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                  <Check size={14} /> Save Changes
                </button>
                <button 
                  type="button" 
                  className="btn btn-ghost" 
                  style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}
                  onClick={() => {
                    setIsEditing(false);
                    setError('');
                    setProfileForm({
                      name: manager?.name || '',
                      email: manager?.email || '',
                      phone: manager?.phone || '',
                      region: manager?.region || '',
                      depotsManaged: manager?.depotsManaged || '1',
                      employeeId: manager?.employeeId || '',
                      role: manager?.role || 'Fleet Manager'
                    });
                  }}
                >
                  <X size={14} /> Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              {success && <div style={styles.success}>{success}</div>}
              <div className="detail-grid">
                <Detail label="Employee ID" value={manager?.employeeId || "Not Set"} />
                <Detail label="Region" value={manager?.region || "Not Set"} />
                <Detail label="Depots Managed" value={manager?.depotsManaged || "0"} />
                <Detail label="Email" value={manager?.email || "Not Set"} />
                <Detail label="Phone" value={manager?.phone || "Not Set"} />
                <Detail label="Access Level" value={manager?.role || "Fleet Manager"} />
              </div>
            </>
          )}
        </GlassCard>

        <GlassCard title="Preferences" icon={<Moon size={16} color="var(--cyan)" />}>
          <div className="settings-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>Theme</div>
              <div className="text-muted" style={{ fontSize: 11.5 }}>Dark mode is optimized for control-room displays</div>
            </div>
            <span className="badge badge-cyan">Dark</span>
          </div>
          <div className="settings-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>Language</div>
              <div className="text-muted" style={{ fontSize: 11.5 }}>Interface display language</div>
            </div>
            <select className="select-input" defaultValue="en">
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
            </select>
          </div>
          <div className="settings-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>Units</div>
              <div className="text-muted" style={{ fontSize: 11.5 }}>Distance and temperature format</div>
            </div>
            <select className="select-input" defaultValue="metric">
              <option value="metric">Metric (km, °C)</option>
              <option value="imperial">Imperial (mi, °F)</option>
            </select>
          </div>
        </GlassCard>
      </div>

      <div style={{ height: 22 }} />

      <div className="grid-2">
        <GlassCard title="Notification Preferences" icon={<Bell size={16} color="var(--cyan)" />}>
          <ToggleRow
            label="Critical Alerts" desc="Battery overheating, safety-critical faults"
            value={notifs.critical} onChange={(v) => setNotifs((n) => ({ ...n, critical: v }))}
          />
          <ToggleRow
            label="Warning Alerts" desc="Maintenance due, low battery, degrading health"
            value={notifs.warning} onChange={(v) => setNotifs((n) => ({ ...n, warning: v }))}
          />
          <ToggleRow
            label="Informational Alerts" desc="Charging completed, route optimizations"
            value={notifs.info} onChange={(v) => setNotifs((n) => ({ ...n, info: v }))}
          />
          <ToggleRow
            label="Email Digest" desc="Daily summary sent to your inbox at 7:00 AM"
            value={notifs.email} onChange={(v) => setNotifs((n) => ({ ...n, email: v }))}
          />
        </GlassCard>

        <GlassCard title="System Status" icon={<Server size={16} color="var(--cyan)" />}>
          {systemStatus.map((s) => (
            <div key={s.name} className="settings-row">
              <span style={{ fontSize: 13 }}>{s.name}</span>
              <span className={`badge ${s.status === 'Operational' ? 'badge-green' : 'badge-amber'}`}>
                {s.status === 'Operational' && <ShieldCheck size={11} />} {s.status}
              </span>
            </div>
          ))}
        </GlassCard>
      </div>

      <div style={{ height: 22 }} />
      <button 
        className="btn btn-ghost" 
        style={{ color: 'var(--red)', cursor: 'pointer' }}
        onClick={logout}
      >
        <LogOut size={15} /> Log Out of FleetMind AI
      </button>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-label">{label}</span>
      <span className="detail-value" style={{ fontSize: 12.5 }}>{value}</span>
    </div>
  );
}

function ToggleRow({ label, desc, value, onChange }) {
  return (
    <div className="settings-row">
      <div>
        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{label}</div>
        <div className="text-muted" style={{ fontSize: 11.5 }}>{desc}</div>
      </div>
      <button className={`toggle${value ? ' on' : ''}`} onClick={() => onChange(!value)}>
        <span className="toggle-knob" />
      </button>
    </div>
  );
}

const styles = {
  label: {
    display: "block",
    color: "var(--text-muted)",
    fontSize: 11,
    marginBottom: 4
  },
  input: {
    width: "100%",
    padding: "8px 12px",
    borderRadius: 6,
    border: "1px solid var(--glass-border)",
    background: "rgba(255, 255, 255, 0.03)",
    color: "var(--text-primary)",
    fontSize: 13,
    boxSizing: "border-box"
  },
  error: {
    padding: "8px 12px",
    borderRadius: 6,
    background: "rgba(239, 68, 68, 0.1)",
    border: "1px solid rgba(239, 68, 68, 0.4)",
    color: "#F87171",
    fontSize: 12
  },
  success: {
    padding: "8px 12px",
    borderRadius: 6,
    background: "rgba(16, 185, 129, 0.1)",
    border: "1px solid rgba(16, 185, 129, 0.4)",
    color: "#34D399",
    fontSize: 12,
    marginBottom: 16
  }
};
