import React, { useState } from 'react';
import { Sun,ThermometerSun,TrafficCone, Truck, PlugZap, BatteryWarning, PlayCircle, Sparkles, ArrowRight } from 'lucide-react';
import { api } from '../api';
import { GlassCard } from '../components/ui';
import { SIMULATIONS } from "../data/simulationData";
import Timeline from "../components/timeline/Timeline.jsx";
import "../components/timeline/timeline.css";
import { useNavigate } from "react-router-dom";

const SCENARIOS = [

{
id:"normal-day",
label:"Normal Day",
description:"Normal fleet operation with balanced battery usage.",
icon:Sun,
color:"#22c55e"
},

{
id:"heat-wave",
label:"Heat Wave",
description:"Battery temperature rises and driving range decreases.",
icon:ThermometerSun,
color:"#ef4444"
},

{
id:"heavy-traffic",
label:"Heavy Traffic",
description:"Energy consumption increases because of traffic congestion.",
icon:TrafficCone,
color:"#f59e0b"
},

{
id:"peak-delivery",
label:"Peak Delivery Hours",
description:"Fleet demand and charging requirements increase.",
icon:Truck,
color:"#3b82f6"
},

{
id:"charger-failure",
label:"Charger Failure",
description:"Charging station outage causing longer queues.",
icon:PlugZap,
color:"#06b6d4"
},

{
id:"battery-aging",
label:"Battery Aging",
description:"Battery degradation increases maintenance risk.",
icon:BatteryWarning,
color:"#a855f7"
}

];


export default function Simulator() {
  const [selected, setSelected] = useState("heat-wave");
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const [playing, setPlaying] = useState(false);

  const currentData = SIMULATIONS[selected]?.[currentStep]??{};
  

  function resetSimulation() {
      setCurrentStep(0);
      setPlaying(false);
  }
  function run() {

    navigate("/simulation", {

        state: {

            scenario: selected

        }

    });

  }

  return (
    <div className="fade-in">
      <GlassCard title="AI Decision Simulator" icon={<PlayCircle size={16} color="var(--cyan)" />}>
        <div className="scenario-grid">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              className={`scenario-card${selected === s.id ? ' selected' : ''}`}
              onClick={() => {
                setSelected(s.id);
                setCurrentStep(0);
              }}
            >
              <div
    className="scenario-icon"
    style={{
        background: `${s.color}20`,
        color: s.color
    }}
>

    <s.icon size={32} strokeWidth={2.3}/>

</div>

<div className="scenario-content">

    <div className="scenario-title">

        {s.label}

    </div>

    <div className="scenario-desc">

        {s.description}

    </div>

</div>
            </button>
          ))}
        </div>
        <button className="btn btn-primary run-btn" onClick={run} disabled={loading}>
          <PlayCircle size={15} /> {loading ? 'Running Simulation…' : 'Run Simulation'}
        </button>
      </GlassCard>

      <div style={{ height: 22 }} />

      {result && (
        <div className="fade-in">
          <Timeline
            currentStep={currentStep}
            setCurrentStep={setCurrentStep}
            totalSteps={SIMULATIONS[selected].length}
            timeline={SIMULATIONS[selected]}
            playing={playing}
            setPlaying={setPlaying}
            resetSimulation={resetSimulation}
          />
          
          <div className="compare-grid">

          <GlassCard title="Weather">

          <h2>{currentData?.weather}</h2>

          </GlassCard>

          <GlassCard title="Fleet Health">

          <h2>{currentData?.fleetHealth}</h2>

          </GlassCard>

          <GlassCard title="Battery Temp">

          <h2>{currentData?.batteryTemp}</h2>

          </GlassCard>

          <GlassCard title="Charging Demand">

          <h2>{currentData?.chargingDemand}</h2>

          </GlassCard>

          </div>
          <GlassCard
               title="AI Insight"
               icon={<Sparkles size={16} color="var(--purple)" />}
          >
               <p>{currentData?.insight}</p>
               </GlassCard>

               <div style={{ height: 18 }} />
               {currentStep === 5 && (
                <>
                    <div style={{ height: 18 }} />

                    <GlassCard title="⚠ Critical Event">
                      <p>
                       Battery temperature exceeded the safe operating threshold.
                      </p>
                    </GlassCard>
                </>
               )}
          <h3 className="section-title">
            <ArrowRight size={16} color="var(--cyan)" /> {result.label} — Before vs After
          </h3>
          <div className="compare-grid">
            <div className="compare-col before">
              <h4 style={{ margin: '0 0 10px 0', fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--text-muted)' }}>Before</h4>
              {Object.entries(result?.before || {}).map(([k, v]) => (
                <div key={k} className="compare-row">
                  <span className="compare-label">{k}</span>
                  <span className="compare-value">{v}</span>
                </div>
              ))}
            </div>
            <div className="compare-col after">
              <h4 style={{ margin: '0 0 10px 0', fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.5, color: 'var(--red)' }}>After</h4>
              {Object.entries(result?.after || {}).map(([k, v]) => (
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
          <p
style={{
marginTop:-8,
marginBottom:25,
color:"#9fb2cb",
fontSize:14
}}
>

Predict the impact of real-world scenarios on your EV fleet using AI simulation.

</p>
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
