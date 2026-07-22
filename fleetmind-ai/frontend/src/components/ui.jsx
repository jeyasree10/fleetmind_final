import React from 'react';

export const STATUS_COLORS = {
  Active: 'badge-green',
  'On Route': 'badge-green',
  Charging: 'badge-cyan',
  Maintenance: 'badge-amber',
  'In Maintenance': 'badge-amber',
  'High Risk': 'badge-red',
  Idle: 'badge-muted'
};

export const RISK_COLORS = {
  Low: 'badge-green',
  Healthy: 'badge-green',
  Medium: 'badge-amber',
  'Medium Risk': 'badge-amber',
  High: 'badge-red',
  'High Risk': 'badge-red'
};

export const DOT_COLORS = {
  Active: 'var(--green)',
  'On Route': 'var(--green)',
  Charging: 'var(--cyan)',
  Maintenance: 'var(--amber)',
  'In Maintenance': 'var(--amber)',
  'High Risk': 'var(--red)',
  Idle: 'var(--text-muted)'
};

export function Badge({ children, className = 'badge-muted' }) {
  return <span className={`badge ${className}`}>{children}</span>;
}

export function StatusBadge({ status }) {
  return <Badge className={STATUS_COLORS[status] || 'badge-muted'}>{status}</Badge>;
}

export function RiskBadge({ risk }) {
  return <Badge className={RISK_COLORS[risk] || 'badge-muted'}>{risk}</Badge>;
}

export function GlassCard({ title, icon, actions, children, className = '', hoverable = true }) {
  return (
    <div className={`glass-card ${hoverable ? 'hoverable' : ''} ${className}`}>
      {(title || actions) && (
        <div className="flex-between" style={{ marginBottom: 14 }}>
          {title && (
            <h3 className="section-title mb-0">
              {icon} {title}
            </h3>
          )}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

export function ProgressBar({ value, color }) {
  return (
    <div className="progress-track">
      <div
        className="progress-fill"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color || undefined }}
      />
    </div>
  );
}

export function EmptyState({ label }) {
  return <div className="text-muted" style={{ padding: 24, textAlign: 'center', fontSize: 13 }}>{label}</div>;
}
