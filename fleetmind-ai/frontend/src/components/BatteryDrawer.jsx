import React from 'react';
import { X, Sparkles, Thermometer, FileCheck2 } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { RiskBadge } from './ui';

export default function BatteryDrawer({ battery, onClose }) {
  if (!battery) return null;

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 20 }}>{battery.id}</h2>
              <RiskBadge risk={battery.riskLevel} />
            </div>
            <div className="text-secondary" style={{ fontSize: 13, marginTop: 4 }}>
              Battery Passport · Vehicle {battery.vehicleId}
            </div>
          </div>
          <button className="drawer-close" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="detail-grid">
          <Item label="Manufacturer" value={battery.manufacturer} />
          <Item label="Chemistry" value={battery.chemistry} />
          <Item label="Installed Date" value={battery.installedDate} />
          <Item label="Warranty" value={battery.warranty} />
          <Item label="Battery Health" value={`${battery.health}%`} />
          <Item label="State of Charge" value={`${battery.stateOfCharge}%`} />
          <Item label="State of Health" value={`${battery.stateOfHealth}%`} />
          <Item label="Temperature" value={`${battery.temperature}°C`} />
          <Item label="Charge Cycles" value={battery.chargeCycles} />
          <Item label="Stress Index" value={`${battery.stressIndex}/100`} />
          <Item label="Predicted RUL" value={battery.predictedRUL} />
        </div>

        <h3 className="section-title" style={{ fontSize: 13, marginTop: 18 }}>
          <Thermometer size={15} color="var(--cyan)" /> Temperature Trend — 14 Days
        </h3>
        <div style={{ height: 160 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={battery.tempTrend}>
              <defs>
                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--cyan)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(148,197,255,0.08)" vertical={false} />
              <XAxis dataKey="day" hide />
              <YAxis width={30} tick={{ fill: '#5c7092', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#0d1526', border: '1px solid rgba(148,197,255,0.2)', borderRadius: 10, fontSize: 12 }}
                labelStyle={{ color: '#93a5c4' }}
              />
              <Area type="monotone" dataKey="temp" stroke="var(--cyan)" strokeWidth={2} fill="url(#tempGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <h3 className="section-title" style={{ fontSize: 13, marginTop: 18 }}>Charging History</h3>
        {battery.chargingHistory.slice(0, 4).map((c, i) => (
          <div key={i} className="compare-row">
            <span className="compare-label">{c.date} · {c.type}</span>
            <span className="compare-value">{c.duration} · {c.energy}</span>
          </div>
        ))}

        <h3 className="section-title" style={{ fontSize: 13, marginTop: 18 }}>
          <FileCheck2 size={15} color="var(--cyan)" /> Inspection Reports
        </h3>
        {battery.inspectionReports.map((r, i) => (
          <div key={i} className="alert-row">
            <div className="alert-icon" style={{ background: 'var(--green-dim)', color: 'var(--green)' }}>
              <FileCheck2 size={15} />
            </div>
            <div>
              <div className="alert-title">{r.result}</div>
              <div className="alert-detail">Inspected by {r.inspector}</div>
              <div className="alert-time">{r.date}</div>
            </div>
          </div>
        ))}

        <div className="ai-box">
          <div className="ai-box-title"><Sparkles size={13} /> AI Prediction</div>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{battery.aiPrediction}</p>
          <p style={{ margin: '10px 0 0 0', fontSize: 13, lineHeight: 1.55, fontWeight: 600, color: 'var(--cyan)' }}>
            {battery.replacementRecommendation}
          </p>
        </div>
      </div>
    </>
  );
}

function Item({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
}
