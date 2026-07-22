import React, { useState } from 'react';
import { FileText, Download, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import { GlassCard } from '../components/ui';

const REPORT_TYPES = [
  { id: 'fleet-analysis', name: 'Fleet Analysis Report', description: 'Complete fleet KPIs, utilization, operational performance and AI insights.' },
  { id: 'battery-health', name: 'Battery Health Report', description: 'Battery degradation, SOH analysis and replacement forecast.' },
  { id: 'charging', name: 'Charging Report', description: 'Charging station utilization and charging efficiency.' },
  { id: 'maintenance', name: 'Maintenance Report', description: 'Maintenance history, schedules and AI recommendations.' },
  { id: 'alert-summary', name: 'Alert Summary Report', description: 'Critical alerts, warning trends and operational incidents.' }
];

export default function Reports() {
  const [generating, setGenerating] = useState(null);
  const [done, setDone] = useState({});
  const [selectedReport, setSelectedReport] = useState(null);

  async function generate(id) {
    setGenerating(id);
    try {
       setSelectedReport(id);   // <-- add this

      await api.generateReport(id);
      setDone((d) => ({ ...d, [id]: true }));
      setSelectedReport(id);
    } catch {
      // no-op — button returns to idle state
    } finally {
      setGenerating(null);
    }
  }

  return (
    <div className="fade-in">
      <div className="report-grid">
        {REPORT_TYPES.map((r) => (
          <GlassCard key={r.id} className="report-card" hoverable>
            <div className="report-icon"><FileText size={19} /></div>
            <div>
              <h3 style={{ margin: '0 0 6px 0', fontSize: 14.5, fontFamily: 'var(--font-display)' }}>{r.name}</h3>
              <p className="text-secondary" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>{r.description}</p>
            </div>
            <button
              className="btn btn-primary"
              style={{ marginTop: 'auto' }}
              onClick={() => generate(r.id)}
              disabled={generating === r.id}
            >
              {generating === r.id ? (
                <><Loader2 size={14} className="spin" /> Generating…</>
              ) : done[r.id] ? (
                <><CheckCircle2 size={14} /> Downloaded — Generate Again</>
              ) : (
                <><Download size={14} /> Generate Report</>
              )}
            </button>
          </GlassCard>
        ))}
      </div>

      <div style={{ height: 22 }} />

      <GlassCard title="Sample Fleet Summary" icon={<FileText size={16} color="var(--cyan)" />}>
        <div className="detail-grid">
          <Detail label="Date" value={new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} />
          <Detail label="Total Vehicles" value="248" />
          <Detail label="Running" value="186" />
          <Detail label="Charging" value="34" />
          <Detail label="Maintenance" value="12" />
          <Detail label="High Risk" value="9" />
          <Detail label="Fleet Health" value="87%" />
        </div>
        <p className="text-secondary" style={{ fontSize: 12.5, marginTop: 6 }}>
          Every generated report includes an AI summary, prioritized recommendations and the relevant data tables — delivered as a downloadable PDF.
        </p>
      </GlassCard>
      {/*<div style={{ marginTop: 30 }}>

{selectedReport==="fleet-analysis" && (
    <FleetAnalysisReport />
)}

{selectedReport==="battery-health" && (
    <BatteryHealthReport />
)}

{selectedReport==="charging" && (
    <ChargingReport />
)}

{selectedReport==="maintenance" && (
    <MaintenanceReport />
)}

{selectedReport==="alert-summary" && (
    <AlertSummaryReport />
)}

</div> */}

      <style>{`
        .spin { animation: spin 0.8s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
}
