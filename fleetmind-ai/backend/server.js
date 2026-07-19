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
  SIMULATOR_SCENARIOS,
  REPORT_TYPES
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
app.get("/api/ai-insights", async (req, res) => {
  try {
    const vehicles = await getVehicles();

    const active = vehicles.filter(v => v.Current_Status === "Active").length;
    const charging = vehicles.filter(v => v.Current_Status === "Charging").length;
    const maintenance = vehicles.filter(v => v.Current_Status === "In Maintenance").length;
    const highRisk = vehicles.filter(v => v.Risk_Level === "High").length;
    
    res.json([
      {
        id: 1,
        tag: "Fleet Status",
        text: `${active} vehicles are active in the fleet.`
      },
      {
        id: 2,
        tag: "Charging",
        text: `${charging} vehicles are currently charging.`
      },
      {
        id: 3,
        tag: "Maintenance",
        text: `${maintenance} vehicles require maintenance.`
      },
      {
        id: 4,
        tag: "Risk",
        text: `${highRisk} high-risk vehicles detected.`
      }
    ]);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/recommendations", async (req, res) => {

  const vehicles = await getVehicles();

  const recs = [];

  vehicles.forEach(v => {

    if (Number(v.Current_SOH) < 80) {
      recs.push({
        id: v.Vehicle_ID,
        text: `Schedule battery inspection for ${v.Vehicle_ID}`
      });
    }

    if (Number(v.Current_SOC) < 20) {
      recs.push({
        id: v.Vehicle_ID + "_charge",
        text: `Charge ${v.Vehicle_ID} immediately`
      });
    }

  });

  res.json(recs);

});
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
    const batteries = await getBatteries();
    data = data.map(vehicle => {
       const battery = batteries.find(
          b => b.Battery_ID === vehicle.Battery_ID
       );

       return {
          ...vehicle,
          Current_Temperature: battery?.Current_Temperature || "--"
       };
    });

    // Filter by status
    if (status && status !== "All") {

        if (status === "High Risk") {

          data = data.filter(v => v.Risk_Level === "High");

        } else if (status === "Maintenance") {

          data = data.filter(v => v.Current_Status === "In Maintenance");

        } else {

          data = data.filter(v => v.Current_Status === status);

        }

    }

    // Search
    // Search
    if (search) {
       const q = search.trim().toLowerCase();

       data = data.filter(v => {
        const vehicleId = String(v.Vehicle_ID || "").toLowerCase();
        const driverId = String(v.Driver_ID || "").toLowerCase();
        const batteryId = String(v.Battery_ID || "").toLowerCase();

        return (
          vehicleId.includes(q) ||
          driverId.includes(q) ||
          batteryId.includes(q)
        );
       });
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

      const riskMap = {
       "Healthy": "Low",
       "Medium Risk": "Medium",
       "High Risk": "High"
      };

  data = data.filter(
    b => b.Risk_Level === riskMap[risk]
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
async function answerCopilot(query) {
  const vehicles = await getVehicles();
  const batteries = await getBatteries();
  const alerts = await getAlerts();
  const stations = await getChargingStations();
  const q = query.toLowerCase();
  const maintenanceWords = ["maintenance", "service", "repair"];
  const chargingWords = ["charging", "charge", "charger"];
  const vehicleWords = ["vehicle", "vehicles", "ev", "fleet"];

  const hasMaintenance = maintenanceWords.some(word => q.includes(word));
  const hasCharging = chargingWords.some(word => q.includes(word));
  const hasVehicle = vehicleWords.some(word => q.includes(word));
  const replaceWords = [
    "replace",
    "replacement",
    "replaced"
  ];

  const batteryWords = [
    "battery",
    "batteries"
  ];

  const hasReplace = replaceWords.some(word => q.includes(word));
  const hasBattery = batteryWords.some(word => q.includes(word));
  const vehicleMatch = query.match(/FV-\d{4}/i);
  let vehicle = null;

  if (vehicleMatch) {
    vehicle = vehicles.find(
        v => v.Vehicle_ID.toUpperCase() === vehicleMatch[0].toUpperCase()
    );
  }

  if (q.includes('maintenance') && (q.includes('today') || q.includes('need'))) {
    const due = vehicles.filter(v => 
      v.Current_Status === 'In Maintenance' || 
      v.Risk_Level === 'High' ||
      Number(v.Current_SOH) < 80
    );
    return {
      text: `${due.length} vehicles need maintenance attention today.`,
      list: due.map(v => `${v.Vehicle_ID} - Schedule maintenance`),
      chart: { type: 'bar', data: due.map(v => ({ name: v.Vehicle_ID,value: Number(v.Current_SOH) })) }
    };
  }
  if (q.includes('below 70') || (q.includes('battery health') && q.includes('70'))) {
    const low = vehicles.filter(v => Number(v.Current_SOH) < 70);
    return {
      text: `${low.length} vehicles have battery health below 70%.`,
      list: low.map(v => `${v.Vehicle_ID} — ${Number(v.Current_SOH)}% health, driver ${v.Driver_ID}`),
      chart: { type: 'bar', data: low.map(v => ({ name: v.Vehicle_ID, value: Number(v.Current_SOH) })) }
    };
  }
  if (q.includes('charger') && q.includes('overload')) {
    const overloaded = stations.filter(
      s => 
        Number(s.Utilization) > 85 ||
        Number(s.Available_Chargers) === 0
    );

    return {
       text: `${overloaded.length} charging stations are heavily utilized.`,

       list: overloaded.map(s =>
        `${s.Station_ID} (${s.Location}) - Utilization ${s.Utilization}%`
       ),

       chart: {
        type: "bar",
        data: stations.map(s => ({
            name: s.Station_ID,
            value: Number(s.Utilization)
        }))
       }
    };
  }
  if (q.includes('critical') && q.includes('alert')) {
    const critical = alerts.filter(a => String(a.Severity).toLowerCase() === "critical");
    return {
      text: `${critical.length} critical alerts reported today.`,
      list: critical.map(a => `${a.Alert_Title} — ${a.Description}`),
      chart: null
    };
  }
  if (q.includes("why") && q.includes("high risk")) {

    const vehicle = vehicles.find(v => v.Risk_Level === "High");

    if (!vehicle) {
        return {
            text: "No high-risk vehicles found.",
            list: [],
            chart: null
        };
    }

    return {
        text: `${vehicle.Vehicle_ID} is marked as High Risk.`,

        list: [
            `Battery Health: ${vehicle.Current_SOH}%`,
            `Battery Charge : ${vehicle.Current_SOC}%`,
            `Remaining Range : ${vehicle.Remaining_Range} km`,
            `Vehicle Status : ${vehicle.Current_Status}`,
            `Risk Level : ${vehicle.Risk_Level}`

        ],

        chart: null
    };
  }
  if (q.includes('fleet summary') || q.includes('today\'s summary') || q.includes('generate today')) {
    const active = vehicles.filter(
      v => v.Current_Status === "Active"
    ).length;

    const charging = vehicles.filter(
      v => v.Current_Status === "Charging"
    ).length;

    const maintenance = vehicles.filter(
      v => v.Current_Status === "In Maintenance"
    ).length;

    const highRisk = vehicles.filter(
      v => v.Risk_Level === "High"
    ).length;

    return {

       text:
    `Fleet Summary

    Active : ${active}

    Charging : ${charging}

    Maintenance : ${maintenance}

    High Risk : ${highRisk}`,

      list: [
        `${active} Active Vehicles`,
        `${charging} Charging Vehicles`,
        `${maintenance} Vehicles in Maintenance`,
        `${highRisk} High Risk Vehicles`
      ],

      chart: null

    };
  }
  if (hasReplace && hasBattery) {

    const toReplace = batteries.filter(
        b =>
            b.Risk_Level === "High" ||
            Number(b.Battery_Health) < 80 ||
            Number(b.Predicted_RUL_Months) <= 6
    );

    return {
        text: `${toReplace.length} batteries are recommended for replacement.`,
        list: toReplace.map(
            b => `${b.Battery_ID} (${b.Battery_Health}% Health)`
        ),
        chart: {
            type: "bar",
            data: toReplace.map(b => ({
                name: b.Battery_ID,
                value: Number(b.Battery_Health)
            }))
        }
    };
  }
  if (
    q.includes("high risk") &&
    q.includes("vehicle")
  ) {

    const highRisk = vehicles.filter(
        v => v.Risk_Level === "High"
    );

    return {
        text: `${highRisk.length} high-risk vehicles found.`,
        list: highRisk.map(
            v =>
                `${v.Vehicle_ID} (${v.Current_SOH}% SOH)`
        ),
        chart: {
          type: "bar",
          data: highRisk.map(v => ({
              name: v.Vehicle_ID,
              value: Number(v.Current_SOH)
          }))
        }
    };
  }
  if (hasCharging && hasVehicle) {

    const charging = vehicles.filter(
        v => v.Current_Status === "Charging"
    );

    return {
        text: `${charging.length} vehicles are currently charging.`,
        list: charging.map(
            v => `${v.Vehicle_ID} (${v.Current_SOC}% SOC)`
        ),
        chart: {
            type: "bar",
            data: charging.map(v => ({
                name: v.Vehicle_ID,
                value: Number(v.Current_SOC)
            }))
        }
    };
  }
  if (
    q.includes("active")
  ) {

    const active = vehicles.filter(
        v => v.Current_Status === "Active"
    );

    return {
        text: `${active.length} active vehicles.`,
        list: active.map(
            v =>
                v.Vehicle_ID
        ),
        chart: {
           type: "bar",
           data: active.map(v => ({
                name: v.Vehicle_ID,
                value: Number(v.Current_SOC)
           }))
          }
    };
  }
  if (
    q.includes("low battery")
  ) {

    const low = vehicles.filter(
        v => Number(v.Current_SOC) < 20
    );

    return {
        text: `${low.length} vehicles have low battery.`,
        list: low.map(
            v =>
                `${v.Vehicle_ID} (${v.Current_SOC}%)`
        ),
        chart: {
           type: "bar",
           data: low.map(v => ({
               name: v.Vehicle_ID,
               value: Number(v.Current_SOC)
           }))
        }
    };
  }
  if (
    q.includes("total vehicle") ||
    q.includes("how many vehicle")
  ) {

    return {
        text: `There are ${vehicles.length} vehicles in the fleet.`,
        list: [],
        chart: null
    };
  }
  if (
    q.includes("total battery") ||
    q.includes("how many battery")
  ) {

    return {
        text: `There are ${batteries.length} batteries in the fleet.`,
        list: [],
        chart: null
    };
  }
  if (hasMaintenance && hasVehicle) {

    const maintenance = vehicles.filter(
        v => v.Current_Status === "In Maintenance"
    );

    return {
        text: `${maintenance.length} vehicles are currently in maintenance.`,
        list: maintenance.map(
            v => `${v.Vehicle_ID} (${v.Current_Location})`
        ),
        chart: {
            type: "bar",
            data: maintenance.map(v => ({
                name: v.Vehicle_ID,
                value: Number(v.Current_SOH)
            }))
        }
    };
  }
  if (
    q.includes("critical alert")
  ) {

    const critical = alerts.filter(
        a => a.Severity === "Critical"
    );

    return {
        text: `${critical.length} critical alerts found.`,
        list: critical.map(
            a => `${a.Alert_Title}`
        ),
        chart: null
    };
  }
  if (
    vehicle &&
    (
        q.includes("status") ||
        q.includes("current status")
    )
  ) {

    return {
        text: `${vehicle.Vehicle_ID} is currently ${vehicle.Current_Status}.`,
        list: [
            `Driver : ${vehicle.Driver_ID}`,
            `Battery Health : ${vehicle.Current_SOH}%`,
            `Battery Charge : ${vehicle.Current_SOC}%`,
            `Remaining Range : ${vehicle.Remaining_Range} km`,
            `Location : ${vehicle.Current_Location}`,
            `Risk Level : ${vehicle.Risk_Level}`
        ],
        chart: null
    };

  }
  if (
    vehicle &&
    q.includes("battery")
  ) {

    return {
        text: `Battery health of ${vehicle.Vehicle_ID} is ${vehicle.Current_SOH}%.`,
        list: [
            `SOC : ${vehicle.Current_SOC}%`,
            `Range : ${vehicle.Remaining_Range} km`,
            `Temperature : ${vehicle.Current_Temperature}°C`,
            `Risk : ${vehicle.Risk_Level}`
        ],
        chart: null
    };

  }
  if (
    vehicle &&
    q.includes("location")
  ) {

    return {
        text: `${vehicle.Vehicle_ID} is currently located at ${vehicle.Current_Location}.`,
        list: [],
        chart: null
    };

  }
  if (
    vehicle &&
    q.includes("range")
  ) {

    return {
        text: `${vehicle.Vehicle_ID} has ${vehicle.Remaining_Range} km remaining range.`,
        list: [],
        chart: null
    };

  }
  if (
    vehicle &&
    q.includes("temperature")
  ) {

    return {
        text: `${vehicle.Vehicle_ID} battery temperature is ${vehicle.Current_Temperature}°C.`,
        list: [],
        chart: null
    };

  }
  if (
    vehicle &&
    q.includes("risk")
  ) {
 
    return {
        text: `${vehicle.Vehicle_ID} is classified as ${vehicle.Risk_Level} risk.`,
        list: [
            `SOH : ${vehicle.Current_SOH}%`,
            `SOC : ${vehicle.Current_SOC}%`,
            `Range : ${vehicle.Remaining_Range} km`
        ],
        chart: null
    };

  }
  if (
    vehicle &&
    (
        q === vehicle.Vehicle_ID.toLowerCase() ||
        q.includes("show")
    )
  ) {

    return {
        text: `Vehicle Summary for ${vehicle.Vehicle_ID}`,
        list: [
            `Status : ${vehicle.Current_Status}`,
            `Driver : ${vehicle.Driver_ID}`,
            `Battery Health : ${vehicle.Current_SOH}%`,
            `Battery Charge : ${vehicle.Current_SOC}%`,
            `Remaining Range : ${vehicle.Remaining_Range} km`,
            `Temperature : ${vehicle.Current_Temperature}°C`,
            `Location : ${vehicle.Current_Location}`,
            `Risk Level : ${vehicle.Risk_Level}`
        ],
        chart: {
            type: "bar",
            data: [
                { name: "SOH", value: Number(vehicle.Current_SOH) },
                { name: "SOC", value: Number(vehicle.Current_SOC) },
                { name: "Range", value: Number(vehicle.Remaining_Range) }
            ]
        }
    };

  }
  // Fallback
  const active = vehicles.filter(v => v.Current_Status === "Active").length;
  const charging = vehicles.filter(v => v.Current_Status === "Charging").length;
  const highRisk = vehicles.filter(v => v.Risk_Level === "High").length;
  return {
   text: `Sorry, I can answer only FleetMind AI fleet management related questions.

  Here are some things you can ask:`,

   list: [
    "Fleet Summary",
    "High Risk Vehicles",
    "Charging Vehicles",
    "Maintenance Vehicles",
    "Low Battery Vehicles",
    "Battery Replacement",
    "Critical Alerts",
    "Charging Station Utilization"
   ],

   chart: null
  };
}

app.post('/api/copilot', async (req, res) => {
  const { query } = req.body || {};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'query is required' });
  }
  // simulate model latency
  const result = await answerCopilot(query);

  setTimeout(() => {
   res.json(result);
  }, 400);
});

