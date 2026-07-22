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
  X,
  Search as SearchIcon,
  Eye,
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
import { GlassCard, DOT_COLORS, STATUS_COLORS, ProgressBar } from "../components/ui";
import VehicleDrawer from "../components/VehicleDrawer";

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

function getVehicleCoords(vehicle, index) {
  const hubs = {
    "Mumbai Depot": { x: 15, y: 45 },
    "Thane Yard": { x: 40, y: 25 },
    "Navi Mumbai Depot": { x: 35, y: 65 },
    "Pune Hub": { x: 75, y: 75 },
    "Nashik Station": { x: 70, y: 20 }
  };
  
  const hub = hubs[vehicle.Current_Location] || hubs["Mumbai Depot"];
  
  if (vehicle.Current_Status === "On Route") {
    const destinationName = Object.keys(hubs)[(index) % 5];
    const dest = hubs[destinationName] || hubs["Pune Hub"];
    const ratio = 0.3 + (index % 5) * 0.1;
    return {
      x: hub.x + (dest.x - hub.x) * ratio,
      y: hub.y + (dest.y - hub.y) * ratio
    };
  }
  
  const angle = (index * 45) * (Math.PI / 180);
  const radius = 3.5 + (index % 3) * 2;
  return {
    x: hub.x + Math.cos(angle) * radius,
    y: hub.y + Math.sin(angle) * radius
  };
}

