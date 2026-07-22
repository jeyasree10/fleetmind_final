import React, { useEffect, useState } from "react";
import {
  FileText,
  Download,
  Sparkles,
  Car,
  Activity,
  BatteryCharging,
  Wrench,
  AlertTriangle,
  HeartPulse,
} from "lucide-react";

import { GlassCard } from "../ui";
import { api } from "../../api";

import FleetKPICards from "./FleetKPICards";
import VehicleStatusPie from "./VehicleStatusPie";
import FleetHealthChart from "./FleetHealthChart";
import VehicleUtilizationChart from "./VehicleUtilizationChart";

import { calculateFleetAnalytics } from "../../analytics/fleetAnalytics";
import { generateFleetInsights } from "../../analytics/aiFleetInsights";
import { generateRecommendations } from "../../analytics/fleetRecommendations";

export default function FleetAnalysisReport() {
  const [loading, setLoading] = useState(true);

  const [vehicles, setVehicles] = useState([]);
  const [fleetTrend, setFleetTrend] = useState([]);
  const [kpis, setKpis] = useState({});

  const [analytics, setAnalytics] = useState(null);
  const [insights, setInsights] = useState([]);
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    async function load() {
      try {
        const [
          vehicleData,
          trendData,
          kpiData,
        ] = await Promise.all([
          api.getVehicles(),
          api.getFleetHealthTrend(),
          api.getKpis(),
        ]);

        setVehicles(vehicleData);
        setFleetTrend(trendData);
        setKpis(kpiData);

        const result = calculateFleetAnalytics(
          vehicleData,
          vehicleData,
          vehicleData,
          trendData
        );

        setAnalytics(result);

        setInsights(generateFleetInsights(result));

        setRecommendations(
          generateRecommendations(result)
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          padding: 80,
        }}
      >
        Loading Fleet Analysis...
      </div>
    );

  return (
    <div className="fade-in">

      {/* HEADER */}

      <GlassCard>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >

          <div>

            <div
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
              }}
            >

              <FileText
                size={28}
                color="var(--cyan)"
              />

              <div>

                <h2
                  style={{
                    margin: 0,
                    fontSize: 26,
                  }}
                >
                  Fleet Analysis Report
                </h2>

                <p
                  className="text-secondary"
                  style={{
                    marginTop: 5,
                  }}
                >
                  Comprehensive operational analysis
                  of the entire EV fleet.
                </p>

              </div>

            </div>

          </div>

          <button
            className="btn btn-primary"
            onClick={() => {
    alert("PDF Generator will be connected next.");
  }}
>
          
            <Download size={16} />
            Export PDF
          </button>

        </div>
        
         

      </GlassCard>

      <div style={{ height: 20 }} />

      {/* EXECUTIVE SUMMARY */}

      <GlassCard
        title="Executive Summary"
        icon={<Sparkles size={16} color="var(--purple)" />}
      >

        <p
          style={{
            lineHeight: 1.8,
            fontSize: 14,
          }}
        >
          The fleet currently consists of
          <b> {kpis.totalVehicles}</b> electric
          vehicles with an overall fleet
          health score of
          <b> {kpis.fleetHealthScore}%</b>.
          The operational utilization remains
          healthy while AI has identified
          maintenance priorities and battery
          optimization opportunities.
        </p>

      </GlassCard>

      <div style={{ height: 20 }} />

      {/* KPI CARDS */}

      <FleetKPICards
        analytics={{
          latestFleet: {
            Fleet_Health:
              kpis.fleetHealthScore,
          },

          totalVehicles:
            kpis.totalVehicles,

          activeVehicles:
            kpis.activeVehicles,

          chargingVehicles:
            kpis.chargingVehicles,

          maintenanceVehicles:
            kpis.maintenanceVehicles,

          onRouteVehicles:
            analytics?.onRouteVehicles || 0,

          averageUtilization:
            analytics?.averageUtilization || 0,
        }}
      />

      <div style={{ height: 24 }} />
      {/* ================= CHARTS ================= */}

<div
    style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 20,
        marginBottom: 24
    }}
>

    <GlassCard
        title="Fleet Health Trend"
        icon={<Activity size={16} color="var(--cyan)" />}
    >

        <FleetHealthChart
            history={fleetTrend}
        />

    </GlassCard>

    <GlassCard
        title="Vehicle Status"
        icon={<Car size={16} color="var(--green)" />}
    >

        <VehicleStatusPie
            analytics={analytics}
        />

    </GlassCard>

</div>

<GlassCard
    title="Vehicle Utilization Analysis"
    icon={<Activity size={16} color="var(--blue)" />}
>

    <VehicleUtilizationChart
        vehicles={analytics?.topVehicles || []}
    />

</GlassCard>

<div style={{ height: 24 }} />
<GlassCard
title="Fleet Statistics"
icon={<HeartPulse size={16} color="var(--purple)" />}
>

<div className="detail-grid">

<Detail
label="Average SOC"
value={`${analytics?.averageSOC ?? "--"}%`}
/>

<Detail
label="Average SOH"
value={`${analytics?.averageSOH ?? "--"}%`}
/>

<Detail
label="Fleet Distance"
value={`${analytics?.totalDistance} km`}
/>

<Detail
label="Average Distance"
value={`${analytics?.averageDistance} km`}
/>

<Detail
label="High Risk"
value={analytics?.highRiskVehicles}
/>

<Detail
label="Medium Risk"
value={analytics?.mediumRiskVehicles}
/>

<Detail
label="Low Risk"
value={analytics?.lowRiskVehicles}
/>

<Detail
label="Utilization"
value={`${analytics?.averageUtilization}%`}
/>

</div>

</GlassCard>

<div style={{height:24}} />
<GlassCard
title="AI Fleet Insights"
icon={<Sparkles size={16} color="var(--purple)" />}
>

<div
style={{
display:"grid",
gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",
gap:16
}}
>

{
insights.map((item,index)=>(

<div
key={index}
className="ai-box"
>

<h4
style={{
marginBottom:10,
color:"var(--purple)"
}}
>

Insight {index+1}

</h4>

<p
style={{
lineHeight:1.7,
margin:0
}}
>

{item}

</p>

</div>

))
}

</div>

</GlassCard>

<div style={{height:24}} />
<GlassCard
title="AI Recommendations"
icon={<Sparkles size={16} color="var(--green)" />}
>

<div
style={{
display:"grid",
gap:15
}}
>

{
recommendations.map((item,index)=>(

<div
key={index}
className="alert-row"
>

<div
className="alert-icon"
style={{
background:"var(--green-dim)",
color:"var(--green)"
}}
>

<Sparkles size={15}/>

</div>

<div
style={{
fontSize:14
}}
>

{item}

</div>

</div>

))
}

</div>

</GlassCard>
</div>

);

}



function Detail({label,value}){

return(

<div className="detail-item">

<span className="detail-label">

{label}

</span>

<span className="detail-value">

{value}

</span>

</div>

);

}