// ---------------------------------------------------------------------------
// Operational Decision Simulator
// ---------------------------------------------------------------------------
app.get('/api/simulator/scenarios', async (req, res) => {
  res.json(Object.entries(SIMULATOR_SCENARIOS).map(([id, s]) => ({ id, label: s.label })));
});

app.post("/api/simulator/run", async (req, res) => {
  const { scenarioId } = req.body || {};

  const vehicles = await getVehicles();
  const batteries = await getBatteries();
  const stations = await getChargingStations();

  const before = {
    "Fleet Health": "96%",
    "Battery Temp": "31°C",
    "Charging Demand": "62%",
    "High Risk Vehicles": "2",
    "Available Chargers": stations.length
  };

  let after = {};
  let aiAnalysis = "";
  let recommendations = [];

  switch (scenarioId) {

    case "heat-wave":
      after = {
        "Fleet Health": "87%",
        "Battery Temp": "44°C",
        "Charging Demand": "95%",
        "High Risk Vehicles": "15",
        "Available Chargers": stations.length
      };

      aiAnalysis =
        "Extreme heat significantly increases battery temperature, reducing charging efficiency and increasing battery degradation.";

      recommendations = [
        "Charge vehicles during night hours.",
        "Reduce fast charging frequency.",
        "Prioritize vehicles with healthy batteries.",
        "Activate cooling systems."
      ];
      break;

    case "heavy-traffic":
      after = {
        "Fleet Health": "91%",
        "Average Speed": "29 km/h",
        "Energy Consumption": "+18%",
        "Delivery Delay": "35 min"
      };

      aiAnalysis =
        "Heavy traffic increases travel time and battery consumption.";

      recommendations = [
        "Reroute vehicles.",
        "Delay non-critical deliveries.",
        "Use alternate routes."
      ];
      break;

    case "charger-failure":
      after = {
        "Offline Chargers": "3",
        "Queue Length": "18",
        "Average Wait": "42 min"
      };

      aiAnalysis =
        "Charging station failure creates long waiting queues.";

      recommendations = [
        "Redirect vehicles.",
        "Enable backup chargers.",
        "Notify drivers."
      ];
      break;

    case "peak-delivery":
      after = {
        "Active Vehicles": vehicles.length,
        "Charging Demand": "92%",
        "Fleet Utilization": "97%"
      };

      aiAnalysis =
        "Fleet utilization reaches maximum capacity during delivery peak.";

      recommendations = [
        "Increase charging slots.",
        "Prioritize urgent deliveries.",
        "Optimize dispatch."
      ];
      break;

    case "battery-aging":
      after = {
        "Healthy Batteries": batteries.length - 18,
        "Replacement Needed": 18,
        "Fleet Health": "84%"
      };

      aiAnalysis =
        "Battery degradation is reducing overall fleet efficiency.";

      recommendations = [
        "Replace aged batteries.",
        "Schedule preventive maintenance.",
        "Monitor SOH weekly."
      ];
      break;

    default:
      after = before;

      aiAnalysis =
        "Fleet operating normally.";

      recommendations = [
        "Continue monitoring fleet."
      ];
  }

  res.json({
    label: scenarioId,
    before,
    after,
    aiAnalysis,
    recommendations
  });

});

