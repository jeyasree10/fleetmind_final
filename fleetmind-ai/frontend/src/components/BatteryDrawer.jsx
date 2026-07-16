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
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 20 }}>{battery.Battery_ID}</h2>
              <RiskBadge risk={battery.Risk_Level} />
            </div>
            <div className="text-secondary" style={{ fontSize: 13, marginTop: 4 }}>
              Battery Passport · Vehicle {battery.Vehicle_ID}
            </div>
          </div>
          <button className="drawer-close" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="detail-grid">
          <Item label="Manufacturer" value={battery.Manufacturer} />
          <Item label="Chemistry" value={battery.Chemistry} />
          <Item label="Installed Date" value={battery.Installed_Date} />
          <Item label="Warranty" value={battery.Warranty_Expiry} />
          <Item label="Battery Health" value={`${battery.Battery_Health}%`} />
          <Item label="State of Charge" value={`${battery.State_of_Charge}%`} />
          <Item label="State of Health" value={`${battery.State_of_Health}%`} />
          <Item label="Temperature" value={`${battery.Current_Temperature}°C`} />
          <Item label="Charge Cycles" value={battery.Charge_Cycles} />
          <Item label="Stress Index" value={battery.Battery_Stress_Index} />
          <Item label="Predicted RUL" value={battery.Predicted_RUL_Months} />
        </div>
        

      <div className="ai-box">
        <div className="ai-box-title">
          <Sparkles size={13} /> AI Prediction
        </div>

        <p style={{ margin: 0 }}>
          Remaining Useful Life:
          <strong> {battery.Predicted_RUL_Months} months</strong>
        </p>

        <p
          style={{
            marginTop: 10,
            color: "var(--cyan)",
            fontWeight: 600
          }}
        >
          Risk Level: {battery.Risk_Level}
        </p>
        </div>  
      </div> {/* <-- closes drawer-panel */}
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
