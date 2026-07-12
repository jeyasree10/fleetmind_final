const express = require('express');
const cors = require('cors');
const PDFDocument = require('pdfkit');
const {
  getVehicles,
  getBatteries,
  getDrivers,
  getAlerts,
  getChargingStations,
  getChargingSessions,
  getChargingQueue,
  getFleetHealth
} = require("./services/csvService");

const {
  VEHICLES, BATTERIES, CHARGING_STATIONS, ALERTS, AI_INSIGHTS,
  RECOMMENDATIONS, FLEET_HEALTH_TREND, KPIS, WEATHER,
  SIMULATOR_SCENARIOS, REPORT_TYPES
} = require('./data/mockData');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
app.get("/api/dashboard", async(req,res)=>{

   const vehicles = await getVehicles();

   // calculate

   res.json(vehicles)
});
app.get('/api/kpis', async (req, res) => {
  try {
    const vehicles = await getVehicles();

    const totalVehicles = vehicles.length;

    const activeVehicles = vehicles.filter(
      v => v.Current_Status === "Active"
    ).length;

    const chargingVehicles = vehicles.filter(
      v => v.Current_Status === "Charging"
    ).length;

    const maintenanceVehicles = vehicles.filter(
      v => v.Current_Status === "In Maintenance"
    ).length;

    const onRouteVehicles = vehicles.filter(
      v => v.Current_Status === "On Route"
    ).length;

    const idleVehicles = vehicles.filter(
      v => v.Current_Status === "Idle"
    ).length;

    const highRiskVehicles = vehicles.filter(
      v => Number(v.Current_SOH) < 85 ||
    Number(v.Current_SOC) < 15 ||
    Number(v.Remaining_Range) < 50
    ).length;

    res.json({
      totalVehicles,
      activeVehicles,
      chargingVehicles,
      maintenanceVehicles,
      onRouteVehicles,
      idleVehicles,
      highRiskVehicles
    });

  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
});
app.get('/api/weather', async (req, res) => {
  try {

    const weather = await readCSV("weather_history.csv"); // or weather_history.csv

    res.json(weather);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }
});
app.get('/api/fleet-health-trend', async (req, res) => {

    const trend = await getFleetHealth();

    res.json(trend);

});
app.get('/api/ai-insights', (req, res) => res.json(AI_INSIGHTS));
app.get('/api/recommendations', (req, res) => res.json(RECOMMENDATIONS));
app.get('/api/alerts', async (req, res) => {

  try {

    const { severity } = req.query;

    let alerts = await getAlerts();

    if (severity) {

      alerts = alerts.filter(
        a => a.Severity === severity
      );

    }

    res.json(alerts);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }

});

// ---------------------------------------------------------------------------
// Fleet / Vehicles
// ---------------------------------------------------------------------------
app.get('/api/vehicles', async (req, res) => {
  try {

    const { search, status } = req.query;

    // Read vehicles from CSV
    let data = await getVehicles();

    // Filter by status
    if (status && status !== "All") {
      data = data.filter(v => v.Current_Status === status);
    }

    // Search
    if (search) {
      const q = search.toLowerCase();

      data = data.filter(v =>
        v.Vehicle_ID.toLowerCase().includes(q) ||
        v.Driver_Name.toLowerCase().includes(q) ||
        v.Battery_ID.toLowerCase().includes(q)
      );
    }

    res.json(data);

  } catch (err) {
    res.status(500).json({
      error: err.message
    });
  }
});

app.get('/api/vehicles/:id', async (req, res) => {

  try {

    const vehicles = await getVehicles();

    const vehicle = vehicles.find(
      v => v.Vehicle_ID.toLowerCase() === req.params.id.toLowerCase()
    );

    if (!vehicle) {
      return res.status(404).json({
        error: "Vehicle not found"
      });
    }

    res.json(vehicle);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }

});

// ---------------------------------------------------------------------------
// Batteries
// ---------------------------------------------------------------------------
app.get('/api/batteries', async (req, res) => {
  try {

    const { search, risk } = req.query;

    let data = await getBatteries();

    // Filter by Risk Level
    if (risk && risk !== "All") {
      data = data.filter(
        b => b.Risk_Level === risk
      );
    }

    // Search Battery ID or Vehicle ID
    if (search) {
      const q = search.toLowerCase();

      data = data.filter(
        b =>
          b.Battery_ID.toLowerCase().includes(q) ||
          b.Vehicle_ID.toLowerCase().includes(q)
      );
    }

    res.json(data);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }
});

app.get('/api/batteries/:id', async (req, res) => {

  try {

    const batteries = await getBatteries();

    const battery = batteries.find(
      b => b.Battery_ID.toLowerCase() === req.params.id.toLowerCase()
    );

    if (!battery) {
      return res.status(404).json({
        error: "Battery not found"
      });
    }

    res.json(battery);

  } catch (err) {

    res.status(500).json({
      error: err.message
    });

  }

});

// ---------------------------------------------------------------------------
// Charging
// ---------------------------------------------------------------------------
app.get("/api/charging-stations", async (req, res) => {
  res.json(await getChargingStations());
});

app.get("/api/charging-sessions", async (req, res) => {
  res.json(await getChargingSessions());
});

app.get("/api/charging-queue", async (req, res) => {
  res.json(await getChargingQueue());
});

// ---------------------------------------------------------------------------
// AI Copilot
// ---------------------------------------------------------------------------
function answerCopilot(query) {
  const q = query.toLowerCase();

  if (q.includes('maintenance') && (q.includes('today') || q.includes('need'))) {
    const due = VEHICLES.filter(v => v.status === 'Maintenance' || v.riskLevel === 'High');
    return {
      text: `${due.length} vehicles need maintenance attention today.`,
      list: due.map(v => `${v.id} — ${v.aiRecommendation}`),
      chart: { type: 'bar', data: due.map(v => ({ name: v.id, value: v.batteryHealth })) }
    };
  }
  if (q.includes('below 70') || (q.includes('battery health') && q.includes('70'))) {
    const low = VEHICLES.filter(v => v.batteryHealth < 70);
    return {
      text: `${low.length} vehicles have battery health below 70%.`,
      list: low.map(v => `${v.id} — ${v.batteryHealth}% health, driver ${v.driver}`),
      chart: { type: 'bar', data: low.map(v => ({ name: v.id, value: v.batteryHealth })) }
    };
  }
  if (q.includes('charger') && q.includes('overload')) {
    const overloaded = CHARGING_STATIONS.filter(s => s.status === 'Overloaded');
    return {
      text: `${overloaded.length} charging stations are currently overloaded.`,
      list: overloaded.map(s => `${s.name} — queue of ${s.queueLength}, ${s.avgWaitingTime} average wait`),
      chart: { type: 'bar', data: CHARGING_STATIONS.map(s => ({ name: s.id, value: s.queueLength })) }
    };
  }
  if (q.includes('critical') && q.includes('alert')) {
    const critical = ALERTS.filter(a => a.severity === 'critical');
    return {
      text: `${critical.length} critical alerts reported today.`,
      list: critical.map(a => `${a.title} — ${a.detail}`),
      chart: null
    };
  }
  if (q.includes('why') && q.includes('high risk')) {
    const idMatch = query.match(/ev\d+/i);
    const vehicle = idMatch ? VEHICLES.find(v => v.id.toLowerCase() === idMatch[0].toLowerCase()) : VEHICLES.find(v => v.riskLevel === 'High');
    if (!vehicle) return { text: 'Could not find that vehicle in the fleet.', list: [], chart: null };
    return {
      text: `${vehicle.id} is flagged ${vehicle.riskLevel} risk. ${vehicle.aiAnalysis}`,
      list: [vehicle.aiRecommendation],
      chart: { type: 'line', data: vehicle.maintenanceHistory.map(m => ({ name: m.date, value: 1 })) }
    };
  }
  if (q.includes('fleet summary') || q.includes('today\'s summary') || q.includes('generate today')) {
    return {
      text: `Fleet summary: ${KPIS.activeVehicles} active, ${KPIS.chargingVehicles} charging, ${KPIS.maintenanceVehicles} in maintenance, ${KPIS.highRiskVehicles} high risk. Overall fleet health is ${KPIS.fleetHealthScore}%.`,
      list: AI_INSIGHTS.map(i => i.text),
      chart: { type: 'area', data: FLEET_HEALTH_TREND.slice(-10) }
    };
  }
  if (q.includes('replace') && q.includes('battery')) {
    const toReplace = BATTERIES.filter(b => b.riskLevel === 'High Risk');
    return {
      text: `${toReplace.length} batteries are recommended for replacement this month.`,
      list: toReplace.map(b => `${b.id} (${b.vehicleId}) — ${b.health}% health, ${b.replacementRecommendation}`),
      chart: { type: 'bar', data: toReplace.map(b => ({ name: b.id, value: b.health })) }
    };
  }
  // Fallback
  return {
    text: `Here's what I found across the fleet for "${query}". Fleet health is currently ${KPIS.fleetHealthScore}% with ${KPIS.highRiskVehicles} vehicles flagged high risk.`,
    list: AI_INSIGHTS.slice(0, 3).map(i => i.text),
    chart: { type: 'area', data: FLEET_HEALTH_TREND.slice(-10) }
  };
}

app.post('/api/copilot', (req, res) => {
  const { query } = req.body || {};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'query is required' });
  }
  // simulate model latency
  setTimeout(() => res.json(answerCopilot(query)), 400);
});

