import React from 'react';
import { X, Sparkles, Wrench, ShieldCheck } from 'lucide-react';
import { StatusBadge, RiskBadge } from './ui';

export default function VehicleDrawer({ vehicle, onClose }) {
  if (!vehicle) return null;

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 20 }}>{vehicle.id}</h2>
              <StatusBadge status={vehicle.status} />
            </div>
            <div className="text-secondary" style={{ fontSize: 13, marginTop: 4 }}>
              {vehicle.model} · {vehicle.manufacturer}
            </div>
          </div>
          <button className="drawer-close" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="detail-grid">
          <Item label="Driver" value={vehicle.driver} />
          <Item label="Risk Level" value={<RiskBadge risk={vehicle.riskLevel} />} />
          <Item label="Current Route" value={vehicle.route} />
          <Item label="Current Location" value={vehicle.location} />
          <Item label="Battery Health" value={`${vehicle.batteryHealth}%`} />
          <Item label="Battery Temperature" value={`${vehicle.batteryTemp}°C`} />
          <Item label="State of Charge" value={`${vehicle.stateOfCharge}%`} />
          <Item label="State of Health" value={`${vehicle.stateOfHealth}%`} />
          <Item label="Remaining Range" value={`${vehicle.range} km`} />
          <Item label="Charge Cycles" value={vehicle.chargeCycles} />
          <Item label="Battery Stress Index" value={`${vehicle.batteryStressIndex}/100`} />
          <Item label="Predicted RUL" value={vehicle.predictedRUL} />
          <Item label="Warranty Status" value={vehicle.warrantyStatus} />
          <Item label="Last Charging Time" value={vehicle.lastChargingTime} />
          <Item label="Last Service Date" value={vehicle.lastServiceDate} />
          <Item label="Battery ID" value={vehicle.batteryId} />
        </div>

        <h3 className="section-title" style={{ fontSize: 13, marginTop: 20 }}>
          <Wrench size={15} color="var(--cyan)" /> Maintenance History
        </h3>
        {vehicle.maintenanceHistory.map((m, i) => (
          <div key={i} className="alert-row" style={{ background: 'rgba(255,255,255,0.02)' }}>
            <div className="alert-icon" style={{ background: 'var(--blue-dim)', color: 'var(--blue)' }}>
              <ShieldCheck size={15} />
            </div>
            <div>
              <div className="alert-title">{m.type}</div>
              <div className="alert-detail">{m.notes}</div>
              <div className="alert-time">{m.date}</div>
            </div>
          </div>
        ))}

        <div className="ai-box">
          <div className="ai-box-title"><Sparkles size={13} /> AI Analysis</div>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{vehicle.aiAnalysis}</p>
          <p style={{ margin: '10px 0 0 0', fontSize: 13, lineHeight: 1.55, fontWeight: 600, color: 'var(--cyan)' }}>
            Recommendation: {vehicle.aiRecommendation}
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
