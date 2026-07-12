import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Car, BatteryCharging, Zap, Bot, Gamepad2, FileText, Settings, Radio
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/fleet', label: 'Fleet', icon: Car },
  { to: '/batteries', label: 'Batteries', icon: BatteryCharging },
  { to: '/charging', label: 'Charging', icon: Zap },
  { to: '/copilot', label: 'AI Copilot', icon: Bot },
  { to: '/simulator', label: 'Decision Simulator', icon: Gamepad2 },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <Radio size={17} color="#05121f" strokeWidth={2.5} />
        </div>
        <div className="brand-text">
          <span className="brand-title">FleetMind AI</span>
          <span className="brand-sub">Fleet Ops</span>
        </div>
      </div>

      <nav className="nav-group">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <item.icon size={17} strokeWidth={2} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sys-status-mini">
          <span className="pulse-dot" />
          All systems operational
        </div>
      </div>
    </aside>
  );
}
