import React, { useState } from 'react';
import { User, Moon, Globe, Bell, Server, LogOut, ShieldCheck } from 'lucide-react';
import { GlassCard } from '../components/ui';

export default function Settings() {
  const [notifs, setNotifs] = useState({ critical: true, warning: true, info: false, email: true });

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
        <GlassCard title="Fleet Manager Profile" icon={<User size={16} color="var(--cyan)" />}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div className="avatar" style={{ width: 52, height: 52, fontSize: 18 }}>RK</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Rohan Kulkarni</div>
              <div className="text-muted" style={{ fontSize: 12.5 }}>Senior Fleet Manager · Mumbai Region</div>
            </div>
          </div>
          <div className="detail-grid">
            <Detail label="Employee ID" value="FM-2291" />
            <Detail label="Region" value="Mumbai Metropolitan" />
            <Detail label="Depots Managed" value="4" />
            <Detail label="Email" value="rohan.kulkarni@fleetmind.ai" />
            <Detail label="Phone" value="+91 98200 XXXXX" />
            <Detail label="Access Level" value="Operations Manager" />
          </div>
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
      <button className="btn btn-ghost" style={{ color: 'var(--red)' }}>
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
