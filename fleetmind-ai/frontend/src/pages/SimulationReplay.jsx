import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Timeline from "../components/timeline/Timeline";
import { SIMULATIONS } from "../data/simulationData";
import {
  Sun,
ThermometerSun,
TrafficCone,
Truck,
PlugZap,
BatteryWarning
} from "lucide-react";

export default function SimulationReplay() {
  const navigate = useNavigate();
  const { state } = useLocation();

  const scenario = state?.scenario || "heat-wave";
  const timeline = SIMULATIONS[scenario] || [];

  const [phase, setPhase] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pausedByAI, setPausedByAI] = useState(false);
  const [hasPaused, setHasPaused] = useState(false);

  const currentData = timeline[currentStep] || {};

  function resetSimulation() {
    setCurrentStep(0);
    setPlaying(false);
    setPausedByAI(false);
    setHasPaused(false);
    setPhase(0);
  }

  function resumeSimulation() {
    setPausedByAI(false);
    setPlaying(true);
  }

  useEffect(() => {
    if (phase >= 4) {
      setPlaying(true);
      return;
    }

    const timer = setTimeout(() => {
      setPhase((prev) => prev + 1);
    }, 2200);

    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (!playing) return;
    if (pausedByAI) return;
    if (currentStep >= timeline.length - 1) return;

    const timer = setTimeout(() => {
      setCurrentStep((prev) => prev + 1);
    }, 2500);

    return () => clearTimeout(timer);
  }, [playing, pausedByAI, currentStep, timeline]);

  useEffect(() => {
    if (currentStep === 5 && !hasPaused) {
        setPlaying(false);
        setPausedByAI(true);
        setHasPaused(true);
    }
  }, [currentStep, hasPaused]);

  return (
    <div className="fade-in">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 25,
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>FleetMind AI</h1>

          <p
            style={{
              marginTop: 8,
              opacity: 0.7,
            }}
          >
            {scenario.replaceAll("-", " ").toUpperCase()} Simulation
          </p>
        </div>

        <button className="btn" onClick={() => navigate("/simulator")}>
          
          Back
        </button>
      </div>

      {phase === 0 && (
        <div className="glass-card">
          <h2>Initializing Fleet...</h2>

          <p>Connecting to Fleet Database...</p>
          <p>Loading Vehicles...</p>
          <p>Loading Batteries...</p>
          <p>Preparing Simulation...</p>
        </div>
      )}

      {phase === 1 && (
        <div className="glass-card">
          <h2>Fleet Connected</h2>

          <p>✅ 257 Vehicles Connected</p>
          <p>✅ 250 Batteries Connected</p>
          <p>✅ 18 Charging Stations Connected</p>
          <p>✅ Weather Service Connected</p>
          <p>✅ Traffic Service Connected</p>
        </div>
      )}

      {phase === 2 && (
        <div className="glass-card">
          <h2>Building Digital Twin...</h2>

          <p>Vehicle Model Ready</p>
          <p>Battery Model Ready</p>
          <p>Charging Network Ready</p>
          <p>Weather Model Ready</p>
          <p>Driver Behaviour Model Ready</p>
        </div>
      )}

      {phase === 3 && (
        <div className="glass-card">
          <h2>Running AI Prediction...</h2>

          <p>Loading Neural Model...</p>
          <p>Generating Forecast...</p>
          <p>Building Timeline...</p>
          <p>Calculating Risk Score...</p>
        </div>
      )}

      {phase === 4 && (
        <>
          <Timeline
            currentStep={currentStep}
            setCurrentStep={setCurrentStep}
            totalSteps={timeline.length}
            timeline={timeline}
            playing={playing}
            setPlaying={setPlaying}
            resetSimulation={resetSimulation}
          />

          <div style={{ height: 25 }} />

          <div className="compare-grid">
            <div className="glass-card">
              <h3>Weather</h3>
              <h2>{currentData.weather}</h2>
            </div>

            <div className="glass-card">
              <h3>Fleet Health</h3>
              <h2>{currentData.fleetHealth}</h2>
            </div>

            <div className="glass-card">
              <h3>Battery Temp</h3>
              <h2>{currentData.batteryTemp}</h2>
            </div>

            <div className="glass-card">
              <h3>Charging Demand</h3>
              <h2>{currentData.chargingDemand}</h2>
            </div>

            <div className="glass-card">
              <h3>High Risk Vehicles</h3>
              <h2>{currentData.highRisk}</h2>
            </div>

            <div className="glass-card">
              <h3>Status</h3>
              <h2>{currentData.status}</h2>
            </div>
          </div>

          <div style={{ height: 25 }} />

          <div className="glass-card">
            <h3
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              
              AI Insight
            </h3>

            <p>{currentData.insight}</p>
          </div>
                    {currentStep === 5 && (
            <div
              className="glass-card"
              style={{
                marginTop: 25,
                border: "1px solid #ef4444",
                background: "rgba(239,68,68,.08)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                

                <h2
                  style={{
                    margin: 0,
                    color: "#ef4444",
                  }}
                >
                  {currentData.criticalTitle}
                </h2>
              </div>

              <p
                style={{
                  marginTop: 15,
                  lineHeight: 1.7,
                }}
              >
                {currentData.criticalMessage}
              </p>

              <div
                className="compare-grid"
                style={{
                  marginTop: 20,
                }}
              >
                <div className="glass-card">
                  <h4>Battery Temp</h4>
                  <h2>44°C</h2>
                </div>

                <div className="glass-card">
                  <h4>High Risk Vehicles</h4>
                  <h2>15</h2>
                </div>

                <div className="glass-card">
                  <h4>Charging Load</h4>
                  <h2>95%</h2>
                </div>

                <div className="glass-card">
                  <h4>Risk Level</h4>
                  <h2 style={{ color: "#ef4444" }}>Critical</h2>
                </div>
              </div>

              <div style={{ marginTop:20 }}>

              <h3>AI Recommendation</h3>

              <p>

              {currentData.recommendation}

              </p>

              </div>

              <button
                className="btn btn-primary"
                onClick={resumeSimulation}
              >
                Resume Simulation
              </button>
            </div>
          )}

          {currentStep === timeline.length - 1 && timeline.length > 0 && (
            <div
              className="glass-card"
              style={{
                marginTop: 30,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                

                <h2 style={{ margin: 0 }}>Executive Summary</h2>
              </div>

              <div
                className="compare-grid"
                style={{
                  marginTop: 25,
                }}
              >
                <div className="glass-card">
  <h4>Fleet Health</h4>
  <div className="summary-row">

  <div className="summary-item">
    <span className="summary-label">Initial:</span>
    <span className="summary-value">
      {timeline[0].fleetHealth}
    </span>
  </div>

  <div className="summary-item">
    <span className="summary-label">Final:</span>
    <span className="summary-value final">
      {currentData.fleetHealth}
    </span>
  </div>

</div>
  
</div>

                <div className="glass-card">
                  <h4>Battery Temp</h4>
                  <div className="summary-row">

  <div className="summary-item">
    <span className="summary-label">Initial:</span>
    <span className="summary-value">
      {timeline[0].batteryTemp}
    </span>
  </div>

  <div className="summary-item">
    <span className="summary-label">Final:</span>
    <span className="summary-value final">
      {currentData.batteryTemp}
    </span>
  </div>

</div>
                  
                </div>

                <div className="glass-card">
                  <h4>Charging Demand</h4>
                  <div className="summary-row">

  <div className="summary-item">
    <span className="summary-label">Initial:</span>
    <span className="summary-value">
      {timeline[0].chargingDemand}
    </span>
  </div>

  <div className="summary-item">
    <span className="summary-label">Final:</span>
    <span className="summary-value final">
      {currentData.chargingDemand}
    </span>
  </div>

</div>
                  
                </div>

                <div className="glass-card">
                  <h4>High Risk Vehicles</h4>
                  <div className="summary-row">

  <div className="summary-item">
    <span className="summary-label">Initial:</span>
    <span className="summary-value">
      {timeline[0].highRisk}
    </span>
  </div>

  <div className="summary-item">
    <span className="summary-label">Final:</span>
    <span className="summary-value final">
      {currentData.highRisk}
    </span>
  </div>

</div>
                  
                </div>
              </div>

              <div style={{ marginTop: 25 }}>
                <h3>AI Final Recommendation</h3>
                <ul style={{ marginTop: 15 }}>

                {currentData.finalRecommendation?.map((item,index)=>(

                <li key={index} style={{marginBottom:8}}>

                {item}

                </li>

                ))}

                </ul>
                
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 15,
                  marginTop: 25,
                  flexWrap: "wrap",
                }}
              >
                <button
                  className="btn btn-primary"
                  onClick={() => window.print()}
                >
                  
                  Export Report
                </button>

                <button className="btn" onClick={resetSimulation}>
                  Run Again
                </button>

                <button
                  className="btn"
                  onClick={() => navigate("/simulator")}
                >
                  Back
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}