import React, { useEffect, useState } from 'react';
import { Zap, Plug, Clock, Gauge, IndianRupee, Users, Sparkles } from 'lucide-react';
import { api } from '../api';
import { GlassCard, ProgressBar, Badge } from '../components/ui';

export default function Charging() {
  const [stations, setStations] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    api.getChargingStations().then(setStations);
    api.getChargingSessions().then(setSessions);
    api.getChargingQueue().then(setQueue);
  }, []);

  const recommendations = [
    'Station A overloaded — redirect incoming vehicles to Station C.',
    'Redirect EV211 to Station C for faster turnaround.',
    'Charge after 10 PM to reduce electricity cost by up to 18%.'
  ];

  return (
    <div className="fade-in">
      <div className="grid-2" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
        {stations.map((s) => {
          const occupancyPct = Math.round((s.occupiedChargers / s.totalChargers) * 100);
          return (
            <GlassCard key={s.Station_ID} title={`Station ${s.Station_ID}`} icon={<Zap size={16} color="var(--cyan)" />}
              actions={<Badge className="badge-green">Available</Badge>}
            >
              <div className="detail-grid" style={{ marginBottom: 14 }}>
                <StatItem icon={Plug} label="Available" value={s.Available_Chargers} />
                <StatItem icon={Plug} label="Occupied" value={s.Occupied_Chargers} />
                <StatItem icon={Users} label="Queue" value={queue.filter(q => q.Station_ID === s.Station_ID).length} /> 
                <StatItem icon={Clock} label="Avg Wait" value={s.Average_Waiting_Time} />
                <StatItem icon={Gauge} label="Speed" value={s.Charging_Speed} />
                
              </div>

              <div style={{ marginBottom: 4 }}>
                <div className="flex-between" style={{ marginBottom: 6 }}>
                  <span className="text-secondary" style={{ fontSize: 11.5 }}>Charger Occupancy</span>
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>{occupancyPct}%</span>
                </div>
                <ProgressBar value={occupancyPct} color={occupancyPct > 80 ? 'var(--red)' : undefined} />
              </div>

              <h4 style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-muted)', margin: '16px 0 8px 0' }}>
                Live Charging Sessions
              </h4>
              {sessions
                .filter(sess => sess.Station_ID === s.Station_ID)
                .map((sess, i) => (

                  <div key={i} style={{ marginBottom: 10 }}>

                    <div className="flex-between">

                      <span className="mono">

                        {sess.Vehicle_ID}

                      </span>

                      <span>

                        {sess.Charging_Type}

                      </span>

                    </div>

                    <ProgressBar value={80} />

                  </div>

              ))}
            </GlassCard>
          );
        })}
      </div>

      <div style={{ height: 22 }} />

      <GlassCard title="AI Recommendations" icon={<Sparkles size={16} color="var(--purple)" />}>
        <div className="grid-3">
          {recommendations.map((r, i) => (
            <div key={i} className="ai-box" style={{ marginTop: 0 }}>
              <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55 }}>{r}</p>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

function StatItem({ icon: Icon, label, value }) {
  return (
    <div className="detail-item">
      <span className="detail-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Icon size={11} /> {label}
      </span>
      <span className="detail-value" style={{ fontSize: 13 }}>{value}</span>
    </div>
  );
}
