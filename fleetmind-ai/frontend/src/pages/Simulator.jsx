import React, { useState } from 'react';
import { Sun, Waves, Bus, Truck, PlugZap, BatteryWarning, PlayCircle, Sparkles, ArrowRight } from 'lucide-react';
import { api } from '../api';
import { GlassCard } from '../components/ui';

const SCENARIOS = [
  { id: 'normal-day', label: 'Normal Day', icon: Sun, color: 'var(--green)' },
  { id: 'heat-wave', label: 'Heat Wave', icon: Waves, color: 'var(--red)' },
  { id: 'heavy-traffic', label: 'Heavy Traffic', icon: Bus, color: 'var(--amber)' },
  { id: 'peak-delivery', label: 'Peak Delivery Hours', icon: Truck, color: 'var(--blue)' },
  { id: 'charger-failure', label: 'Charger Failure', icon: PlugZap, color: 'var(--cyan)' },
  { id: 'battery-aging', label: 'Battery Aging', icon: BatteryWarning, color: 'var(--purple)' }
];

export default function Simulator() {
  const [selected, setSelected] = useState('heat-wave');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    setResult(null);
    try {
      const res = await api.runSimulation(selected);
      setResult(res);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fade-in">
      <GlassCard title="Select a Scenario" icon={<PlayCircle size={16} color="var(--cyan)" />}>
        <div className="scenario-grid">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              className={`scenario-card${selected === s.id ? ' selected' : ''}`}
              onClick={() => setSelected(s.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="kpi-icon" style={{ background: `${s.color}22`, color: s.color, marginBottom: 0, width: 32, height: 32 }}>
                  <s.icon size={16} />
                </div>
                <span style={{ fontWeight: 600, fontSize: 13.5 }}>{s.label}</span>
              </div>
            </button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={run} disabled={loading}>
          <PlayCircle size={15} /> {loading ? 'Running Simulation…' : 'Run Simulation'}
        </button>
      </GlassCard>

      <div style={{ height: 22 }} />

      {result && (
        <div className="fade-in">
          <h3 className="section-title">
            <ArrowRight size={16} color="var(--cyan)" /> {result.label} — Before vs After
          </h3>
          <div className="compare-grid">
            <div className="compare-col before">
              <h4 style={{ margin: '0 0 10px 0', fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-muted)' }}>Before</h4>
              {Object.entries(result.before).map(([k, v]) => (
                <div key={k} className="compare-row">
                  <span className="compare-label">{k}</span>
                  <span className="compare-value">{v}</span>
                </div>
              ))}
            </div>
            <div className="compare-col after">
              <h4 style={{ margin: '0 0 10px 0', fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--red)' }}>After</h4>
              {Object.entries(result.after).map(([k, v]) => (
                <div key={k} className="compare-row">
                  <span className="compare-label">{k}</span>
                  <span className="compare-value" style={{ color: 'var(--red)' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ height: 18 }} />

          <GlassCard title="AI Analysis & Recommendations" icon={<Sparkles size={16} color="var(--purple)" />}>
            <p style={{ margin: '0 0 12px 0', fontSize: 13.5, lineHeight: 1.6 }}>{result.aiAnalysis}</p>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {result.recommendations.map((r, i) => (
                <li key={i} style={{ fontSize: 13, marginBottom: 6, color: 'var(--text-secondary)' }}>{r}</li>
              ))}
            </ul>
          </GlassCard>
        </div>
      )}

      {!result && !loading && (
        <div className="text-muted" style={{ textAlign: 'center', padding: 40, fontSize: 13 }}>
          Select a scenario and run the simulation to see the projected impact on your fleet.
        </div>
      )}
    </div>
  );
}
