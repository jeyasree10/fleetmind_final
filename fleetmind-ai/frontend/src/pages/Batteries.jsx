import React, { useEffect, useState } from 'react';
import { Search, BatteryFull, ChevronRight } from 'lucide-react';
import { api } from '../api';
import { RiskBadge, ProgressBar } from '../components/ui';
import BatteryDrawer from '../components/BatteryDrawer';

const FILTERS = ['All', 'Healthy', 'Medium Risk', 'High Risk'];

export default function Batteries() {
  const [batteries, setBatteries] = useState([]);
  const [search, setSearch] = useState('');
  const [risk, setRisk] = useState('All');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (risk !== 'All') params.risk = risk;
    const t = setTimeout(() => api.getBatteries(params).then(setBatteries), 150);
    return () => clearTimeout(t);
  }, [search, risk]);

  const healthColor = (h) => {
    h = Number(h);
    return h < 65
      ? "var(--red)"
      : h < 82
      ? "var(--amber)"
      : "var(--green)";
  };

  return (
    <div className="fade-in">
      <div className="filter-bar">
        <div className="search-box">
          <Search size={15} />
          <input placeholder="Search by Battery ID or Vehicle ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {FILTERS.map((f) => (
          <button key={f} className={`filter-chip${risk === f ? ' active' : ''}`} onClick={() => setRisk(f)}>{f}</button>
        ))}
        <span className="text-muted" style={{ marginLeft: 'auto', fontSize: 12 }}>{batteries.length} batteries</span>
      </div>

      <div className="grid-3">
        {batteries.map((b) => (
          <div key={b.Battery_ID} className="glass-card hoverable" onClick={() => setSelected(b)} style={{ cursor: 'pointer' }}>
            <div className="flex-between">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div className="kpi-icon" style={{ background: 'var(--blue-dim)', color: 'var(--blue)', width: 32, height: 32, marginBottom: 0 }}>
                  <BatteryFull size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: 14 }}>{b.Battery_ID}</div>
                  <div className="text-muted" style={{ fontSize: 11 }}>{b.Vehicle_ID} · {b.Chemistry}</div>
                </div>
              </div>
              <RiskBadge risk={b.Risk_Level} />
            </div>

            <div style={{ marginTop: 16 }}>
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span className="text-secondary" style={{ fontSize: 11.5 }}>Battery Health</span>
                <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: healthColor(Number(b.Battery_Health)) }}>{b.Battery_Health}%</span>
              </div>
              <ProgressBar value={Number(b.Battery_Health)} color={healthColor(Number(b.Battery_Health))} />
            </div>

            <div className="detail-grid" style={{ marginTop: 14, marginBottom: 6 }}>
              <div className="detail-item">
                <span className="detail-label">SoC</span>
                <span className="detail-value" style={{ fontSize: 12.5 }}>{b.State_of_Charge}%</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Temp</span>
                <span className="detail-value" style={{ fontSize: 12.5 }}>{b.Current_Temperature}°C</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Cycles</span>
                <span className="detail-value" style={{ fontSize: 12.5 }}>{b.Charge_Cycles}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Stress Index</span>
                <span className="detail-value" style={{ fontSize: 12.5 }}>{b.Battery_Stress_Index}</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, color: 'var(--cyan)', fontSize: 12, fontWeight: 600, marginTop: 8 }}>
              Open Battery Passport <ChevronRight size={14} />
            </div>
          </div>
        ))}
        {batteries.length === 0 && (
          <div className="text-muted" style={{ padding: 30, textAlign: 'center', gridColumn: '1 / -1' }}>No batteries match this search.</div>
        )}
      </div>

      <BatteryDrawer battery={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