// ---------------------------------------------------------------------------
// Operational Decision Simulator
// ---------------------------------------------------------------------------
app.get('/api/simulator/scenarios', (req, res) => {
  res.json(Object.entries(SIMULATOR_SCENARIOS).map(([id, s]) => ({ id, label: s.label })));
});

app.post('/api/simulator/run', (req, res) => {
  const { scenarioId } = req.body || {};
  const scenario = SIMULATOR_SCENARIOS[scenarioId];
  if (!scenario) return res.status(404).json({ error: 'Unknown scenario' });
  setTimeout(() => res.json({ id: scenarioId, ...scenario }), 600);
});

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------
app.get('/api/reports/types', (req, res) => res.json(REPORT_TYPES));

app.post('/api/reports/generate', (req, res) => {
  const { reportType } = req.body || {};
  const type = REPORT_TYPES.find(r => r.id === reportType);
  if (!type) return res.status(404).json({ error: 'Unknown report type' });

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${type.id}-${Date.now()}.pdf"`);
  doc.pipe(res);

  const today = new Date().toISOString().slice(0, 10);

  doc.fontSize(22).fillColor('#0A0F1C').text('FleetMind AI', { continued: false });
  doc.fontSize(14).fillColor('#3B82F6').text(type.name);
  doc.moveDown(0.5);
  doc.fontSize(10).fillColor('#555').text(`Generated: ${today}`);
  doc.moveDown(1.5);

  doc.fontSize(13).fillColor('#0A0F1C').text('Fleet Summary', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#222');
  doc.text(`Total Vehicles: ${KPIS.totalVehicles}`);
  doc.text(`Running: ${KPIS.activeVehicles}`);
  doc.text(`Charging: ${KPIS.chargingVehicles}`);
  doc.text(`Maintenance: ${KPIS.maintenanceVehicles}`);
  doc.text(`High Risk: ${KPIS.highRiskVehicles}`);
  doc.text(`Fleet Health: ${KPIS.fleetHealthScore}%`);
  doc.moveDown(1);

  doc.fontSize(13).fillColor('#0A0F1C').text('AI Summary', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#222');
  AI_INSIGHTS.forEach(i => doc.text(`• ${i.text}`));
  doc.moveDown(1);

  doc.fontSize(13).fillColor('#0A0F1C').text('Recommendations', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#222');
  RECOMMENDATIONS.forEach(r => doc.text(`• ${r.text}`));
  doc.moveDown(1);

  if (type.id === 'battery-health') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Battery Detail', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    BATTERIES.forEach(b => doc.text(`${b.id} (${b.vehicleId}) — Health ${b.health}%, Risk ${b.riskLevel}`));
  }
  if (type.id === 'charging') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Charging Stations', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    CHARGING_STATIONS.forEach(s => doc.text(`${s.name} — ${s.status}, Efficiency ${s.chargingEfficiency}%, Queue ${s.queueLength}`));
  }
  if (type.id === 'maintenance') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Vehicles Due for Maintenance', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    VEHICLES.filter(v => v.status === 'Maintenance' || v.riskLevel === 'High')
      .forEach(v => doc.text(`${v.id} — ${v.aiRecommendation}`));
  }
  if (type.id === 'utilization') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Vehicle Utilization', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    VEHICLES.forEach(v => doc.text(`${v.id} — Range ${v.range} km, Status ${v.status}, Location ${v.location}`));
  }
  if (type.id === 'alert-summary') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Alerts', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    ALERTS.forEach(a => doc.text(`[${a.severity.toUpperCase()}] ${a.title} — ${a.detail}`));
  }

  doc.end();
});

// ---------------------------------------------------------------------------
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'fleetmind-ai-backend' }));
app.get("/api/test-vehicles", async (req, res) => {
  try {
    const vehicles = await readCSV("vehicles.csv");
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({
      error: err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`FleetMind AI backend listening on http://localhost:${PORT}`);
});
