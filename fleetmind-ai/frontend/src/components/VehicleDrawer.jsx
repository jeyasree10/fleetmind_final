import React from 'react';
import { X, Sparkles} from 'lucide-react';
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
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 20 }}>{vehicle.Vehicle_ID}</h2>
              <StatusBadge status={vehicle.Current_Status} />
            </div>
            <div className="text-secondary" style={{ fontSize: 13, marginTop: 4 }}>
              {vehicle.Vehicle_Model} · {vehicle.Manufacturer}
            </div>
          </div>
          <button className="drawer-close" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="detail-grid">
          <Item label="Driver" value={vehicle.Driver_ID} />
          <Item label="Risk Level" value={<RiskBadge risk={vehicle.Risk_Level} />} />
          <Item label="Current Route" value={vehicle.Current_Route || "Not Assigned"} />
          <Item label="Current Location" value={vehicle.Current_Location} />
          <Item label="Battery ID" value={vehicle.Battery_ID} />
          <Item label="State of Charge" value={`${vehicle.Current_SOC}%`} />
          <Item label="State of Health" value={`${vehicle.Current_SOH}%`} />
          <Item label="Remaining Range" value={`${vehicle.Remaining_Range} km`} />
          <Item label="Last Charging" value={vehicle.Last_Charging} />
          <Item label="Last Service" value={vehicle.Last_Service} />
          <Item label="Warranty" value={vehicle.Warranty_ID} />
          <Item label="Purchase Date" value={vehicle.Purchase_Date} />
        </div>

        <div className="ai-box">
         <div className="ai-box-title">
             <Sparkles size={13} /> Vehicle Summary
         </div>

         <p style={{ margin: 0 }}>
             Vehicle <strong>{vehicle.Vehicle_ID}</strong> is currently{" "}
             <strong>{vehicle.Current_Status}</strong>.
         </p>

         <p style={{ marginTop: 10 }}>
            Battery Health: <strong>{vehicle.Current_SOH}%</strong>
         </p>

         <p style={{ marginTop: 10 }}>
            Remaining Range: <strong>{vehicle.Remaining_Range} km</strong>
         </p>

         <p style={{ marginTop: 10 }}>
            Risk Level: <strong>{vehicle.Risk_Level}</strong>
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