export default function Dashboard() {
  const [kpis, setKpis] = useState({});
  const [trend, setTrend] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [insights, setInsights] = useState([]);
  const [recs, setRecs] = useState([]);

  // UI state variables
  const [selectedKpi, setSelectedKpi] = useState(null);
  const [kpiSearch, setKpiSearch] = useState("");
  const [hoveredVehicle, setHoveredVehicle] = useState(null);
  const [selectedDrawerVehicle, setSelectedDrawerVehicle] = useState(null);
  const [activeTab, setActiveTab] = useState("insights"); // "insights" | "analytics"

  useEffect(() => {
    api.getKpis().then(setKpis);
    api.getFleetHealthTrend().then(setTrend);
    api.getVehicles().then(setVehicles);
    api.getInsights().then(setInsights);
    api.getRecommendations().then(setRecs);
    
    // Map CSV keys to resolve empty alerts list
    api.getAlerts().then(data => {
      const formatted = data.map(a => ({
        id: a.Alert_ID,
        vehicleId: a.Vehicle_ID,
        severity: a.Severity ? a.Severity.toLowerCase() : 'info',
        title: `${a.Vehicle_ID}: ${a.Alert_Type}`,
        time: a.Timestamp,
        detail: a.Description
      }));
      setAlerts(formatted);
    });
  }, []);

  const handleKpiClick = (key) => {
    setKpiSearch("");
    if (selectedKpi === key) {
      setSelectedKpi(null);
    } else {
      setSelectedKpi(key);
    }
  };

  const filteredKpiVehicles = () => {
    if (!selectedKpi) return [];
    let list = [];
    if (selectedKpi === "totalVehicles") {
      list = vehicles;
    } else if (selectedKpi === "activeVehicles") {
      list = vehicles.filter(v => v.Current_Status === "Active" || v.Current_Status === "On Route");
    } else if (selectedKpi === "chargingVehicles") {
      list = vehicles.filter(v => v.Current_Status === "Charging");
    } else if (selectedKpi === "maintenanceVehicles") {
      list = vehicles.filter(v => v.Current_Status === "In Maintenance");
    } else if (selectedKpi === "highRiskVehicles") {
      list = vehicles.filter(v => v.Risk_Level === "High" || Number(v.Current_SOH) < 85 || Number(v.Current_SOC) < 15 || Number(v.Remaining_Range) < 50);
    } else if (selectedKpi === "fleetHealthScore") {
      list = [...vehicles].sort((a, b) => Number(a.Current_SOH) - Number(b.Current_SOH));
    }
    
    if (kpiSearch) {
      const q = kpiSearch.toLowerCase().trim();
      list = list.filter(v => 
        v.Vehicle_ID.toLowerCase().includes(q) || 
        v.Driver_ID.toLowerCase().includes(q) || 
        v.Current_Location.toLowerCase().includes(q)
      );
    }
    return list;
  };

  const mapCounts = vehicles.reduce((acc, v) => {
    const status = v.Current_Status || "Unknown";
    acc[status] = (acc[status] || 0) + 1;
    const isHighRisk = v.Risk_Level === "High" || Number(v.Current_SOH) < 85 || Number(v.Current_SOC) < 15 || Number(v.Remaining_Range) < 50;
    if (isHighRisk) {
      acc["High Risk"] = (acc["High Risk"] || 0) + 1;
    }
    return acc;
  }, {});

  return (
    <div className="fade-in">

      {/* ================= KPI CARDS ================= */}
      <div className="kpi-grid">
        {KPI_META.map((item) => {
          const Icon = item.icon;
          const isActive = selectedKpi === item.key;
          const val = kpis[item.key] ?? "--";

          return (
            <div
              key={item.key}
              className={`kpi-card interactive ${isActive ? "active" : ""}`}
              onClick={() => handleKpiClick(item.key)}
              style={{
                "--kpi-glow": `${item.color}33`,
                "--kpi-border": item.color,
              }}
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
                {val}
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

      {/* ================= KPI FILTER DETAILS PANEL ================= */}
      {selectedKpi && (
        <GlassCard className="kpi-details-container" hoverable={false}>
          <div className="kpi-details-header">
            <div className="kpi-details-title-row">
              <h3 
                className="kpi-details-title" 
                style={{ color: KPI_META.find(k => k.key === selectedKpi)?.color || "var(--cyan)" }}
              >
                {KPI_META.find(k => k.key === selectedKpi)?.icon && 
                  React.createElement(KPI_META.find(k => k.key === selectedKpi).icon, { size: 18, style: { marginRight: 8 } })}
                {KPI_META.find(k => k.key === selectedKpi)?.label} Vehicles
              </h3>
              <span className="badge badge-muted" style={{ fontSize: 11 }}>
                {filteredKpiVehicles().length} Results
              </span>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <div className="kpi-details-search">
                <SearchIcon size={14} className="text-secondary" />
                <input
                  placeholder="Filter by ID, driver or location..."
                  value={kpiSearch}
                  onChange={(e) => setKpiSearch(e.target.value)}
                />
              </div>
              <button 
                className="kpi-details-close" 
                onClick={() => setSelectedKpi(null)} 
                title="Close Panel"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          
          <div className="table-wrap" style={{ maxHeight: 280, overflowY: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vehicle ID</th>
                  <th>Driver</th>
                  <th>Battery Health (SOH)</th>
                  <th>State of Charge (SOC)</th>
                  <th>Range</th>
                  <th>Location</th>
                  <th>Risk Level</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredKpiVehicles().map((v) => (
                  <tr key={v.Vehicle_ID} onClick={() => setSelectedDrawerVehicle(v)}>
                    <td className="mono" style={{ fontWeight: 600 }}>{v.Vehicle_ID}</td>
                    <td>{v.Driver_ID}</td>
                    <td className="mono">
                      <span
                        style={{
                          color:
                            Number(v.Current_SOH) < 70
                               ? "var(--red)"
                               : Number(v.Current_SOH) < 85
                               ? "var(--amber)"
                               : "var(--green)"
                        }}
                      >
                        {v.Current_SOH}%
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className="mono" style={{ width: 35 }}>{v.Current_SOC}%</span>
                        <div style={{ flex: 1, minWidth: 60 }}>
                          <ProgressBar 
                            value={Number(v.Current_SOC)} 
                            color={Number(v.Current_SOC) < 20 ? "var(--red)" : Number(v.Current_SOC) < 50 ? "var(--amber)" : "var(--cyan)"}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="mono">{v.Remaining_Range} km</td>
                    <td className="text-secondary" style={{ fontSize: 12.5 }}>{v.Current_Location}</td>
                    <td>
                      <span className={`badge ${v.Risk_Level === "High" ? "badge-red" : v.Risk_Level === "Medium" ? "badge-amber" : "badge-green"}`}>
                        {v.Risk_Level}
                      </span>
                    </td>
                    <td>
                      <button 
                        className="icon-btn" 
                        style={{ width: 28, height: 28 }} 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDrawerVehicle(v);
                        }}
                      >
                        <Eye size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredKpiVehicles().length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-muted" style={{ textAlign: "center", padding: 24 }}>
                      No vehicles found matching criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* ================= LIVE FLEET MAP ================= */}
      <GlassCard
        title="Live Fleet Map"
        icon={<MapPin size={16} color="var(--cyan)" />}
        hoverable={false}
        style={{ marginBottom: 22 }}
      >
        <div className="fleet-map" style={{ height: 350 }}>
          {/* Futuristic SVG highway overlay background */}
          <svg className="map-grid-bg">
            {/* Highway lines */}
            <line x1="15%" y1="45%" x2="40%" y2="25%" className="map-road-line highway" />
            <line x1="40%" y1="25%" x2="70%" y2="20%" className="map-road-line highway" />
            <line x1="15%" y1="45%" x2="35%" y2="65%" className="map-road-line highway" />
            <line x1="35%" y1="65%" x2="75%" y2="75%" className="map-road-line highway" />
            <line x1="40%" y1="25%" x2="75%" y2="75%" className="map-road-line highway" />
            <line x1="70%" y1="20%" x2="75%" y2="75%" className="map-road-line highway" />

            {/* Hub depots visual elements */}
            <circle cx="15%" cy="45%" r="14" className="map-hub-circle" />
            <circle cx="40%" cy="25%" r="14" className="map-hub-circle" />
            <circle cx="35%" cy="65%" r="14" className="map-hub-circle" />
            <circle cx="75%" cy="75%" r="16" className="map-hub-circle" />
            <circle cx="70%" cy="20%" r="14" className="map-hub-circle" />

            {/* Hub labels */}
            <text x="15%" y="54%" textAnchor="middle" className="map-hub-label">MUMBAI</text>
            <text x="40%" y="16%" textAnchor="middle" className="map-hub-label">THANE YARD</text>
            <text x="35%" y="74%" textAnchor="middle" className="map-hub-label">NAVI MUMBAI</text>
            <text x="75%" y="85%" textAnchor="middle" className="map-hub-label">PUNE HUB</text>
            <text x="70%" y="11%" textAnchor="middle" className="map-hub-label">NASHIK</text>
          </svg>

          {vehicles.map((vehicle, index) => {
            const coords = getVehicleCoords(vehicle, index);
            const isHighRisk = vehicle.Risk_Level === "High" || Number(vehicle.Current_SOH) < 85 || Number(vehicle.Current_SOC) < 15 || Number(vehicle.Remaining_Range) < 50;
            
            const color = isHighRisk 
              ? "var(--red)" 
              : (DOT_COLORS[vehicle.Current_Status] || "var(--green)");

            const pulseClass = isHighRisk 
              ? "pulse" 
              : (vehicle.Current_Status === "Charging" ? "pulse" : "");

            return (
              <div
                key={vehicle.Vehicle_ID}
                className={`map-dot-pulse ${pulseClass}`}
                onMouseEnter={() => setHoveredVehicle({ ...vehicle, left: `${coords.x}%`, top: `${coords.y}%` })}
                onMouseLeave={() => setHoveredVehicle(null)}
                onClick={() => setSelectedDrawerVehicle(vehicle)}
                style={{
                  top: `${coords.y}%`,
                  left: `${coords.x}%`,
                  background: color,
                  color: color,
                }}
              />
            );
          })}

          {/* Map Hover Tooltip */}
          {hoveredVehicle && (
            <div
              className="map-tooltip"
              style={{
                top: hoveredVehicle.top,
                left: hoveredVehicle.left,
              }}
            >
              <div className="map-tooltip-title">
                <span>{hoveredVehicle.Vehicle_ID}</span>
                <span 
                  className={`badge ${STATUS_COLORS[hoveredVehicle.Current_Status] || 'badge-muted'}`} 
                  style={{fontSize: 9, padding: '2px 6px'}}
                >
                  {hoveredVehicle.Current_Status}
                </span>
              </div>
              <div className="map-tooltip-row">
                <span>Battery Health:</span>
                <span className="map-tooltip-val">{hoveredVehicle.Current_SOH}%</span>
              </div>
              <div className="map-tooltip-row">
                <span>State of Charge:</span>
                <span className="map-tooltip-val">{hoveredVehicle.Current_SOC}%</span>
              </div>
              <div className="map-tooltip-row">
                <span>Range:</span>
                <span className="map-tooltip-val">{hoveredVehicle.Remaining_Range} km</span>
              </div>
              <div className="map-tooltip-row">
                <span>Location:</span>
                <span className="map-tooltip-val">{hoveredVehicle.Current_Location}</span>
              </div>
            </div>
          )}
        </div>

        <div className="map-legend">
          <LegendItem
            color="var(--green)"
            label={`Active/Route (${(mapCounts.Active || 0) + (mapCounts["On Route"] || 0)})`}
          />
          <LegendItem
            color="var(--cyan)"
            label={`Charging (${mapCounts.Charging || 0})`}
          />
          <LegendItem
            color="var(--amber)"
            label={`Maintenance (${mapCounts["In Maintenance"] || 0})`}
          />
          <LegendItem
            color="var(--red)"
            label={`High Risk (${mapCounts["High Risk"] || 0})`}
          />
        </div>
      </GlassCard>

      {/* ================= TABBED INSIGHTS & ANALYTICS ================= */}
      <div className="dashboard-tabs-container">
        <div className="tab-navbar">
          <button 
            className={`tab-btn ${activeTab === "insights" ? "active" : ""}`}
            onClick={() => setActiveTab("insights")}
          >
            AI Insights & Alerts
          </button>
          <button 
            className={`tab-btn ${activeTab === "analytics" ? "active" : ""}`}
            onClick={() => setActiveTab("analytics")}
          >
            Fleet Analytics & Trends
          </button>
        </div>

        <div className="tab-content">
          {activeTab === "insights" && (
            <div className="tab-pane">
              {/* AI Insights (Top section) */}
              <GlassCard
                title="AI Insights"
                icon={<Sparkles size={16} color="var(--purple)" />}
                style={{ marginBottom: 20 }}
              >
                <div className="grid-3">
                  {insights.length === 0 ? (
                    <div className="text-secondary">No AI insights available.</div>
                  ) : (
                    insights.map((item, index) => (
                      <div key={item.id || index} className="ai-box">
                        <div className="ai-box-title" style={{ color: "var(--purple)" }}>
                          {item.tag || "Insight"}
                        </div>
                        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
                          {item.text}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </GlassCard>

              {/* Alerts + Recommendations Row */}
              <div className="grid-2">
                <GlassCard
                  title="Fleet Alerts"
                  icon={<AlertTriangle size={16} color="var(--amber)" />}
                >
                  {alerts.length === 0 ? (
                    <div className="text-secondary">No Alerts</div>
                  ) : (
                    alerts.slice(0, 6).map((alert, index) => {
                      const Icon = ALERT_ICON[alert.severity] || AlertCircle;
                      return (
                        <div key={alert.id || index} className="alert-row">
                          <div
                            className="alert-icon"
                            style={{
                              background: ALERT_BG[alert.severity] || "var(--cyan-dim)",
                              color: ALERT_COLOR[alert.severity] || "var(--cyan)"
                            }}
                          >
                            <Icon size={16} />
                          </div>

                          <div style={{ flex: 1 }}>
                            <div className="flex-between">
                              <span className="alert-title">{alert.title}</span>
                              <span className="alert-time">{alert.time}</span>
                            </div>
                            <div className="alert-detail">{alert.detail}</div>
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
                    <div className="text-secondary">No Recommendations</div>
                  ) : (
                    recs.slice(0, 6).map((rec, index) => (
                      <div key={rec.id || index} className="alert-row">
                        <div
                          className="alert-icon"
                          style={{
                            background: "var(--green-dim)",
                            color: "var(--green)"
                          }}
                        >
                          <Sparkles size={15} />
                        </div>
                        <div className="alert-title" style={{ fontWeight: 500 }}>
                          {rec.text}
                        </div>
                      </div>
                    ))
                  )}
                </GlassCard>
              </div>
            </div>
          )}

          {activeTab === "analytics" && (
            <div className="tab-pane">
              <GlassCard
                title="Fleet Health Trend"
                icon={<Activity size={16} color="var(--cyan)" />}
              >
                <div className="text-secondary" style={{ fontSize: 12, marginBottom: 12 }}>
                  Fleet Health Over Time
                </div>

                <div style={{ height: 320 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend}>
                      <defs>
                        <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--cyan)" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                      <XAxis
                        dataKey="Date"
                        tick={{ fill: "#93a5c4", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#93a5c4", fontSize: 10 }}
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
            </div>
          )}
        </div>
      </div>

      {/* Vehicle details side-drawer */}
      <VehicleDrawer 
        vehicle={selectedDrawerVehicle} 
        onClose={() => setSelectedDrawerVehicle(null)} 
      />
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