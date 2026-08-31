import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Fleet from './pages/Fleet';
import Batteries from './pages/Batteries';
import Charging from './pages/Charging';
import Copilot from './pages/Copilot';
import Simulator from './pages/Simulator';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import SimulationReplay from "./pages/SimulationReplay";
import Login from "./pages/login";
import { useAuth } from './context/AuthContext';

export default function App() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-col">
        <Header />
        <main className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/fleet" element={<Fleet />} />
            <Route path="/batteries" element={<Batteries />} />
            <Route path="/charging" element={<Charging />} />
            <Route path="/copilot" element={<Copilot />} />
            <Route path="/simulator" element={<Simulator />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/simulation" element={<SimulationReplay />}/>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
