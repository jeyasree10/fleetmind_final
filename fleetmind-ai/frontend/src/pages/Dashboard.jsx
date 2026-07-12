import React, { useEffect, useState } from "react";
import {
  Car,
  Activity,
  BatteryCharging,
  Wrench,
  AlertTriangle,
  HeartPulse,
  TrendingUp,
  TrendingDown,
  Sparkles,
  MapPin,
  AlertCircle,
  Info,
  CheckCircle2,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import { api } from "../api";
import { GlassCard, DOT_COLORS } from "../components/ui";

const KPI_META = [
  {
    key: "totalVehicles",
    label: "Total Vehicles",
    icon: Car,
    color: "var(--blue)",
    trend: "+4 This Week",
    up: true,
  },
  {
    key: "activeVehicles",
    label: "Active Vehicles",
    icon: Activity,
    color: "var(--green)",
    trend: "Running",
    up: true,
  },
  {
    key: "chargingVehicles",
    label: "Charging",
    icon: BatteryCharging,
    color: "var(--cyan)",
    trend: "Currently Charging",
    up: null,
  },
  {
    key: "maintenanceVehicles",
    label: "Maintenance",
    icon: Wrench,
    color: "var(--amber)",
    trend: "Needs Service",
    up: false,
  },
  {
    key: "highRiskVehicles",
    label: "High Risk",
    icon: AlertTriangle,
    color: "var(--red)",
    trend: "Attention Needed",
    up: false,
  },
  {
    key: "fleetHealthScore",
    label: "Fleet Health",
    icon: HeartPulse,
    color: "var(--purple)",
    trend: "Overall Health",
    up: true,
    suffix: "%",
  },
];

const ALERT_ICON = {
  critical: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const ALERT_COLOR = {
  critical: "var(--red)",
  warning: "var(--amber)",
  info: "var(--cyan)",
};

const ALERT_BG = {
  critical: "var(--red-dim)",
  warning: "var(--amber-dim)",
  info: "var(--cyan-dim)",
};

export default function Dashboard() {

  const [kpis, setKpis] = useState({});
  const [trend, setTrend] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [insights, setInsights] = useState([]);
  const [recs, setRecs] = useState([]);

  useEffect(() => {

    api.getKpis().then(setKpis);

    api.getFleetHealthTrend().then(setTrend);

    api.getVehicles().then(setVehicles);

    api.getAlerts().then(setAlerts);

    api.getInsights().then(setInsights);

    api.getRecommendations().then(setRecs);

  }, []);

  const mapCounts = vehicles.reduce((acc, v) => {

    const status = v.Current_Status || "Unknown";

    acc[status] = (acc[status] || 0) + 1;

    return acc;

  }, 
  {});
    return (

    <div className="fade-in">

      {/* ================= KPI CARDS ================= */}

      <div className="kpi-grid">

        {KPI_META.map((item) => {

          const Icon = item.icon;

          return (

            <div
              key={item.key}
              className="kpi-card"
            >

              <div
                className="kpi-icon"
                style={{
                  background: `${item.color}22`,
                  color: item.color
                }}
              >
                <Icon size={18} />
              </div>

              <div className="kpi-value">

                {kpis[item.key] ?? "--"}

                {item.suffix || ""}

              </div>

              <div className="kpi-label">

                {item.label}

              </div>

              <div className="kpi-trend">

                {item.up === true && <TrendingUp size={12} />}

                {item.up === false && <TrendingDown size={12} />}

                {item.trend}

              </div>

            </div>

          );

        })}

      </div>

      {/* ================= CHARTS ================= */}

      <div className="grid-2">

        <GlassCard
          title="Fleet Health Trend"
          icon={<Activity size={16} color="var(--cyan)" />}
        >

          <div
            className="text-secondary"
            style={{
              fontSize: 12,
              marginBottom: 12
            }}
          >

            Fleet Health Over Time

          </div>

          <div style={{ height: 260 }}>

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <AreaChart
                data={trend}
              >

                <defs>

                  <linearGradient
                    id="healthGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >

                    <stop
                      offset="0%"
                      stopColor="var(--cyan)"
                      stopOpacity={0.4}
                    />

                    <stop
                      offset="100%"
                      stopColor="var(--cyan)"
                      stopOpacity={0}
                    />

                  </linearGradient>

                </defs>

                <CartesianGrid
                  stroke="rgba(255,255,255,0.08)"
                  vertical={false}
                />

                <XAxis
                  dataKey="Date"
                  tick={{
                    fill: "#93a5c4",
                    fontSize: 10
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tick={{
                    fill: "#93a5c4",
                    fontSize: 10
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="Fleet_Health"
                  stroke="var(--cyan)"
                  fill="url(#healthGrad)"
                  strokeWidth={2.5}
                />

              </AreaChart>

            </ResponsiveContainer>

          </div>

        </GlassCard>

        {/* ================= LIVE FLEET MAP ================= */}

        <GlassCard
          title="Live Fleet Map"
          icon={<MapPin size={16} color="var(--cyan)" />}
        >

          <div className="fleet-map">

            {vehicles.map((vehicle, index) => {

              const color =
                DOT_COLORS[vehicle.Current_Status] ||
                DOT_COLORS.Active;

              return (

                <div

                  key={vehicle.Vehicle_ID}

                  className="map-dot"

                  title={`${vehicle.Vehicle_ID} (${vehicle.Current_Status})`}

                  style={{

                    top: `${8 + (index % 8) * 10}%`,

                    left: `${8 + ((index * 13) % 80)}%`,

                    background: color,

                    color

                  }}

                />

              );

            })}

          </div>

          <div className="map-legend">

            <LegendItem

              color="var(--green)"

              label={`Active (${mapCounts.Active || 0})`}

            />

            <LegendItem

              color="var(--cyan)"

              label={`Charging (${mapCounts.Charging || 0})`}

            />

            <LegendItem

              color="var(--amber)"

              label={`Maintenance (${mapCounts.Maintenance || 0})`}

            />

            <LegendItem

              color="var(--red)"

              label={`High Risk (${mapCounts["High Risk"] || 0})`}

            />

          </div>

        </GlassCard>

      </div>
            {/* ================= AI INSIGHTS ================= */}

      <GlassCard
        title="AI Insights"
        icon={<Sparkles size={16} color="var(--purple)" />}
      >

        <div className="grid-3">

          {insights.length === 0 ? (

            <div className="text-secondary">
              No AI insights available.
            </div>

          ) : (

            insights.map((item, index) => (

              <div
                key={item.id || index}
                className="ai-box"
              >

                <div
                  className="ai-box-title"
                  style={{
                    color: "var(--purple)"
                  }}
                >
                  {item.tag || "Insight"}
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    lineHeight: 1.6
                  }}
                >
                  {item.text}
                </p>

              </div>

            ))

          )}

        </div>

      </GlassCard>

      <div style={{ height: 20 }} />

      {/* ================= ALERTS + RECOMMENDATIONS ================= */}

      <div className="grid-2">

        <GlassCard
          title="Fleet Alerts"
          icon={<AlertTriangle size={16} color="var(--amber)" />}
        >

          {alerts.length === 0 ? (

            <div className="text-secondary">
              No Alerts
            </div>

          ) : (

            alerts.slice(0, 6).map((alert, index) => {

              const Icon =
                ALERT_ICON[alert.severity] ||
                AlertCircle;

              return (

                <div
                  key={alert.id || index}
                  className="alert-row"
                >

                  <div
                    className="alert-icon"
                    style={{
                      background:
                        ALERT_BG[alert.severity] ||
                        "var(--cyan-dim)",

                      color:
                        ALERT_COLOR[alert.severity] ||
                        "var(--cyan)"
                    }}
                  >

                    <Icon size={16} />

                  </div>

                  <div
                    style={{
                      flex: 1
                    }}
                  >

                    <div className="flex-between">

                      <span className="alert-title">

                        {alert.title}

                      </span>

                      <span className="alert-time">

                        {alert.time}

                      </span>

                    </div>

                    <div className="alert-detail">

                      {alert.detail}

                    </div>

                  </div>

                </div>

              );

            })

          )}

        </GlassCard>

        <GlassCard
          title="AI Recommendations"
          icon={<CheckCircle2 size={16} color="var(--green)" />}
        >

          {recs.length === 0 ? (

            <div className="text-secondary">
              No Recommendations
            </div>

          ) : (

            recs.map((rec, index) => (

              <div
                key={rec.id || index}
                className="alert-row"
              >

                <div
                  className="alert-icon"
                  style={{
                    background: "var(--green-dim)",
                    color: "var(--green)"
                  }}
                >

                  <Sparkles size={15} />

                </div>

                <div
                  className="alert-title"
                  style={{
                    fontWeight: 500
                  }}
                >

                  {rec.text}

                </div>

              </div>

            ))

          )}

        </GlassCard>

      </div>

    </div>

  );

}

/* ================= LEGEND ================= */

function LegendItem({ color, label }) {

  return (

    <div className="map-legend-item">

      <span
        className="legend-swatch"
        style={{
          background: color
        }}
      />

      {label}

    </div>

  );

}