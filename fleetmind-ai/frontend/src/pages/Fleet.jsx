import React, { useEffect, useState } from 'react';
import { Search, ChevronRight, Thermometer } from 'lucide-react';
import { api } from '../api';
import { StatusBadge, RiskBadge } from '../components/ui';
import VehicleDrawer from '../components/VehicleDrawer';

const FILTERS = ['All', 'Active', 'Charging', 'Maintenance', 'High Risk', 'Idle'];

export default function Fleet() {
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (status !== 'All') params.status = status;
    const t = setTimeout(() => {
      api.getVehicles(params).then(setVehicles);
    }, 150);
    return () => clearTimeout(t);
  }, [search, status]);

  return (
    <div className="fade-in">
      <div className="filter-bar">
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search by Vehicle ID, Driver or Battery ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`filter-chip${status === f ? ' active' : ''}`}
            onClick={() => setStatus(f)}
          >
            {f === 'All' ? 'All' : f === 'Active' ? 'Healthy' : f}
          </button>
        ))}
        <span className="text-muted" style={{ marginLeft: 'auto', fontSize: 12 }}>{vehicles.length} vehicles</span>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Vehicle ID</th>
              <th>Driver</th>
              <th>Battery Health</th>
              <th>Battery Temp</th>
              <th>Range</th>
              <th>Status</th>
              <th>Location</th>
              <th>Risk</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} onClick={() => setSelected(v)}>
                <td className="mono" style={{ fontWeight: 600 }}>{v.id}</td>
                <td>{v.driver}</td>
                <td className="mono">
                  <span style={{ color: v.batteryHealth < 70 ? 'var(--red)' : v.batteryHealth < 85 ? 'var(--amber)' : 'var(--green)' }}>
                    {v.batteryHealth}%
                  </span>
                </td>
                <td className="mono">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: v.batteryTemp > 40 ? 'var(--red)' : 'var(--text-primary)' }}>
                    <Thermometer size={12} /> {v.batteryTemp}°C
                  </span>
                </td>
                <td className="mono">{v.range} km</td>
                <td><StatusBadge status={v.status} /></td>
                <td className="text-secondary" style={{ fontSize: 12.5 }}>{v.location}</td>
                <td><RiskBadge risk={v.riskLevel} /></td>
                <td>
                  <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={(e) => { e.stopPropagation(); setSelected(v); }}>
                    <ChevronRight size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {vehicles.length === 0 && (
              <tr><td colSpan={9} className="text-muted" style={{ textAlign: 'center', padding: 30 }}>No vehicles match this search.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <VehicleDrawer vehicle={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