// ---------------------------------------------------------------------------
// Reports
// ---------------------------------------------------------------------------
app.get('/api/reports/types', (req, res) => res.json(REPORT_TYPES));

app.post('/api/reports/generate', async (req, res) => {
  const { reportType } = req.body || {};
  const type = REPORT_TYPES.find(r => r.id === reportType);
  const vehicles = await getVehicles();
  const batteries = await getBatteries();
  const stations = await getChargingStations();
  const alerts = await getAlerts();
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

  const highRiskVehicles = vehicles.filter(
    v => v.Risk_Level === "High"
  ).length;

  const fleetHealthScore = Math.round(
    batteries.reduce(
        (sum, b) => sum + Number(b.Battery_Health),
        0
    ) / batteries.length
  );
  doc.text(`Total Vehicles: ${totalVehicles}`);
  doc.text(`Running: ${activeVehicles}`);
  doc.text(`Charging: ${chargingVehicles}`);
  doc.text(`Maintenance: ${maintenanceVehicles}`);
  doc.text(`High Risk: ${highRiskVehicles}`);
  doc.text(`Fleet Health: ${fleetHealthScore}%`);
  doc.moveDown(1);

  doc.fontSize(13).fillColor('#0A0F1C').text('AI Summary', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#222');
  doc.text(`• ${activeVehicles} vehicles are active.`);
  doc.text(`• ${chargingVehicles} vehicles are charging.`);
  doc.text(`• ${maintenanceVehicles} vehicles are under maintenance.`);
  doc.text(`• ${highRiskVehicles} vehicles are high risk.`);
  doc.moveDown(1);

  doc.fontSize(13).fillColor('#0A0F1C').text('Recommendations', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor('#222');
  vehicles.forEach(v => {

    if (Number(v.Current_SOC) < 20) {
        doc.text(`• Charge ${v.Vehicle_ID} immediately`);
    }

    if (v.Risk_Level === "High") {
        doc.text(`• Schedule maintenance for ${v.Vehicle_ID}`);
    }

  });
  doc.moveDown(1);

  if (type.id === 'battery-health') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Battery Detail', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    batteries.forEach(b => doc.text(`${b.Battery_ID} (${b.Vehicle_ID}) — Health ${b.Battery_Health}%, Risk ${b.Risk_Level}`));
  }
  if (type.id === 'charging') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Charging Stations', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    stations.forEach(s => {

      doc.text(
        `${s.Station_ID} (${s.Location})`
      );

      doc.text(
        `Available Chargers : ${s.Available_Chargers}`
      );

      doc.text(
        `Occupied Chargers : ${s.Occupied_Chargers}`
      );

      doc.text(
        `Charging Speed : ${s.Charging_Speed}`
      );

      doc.text(
        `Average Waiting Time : ${s.Average_Waiting_Time} min`
      );

      doc.text(
        `Utilization : ${s.Utilization}%`
      );

      doc.moveDown();

    });
  }
  if (type.id === 'maintenance') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Vehicles Due for Maintenance', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    vehicles
    .filter(v =>
      v.Current_Status === "In Maintenance" ||
      v.Risk_Level === "High"
    )
    .forEach(v =>
      doc.text(`${v.Vehicle_ID} - Schedule Maintenance`)
    );
  }
  if (type.id === 'utilization') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Vehicle Utilization', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    vehicles.forEach(v => doc.text(`${v.Vehicle_ID} — Range ${v.Remaining_Range} km, Status ${v.Current_Status}, Location ${v.Current_Location}`));
  }
  if (type.id === 'alert-summary') {
    doc.fontSize(13).fillColor('#0A0F1C').text('Alerts', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#222');
    alerts.forEach(a => doc.text(`[${a.Severity.toUpperCase()}] ${a.Alert_Title} — ${a.Description}`));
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
