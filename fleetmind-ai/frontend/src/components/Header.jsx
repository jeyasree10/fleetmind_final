import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, LogOut, CloudSun, ChevronDown } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const TITLES = {
  '/': ['Dashboard', 'Fleet overview & live status'],
  '/fleet': ['Fleet', 'Vehicle registry & telemetry'],
  '/batteries': ['Batteries', 'Battery passports & health'],
  '/charging': ['Charging', 'Station utilization & sessions'],
  '/copilot': ['AI Copilot', 'Ask anything about your fleet'],
  '/simulator': ['Operational Decision Simulator', 'Model scenarios before they happen'],
  '/reports': ['Reports', 'Generate downloadable fleet reports'],
  '/settings': ['Settings', 'Profile & system preferences']
};
function getInitials(name) {
  if (!name) return "??";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
export default function Header() {
  const location = useLocation();
  const { manager, logout } = useAuth();
  const [now, setNow] = useState(new Date());
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000 * 30);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    api.getWeather().then(setWeather).catch(() => {});
  }, []);

  const [title, crumb] = TITLES[location.pathname] || ['FleetMind AI', ''];

  const dateStr = now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const name = manager?.name || "Unknown Manager";
  const role = manager?.role || "Fleet Manager";

  return (
    <header className="topheader">
      <div className="header-left">
        <span className="page-title">{title}</span>
        <span className="page-crumb">{crumb}</span>
      </div>

      <div className="header-right">
        <div className="pill">
          <span className="mono">{dateStr} · {timeStr}</span>
        </div>

        {weather && (
          <div className="pill">
            <CloudSun size={14} color="var(--cyan)" />
            <span>{weather.condition}, {weather.temp}°C</span>
          </div>
        )}

        <button className="icon-btn" aria-label="Notifications">
          <Bell size={17} />
          <span className="notif-dot" />
        </button>

        <div className="profile-chip">
          <div className="avatar">
    {getInitials(name)}
</div>

<div>
    <div className="profile-name">
        {name}
    </div>

    <div className="profile-role">
        {role}
    </div>
</div>
          <ChevronDown size={14} color="var(--text-muted)" />
        </div>

       <button
    className="icon-btn"
    aria-label="Logout"
    title="Logout"
    onClick={logout}
>
    <LogOut size={16}/>
</button> 
      </div>
    </header>
  );
}
