const BASE = '/api';

async function j(res) {
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export const api = {
  getKpis: () => fetch(`${BASE}/kpis`).then(j),
  getWeather: () => fetch(`${BASE}/weather`).then(j),
  getFleetHealthTrend: () => fetch(`${BASE}/fleet-health-trend`).then(j),
  getInsights: () => fetch(`${BASE}/ai-insights`).then(j),
  getRecommendations: () => fetch(`${BASE}/recommendations`).then(j),
  getAlerts: (severity) => fetch(`${BASE}/alerts${severity ? `?severity=${severity}` : ''}`).then(j),

  getVehicles: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return fetch(`${BASE}/vehicles${qs ? `?${qs}` : ''}`).then(j);
  },
  getVehicle: (id) => fetch(`${BASE}/vehicles/${id}`).then(j),

  getBatteries: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return fetch(`${BASE}/batteries${qs ? `?${qs}` : ''}`).then(j);
  },
  getBattery: (id) => fetch(`${BASE}/batteries/${id}`).then(j),

  getChargingStations: () => fetch(`${BASE}/charging-stations`).then(j),
  getChargingSessions: () =>
    fetch(`${BASE}/charging-sessions`).then(j),

  getChargingQueue: () =>
    fetch(`${BASE}/charging-queue`).then(j),

  askCopilot: (query) =>
    fetch(`${BASE}/copilot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    }).then(j),

  getScenarios: () => fetch(`${BASE}/simulator/scenarios`).then(j),
  runSimulation: (scenarioId) =>
    fetch(`${BASE}/simulator/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenarioId })
    }).then(j),

  getReportTypes: () => fetch(`${BASE}/reports/types`).then(j),
  generateReport: async (reportType) => {
    const res = await fetch(`${BASE}/reports/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportType })
    });
    if (!res.ok) throw new Error('Report generation failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportType}-${Date.now()}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};
