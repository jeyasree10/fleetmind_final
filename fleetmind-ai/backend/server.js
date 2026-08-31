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
  getFleetHealth,
  getVehicleUtilization,
  getRoutes
} = require("./services/csvService");

const {
  SIMULATOR_SCENARIOS,
  REPORT_TYPES
} = require('./data/mockData');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;
let lastIntent = null;

const authService = require("./services/authService");
const jwt = require("jsonwebtoken");

// Middleware to authenticate JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  jwt.verify(token, authService.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Authentication Routes
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const data = await authService.login(username, password);
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const data = await authService.register(req.body);
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.put('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const updatedManager = await authService.updateProfile(req.user.id, req.body);
    res.json(updatedManager);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
let lastContext = null;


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
    const idleVehicles = vehicles.filter(
    v => v.Current_Status === "Idle"
).length;

    



    const onRouteVehicles = vehicles.filter(
      v => v.Current_Status === "On Route"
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
function getFleetPrediction(avgTemp, avgSOH, highRiskCount) {

    let batteryRise = 0;
    let rangeLoss = 0;
    let chargingIncrease = 0;
    let maintenanceRisk = "Low";

    if(avgTemp >= 40){

        batteryRise = 6;
        rangeLoss = 15;
        chargingIncrease = 22;
        maintenanceRisk = "High";

    }
    else if(avgTemp >= 35){

        batteryRise = 4;
        rangeLoss = 10;
        chargingIncrease = 15;
        maintenanceRisk = "Medium";

    }
    else{

        batteryRise = 2;
        rangeLoss = 5;
        chargingIncrease = 6;
        maintenanceRisk = "Low";

    }

    if(avgSOH < 75){

        rangeLoss += 5;

    }

    if(highRiskCount > 10){

        maintenanceRisk = "Critical";

    }

    return {

        batteryRise,
        rangeLoss,
        chargingIncrease,
        maintenanceRisk

    };

}
function calculateVehicleScore(vehicle, battery, driver, route) {

    let score =50;
    const reasons = [];

    // Battery Health
    const soh = Number(battery?.Battery_Health || 0);
    score += soh * 0.35;

    if (soh >= 90)
        reasons.push("Excellent battery health");
    else if (soh >= 80)
        reasons.push("Good battery health");
    else
        reasons.push("Battery health below ideal");

    // State of Charge
    const soc = Number(vehicle.Current_SOC || 0);
    score += soc * 0.20;

    if (soc > 80)
        reasons.push("High battery charge");

    // Remaining Range
    const range = Number(vehicle.Remaining_Range || 0);

    if (route && range >= Number(route.Distance)) {

        score += 30;
        reasons.push("Can complete trip without charging");

    } else {

        score -= 20;
        reasons.push("Charging stop may be required");

    }

    // Risk
    if (battery?.Risk_Level === "Low") {

        score += 15;
        reasons.push("Low battery risk");

    }

    if (battery?.Risk_Level === "Medium") {

        score += 5;

    }

    if (battery?.Risk_Level === "High") {

        score -= 30;
        reasons.push("High battery risk");

    }

    // Driver
    const driverScore = Number(driver?.Driving_Score || 0);

    score += driverScore * 0.15;

    if (driverScore > 90)
        reasons.push("Experienced driver");

    return {

        score: Math.round(score),

        reasons

    };

}
// =======================================================
// FLEET ANALYZER
// =======================================================

function analyzeFleet(
    vehicles,
    batteries,
    stations,
    alerts
){

    const totalVehicles = vehicles.length;

    const activeVehicles =
        vehicles.filter(
            v=>v.Current_Status==="Active"
        );

    const idleVehicles =
        vehicles.filter(
            v=>v.Current_Status==="Idle"
        );

    const chargingVehicles =
        vehicles.filter(
            v=>v.Current_Status==="Charging"
        );

    const maintenanceVehicles =
        vehicles.filter(
            v=>v.Current_Status==="In Maintenance"
        );

    const onRouteVehicles =
        vehicles.filter(
            v=>v.Current_Status==="On Route"
        );

    const highRiskVehicles =
        vehicles.filter(
            v=>v.Risk_Level==="High"
        );

    const lowBatteryVehicles =
        vehicles.filter(
            v=>Number(v.Current_SOC)<20
        );

    const readyVehicles =
        vehicles.filter(
            v=>
            v.Current_Status==="Active" &&
            Number(v.Current_SOC)>=30 &&
            Number(v.Current_SOH)>=80 &&
            v.Risk_Level!=="High"
        );

    const averageSOH =
        vehicles.reduce(
            (s,v)=>s+Number(v.Current_SOH),0
        )/vehicles.length;

    const averageSOC =
        vehicles.reduce(
            (s,v)=>s+Number(v.Current_SOC),0
        )/vehicles.length;

    const averageRange =
        vehicles.reduce(
            (s,v)=>s+Number(v.Remaining_Range),0
        )/vehicles.length;

    const averageTemperature =
        batteries.reduce(
            (s,b)=>s+Number(b.Current_Temperature),0
        )/batteries.length;

    const bestBattery =
        [...batteries].sort(
            (a,b)=>
            Number(b.Battery_Health)-
            Number(a.Battery_Health)
        )[0];

    const worstBattery =
        [...batteries].sort(
            (a,b)=>
            Number(a.Battery_Health)-
            Number(b.Battery_Health)
        )[0];

    const overloadedStations =
        stations.filter(
            s=>Number(s.Utilization)>=90
        );

    const criticalAlerts =
        alerts.filter(
            a=>a.Severity==="Critical"
        );

    return{

        totalVehicles,

        activeVehicles,

        idleVehicles,

        chargingVehicles,

        maintenanceVehicles,

        onRouteVehicles,

        highRiskVehicles,

        lowBatteryVehicles,

        readyVehicles,

        averageSOH,

        averageSOC,

        averageRange,

        averageTemperature,

        bestBattery,

        worstBattery,

        overloadedStations,

        criticalAlerts

    };

}
let lastVehicle = null;
function decisionEngine(q, fleet) {

    // Fleet readiness
    if (
        q.includes("fleet ready") ||
        q.includes("is fleet ready")
    ) {

        return {
            text: "Fleet Readiness",
            list: [
                `${fleet.readyVehicles.length} vehicles are ready for dispatch.`,
                `Average SOH : ${Math.round(fleet.averageSOH)}%`,
                `Average SOC : ${Math.round(fleet.averageSOC)}%`
            ],
            chart: null
        };
    }

    // Delivery decision
    if (
        q.includes("delay") ||
        q.includes("deliveries") ||
        q.includes("today's demand") ||
        q.includes("continue deliveries")
    ) {

        if (
            fleet.highRiskVehicles.length > 5 ||
            fleet.averageSOH < 80
        ) {

            return {
                text: "Delivery Decision",
                list: [
                    "Delay deliveries for high-risk vehicles.",
                    `${fleet.highRiskVehicles.length} high-risk vehicles detected.`,
                    `Average SOH : ${Math.round(fleet.averageSOH)}%`
                ],
                chart: null
            };
        }

        return {
            text: "Delivery Decision",
            list: [
                "Fleet can continue deliveries safely.",
                `${fleet.readyVehicles.length} vehicles are dispatch-ready.`
            ],
            chart: null
        };
    }

    return null;
}
function detectIntent(q){

    q = q.toLowerCase();

    // ==========================
    // EXECUTIVE
    // ==========================

    if(
        q.includes("executive") ||
        q.includes("summary") ||
        q.includes("management report") ||
        q.includes("morning briefing") ||
        q.includes("current status") ||
        q.includes("fleet status") ||
        q.includes("fleet summary") ||
        q.includes("fleet overview") ||
        q.includes("today's fleet") ||
        q.includes("how is my fleet") ||
        q.includes("what should i do") ||
        q.includes("focus today") ||
        q.includes("priorities") ||
        q.includes("top risks") ||
        q.includes("quick overview") ||
        q.includes("running smoothly") ||
        q.includes("anything to worry") ||
        q.includes("current situation")
    ){
        return "executive";
    }

    // ==========================
    // BATTERY
    // ==========================

    if(
        q.includes("battery") ||
        q.includes("soh") ||
        q.includes("soc") ||
        q.includes("healthiest battery") ||
        q.includes("weakest battery") ||
        q.includes("battery health") ||
        q.includes("battery report") ||
        q.includes("battery trend") ||
        q.includes("battery degradation") ||
        q.includes("temperature trend") ||
        q.includes("stress analysis") ||
        q.includes("stress index") ||
        q.includes("battery failure") ||
        q.includes("predict battery") ||
        q.includes("low health") ||
        q.includes("highest stress") ||
        q.includes("average battery")
    ){
        return "battery";
    }

    // ==========================
    // CHARGING
    // ==========================

    if(
        q.includes("charge") ||
        q.includes("charging") ||
        q.includes("charging station") ||
        q.includes("charging queue") ||
        q.includes("free slots") ||
        q.includes("fast charging") ||
        q.includes("normal charging") ||
        q.includes("charging schedule")
    ){
        return "charging";
    }

    // ==========================
    // MAINTENANCE
    // ==========================

    if(
        q.includes("maintenance") ||
        q.includes("service") ||
        q.includes("inspection") ||
        q.includes("repair") ||
        q.includes("maintenance history") ||
        q.includes("reliable")
    ){
        return "maintenance";
    }

    // ==========================
    // ROUTE
    // ==========================

    if(
        q.includes("route") ||
        q.includes("destination") ||
        q.includes("longest route") ||
        q.includes("alternative vehicle") ||
        q.includes("sufficient range") ||
        q.includes("range")
    ){
        return "route";
    }

    // ==========================
    // WEATHER
    // ==========================

    if(
        q.includes("weather") ||
        q.includes("rain") ||
        q.includes("heat") ||
        q.includes("temperature") ||
        q.includes("storm")
    ){
        return "weather";
    }

    // ==========================
    // ALERTS / RISK
    // ==========================

    if(
        q.includes("alert") ||
        q.includes("risk") ||
        q.includes("high-risk") ||
        q.includes("high risk") ||
        q.includes("critical") ||
        q.includes("danger") ||
        q.includes("attention")
    ){
        return "risk";
    }

    // ==========================
    // ANALYTICS
    // ==========================

    if(
        q.includes("trend") ||
        q.includes("analytics") ||
        q.includes("analysis") ||
        q.includes("utilization") ||
        q.includes("availability") ||
        q.includes("degrading") ||
        q.includes("improved") ||
        q.includes("deteriorated")
    ){
        return "analytics";
    }

    // ==========================
    // PREDICTION
    // ==========================

    if(
        q.includes("predict") ||
        q.includes("forecast") ||
        q.includes("likely") ||
        q.includes("future") ||
        q.includes("next")
    ){
        return "prediction";
    }

    // ==========================
    // DISPATCH
    // ==========================

    if(
        q.includes("dispatch") ||
        q.includes("reserve") ||
        q.includes("deliveries") ||
        q.includes("ready")
    ){
        return "dispatch";
    }

    return "unknown";

}
// =======================================================
// DELIVERY DECISION ENGINE
// =======================================================

function deliveryDecisionEngine(q,fleet){

    let score=0;

    if(fleet.averageSOH>=90)
        score+=3;
    else if(fleet.averageSOH>=80)
        score+=2;
    else
        score-=3;

    if(fleet.averageSOC>=70)
        score+=3;
    else if(fleet.averageSOC>=50)
        score+=2;
    else
        score-=3;

    if(fleet.readyVehicles.length>=100)
        score+=3;
    else if(fleet.readyVehicles.length>=50)
        score+=2;
    else
        score-=2;

    if(fleet.highRiskVehicles.length<=5)
        score+=2;
    else if(fleet.highRiskVehicles.length<=10)
        score+=1;
    else
        score-=2;

    if(fleet.maintenanceVehicles.length<20)
        score+=2;
    else
        score-=2;

    //---------------------------------------------------

    if(
        q.includes("delay") ||
        q.includes("continue") ||
        q.includes("fleet ready") ||
        q.includes("today demand") ||
        q.includes("dispatch") ||
        q.includes("deliver")
    ){

        if(score>=10){

            return{

                text:"Fleet Decision",

                list:[

                    "Fleet is fully ready.",

                    "Deliveries can continue.",

                    `${fleet.readyVehicles.length} vehicles ready.`,

                    `${fleet.highRiskVehicles.length} high-risk vehicles.`,

                    `Average SOH : ${Math.round(fleet.averageSOH)}%`,

                    `Average SOC : ${Math.round(fleet.averageSOC)}%`

                ],

                chart:null

            };

        }

        if(score>=6){

            return{

                text:"Fleet Decision",

                list:[

                    "Deliveries can continue with caution.",

                    "Avoid high-risk vehicles.",

                    "Assign healthiest batteries first."

                ],

                chart:null

            };

        }

        return{

            text:"Fleet Decision",

            list:[

                "Delay deliveries.",

                "Fleet condition is below acceptable level."

            ],

            chart:null

        };

    }

    return null;

}
// =======================================================
// CHARGING DECISION ENGINE
// =======================================================

function chargingDecisionEngine(q, fleet, stations){

    const lowSOC = fleet.lowBatteryVehicles;

    const overloaded =
        fleet.overloadedStations;

    const avgUtilization =
        stations.reduce(
            (s,v)=>s+Number(v.Utilization),0
        )/stations.length;

    //------------------------------------------------------

    if(
        q.includes("charge now") ||
        q.includes("charge vehicles") ||
        q.includes("should i charge")
    ){

        if(lowSOC.length===0){

            return{

                text:"Charging Recommendation",

                list:[

                    "No immediate charging required.",

                    `Average SOC : ${Math.round(fleet.averageSOC)}%`

                ],

                chart:null

            };

        }

        return{

            text:"Charging Recommendation",

            list:[

                `${lowSOC.length} vehicles should be charged immediately.`,

                ...lowSOC
                    .slice(0,10)
                    .map(v=>
                        `${v.Vehicle_ID} (${v.Current_SOC}% SOC)`
                    )

            ],

            chart:null

        };

    }

    //------------------------------------------------------

    if(
        q.includes("charge first")
    ){

        const priority=[...lowSOC]
        .sort(
            (a,b)=>
            Number(a.Current_SOC)-
            Number(b.Current_SOC)
        );

        return{

            text:"Charging Priority",

            list:

            priority.map(v=>

                `${v.Vehicle_ID} (${v.Current_SOC}% SOC)`

            ),

            chart:null

        };

    }

    //------------------------------------------------------

    if(
        q.includes("delay charging")
    ){

        if(avgUtilization>85){

            return{

                text:"Charging Strategy",

                list:[

                    "Delay charging until off-peak hours.",

                    `Average utilization ${Math.round(avgUtilization)}%`

                ],

                chart:null

            };

        }

        return{

            text:"Charging Strategy",

            list:[

                "Charging can continue now."

            ],

            chart:null

        };

    }

    //------------------------------------------------------

    if(
        q.includes("overloaded")
    ){

        return{

            text:"Overloaded Stations",

            list:

            overloaded.map(

                s=>

                `${s.Station_ID} (${s.Utilization}%)`

            ),

            chart:null

        };

    }

    return null;

}
// =======================================================
// MAINTENANCE ENGINE
// =======================================================

function maintenanceDecisionEngine(

    q,

    fleet,

    batteries,

    alerts

){

    const priority=

    batteries.filter(

        b=>

        b.Risk_Level==="High" ||

        Number(b.Battery_Health)<80

    );

    //--------------------------------------------------

    if(

        q.includes("maintenance first") ||

        q.includes("highest maintenance")

    ){

        return{

            text:"Maintenance Priority",

            list:

            priority.map(

                b=>

                `${b.Vehicle_ID}

Battery ${b.Battery_ID}

SOH ${b.Battery_Health}%`

            ),

            chart:null

        };

    }

    //--------------------------------------------------

    if(

        q.includes("maintenance today") ||

        q.includes("schedule maintenance")

    ){

        return{

            text:"Maintenance Recommendation",

            list:[

                `${priority.length} vehicles require maintenance.`,

                "Prioritize High Risk batteries.",

                "Inspect batteries below 80%."

            ],

            chart:null

        };

    }

    return null;

}
// =======================================================
// WEATHER ENGINE
// =======================================================

function weatherDecisionEngine(

q,

fleet

){

if(

q.includes("heat")

){

return{

text:"Heat Wave Analysis",

list:[

`Average SOH ${Math.round(fleet.averageSOH)}%`,

`${fleet.highRiskVehicles.length} vehicles may be affected.`,

"Reduce afternoon operations.",

"Increase charging frequency."

],

chart:null

};

}

if(

q.includes("rain")

){

return{

text:"Rain Analysis",

list:[

"Reduce vehicle speed.",

"Increase braking distance.",

"Monitor battery insulation."

],

chart:null

};

}

return null;

}
// =======================================================
// ROUTE DECISION ENGINE
// =======================================================

function routeDecisionEngine(
    q,
    vehicles,
    batteries,
    drivers,
    routes
){

    const routeMatch =
        q.match(/rt-\d{3}/i);

    if(!routeMatch)
        return null;

    const route =
        routes.find(
            r=>r.Route_ID.toUpperCase()===
            routeMatch[0].toUpperCase()
        );

    if(!route)
        return null;

    const candidates =
    vehicles.filter(v=>{

        const battery =
        batteries.find(
            b=>b.Vehicle_ID===v.Vehicle_ID
        );

        return(

            v.Current_Status==="Active" &&

            Number(v.Remaining_Range)>=
            Number(route.Distance) &&

            Number(v.Current_SOC)>=40 &&

            battery?.Risk_Level!=="High"

        );

    });

    const scored =
    candidates.map(v=>{

        const driver=
        drivers.find(
            d=>d.Driver_ID===v.Driver_ID
        );

        return{

            vehicle:v,

            score:

            Number(v.Current_SOH)*0.4+

            Number(v.Current_SOC)*0.4+

            Number(driver?.Driving_Score||80)*0.2

        };

    });

    scored.sort(
        (a,b)=>b.score-a.score
    );

    if(scored.length===0){

        return{

            text:"Route Recommendation",

            list:[
                "No suitable vehicle available."
            ],

            chart:null

        };

    }

    return{

        text:`Best Vehicle for ${route.Route_ID}`,

        list:[

            `Vehicle : ${scored[0].vehicle.Vehicle_ID}`,

            `Driver : ${scored[0].vehicle.Driver_ID}`,

            `SOC : ${scored[0].vehicle.Current_SOC}%`,

            `SOH : ${scored[0].vehicle.Current_SOH}%`,

            `Range : ${scored[0].vehicle.Remaining_Range} km`

        ],

        chart:null

    };

}
// =======================================================
// EXECUTIVE AI
// =======================================================

function executiveDecisionEngine(fleet, stations, alerts) {

    const actions = [];

    if (fleet.highRiskVehicles.length > 0) {
        actions.push(
            `Inspect ${fleet.highRiskVehicles.length} high-risk vehicles.`
        );
    }

    if (fleet.lowBatteryVehicles.length > 0) {
        actions.push(
            `Charge ${fleet.lowBatteryVehicles.length} vehicles.`
        );
    }

    if (fleet.maintenanceVehicles.length > 0) {
        actions.push(
            `Maintenance for ${fleet.maintenanceVehicles.length} vehicles.`
        );
    }

    if (fleet.overloadedStations.length > 0) {
        actions.push(
            `${fleet.overloadedStations.length} stations overloaded.`
        );
    }

    // Get risk analysis
    const risks = riskDecisionEngine(
        fleet,
        alerts
    );

    return {

        text: "Executive Morning Brief",

        list: [

            `Fleet Health : ${Math.round(fleet.averageSOH)}%`,

            `Ready Vehicles : ${fleet.readyVehicles.length}`,

            `Critical Alerts : ${fleet.criticalAlerts.length}`,

            "",

            "===== RISK ANALYSIS =====",

            ...risks.map(r =>
                `${r.level} | ${r.title} | ${r.reason}`
            ),

            "",

            "===== TODAY'S PRIORITIES =====",

            ...actions

        ],

        chart: null

    };

}
// =======================================================
// SCENARIO ENGINE
// =======================================================

function scenarioEngine(

q,

fleet

){

if(

q.includes("20%")

){

const ready=fleet.readyVehicles.length;

return{

text:"Demand Simulation",

list:[

`Current Ready Fleet : ${ready}`,

ready>120

?"Fleet can support 20% demand increase."

:"Additional vehicles required.",

"Monitor charging schedule."

],

chart:null

};

}

if(

q.includes("charger")

&&

q.includes("fail")

){

return{

text:"Charging Failure",

list:[

"Redirect vehicles.",

"Balance charging load.",

"Increase off-peak charging."

],

chart:null

};

}

if(

q.includes("traffic")

){

return{

text:"Traffic Scenario",

list:[

"Increase dispatch buffer.",

"Use high-range vehicles.",

"Delay low-priority deliveries."

],

chart:null

};

}

return null;

}
// =======================================================
// RISK INTELLIGENCE ENGINE
// =======================================================

function riskDecisionEngine(fleet,batteries,alerts){

    const risks=[];

    //------------------------------------------------

    if(fleet.highRiskVehicles.length>5){

        risks.push({

            level:"High",

            title:"Battery Degradation",

            reason:`${fleet.highRiskVehicles.length} vehicles are high risk.`

        });

    }

    //------------------------------------------------

    if(fleet.averageSOH<85){

        risks.push({

            level:"Medium",

            title:"Fleet Health",

            reason:`Average SOH is ${Math.round(fleet.averageSOH)}%.`

        });

    }

    //------------------------------------------------

    if(fleet.criticalAlerts.length){

        risks.push({

            level:"Critical",

            title:"Critical Alerts",

            reason:`${fleet.criticalAlerts.length} critical alerts detected.`

        });

    }

    //------------------------------------------------

    risks.sort((a,b)=>{

        const order={

            Critical:3,

            High:2,

            Medium:1

        };

        return order[b.level]-order[a.level];

    });

    return risks;

}
// =======================================================
// DISPATCH ENGINE
// =======================================================

function dispatchEngine(

fleet,

drivers

){

const dispatch=

fleet.readyVehicles

.map(v=>{

const driver=

drivers.find(

d=>d.Driver_ID===v.Driver_ID

);

return{

vehicle:v,

score:

Number(v.Current_SOC)*0.5+

Number(v.Current_SOH)*0.3+

Number(driver?.Driving_Score||80)*0.2

};

})

.sort(

(a,b)=>b.score-a.score

)

.slice(0,20);

return{

text:"Dispatch Recommendation",

list:

dispatch.map(

d=>

`${d.vehicle.Vehicle_ID}

SOC ${d.vehicle.Current_SOC}%

SOH ${d.vehicle.Current_SOH}%`

),

chart:null

};

}
function reserveFleetEngine(fleet){

const reserve=

[...fleet.readyVehicles]

.sort(

(a,b)=>

Number(b.Current_SOC)-

Number(a.Current_SOC)

)

.slice(0,10);

return{

text:"Reserve Fleet",

list:

reserve.map(

v=>

`${v.Vehicle_ID}

SOC ${v.Current_SOC}%`

),

chart:null

};

}
function replacementEngine(

batteries

){

const replace=

batteries.filter(

b=>

Number(b.Battery_Health)<80||

Number(b.Predicted_RUL_Months)<=6

);

return{

text:"Battery Replacement",

list:

replace.map(

b=>

`${b.Battery_ID}

Health ${b.Battery_Health}%

RUL ${b.Predicted_RUL_Months} Months`

),

chart:null

};

}
function chargingCostEngine(

fleet,

stations

){

const utilization=

stations.reduce(

(s,v)=>s+

Number(v.Utilization),

0

)/stations.length;

if(utilization>80){

return{

text:"Charging Cost",

list:[

"Delay charging until off-peak hours.",

"Estimated saving 12-18%."

],

chart:null

};

}

return{

text:"Charging Cost",

list:[

"Current charging schedule is optimal."

],

chart:null

};

}
function energySavingEngine(

fleet

){

return{

text:"Energy Saving",

list:[

"Avoid rapid acceleration.",

"Reduce unnecessary charging.",

"Use healthiest batteries for long trips.",

"Rotate fleet evenly."

],

chart:null

};

}
function batteryLifeEngine(

fleet

){

return{

text:"Battery Life",

list:[

"Maintain SOC between 20% and 80%.",

"Reduce fast charging.",

"Avoid extreme temperatures.",

"Schedule preventive maintenance."

],

chart:null

};

}
function fleetKPIEngine(

fleet

){

return{

text:"Fleet KPIs",

list:[

`Average SOH : ${Math.round(fleet.averageSOH)}%`,

`Average SOC : ${Math.round(fleet.averageSOC)}%`,

`Ready Vehicles : ${fleet.readyVehicles.length}`,

`High Risk : ${fleet.highRiskVehicles.length}`

],

chart:null

};

}
// =======================================================
// FLEET HEALTH SCORE ENGINE
// =======================================================

function fleetHealthScoreEngine(fleet){

    let score = 100;

    score -= fleet.highRiskVehicles.length * 2;
    score -= fleet.maintenanceVehicles.length;
    score -= fleet.criticalAlerts.length * 5;

    score = Math.max(0, score);

    let status = "Excellent";

    if(score < 90) status = "Good";
    if(score < 75) status = "Fair";
    if(score < 60) status = "Poor";
    if(score < 40) status = "Critical";

    return{

        text:"Fleet Health Score",

        list:[

            `Overall Score : ${score}/100`,
            `Status : ${status}`,
            `Average SOH : ${Math.round(fleet.averageSOH)}%`,
            `Average SOC : ${Math.round(fleet.averageSOC)}%`

        ],

        chart:null

    };

}
function predictiveFailureEngine(batteries){

    const failures = batteries.filter(b=>

        Number(b.Battery_Health)<75 ||

        Number(b.Predicted_RUL_Months)<=3 ||

        b.Risk_Level==="High"

    );

    return{

        text:"Predicted Failures",

        list:failures.map(b=>

            `${b.Vehicle_ID}
Battery ${b.Battery_ID}
Expected Failure Soon`

        ),

        chart:null

    };

}
function driverPerformanceEngine(drivers){

    const ranking=[...drivers]

    .sort(

        (a,b)=>

        Number(b.Driving_Score)-

        Number(a.Driving_Score)

    );

    return{

        text:"Driver Ranking",

        list:

        ranking.slice(0,10).map(

            d=>

            `${d.Driver_Name}

Score ${d.Driving_Score}`

        ),

        chart:null

    };

}
function utilizationEngine(fleet){

const utilization=

(

fleet.activeVehicles.length/

fleet.totalVehicles

)*100;

return{

text:"Fleet Utilization",

list:[

`Utilization : ${utilization.toFixed(1)}%`,

`Active : ${fleet.activeVehicles.length}`,

`Idle : ${fleet.idleVehicles.length}`,

`Charging : ${fleet.chargingVehicles.length}`

],

chart:null

};

}
function carbonSavingEngine(fleet){

const saved=

fleet.activeVehicles.length*18;

return{

text:"Environmental Impact",

list:[

`Estimated CO₂ Saved : ${saved} kg/day`,

"Compared with diesel fleet.",

"Supports sustainability goals."

],

chart:null

};

}
function warrantyEngine(batteries){

const expiring=

batteries.filter(

b=>

Number(b.Predicted_RUL_Months)<=12

);

return{

text:"Warranty Risk",

list:

expiring.map(

b=>

`${b.Battery_ID}

Warranty Ending Soon`

),

chart:null

};

}
function expansionEngine(fleet){

const ready=fleet.readyVehicles.length;

let recommendation;

if(ready>120)

recommendation="Fleet can expand.";

else if(ready>90)

recommendation="Current fleet is sufficient.";

else

recommendation="Additional vehicles recommended.";

return{

text:"Fleet Expansion",

list:[

recommendation,

`Ready Vehicles : ${ready}`

],

chart:null

};

}
function dailyPlannerEngine(fleet){

return{

text:"Today's AI Plan",

list:[

"1. Dispatch healthy vehicles.",

"2. Charge low SOC vehicles.",

"3. Inspect high-risk batteries.",

"4. Schedule maintenance.",

"5. Review critical alerts."

],

chart:null

};

}
function recommendationEngine(fleet){

const recommendations=[];

if(fleet.highRiskVehicles.length)

recommendations.push(

"Reduce usage of high-risk vehicles."

);

if(fleet.lowBatteryVehicles.length)

recommendations.push(

"Charge low battery vehicles."

);

if(fleet.maintenanceVehicles.length)

recommendations.push(

"Schedule maintenance immediately."

);

if(fleet.averageSOH<90)

recommendations.push(

"Monitor battery degradation."

);

return{

text:"AI Recommendations",

list:recommendations,

chart:null

};

}
function masterDashboard(
    fleet,
    batteries,
    drivers,
    stations,
    alerts
){

    return{

        text:"FleetMind AI Dashboard",

        list:[

            `Fleet Health : ${Math.round(fleet.averageSOH)}%`,
            `Ready Vehicles : ${fleet.readyVehicles.length}`,
            `Critical Alerts : ${fleet.criticalAlerts.length}`,
            `Low Battery : ${fleet.lowBatteryVehicles.length}`,
            `Maintenance : ${fleet.maintenanceVehicles.length}`,
            `High Risk : ${fleet.highRiskVehicles.length}`,
            `Overloaded Stations : ${fleet.overloadedStations.length}`

        ],

        chart:null

    };

}
// =======================================================
// DEMAND FORECAST ENGINE
// =======================================================

function demandForecastEngine(fleet){

    const active = fleet.activeVehicles.length;
    const ready = fleet.readyVehicles.length;

    let forecast = "Stable";

    if(active > ready * 0.9)
        forecast = "High Demand";

    else if(active < ready * 0.5)
        forecast = "Low Demand";

    return{

        text:"Demand Forecast",

        list:[

            `Current Active Vehicles : ${active}`,

            `Ready Vehicles : ${ready}`,

            `Forecast : ${forecast}`,

            forecast==="High Demand"
                ? "Prepare additional vehicles."
                : "Current fleet capacity is sufficient."

        ],

        chart:null

    };

}
function smartDispatchOptimizer(

fleet,
drivers,
routes

){

const vehicles=[...fleet.readyVehicles]

.sort((a,b)=>

Number(b.Current_SOC)+Number(b.Current_SOH)

-

Number(a.Current_SOC)-Number(a.Current_SOH)

);

return{

text:"Smart Dispatch Plan",

list:

vehicles.slice(0,10).map(v=>

`${v.Vehicle_ID}

SOC ${v.Current_SOC}%

SOH ${v.Current_SOH}%`

),

chart:null

};

}
function chargingScheduleEngine(

fleet,
stations

){

const recommendations=[];

fleet.lowBatteryVehicles.forEach(v=>{

recommendations.push(

`${v.Vehicle_ID}

Charge immediately.`

);

});

return{

text:"Charging Schedule",

list:recommendations,

chart:null

};

}
function efficiencyEngine(fleet){

const efficiency=

(

fleet.readyVehicles.length

/

fleet.totalVehicles

)*100;

return{

text:"Fleet Efficiency",

list:[

`Efficiency : ${efficiency.toFixed(1)}%`,

efficiency>85

?

"Fleet operating efficiently."

:

"Fleet efficiency can be improved."

],

chart:null

};

}
function emergencyEngine(

fleet,

alerts

){

const critical=

fleet.criticalAlerts;

return{

text:"Emergency Response",

list:

critical.length

?

critical.map(a=>

`${a.Alert_Type}

Vehicle ${a.Vehicle_ID}`

)

:

["No emergency detected."],

chart:null

};

}
function comparisonEngine(

fleet

){

return{

text:"Fleet Comparison",

list:[

`Ready : ${fleet.readyVehicles.length}`,

`Charging : ${fleet.chargingVehicles.length}`,

`Maintenance : ${fleet.maintenanceVehicles.length}`,

`Idle : ${fleet.idleVehicles.length}`

],

chart:null

};

}
let conversationMemory=[];

function remember(question,answer){

conversationMemory.push({

question,

answer,

time:new Date()

});

if(conversationMemory.length>20)

conversationMemory.shift();

}
function confidenceEngine(score){

let confidence="Low";

if(score>90)

confidence="Very High";

else if(score>75)

confidence="High";

else if(score>60)

confidence="Medium";

return confidence;

}
function explainDecisionEngine(reasons){

return{

text:"Why This Recommendation?",

list:reasons,

chart:null

};

}
function reportEngine(fleet){

return{

text:"Daily Fleet Report",

list:[

`Fleet operated with ${fleet.readyVehicles.length} ready vehicles.`,

`${fleet.highRiskVehicles.length} vehicles require attention.`,

`${fleet.lowBatteryVehicles.length} vehicles need charging.`,

`${fleet.criticalAlerts.length} critical alerts were detected.`

],

chart:null

};

}
function aiOrchestrator(
    intent,
    data
){

    switch(intent){

        case "delivery":
            return deliveryDecisionEngine(data.q,data.fleet);

        case "charging":
            return chargingDecisionEngine(
                data.q,
                data.fleet,
                data.stations
            );

        case "maintenance":
            return maintenanceDecisionEngine(
                data.q,
                data.fleet,
                data.batteries,
                data.alerts
            );

        case "route":
            return routeDecisionEngine(
                data.q,
                data.vehicles,
                data.batteries,
                data.drivers,
                data.routes
            );

        case "executive":
            return executiveDecisionEngine(
                data.fleet,
                data.stations,
                data.alerts
            );

        default:
            return null;
    }

}
// =======================================================
// BATTERY BALANCING ENGINE
// =======================================================

function batteryBalancingEngine(batteries){

    const imbalance = batteries.filter(b =>
        Number(b.Current_SOC) < 30 ||
        Number(b.Current_SOC) > 90
    );

    return{

        text:"Battery Balancing",

        list: imbalance.length
            ? imbalance.map(b =>
                `${b.Vehicle_ID} (${b.Current_SOC}% SOC) needs balancing.`
              )
            : ["All batteries are balanced."],

        chart:null

    };

}
// =======================================================
// FLEET AVAILABILITY ENGINE
// =======================================================

function fleetAvailabilityEngine(fleet){

    const available =
        fleet.readyVehicles.length +
        fleet.idleVehicles.length;

    const percent = (
        available /
        fleet.totalVehicles
    ) * 100;

    return{

        text:"Fleet Availability",

        list:[

            `Available Vehicles : ${available}`,

            `Availability : ${percent.toFixed(1)}%`,

            percent > 80
                ? "Fleet availability is excellent."
                : "Fleet availability is below target."

        ],

        chart:null

    };

}
// =======================================================
// DRIVER ASSIGNMENT ENGINE
// =======================================================

function driverAssignmentEngine(drivers){

    const best = [...drivers]

    .sort(

        (a,b)=>

        Number(b.Driving_Score)-

        Number(a.Driving_Score)

    );

    return{

        text:"Recommended Drivers",

        list:

        best.slice(0,10).map(d=>

            `${d.Driver_Name}
Score ${d.Driving_Score}`

        ),

        chart:null

    };

}
// =======================================================
// IDLE VEHICLE ENGINE
// =======================================================

function idleFleetEngine(fleet){

    return{

        text:"Idle Fleet Optimization",

        list:

        fleet.idleVehicles.map(v=>

            `${v.Vehicle_ID}
Move to high-demand zone.`

        ),

        chart:null

    };

}
// =======================================================
// PEAK LOAD ENGINE
// =======================================================

function peakLoadEngine(stations){

    const peak = stations.filter(s=>

        Number(s.Utilization) > 90

    );

    return{

        text:"Peak Load Analysis",

        list:

        peak.length

        ?

        peak.map(s=>

            `${s.Station_ID}

${s.Utilization}% utilized`

        )

        :

        ["No station is overloaded."],

        chart:null

    };

}
// =======================================================
// VEHICLE RECOMMENDATION ENGINE
// =======================================================

function vehicleRecommendationEngine(fleet){

    const vehicle =

    [...fleet.readyVehicles]

    .sort(

        (a,b)=>

        Number(b.Current_SOC)+

        Number(b.Current_SOH)

        -

        Number(a.Current_SOC)-

        Number(a.Current_SOH)

    )[0];

    return{

        text:"Recommended Vehicle",

        list:[

            `Vehicle : ${vehicle.Vehicle_ID}`,

            `SOC : ${vehicle.Current_SOC}%`,

            `SOH : ${vehicle.Current_SOH}%`

        ],

        chart:null

    };

}
// =======================================================
// ROUTE LOAD BALANCER
// =======================================================

function loadBalancerEngine(routes){

    const sorted =

    [...routes]

    .sort(

        (a,b)=>

        Number(b.Distance)-

        Number(a.Distance)

    );

    return{

        text:"Route Load",

        list:

        sorted.slice(0,10).map(r=>

            `${r.Route_ID}

${r.Distance} km`

        ),

        chart:null

    };

}

// =======================================================
// AI FLEET ADVISOR
// =======================================================

function fleetAdvisorEngine(fleet){

    const advice=[];

    if(fleet.highRiskVehicles.length){

        advice.push(
            "Reduce usage of high-risk vehicles."
        );

    }

    if(fleet.lowBatteryVehicles.length){

        advice.push(
            "Charge low SOC vehicles first."
        );

    }

    if(fleet.overloadedStations.length){

        advice.push(
            "Redistribute charging load."
        );

    }

    if(fleet.maintenanceVehicles.length){

        advice.push(
            "Complete maintenance before dispatch."
        );

    }

    return{

        text:"Fleet Advisor",

        list:advice,

        chart:null

    };

}
// =======================================================
// AUTONOMOUS DECISION ENGINE
// =======================================================

function autonomousDecisionEngine(fleet){

    if(
        fleet.highRiskVehicles.length > 10
    ){

        return{

            text:"Autonomous Decision",

            list:[

                "Suspend high-risk vehicles.",

                "Increase maintenance priority.",

                "Delay non-critical deliveries."

            ],

            chart:null

        };

    }

    return{

        text:"Autonomous Decision",

        list:[

            "Continue normal fleet operation."

        ],

        chart:null

    };

}
// =======================================================
// COMMAND CENTER
// =======================================================

function commandCenterEngine(

fleet,

stations,

alerts

){

return{

text:"FleetMind AI Command Center",

list:[

`Fleet Health : ${Math.round(fleet.averageSOH)}%`,

`Fleet Efficiency : ${fleet.readyVehicles.length}/${fleet.totalVehicles}`,

`High Risk : ${fleet.highRiskVehicles.length}`,

`Critical Alerts : ${fleet.criticalAlerts.length}`,

`Low Battery : ${fleet.lowBatteryVehicles.length}`,

`Maintenance : ${fleet.maintenanceVehicles.length}`,

`Overloaded Stations : ${fleet.overloadedStations.length}`,

"",

"AI Status : READY"

],

chart:null

};

}
// =======================================================
// BATTERY TREND ENGINE
// =======================================================

function batteryTrendEngine(history){

    const trend={};

    history.forEach(r=>{

        const id=r.Battery_ID;

        if(!trend[id])
            trend[id]=[];

        trend[id].push(Number(r.Battery_Health));

    });

    const result=[];

    Object.keys(trend).forEach(id=>{

        const values=trend[id];

        const first=values[0];

        const last=values[values.length-1];

        const diff=last-first;

        let status="Stable";

        if(diff<-5)
            status="Declining";

        else if(diff>5)
            status="Improving";

        result.push(
            `${id} : ${status} (${diff.toFixed(1)}%)`
        );

    });

    return{

        text:"Battery Health Trend",

        list:result,

        chart:null

    };

}
// =======================================================
// TEMPERATURE TREND ENGINE
// =======================================================

function temperatureTrendEngine(history){

    const warnings=[];

    history.forEach(r=>{

        if(Number(r.Temperature)>45){

            warnings.push(

                `${r.Battery_ID} reached ${r.Temperature}°C`

            );

        }

    });

    return{

        text:"Battery Temperature Analysis",

        list:

        warnings.length

        ?

        warnings

        :

        ["No overheating detected."],

        chart:null

    };

}
// =======================================================
// BATTERY STRESS ENGINE
// =======================================================

function stressAnalysisEngine(stress){

    const risky=

    stress.filter(s=>

        Number(s.Stress_Index)>80

    );

    return{

        text:"Battery Stress Analysis",

        list:

        risky.map(r=>

            `${r.Battery_ID}
Stress ${r.Stress_Index}`

        ),

        chart:null

    };

}
// =======================================================
// FLEET HEALTH HISTORY
// =======================================================

function fleetHistoryEngine(history){

    const latest=

    history[history.length-1];

    const oldest=

    history[0];

    return{

        text:"Fleet Health Trend",

        list:[

            `Old Health : ${oldest.Fleet_Health}`,

            `Current Health : ${latest.Fleet_Health}`,

            Number(latest.Fleet_Health)>

            Number(oldest.Fleet_Health)

            ?

            "Fleet health improving."

            :

            "Fleet health declining."

        ],

        chart:null

    };

}
// =======================================================
// VEHICLE UTILIZATION ENGINE
// =======================================================

function utilizationAnalysisEngine(data){

    const low=

    data.filter(v=>

        Number(v.Utilization)<40

    );

    return{

        text:"Vehicle Utilization",

        list:

        low.map(v=>

            `${v.Vehicle_ID}
Only ${v.Utilization}% utilized`

        ),

        chart:null

    };

}
// =======================================================
// AI PREDICTION ENGINE
// =======================================================

function aiPredictionEngine(predictions){

    return{

        text:"AI Predictions",

        list:

        predictions.map(p=>

            `${p.Vehicle_ID}

${p.Prediction}

Confidence ${p.Confidence}%`

        ),

        chart:null

    };

}
// =======================================================
// INSPECTION ENGINE
// =======================================================

function inspectionEngine(reports){

    const failed=

    reports.filter(r=>

        r.Status==="Failed"

    );

    return{

        text:"Inspection Report",

        list:

        failed.map(r=>

            `${r.Vehicle_ID}

${r.Remarks}`

        ),

        chart:null

    };

}
// =======================================================
// MAINTENANCE HISTORY
// =======================================================

function maintenanceHistoryEngine(logs){

    const frequent={};

    logs.forEach(l=>{

        frequent[l.Vehicle_ID]=

        (frequent[l.Vehicle_ID]||0)+1;

    });

    const result=[];

    Object.keys(frequent).forEach(id=>{

        if(frequent[id]>=3){

            result.push(

                `${id}

Repeated Maintenance (${frequent[id]})`

            );

        }

    });

    return{

        text:"Maintenance History",

        list:result,

        chart:null

    };

}
// =======================================================
// SMART INSIGHTS ENGINE
// =======================================================

function smartInsightsEngine(

fleet

){

const insights=[];

if(fleet.averageSOH<90)

insights.push(

"Battery health is gradually declining."

);

if(fleet.lowBatteryVehicles.length>10)

insights.push(

"Large number of vehicles require charging."

);

if(fleet.highRiskVehicles.length>5)

insights.push(

"Maintenance workload will likely increase."

);

if(fleet.readyVehicles.length>100)

insights.push(

"Fleet has sufficient reserve capacity."

);

return{

text:"AI Insights",

list:insights,

chart:null

};

}
// =======================================================
// FLEETMIND AI ASSISTANT
// =======================================================

function fleetAssistantEngine(

fleet,

alerts

){

return{

text:"FleetMind AI Summary",

list:[

`Fleet health is ${Math.round(fleet.averageSOH)}%.`,

`${fleet.readyVehicles.length} vehicles are ready for dispatch.`,

`${fleet.lowBatteryVehicles.length} require charging.`,

`${fleet.highRiskVehicles.length} require immediate attention.`,

`${fleet.criticalAlerts.length} critical alerts are active.`,

"Overall recommendation: Continue operations while prioritizing maintenance and charging."

],

chart:null

};

}
// =======================================================
// BATTERY RANKING ENGINE
// =======================================================

function batteryRankingEngine(batteries){

    const ranked = batteries.map(b => {

        const score =
            Number(b.Battery_Health) * 0.5 +
            Number(b.Current_SOC) * 0.3 +
            Number(b.Predicted_RUL_Months) * 0.2;

        return {
            battery: b,
            score
        };

    });

    ranked.sort((a,b)=>b.score-a.score);

    return {

        text:"Battery Ranking",

        list: ranked.slice(0,10).map(r =>
            `${r.battery.Battery_ID} | Score ${r.score.toFixed(1)}`
        ),

        chart:null

    };

}
// =======================================================
// ROUTE RISK ENGINE
// =======================================================

function routeRiskEngine(routes, vehicles){

    const result = [];

    routes.forEach(route=>{

        const risky = vehicles.filter(v=>

            Number(v.Remaining_Range) <
            Number(route.Distance)

        );

        if(risky.length){

            result.push(

                `${route.Route_ID} : ${risky.length} vehicles cannot complete.`

            );

        }

    });

    return{

        text:"Route Risk Analysis",

        list:result,

        chart:null

    };

}
// =======================================================
// CHARGING QUEUE OPTIMIZER
// =======================================================

function chargingQueueEngine(queue){

    const sorted=[...queue]

    .sort(

        (a,b)=>

        Number(a.Wait_Time)-

        Number(b.Wait_Time)

    );

    return{

        text:"Charging Queue",

        list:

        sorted.map(q=>

            `${q.Vehicle_ID}
Wait ${q.Wait_Time} min`

        ),

        chart:null

    };

}
function driverFatigueEngine(drivers){

    const tired = drivers.filter(d=>

        Number(d.Hours_Driven) > 8

    );

    return{

        text:"Driver Fatigue",

        list:

        tired.map(d=>

            `${d.Driver_Name} exceeds safe driving hours.`

        ),

        chart:null

    };

}
// =======================================================
// VEHICLE LOCATION ENGINE
// =======================================================

function vehicleLocationEngine(locations){

    return{

        text:"Vehicle Locations",

        list:

        locations.slice(0,15).map(l=>

            `${l.Vehicle_ID}

(${l.Latitude}, ${l.Longitude})`

        ),

        chart:null

    };

}
// =======================================================
// OPERATIONAL READINESS ENGINE
// =======================================================

function operationalReadinessEngine(fleet){

    const readiness = (

        fleet.readyVehicles.length /

        fleet.totalVehicles

    ) * 100;

    return{

        text:"Operational Readiness",

        list:[

            `Readiness : ${readiness.toFixed(1)}%`,

            readiness > 85

                ? "Fleet is ready for full operations."

                : "Fleet readiness is below target."

        ],

        chart:null

    };

}
// =======================================================
// MULTI-FACTOR RECOMMENDATION ENGINE
// =======================================================

function recommendationEngine(fleet){

    const recommendations=[];

    if(fleet.lowBatteryVehicles.length)
        recommendations.push({
            priority:1,
            text:"Charge low battery vehicles."
        });

    if(fleet.highRiskVehicles.length)
        recommendations.push({
            priority:2,
            text:"Inspect high-risk batteries."
        });

    if(fleet.maintenanceVehicles.length)
        recommendations.push({
            priority:3,
            text:"Schedule maintenance."
        });

    recommendations.sort((a,b)=>a.priority-b.priority);

    return{

        text:"AI Recommendations",

        list:

        recommendations.map(r=>r.text),

        chart:null

    };

}
// =======================================================
// FLEET SCORECARD
// =======================================================

function fleetScorecardEngine(fleet){

    return{

        text:"Fleet Scorecard",

        list:[

            `Fleet Health : ${Math.round(fleet.averageSOH)}%`,

            `Fleet Readiness : ${fleet.readyVehicles.length}/${fleet.totalVehicles}`,

            `Critical Alerts : ${fleet.criticalAlerts.length}`,

            `High Risk Vehicles : ${fleet.highRiskVehicles.length}`,

            `Low Battery Vehicles : ${fleet.lowBatteryVehicles.length}`

        ],

        chart:null

    };

}
async function answerCopilot(query) {
  const vehicles = await getVehicles();
  const batteries = await getBatteries();
  const drivers = await getDrivers();
  const alerts = await getAlerts();
  const stations = await getChargingStations();
  
const routes = await getRoutes();
  const q = query.toLowerCase();
  const fleet = analyzeFleet(
    vehicles,
    batteries,
    stations,
    alerts
);
const intent=detectIntent(q);
switch(intent){

    case "battery":
        return batteryLifeEngine(batteries);

    case "charging":
        return chargingDecisionEngine(q,fleet, stations);

    case "maintenance":
        return maintenanceDecisionEngine(q,fleet,batteries,alerts);

    case "route":
        return routeDecisionEngine(routes, fleet);

    case "weather":
        return weatherDecisionEngine(fleet);

    case "executive":
        return executiveDecisionEngine(fleet, alerts);

    case "risk":
        return riskDecisionEngine(fleet, alerts);

    case "analytics":
        return fleetHistoryEngine(fleetHealth);

    case "prediction":
        return aiPredictionEngine(predictions);

    case "dispatch":
        return dispatchEngine(fleet);

}
if(intent==="delivery"){

    const result=
        deliveryDecisionEngine(
            q,
            fleet
        );

    if(result)
        return result;

}
if(intent==="charging"){

    const result=
    chargingDecisionEngine(
        q,
        fleet,
        stations
    );

    if(result)
        return result;

}
if(intent==="maintenance"){

    const result=

    maintenanceDecisionEngine(

        q,

        fleet,

        batteries,

        alerts

    );

    if(result)

        return result;

}
if(intent==="weather"){

const result=

weatherDecisionEngine(

q,

fleet

);

if(result)

return result;

}
if(

q.includes("dispatch first")||

q.includes("dispatch recommendation")

){

return dispatchEngine(

fleet,

drivers

);

}
if(intent==="route"){

    const result=
    routeDecisionEngine(

        q,

        vehicles,

        batteries,

        drivers,

        routes

    );

    if(result)
        return result;

}
if(intent==="executive"){

return executiveDecisionEngine(

fleet,

stations,

alerts

);

}
if(intent==="scenario"){

const result=

scenarioEngine(

q,

fleet

);
if(

q.includes("reserve")

){

return reserveFleetEngine(fleet);

}

if(result)

return result;

}


const result = aiOrchestrator(intent,{
    q,
    fleet,
    vehicles,
    batteries,
    drivers,
    stations,
    routes,
    alerts
});

if(result){
    remember(query, result.text);
    return result;
}
const decision = decisionEngine(q, fleet);

if (decision) {
    return decision;
}
  // ====================================
// FOLLOW-UP QUESTIONS
// ====================================

const isFollowUp =

q==="why" ||

q==="why?" ||

q==="how?" ||

q==="how" ||

q==="explain" ||

q==="details" ||

q==="reason";
if(isFollowUp){

    if(lastIntent==="highRiskVehicles"){

        return{

            text:"High Risk Analysis",

            list:lastContext.flatMap(vehicle=>[

                `${vehicle.Vehicle_ID}`,

                `SOH : ${vehicle.Current_SOH}%`,

                `SOC : ${vehicle.Current_SOC}%`,

                `Risk : ${vehicle.Risk_Level}`,

                ""

            ]),

            chart:null

        };

    }

}
if(

isFollowUp &&

lastIntent==="recommendation"

){

    const vehicle = lastContext[0];

    return{

        text:`Why ${vehicle.vehicle.Vehicle_ID} was selected`,

        list:vehicle.reasons,

        chart:null

    };

}
  const recommendationWords = [
    "recommend",
    "best",
    "assign",
    "send",
    "suitable",
    "which vehicle",
    "which ev",
    "recommended"
];

const isRecommendation =
    recommendationWords.some(word =>
        q.includes(word)
    );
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

  const battery = vehicle
    ? batteries.find(
        b => b.Vehicle_ID === vehicle.Vehicle_ID
      )
    : null;

const vehicleAlerts = vehicle
    ? alerts.filter(
        a => a.Vehicle_ID === vehicle.Vehicle_ID
      )
    : [];
    if (
    vehicle &&
    (
        q.includes("tell me") ||
        q.includes("about") ||
        q.includes("summary") ||
        q.includes("details") ||
        q.includes("everything")
    )
) {

    return {

        text: `Vehicle Summary : ${vehicle.Vehicle_ID}`,

        list: [

            `Status : ${vehicle.Current_Status}`,

            `Driver : ${vehicle.Driver_ID}`,

            `Location : ${vehicle.Current_Location}`,

            `Battery : ${vehicle.Battery_ID}`,

            `SOH : ${vehicle.Current_SOH}%`,

            `SOC : ${vehicle.Current_SOC}%`,

            `Temperature : ${battery?.Current_Temperature}°C`,

            `Remaining Range : ${vehicle.Remaining_Range} km`,

            `Risk : ${vehicle.Risk_Level}`,

            `Alerts : ${vehicleAlerts.length}`

        ],

        chart:null

    }

}
if(
    q.includes("highest") &&
    q.includes("temperature")
){

const hottest =
batteries.reduce(
(a,b)=>

Number(a.Current_Temperature)>
Number(b.Current_Temperature)

?a:b
);

return{

text:
`${hottest.Battery_ID} has the highest battery temperature.`,

list:[

`Vehicle : ${hottest.Vehicle_ID}`,

`Temperature : ${hottest.Current_Temperature}°C`,

`Health : ${hottest.Battery_Health}%`

],

chart:null

};

}if(

q.includes("below 80") ||

q.includes("soh below") ||

q.includes("battery health below")

){

const low=

batteries.filter(

b=>Number(b.Battery_Health)<80

);

return{

text:

`${low.length} batteries below 80% SOH.`,

list:

low.map(

b=>

`${b.Battery_ID} (${b.Battery_Health}%)`

),

chart:null

};

}
if(

q.includes("highest") &&

q.includes("soh")

){

const best=

 [...batteries].sort(

(a,b)=>

Number(b.Battery_Health)-

Number(a.Battery_Health)

)[0];

return{

text:

`${best.Battery_ID} has highest SOH.`,

list:[

`Vehicle : ${best.Vehicle_ID}`,

`SOH : ${best.Battery_Health}%`

],

chart:null

};

}
if(

q.includes("lowest") &&

q.includes("rul")

){

const battery=

 [...batteries].sort(

(a,b)=>

Number(a.Predicted_RUL_Months)-

Number(b.Predicted_RUL_Months)

)[0];

return{

text:

`${battery.Battery_ID} has lowest RUL.`,

list:[

`${battery.Predicted_RUL_Months} months`

],

chart:null

};

}
if(

q.includes("highest")&&

q.includes("utilization")

){

const station=
[...stations].sort(

(a,b)=>

Number(b.Utilization)-

Number(a.Utilization)

)[0];

return{

text:

`${station.Station_ID} has highest utilization.`,

list:[

`Location : ${station.Location}`,

`Utilization : ${station.Utilization}%`

],

chart:null

};

}
if(

q.includes("waiting")

||

q.includes("queue")

){

const station=

[...stations].sort(

(a,b)=>

Number(b.Average_Waiting_Time)-

Number(a.Average_Waiting_Time)

)[0];

return{

text:

`${station.Station_ID} has longest waiting time.`,

list:[

`${station.Average_Waiting_Time} minutes`

],

chart:null

};

}
// =======================================================
// FLEET REPORT INTELLIGENCE
// =======================================================

if (
    q.includes("fleet report") ||
    q.includes("fleet analysis") ||
    q.includes("fleet summary report") ||
    q.includes("explain fleet report")
) {

    const active = vehicles.filter(v=>v.Current_Status==="Active").length;
    const charging = vehicles.filter(v=>v.Current_Status==="Charging").length;
    const maintenance = vehicles.filter(v=>v.Current_Status==="In Maintenance").length;
    const highRisk = vehicles.filter(v=>v.Risk_Level==="High").length;

    const avgSOC = Math.round(
        vehicles.reduce((s,v)=>s+Number(v.Current_SOC),0)/vehicles.length
    );

    const avgSOH = Math.round(
        vehicles.reduce((s,v)=>s+Number(v.Current_SOH),0)/vehicles.length
    );

    const avgRange = Math.round(
        vehicles.reduce((s,v)=>s+Number(v.Remaining_Range),0)/vehicles.length
    );

    return{

        text:"Fleet Analysis Report",

        list:[

            `Total Vehicles : ${vehicles.length}`,

            `Active : ${active}`,

            `Charging : ${charging}`,

            `Maintenance : ${maintenance}`,

            `High Risk : ${highRisk}`,

            `Average SOH : ${avgSOH}%`,

            `Average SOC : ${avgSOC}%`,

            `Average Range : ${avgRange} km`

        ],

        chart:null

    };

}
if(
    q.includes("fleet insight") ||
    q.includes("ai fleet")
){

const active=vehicles.filter(v=>v.Current_Status==="Active").length;
const charging=vehicles.filter(v=>v.Current_Status==="Charging").length;
const maintenance=vehicles.filter(v=>v.Current_Status==="In Maintenance").length;
const highRisk=vehicles.filter(v=>v.Risk_Level==="High").length;

return{

text:"AI Fleet Insights",

list:[

`${active} vehicles are operational.`,

`${charging} vehicles are charging.`,

`${maintenance} vehicles require maintenance.`,

`${highRisk} vehicles require immediate attention.`,

"Overall fleet health is stable."

],

chart:null

};

}
if(
q.includes("fleet recommendation") ||
q.includes("fleet recommendations")
){

return{

text:"Fleet Recommendations",

list:[

"Schedule preventive maintenance.",

"Monitor high-risk vehicles.",

"Optimize charging schedules.",

"Improve route planning.",

"Monitor fleet health regularly."

],

chart:null

};

}
// =======================================================
// BATTERY REPORT INTELLIGENCE
// =======================================================

if(

q.includes("battery report") ||

q.includes("battery analysis") ||

q.includes("battery summary")

){

const healthy=batteries.filter(
b=>b.Risk_Level==="Low"
).length;

const medium=batteries.filter(
b=>b.Risk_Level==="Medium"
).length;

const high=batteries.filter(
b=>b.Risk_Level==="High"
).length;

const avgTemp=Math.round(

batteries.reduce(

(s,b)=>s+Number(b.Current_Temperature),0

)/batteries.length

);

return{

text:"Battery Health Report",

list:[

`Total Batteries : ${batteries.length}`,

`Healthy : ${healthy}`,

`Medium Risk : ${medium}`,

`High Risk : ${high}`,

`Average Temperature : ${avgTemp}°C`

],

chart:null

};

}
if(
q.includes("battery insight")||
q.includes("ai battery")
){

const high=batteries.filter(
b=>b.Risk_Level==="High"
).length;

const avgHealth=Math.round(

batteries.reduce(

(s,b)=>s+Number(b.Battery_Health),0

)/batteries.length

);

return{

text:"AI Battery Insights",

list:[

`Average Battery Health : ${avgHealth}%`,

`${high} batteries require attention.`,

"Monitor battery temperature.",

"Reduce excessive fast charging.",

"Track remaining useful life."

],

chart:null

};

}
if(
q.includes("battery recommendation")||
q.includes("battery recommendations")
){

return{

text:"Battery Recommendations",

list:[

"Replace batteries below 80% SOH.",

"Inspect all high-risk batteries.",

"Reduce fast charging cycles.",

"Maintain temperature below 40°C.",

"Monitor RUL every week."

],

chart:null

};

}
// =======================================================
// CHARGING REPORT INTELLIGENCE
// =======================================================

if(

q.includes("charging report")||

q.includes("charging analysis")

){

const available=stations.reduce(

(s,v)=>s+Number(v.Available_Chargers),0

);

const occupied=stations.reduce(

(s,v)=>s+Number(v.Occupied_Chargers),0

);

const utilization=Math.round(

stations.reduce(

(s,v)=>s+Number(v.Utilization),0

)/stations.length

);

return{

text:"Charging Report",

list:[

`Stations : ${stations.length}`,

`Available Chargers : ${available}`,

`Occupied Chargers : ${occupied}`,

`Average Utilization : ${utilization}%`

],

chart:null

};

}
if(
q.includes("charging insight")||
q.includes("ai charging")
){

const overloaded=stations.filter(
s=>Number(s.Utilization)>=85
).length;

return{

text:"AI Charging Insights",

list:[

`${overloaded} overloaded stations.`,

"Monitor waiting time.",

"Distribute charging demand.",

"Balance station utilization."

],

chart:null

};

}
if(
q.includes("charging recommendation")||
q.includes("charging recommendations")
){

return{

text:"Charging Recommendations",

list:[

"Increase charging capacity.",

"Schedule charging off-peak.",

"Balance charger utilization.",

"Reduce waiting queues.",

"Monitor charger health."

],

chart:null

};

}
// =======================================================
// MAINTENANCE REPORT INTELLIGENCE
// =======================================================

if (
    q.includes("maintenance report") ||
    q.includes("maintenance summary") ||
    q.includes("maintenance analysis")
) {

    const maintenance = vehicles.filter(
        v => v.Current_Status === "In Maintenance"
    ).length;

    const preventive = batteries.filter(
        b => Number(b.Battery_Health) >= 70 &&
             Number(b.Battery_Health) < 85
    ).length;

    const critical = batteries.filter(
        b => b.Risk_Level === "High"
    ).length;

    const avgSOH = Math.round(
        batteries.reduce(
            (s,b)=>s+Number(b.Battery_Health),0
        )/batteries.length
    );

    return{

        text:"Maintenance Report",

        list:[

            `Vehicles Under Maintenance : ${maintenance}`,

            `Preventive Maintenance : ${preventive}`,

            `Critical Vehicles : ${critical}`,

            `Average Battery Health : ${avgSOH}%`

        ],

        chart:null

    };

}
if(
    q.includes("maintenance insight") ||
    q.includes("ai maintenance")
){

const maintenance = vehicles.filter(
v=>v.Current_Status==="In Maintenance"
).length;

const critical=batteries.filter(
b=>b.Risk_Level==="High"
).length;

return{

text:"AI Maintenance Insights",

list:[

`${maintenance} vehicles are under maintenance.`,

`${critical} vehicles require immediate attention.`,

"Predictive maintenance reduces downtime.",

"Monitor battery degradation weekly."

],

chart:null

};

}
if(
q.includes("maintenance recommendation")||
q.includes("maintenance recommendations")
){

return{

text:"Maintenance Recommendations",

list:[

"Prioritize high-risk vehicles.",

"Schedule preventive maintenance monthly.",

"Replace aged batteries.",

"Monitor battery temperature.",

"Reduce fleet downtime."

],

chart:null

};

}
// =======================================================
// ALERT INTELLIGENCE
// =======================================================

if(
q.includes("alert report")||

q.includes("alert summary")

){

const critical=alerts.filter(
a=>a.Severity==="Critical"
).length;

const warning=alerts.filter(
a=>a.Severity==="Warning"
).length;

const info=alerts.filter(
a=>a.Severity==="Info"
).length;

return{

text:"Fleet Alert Summary",

list:[

`Total Alerts : ${alerts.length}`,

`Critical : ${critical}`,

`Warning : ${warning}`,

`Info : ${info}`

],

chart:null

};

}
if(

q.includes("latest alerts")||

q.includes("recent alerts")||

q.includes("today alerts")

){

const latest=alerts.slice(0,10);

return{

text:"Recent Alerts",

list:latest.map(

a=>

`${a.Vehicle_ID} - ${a.Alert_Type} (${a.Severity})
${a.Description}`

),

chart:null

};

}
if(

q.includes("critical alerts")||

q.includes("show critical")

){

const critical=alerts.filter(

a=>a.Severity==="Critical"

);

return{

text:`${critical.length} Critical Alerts`,

list:critical.map(

a=>

`${a.Vehicle_ID}
Type : ${a.Alert_Type}
Description : ${a.Description}`

),

chart:null

};

}
// =======================================================
// DASHBOARD AI SUMMARY
// =======================================================

if(

q.includes("dashboard")||

q.includes("today summary")||

q.includes("overall fleet")||

q.includes("how is my fleet")

){

const active=vehicles.filter(
v=>v.Current_Status==="Active"
).length;

const charging=vehicles.filter(
v=>v.Current_Status==="Charging"
).length;

const maintenance=vehicles.filter(
v=>v.Current_Status==="In Maintenance"
).length;

const highRisk=vehicles.filter(
v=>v.Risk_Level==="High"
).length;

const criticalAlerts=alerts.filter(
a=>a.Severity==="Critical"
).length;

const avgSOH=Math.round(

vehicles.reduce(

(s,v)=>s+Number(v.Current_SOH),0

)/vehicles.length

);

const avgUtilization=Math.round(

stations.reduce(

(s,v)=>s+Number(v.Utilization),0

)/stations.length

);

return{

text:"FleetMind AI Dashboard Summary",

list:[

`Vehicles : ${vehicles.length}`,

`Active : ${active}`,

`Charging : ${charging}`,

`Maintenance : ${maintenance}`,

`High Risk : ${highRisk}`,

`Average SOH : ${avgSOH}%`,

`Critical Alerts : ${criticalAlerts}`,

`Charging Utilization : ${avgUtilization}%`,

"Recommendation: Prioritize high-risk vehicles.",

"Recommendation: Balance charging demand.",

"Recommendation: Schedule preventive maintenance."

],

chart:null

};

}
// =======================================================
// ADVANCED DECISION SIMULATOR
// =======================================================

if (
    q.includes("simulation") ||
    q.includes("simulate") ||
    q.includes("scenario") ||
    q.includes("traffic") ||
    q.includes("heat") ||
    q.includes("charger failure") ||
    q.includes("peak delivery") ||
    q.includes("battery aging")
) {

    let scenario = null;
    let scenarioName = "";

    if (q.includes("traffic")) {
        scenario = SIMULATOR_SCENARIOS["heavy-traffic"];
        scenarioName = "Heavy Traffic";
    }

    else if (q.includes("heat")) {
        scenario = SIMULATOR_SCENARIOS["heat-wave"];
        scenarioName = "Heat Wave";
    }

    else if (q.includes("charger")) {
        scenario = SIMULATOR_SCENARIOS["charger-failure"];
        scenarioName = "Charger Failure";
    }

    else if (q.includes("peak")) {
        scenario = SIMULATOR_SCENARIOS["peak-delivery"];
        scenarioName = "Peak Delivery";
    }

    else if (q.includes("aging")) {
        scenario = SIMULATOR_SCENARIOS["battery-aging"];
        scenarioName = "Battery Aging";
    }

    if (!scenario) {

        return{

            text:"Scenario not found.",

            list:[],

            chart:null

        };

    }

    const output=[];

    output.push(`Scenario : ${scenarioName}`);

    output.push("");

    output.push("Cause");

    if(scenarioName==="Heavy Traffic"){

        output.push(
        "Heavy traffic increases stop-and-go driving, causing higher battery consumption."
        );

    }

    else if(scenarioName==="Heat Wave"){

        output.push(
        "Extreme temperature increases battery temperature and reduces efficiency."
        );

    }

    else if(scenarioName==="Charger Failure"){

        output.push(
        "Charging stations become unavailable causing long queues."
        );

    }

    else if(scenarioName==="Peak Delivery"){

        output.push(
        "Delivery demand exceeds normal fleet capacity."
        );

    }

    else{

        output.push(
        "Battery degradation reduces overall fleet performance."
        );

    }

    output.push("");

    output.push("Impact");

    Object.entries(scenario.after).forEach(([k,v])=>{

        output.push(`${k} : ${v}`);

    });

    output.push("");

    output.push("AI Analysis");

    output.push(scenario.aiAnalysis);

    output.push("");

    output.push("Recommendations");

    scenario.recommendations.forEach(r=>{

        output.push(r);

    });

    return{

        text:`Simulation Result : ${scenarioName}`,

        list:output,

        chart:null

    };

}
if(

q.includes("recommendation")||

q.includes("what should i do")||

q.includes("suggestion")||

q.includes("ai recommendation")

){

const highRisk=vehicles.filter(
v=>v.Risk_Level==="High"
).length;

const charging=vehicles.filter(
v=>v.Current_Status==="Charging"
).length;

const maintenance=vehicles.filter(
v=>v.Current_Status==="In Maintenance"
).length;

return{

text:"FleetMind AI Recommendations",

list:[

highRisk>0
?`Replace batteries of ${highRisk} high-risk vehicles.`
:"No critical battery replacement required.",

charging>40
?"Optimize charging schedule."
:"Charging demand is balanced.",

maintenance>0
?`Schedule maintenance for ${maintenance} vehicles.`
:"Maintenance workload is low.",

"Monitor fleet health daily.",

"Track battery temperature continuously.",

"Balance charging station utilization."

],

chart:null

};

}
if(

q.includes("fleet score")||

q.includes("overall score")||

q.includes("health score") ||
q.includes("fleet health score")

){

const avgSOH=Math.round(

vehicles.reduce(

(s,v)=>s+Number(v.Current_SOH),0

)/vehicles.length

);

return{

text:`Fleet Health Score : ${avgSOH}%`,

list:[

avgSOH>=95
?"Excellent Fleet"

:avgSOH>=90
?"Very Good Fleet"

:avgSOH>=80
?"Good Fleet"

:"Needs Improvement"

],

chart:null

};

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
      list: critical.map(a => `${a.Vehicle_ID}
Type : ${a.Alert_Type}
Description : ${a.Description}`),
      chart: null
    };
  }
  if (q.includes("warning alerts")) {

    const warning = alerts.filter(
        a => a.Severity === "Warning"
    );

    return {

        text: `${warning.length} Warning Alerts`,

        list: warning.map(a =>
            `${a.Vehicle_ID}
Type : ${a.Alert_Type}
Description : ${a.Description}`
        ),

        chart: null

    };

}
if (
    q.includes("fleet overview") ||
    q.includes("overview")
) {

    const active = vehicles.filter(v => v.Current_Status === "Active").length;
    const idle = vehicles.filter(v => v.Current_Status === "Idle").length;
    const charging = vehicles.filter(v => v.Current_Status === "Charging").length;
    const maintenance = vehicles.filter(v => v.Current_Status === "In Maintenance").length;

    return {

        text: "Fleet Overview",

        list: [

            `Total Vehicles : ${vehicles.length}`,

            `Active : ${active}`,

            `Idle : ${idle}`,

            `Charging : ${charging}`,

            `Maintenance : ${maintenance}`

        ],

        chart: null

    };

}
if (q.includes("idle vehicle")) {

    const idle = vehicles.filter(
        v => v.Current_Status === "Idle"
    );

    return {

        text: `${idle.length} Idle Vehicles`,

        list: idle.map(v =>
            `${v.Vehicle_ID} (${v.Current_Location})`
        ),

        chart: null

    };

}
if (
    q.includes("lowest battery") ||
    q.includes("lowest soc")
) {

    const vehicle = [...vehicles].sort(
        (a, b) =>
        Number(a.Current_SOC) -
        Number(b.Current_SOC)
    )[0];

    return {

        text: "Vehicle with Lowest Battery",

        list: [

            `Vehicle : ${vehicle.Vehicle_ID}`,

            `SOC : ${vehicle.Current_SOC}%`,

            `SOH : ${vehicle.Current_SOH}%`,

            `Range : ${vehicle.Remaining_Range} km`

        ],

        chart: null

    };

}
if (q.includes("lowest soh")) {

    const battery = [...batteries].sort(
        (a, b) =>
        Number(a.Battery_Health) -
        Number(b.Battery_Health)
    )[0];

    return {

        text: "Lowest Battery Health",

        list: [

            `Battery : ${battery.Battery_ID}`,

            `Vehicle : ${battery.Vehicle_ID}`,

            `SOH : ${battery.Battery_Health}%`

        ],

        chart: null

    };

}
if (
    q.includes("critical") &&
    q.includes("maintenance")
) {

    const critical = vehicles.filter(
        v =>
            v.Current_Status === "In Maintenance" ||
            v.Risk_Level.toLowerCase() === "high"
    );

    return {
        text: "Critical Maintenance Vehicles",
        list: critical.map(v =>
            `${v.Vehicle_ID}
Status : ${v.Current_Status}
Risk : ${v.Risk_Level}`
        ),
        chart: null
    };

}
if (q.includes("occupied chargers")) {

    const occupied = stations.reduce(
        (s, c) =>
        s + Number(c.Occupied_Chargers),
        0
    );

    return {

        text: "Occupied Chargers",

        list: [

            `${occupied} Chargers Currently Occupied`

        ],

        chart: null

    };

}
if (
    q.includes("average charge utilization") ||
    q.includes("average charging utilization")
) {

    const avg = Math.round(

        stations.reduce(
            (s, c) =>
            s + Number(c.Utilization),
            0
        ) / stations.length

    );

    return {

        text: "Average Charging Utilization",

        list: [

            `${avg}%`

        ],

        chart: null

    };

}
if (q.includes("charging station status")) {

    return {

        text: "Charging Station Status",

        list: stations.map(s =>

            `${s.Station_ID}
Available : ${s.Available_Chargers}
Occupied : ${s.Occupied_Chargers}`

        ),

        chart: null

    };

}
if (q.includes("average battery temperature")) {

    const avg = Math.round(

        batteries.reduce(
            (s, b) =>
            s + Number(b.Current_Temperature),
            0
        ) / batteries.length

    );

    return {

        text: "Average Battery Temperature",

        list: [

            `${avg}°C`

        ],

        chart: null

    };

}
if (q.includes("average battery health")) {

    const avg = Math.round(

        batteries.reduce(
            (s, b) =>
            s + Number(b.Battery_Health),
            0
        ) / batteries.length

    );

    return {

        text: "Average Battery Health",

        list: [

            `${avg}%`

        ],

        chart: null

    };

}


// =======================================================
// BATTERY FILTER BY SOH
// =======================================================

const percentMatch = q.match(/(\d+)\s*%?/);

if (
    percentMatch &&
    (q.includes("battery") || q.includes("batteries")) &&
    q.includes("soh")
) {

    const threshold = Number(percentMatch[1]);

    let filtered = [];
    let title = "";

    if (
        q.includes("below") ||
        q.includes("under") ||
        q.includes("less than")
    ) {

        filtered = batteries.filter(
            b => Number(b.Battery_Health) < threshold
        );

        title = `Batteries below ${threshold}% SOH`;

    }
    else if (
        q.includes("above") ||
        q.includes("over") ||
        q.includes("greater than") ||
        q.includes("more than")
    ) {

        filtered = batteries.filter(
            b => Number(b.Battery_Health) > threshold
        );

        title = `Batteries above ${threshold}% SOH`;

    }
    else {
        return{

        text: "Please specify whether you want batteries above or below a SOH value.",

        list: [
            "Example:",
            "• Batteries below 80% SOH",
            "• Batteries above 90% SOH"
        ],

        chart: null

    };
    }

    return {

        text: title,

        list: filtered.length
            ? filtered.map(b =>
                `${b.Battery_ID}
Vehicle : ${b.Vehicle_ID}
SOH : ${b.Battery_Health}%`
            )
            : [`No batteries found.`],

        chart: {
            type: "bar",
            data: filtered.map(b => ({
                name: b.Battery_ID,
                value: Number(b.Battery_Health)
            }))
        }

    };

}
if (q.includes("info alerts")) {

    const info = alerts.filter(
        a => a.Severity === "Info"
    );

    return {

        text: `${info.length} Info Alerts`,

        list: info.map(a =>
            `${a.Vehicle_ID}
Type : ${a.Alert_Type}
Description : ${a.Description}`
        ),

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
    lastIntent = "highRiskVehicles";
    lastContext = highRisk;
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
    q.includes("active vehicle") ||
    q.includes("active vehicles") ||
    q === "active"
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
    (q.includes("medium") && q.includes("risk")) &&
    (q.includes("battery") || q.includes("batteries"))
) {

    const medium = batteries.filter(
        b => b.Risk_Level.toLowerCase() === "medium"
    );

    return {
        text: `${medium.length} Medium Risk Batteries`,
        list: medium.map(b =>
            `${b.Battery_ID}
Vehicle : ${b.Vehicle_ID}
SOH : ${b.Battery_Health}%
Risk : ${b.Risk_Level}`
        ),
        chart: null
    };

}
if (
    (q.includes("high") && q.includes("risk")) &&
    (q.includes("battery") || q.includes("batteries"))
) {

    const high = batteries.filter(
        b => b.Risk_Level.toLowerCase() === "high"
    );

    return {
        text: `${high.length} High Risk Batteries`,
        list: high.map(b =>
            `${b.Battery_ID}
Vehicle : ${b.Vehicle_ID}
SOH : ${b.Battery_Health}%`
        ),
        chart: null
    };

}
if (
    q.includes("overloaded") &&
    (
        q.includes("charging") ||
        q.includes("station") ||
        q.includes("stations")
    )
) {

    const overloaded = stations.filter(
        s => Number(s.Utilization) >= 90
    );

    return {
        text: "Overloaded Charging Stations",
        list: overloaded.length
            ? overloaded.map(s =>
                `${s.Station_ID}
Utilization : ${s.Utilization}%`
            )
            : ["No overloaded charging stations found."],
        chart: null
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
            a => `${a.Vehicle_ID}
Type : ${a.Alert_Type}
Description : ${a.Description}`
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
            `Temperature : ${battery?.Current_Temperature}°C`,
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
        text: `${vehicle.Vehicle_ID} battery temperature is ${battery?.Current_Temperature}°C.`,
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
            `Temperature : ${battery?.Current_Temperature}°C`,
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
  // =======================================================
// HIGHEST REMAINING RANGE
// =======================================================

if (
    q.includes("highest range") ||
    q.includes("longest range") ||
    q.includes("maximum range") ||
    q.includes("remaining range")
) {

    const best = [...vehicles].sort(
        (a, b) =>
            Number(b.Remaining_Range) -
            Number(a.Remaining_Range)
    )[0];

    return {
        text: `${best.Vehicle_ID} has the highest remaining range.`,
        list: [
            `Remaining Range : ${best.Remaining_Range} km`,
            `Battery Health : ${best.Current_SOH}%`,
            `Battery Charge : ${best.Current_SOC}%`,
            `Status : ${best.Current_Status}`
        ],
        chart: null
    };

}

// =======================================================
// VEHICLE WITH MOST ALERTS
// =======================================================

if (
    q.includes("highest alerts") ||
    q.includes("most alerts") ||
    (q.includes("vehicle") && q.includes("alerts"))
) {

    const alertCount = {};

    alerts.forEach(a => {
        if (!alertCount[a.Vehicle_ID]) {
            alertCount[a.Vehicle_ID] = {
                total: 0,
                Critical: 0,
                Warning: 0,
                Info: 0
            };
        }

        alertCount[a.Vehicle_ID].total++;

        if (a.Severity === "Critical")
            alertCount[a.Vehicle_ID].Critical++;

        else if (a.Severity === "Warning")
            alertCount[a.Vehicle_ID].Warning++;

        else if (a.Severity === "Info")
            alertCount[a.Vehicle_ID].Info++;
    });

    const best = Object.entries(alertCount)
        .sort((a, b) => b[1].total - a[1].total)[0];

    const vehicleId = best[0];
    const stats = best[1];

    const vehicle = vehicles.find(v => v.Vehicle_ID === vehicleId);

    let recommendation = "Vehicle is operating normally.";

    if (stats.Critical > 0) {
        recommendation = "This vehicle should be inspected immediately.";
    } else if (stats.Warning > 0) {
        recommendation = "Schedule a maintenance inspection soon.";
    }

    return {

        text: "Vehicle with the Most Alerts",

        list: [

            `Vehicle : ${vehicleId}`,

            `Driver : ${vehicle?.Driver_ID || "N/A"}`,

            `Alert Count : ${stats.total}`,

            "",

            "Severity :",

            `• Critical : ${stats.Critical}`,

            `• Warning : ${stats.Warning}`,

            `• Info : ${stats.Info}`,

            "",

            "Recommendation:",

            recommendation

        ],

        chart: {
            type: "bar",
            data: [
                { name: "Critical", value: stats.Critical },
                { name: "Warning", value: stats.Warning },
                { name: "Info", value: stats.Info }
            ]
        }

    };

}

// =======================================================
// MEDIUM RISK BATTERIES
// =======================================================

if (
    q.includes("medium") &&
    q.includes("risk") &&
    (q.includes("battery") || q.includes("batteries"))
) {

    const medium = batteries.filter(
        b => b.Risk_Level.toLowerCase() === "medium"
    );

    return {

        text: "Medium Risk Batteries",

        list: medium.length
            ? medium.map(b =>

                `${b.Battery_ID}
Vehicle : ${b.Vehicle_ID}
SOH : ${b.Battery_Health}%
Temperature : ${b.Current_Temperature}°C
RUL : ${b.Predicted_RUL_Months} Months`

            )
            : ["No medium risk batteries found."],

        chart: {
            type: "bar",
            data: medium.map(b => ({
                name: b.Battery_ID,
                value: Number(b.Battery_Health)
            }))
        }

    };

}
// =======================================================
// TOP N VEHICLES
// =======================================================

const topVehicleMatch = q.match(/top\s+(\d+)\s+vehicles?/i);

if (
    topVehicleMatch ||
    q.includes("top vehicles") ||
    q.includes("best vehicles") ||
    q.includes("highest scoring vehicles")
) {

    const limit = topVehicleMatch
        ? Number(topVehicleMatch[1])
        : 10;

    const topVehicles = [...vehicles]
        .sort((a, b) => {

            const scoreA =
                Number(a.Current_SOH || 0) * 0.4 +
                Number(a.Current_SOC || 0) * 0.3 +
                Number(a.Remaining_Range || 0) * 0.3;

            const scoreB =
                Number(b.Current_SOH || 0) * 0.4 +
                Number(b.Current_SOC || 0) * 0.3 +
                Number(b.Remaining_Range || 0) * 0.3;

            return scoreB - scoreA;

        })
        .slice(0, limit);

    return {

        text: `Top ${limit} Fleet Vehicles`,

        list: topVehicles.map((v, index) =>
            `#${index + 1} ${v.Vehicle_ID}
SOH : ${v.Current_SOH}%
SOC : ${v.Current_SOC}%
Range : ${v.Remaining_Range} km
Status : ${v.Current_Status}`
        ),

        chart: {

            type: "bar",

            data: topVehicles.map(v => ({

                name: v.Vehicle_ID,

                value: Number(v.Current_SOH)

            }))

        }

    };

}
// =======================================================
// TOP N BATTERIES
// =======================================================

const topBatteryMatch = q.match(/top\s+(\d+)\s+batter(y|ies)/i);

if (
    topBatteryMatch ||
    q.includes("top batteries") ||
    q.includes("best batteries")
) {

    const limit = topBatteryMatch
        ? Number(topBatteryMatch[1])
        : 10;

    const topBatteries = [...batteries]
        .sort((a, b) =>
            Number(b.Battery_Health) -
            Number(a.Battery_Health)
        )
        .slice(0, limit);

    return {

        text: `Top ${limit} Batteries`,

        list: topBatteries.map((b, index) =>
            `#${index + 1} ${b.Battery_ID}
Vehicle : ${b.Vehicle_ID}
SOH : ${b.Battery_Health}%
Temperature : ${b.Current_Temperature}°C
Risk : ${b.Risk_Level}`
        ),

        chart: {

            type: "bar",

            data: topBatteries.map(b => ({
                name: b.Battery_ID,
                value: Number(b.Battery_Health)
            }))

        }

    };

}
// =======================================================
// TOP N CHARGING STATIONS
// =======================================================

const topStationMatch = q.match(/top\s+(\d+)\s+charging\s+stations?/i);

if (
    topStationMatch ||
    q.includes("top charging stations") ||
    q.includes("best charging stations")
) {

    const limit = topStationMatch
        ? Number(topStationMatch[1])
        : 10;

    const topStations = [...stations]
        .sort((a, b) =>
            Number(b.Utilization) -
            Number(a.Utilization)
        )
        .slice(0, limit);

    return {

        text: `Top ${limit} Charging Stations`,

        list: topStations.map((s, index) =>
            `#${index + 1} ${s.Station_ID}
Location : ${s.Location}
Utilization : ${s.Utilization}%
Available Chargers : ${s.Available_Chargers}
Occupied Chargers : ${s.Occupied_Chargers}`
        ),

        chart: {

            type: "bar",

            data: topStations.map(s => ({
                name: s.Station_ID,
                value: Number(s.Utilization)
            }))

        }

    };

}
// =======================================================
// UNIVERSAL TOP N RANKING
// =======================================================

const topMatch = q.match(/^(?:show\s+)?(?:the\s+)?top\s+(\d+)\s+(vehicles?|batter(?:y|ies)|charging\s+stations?)(?:\s+by\s+(.+))?$/i);

if (topMatch) {

    const limit = Number(topMatch[1]);

    const entity = topMatch[2].toLowerCase();

    const metric = (topMatch[4] || "").toLowerCase().trim();

    let data = [];
    let title = "";
    let valueField = "";
    let labelField = "";

    // ==========================
    // VEHICLES
    // ==========================

    if (entity.includes("vehicle")) {

        data = [...vehicles];
        labelField = "Vehicle_ID";

        if (
            metric.includes("range")
        ) {

            valueField = "Remaining_Range";
            title = `Top ${limit} Vehicles by Range`;

        }

        else if (
            metric.includes("soc") ||
            metric.includes("battery")
        ) {

            valueField = "Current_SOC";
            title = `Top ${limit} Vehicles by SOC`;

        }

        else if (
            metric.includes("soh") ||
            metric.includes("health")
        ) {

            valueField = "Current_SOH";
            title = `Top ${limit} Vehicles by SOH`;

        }

        else {

            valueField = "Current_SOH";
            title = `Top ${limit} Vehicles`;

        }

    }

    // ==========================
    // BATTERIES
    // ==========================

    else if (entity.includes("batter")) {

        data = [...batteries];
        labelField = "Battery_ID";

        if (
            metric.includes("temperature")
        ) {

            valueField = "Current_Temperature";
            title = `Top ${limit} Batteries by Temperature`;

        }

        else if (
            metric.includes("rul")
        ) {

            valueField = "Predicted_RUL_Months";
            title = `Top ${limit} Batteries by RUL`;

        }

        else {

            valueField = "Battery_Health";
            title = `Top ${limit} Batteries by SOH`;

        }

    }

    // ==========================
    // CHARGING STATIONS
    // ==========================

    else {

        data = [...stations];
        labelField = "Station_ID";

        if (
            metric.includes("available")
        ) {

            valueField = "Available_Chargers";
            title = `Top ${limit} Charging Stations by Available Chargers`;

        }

        else {

            valueField = "Utilization";
            title = `Top ${limit} Charging Stations by Utilization`;

        }

    }

    const sorted = data
        .sort(
            (a,b)=>
            Number(b[valueField])-
            Number(a[valueField])
        )
        .slice(0,limit);

    return{

        text:title,

        list:sorted.map((item,index)=>

`#${index+1} ${item[labelField]}
${valueField} : ${item[valueField]}`

        ),

        chart:{

            type:"bar",

            data:sorted.map(item=>({

                name:item[labelField],

                value:Number(item[valueField])

            }))

        }

    };

}
// =======================================================
// HIGH RISK BATTERIES
// =======================================================

if (
    q.includes("high") &&
    q.includes("risk") &&
    (q.includes("battery") || q.includes("batteries"))
) {

    const high = batteries.filter(
        b => b.Risk_Level.toLowerCase() === "high"
    );

    return {

        text: "High Risk Batteries",

        list: high.length
            ? high.map(b =>

                `${b.Battery_ID}
Vehicle : ${b.Vehicle_ID}
SOH : ${b.Battery_Health}%
Temperature : ${b.Current_Temperature}°C
RUL : ${b.Predicted_RUL_Months} Months`

            )
            : ["No high risk batteries found."],

        chart: {
            type: "bar",
            data: high.map(b => ({
                name: b.Battery_ID,
                value: Number(b.Battery_Health)
            }))
        }

    };

}
// =======================================================
// OVERLOADED CHARGING STATIONS
// =======================================================

if (
    q.includes("overloaded") &&
    (
        q.includes("charging") ||
        q.includes("charger") ||
        q.includes("station") ||
        q.includes("stations")
    )
) {

    const overloaded = stations.filter(
        s => Number(s.Utilization) >= 90
    );

    return {

        text: "Overloaded Charging Stations",

        list: overloaded.length
            ? overloaded.map(s =>

                `${s.Station_ID}
Location : ${s.Location}
Utilization : ${s.Utilization}%
Occupied Chargers : ${s.Occupied_Chargers}
Available Chargers : ${s.Available_Chargers}`

            )
            : ["No overloaded charging stations found."],

        chart: {
            type: "bar",
            data: overloaded.map(s => ({
                name: s.Station_ID,
                value: Number(s.Utilization)
            }))
        }

    };

}
// =======================================================
// CRITICAL MAINTENANCE
// =======================================================

if (
    q.includes("critical") &&
    q.includes("maintenance")
) {

    const critical = vehicles.filter(

        v =>
            v.Current_Status === "In Maintenance" ||
            v.Risk_Level.toLowerCase() === "high"

    );

    return {

        text: "Critical Maintenance Vehicles",

        list: critical.length
            ? critical.map(v =>

                `${v.Vehicle_ID}
Status : ${v.Current_Status}
Risk Level : ${v.Risk_Level}
Battery SOH : ${v.Current_SOH}%
SOC : ${v.Current_SOC}%`

            )
            : ["No critical maintenance vehicles found."],

        chart: {
            type: "bar",
            data: critical.map(v => ({
                name: v.Vehicle_ID,
                value: Number(v.Current_SOH)
            }))
        }

    };

}


// =======================================================
// MOST AVAILABLE CHARGERS
// =======================================================

if(

q.includes("available chargers")||

q.includes("most available chargers")

){

const station=[...stations].sort(

(a,b)=>

Number(b.Available_Chargers)-

Number(a.Available_Chargers)

)[0];

return{

text:`${station.Station_ID} has the most available chargers.`,

list:[

`Location : ${station.Location}`,

`Available Chargers : ${station.Available_Chargers}`,

`Occupied Chargers : ${station.Occupied_Chargers}`

],

chart:null

};

}
// =======================================================
// COMPARE TWO VEHICLES
// =======================================================

const compareWords = [
    "compare",
    "comparison",
    "better",
    "best",
    "difference",
    "between",
    "vs",
    "versus"
];
const hasCompare = compareWords.some(word => q.includes(word));

const compareMatch = q.match(/fv-\d{4}/gi);

if (hasCompare && compareMatch && compareMatch.length === 2) {

    const v1 = vehicles.find(
        v => v.Vehicle_ID.toUpperCase() === compareMatch[0].toUpperCase()
    );

    const v2 = vehicles.find(
        v => v.Vehicle_ID.toUpperCase() === compareMatch[1].toUpperCase()
    );

    if (v1 && v2) {

        let score1 = 0;
        let score2 = 0;

        // Compare SOH
        if (Number(v1.Current_SOH) > Number(v2.Current_SOH))
            score1++;
        else if (Number(v2.Current_SOH) > Number(v1.Current_SOH))
            score2++;

        // Compare SOC
        if (Number(v1.Current_SOC) > Number(v2.Current_SOC))
            score1++;
        else if (Number(v2.Current_SOC) > Number(v1.Current_SOC))
            score2++;

        // Compare Remaining Range
        if (Number(v1.Remaining_Range) > Number(v2.Remaining_Range))
            score1++;
        else if (Number(v2.Remaining_Range) > Number(v1.Remaining_Range))
            score2++;

        let conclusion = "";

        if (score1 > score2) {
            conclusion = `${v1.Vehicle_ID} has better overall battery health, charge level and remaining range.`;
        }
        else if (score2 > score1) {
            conclusion = `${v2.Vehicle_ID} has better overall battery health, charge level and remaining range.`;
        }
        else {
            conclusion = "Both vehicles have similar overall performance.";
        }

        return {

            text: "Vehicle Comparison",

            list: [

                `${v1.Vehicle_ID}`,

                `SOH : ${v1.Current_SOH}%`,

                `SOC : ${v1.Current_SOC}%`,

                `Range : ${v1.Remaining_Range} km`,

                `Status : ${v1.Current_Status}`,

                `Risk : ${v1.Risk_Level}`,

                "",

                `${v2.Vehicle_ID}`,

                `SOH : ${v2.Current_SOH}%`,

                `SOC : ${v2.Current_SOC}%`,

                `Range : ${v2.Remaining_Range} km`,

                `Status : ${v2.Current_Status}`,

                `Risk : ${v2.Risk_Level}`,

                "",

                `AI Conclusion:`,

                conclusion

            ],

            chart: {
                type: "bar",
                data: [
                    {
                        name: v1.Vehicle_ID,
                        value: Number(v1.Current_SOH)
                    },
                    {
                        name: v2.Vehicle_ID,
                        value: Number(v2.Current_SOH)
                    }
                ]
            }

        };

    }

}
// ======================================================
// WHY IS VEHICLE HIGH RISK
// ======================================================



if (
    vehicleMatch &&
    (
        q.includes("why") ||
        q.includes("reason") ||
        q.includes("high risk") ||
        q.includes("risk")
    )
){

    const vehicleId = vehicleMatch[0].toUpperCase();

    lastVehicle = vehicleId;

    const vehicle =
        vehicles.find(
            v=>v.Vehicle_ID.toUpperCase()===vehicleId
        );

    const battery =
        batteries.find(
            b=>b.Vehicle_ID.toUpperCase()===vehicleId
        );

    if(!vehicle || !battery){

        return{

            text:`Vehicle ${vehicleId} not found.`,

            list:[],

            chart:null

        };

    }

    const reasons=[];

    if(Number(battery.Battery_Health)<70)
        reasons.push(
            `Battery Health is only ${battery.Battery_Health}%`
        );

    if(Number(battery.Current_Temperature)>40)
        reasons.push(
            `Battery Temperature is ${battery.Current_Temperature}°C`
        );

    if(
        battery.Risk_Level==="High"
    )
        reasons.push(
            "Battery is classified as High Risk"
        );

    if(
        Number(battery.Predicted_RUL_Months)<8
    )
        reasons.push(
            `Remaining Useful Life is only ${battery.Predicted_RUL_Months} months`
        );

    return{

        text:`Why ${vehicleId} is High Risk`,

        list:[

            `Vehicle : ${vehicle.Vehicle_ID}`,

            `Current SOH : ${battery.Battery_Health}%`,

            `Temperature : ${battery.Current_Temperature}°C`,

            `Risk Level : ${battery.Risk_Level}`,

            "",

            "Reason:",

            ...reasons,

            "",

            "AI Recommendation:",

            "• Schedule preventive maintenance",

            "• Avoid long-distance routes",

            "• Avoid repeated fast charging"

        ],

        chart:{
            type:"bar",
            data:[
                {
                    name:"SOH",
                    value:Number(battery.Battery_Health)
                },
                {
                    name:"Temperature",
                    value:Number(battery.Current_Temperature)
                }
            ]
        }

    };

}
// ======================================================
// FOLLOW UP : WHY?
// ======================================================

if(
    q==="why" &&
    lastVehicle
){

    const battery=
    batteries.find(
        b=>b.Vehicle_ID===lastVehicle
    );

    if(!battery){

        return{

            text:"Previous vehicle not found.",

            list:[],

            chart:null

        };

    }

    const reasons=[];

    if(Number(battery.Battery_Health)<70)
        reasons.push(
            `SOH is ${battery.Battery_Health}%`
        );

    if(Number(battery.Current_Temperature)>40)
        reasons.push(
            `Temperature reached ${battery.Current_Temperature}°C`
        );

    if(battery.Risk_Level==="High")
        reasons.push(
            "Battery has High Risk classification"
        );

    return{

        text:`Reason for ${lastVehicle}`,

        list:reasons,

        chart:null

    };

}
// ======================================================
// HEAT WAVE OPERATIONAL DECISION
// ======================================================

if (
    (q.includes("heat") || q.includes("weather")) &&
    (
        q.includes("delay") ||
        q.includes("delivery") ||
        q.includes("deliveries") ||
        q.includes("tomorrow") ||
        q.includes("should")
    )
){

    const highRisk =
        batteries.filter(
            b=>b.Risk_Level==="High"
        ).length;

    const hotBatteries =
        batteries.filter(
            b=>Number(b.Current_Temperature)>=40
        ).length;

    const overloadedChargers =
        stations.filter(
            c=>Number(c.Utilization)>=90
        ).length;

    const avgSOH =
        (
            batteries.reduce(
                (sum,b)=>sum+Number(b.Battery_Health),
                0
            )/
            batteries.length
        ).toFixed(1);

    let decision="";
    let risk="";

    if(
        hotBatteries>=10 ||
        highRisk>=5 ||
        overloadedChargers>=3
    ){

        decision=
        "Delay non-priority deliveries during afternoon hours.";

        risk="HIGH";

    }
    else{

        decision=
        "Operations can continue with minor precautions.";

        risk="MEDIUM";

    }

    return{

        text:"AI Operational Recommendation",

        list:[

            "Weather Forecast",

            "• Heat wave expected tomorrow",

            "",

            "Fleet Analysis",

            `• Average Battery SOH : ${avgSOH}%`,

            `• High Risk Batteries : ${highRisk}`,

            `• Batteries above 40°C : ${hotBatteries}`,

            `• Charging Stations above 90% utilization : ${overloadedChargers}`,

            "",

            "Potential Impact",

            "• Reduced driving range",

            "• Higher battery temperatures",

            "• Increased charging queue",

            "",

            "AI Recommendation",

            decision,

            "",

            "Suggested Actions",

            "• Assign healthy vehicles to long routes",

            "• Use high-risk vehicles only for local trips",

            "• Avoid fast charging during peak afternoon",

            "• Charge vehicles early morning",

            "",

            `Overall Risk Level : ${risk}`

        ],

        chart:{
            type:"bar",
            data:[
                {
                    name:"High Risk",
                    value:highRisk
                },
                {
                    name:"Hot Batteries",
                    value:hotBatteries
                },
                {
                    name:"Busy Chargers",
                    value:overloadedChargers
                }
            ]
        }

    };

}
if(

    q.includes("heat") ||
    q.includes("weather") ||
    q.includes("forecast")

){

    const avgSOH =

        batteries.reduce(

            (s,b)=>s+Number(b.Battery_Health),

            0

        )/batteries.length;

    const avgTemp =

        batteries.reduce(

            (s,b)=>s+Number(b.Current_Temperature),

            0

        )/batteries.length;

    const highRisk =

        batteries.filter(

            b=>b.Risk_Level==="High"

        ).length;

    const overloaded =

        stations.filter(

            c=>Number(c.Utilization)>=90

        ).length;

    const prediction =

        getFleetPrediction(

            avgTemp,

            avgSOH,

            highRisk

        );

    let recommendation=[];

    if(prediction.maintenanceRisk==="Critical"){

        recommendation=[

            "Delay long-distance deliveries",

            "Schedule preventive maintenance",

            "Avoid fast charging",

            "Charge vehicles before 8 AM",

            "Deploy reserve vehicles"

        ];

    }

    else if(prediction.maintenanceRisk==="High"){

        recommendation=[

            "Operate only healthy vehicles",

            "Reduce afternoon routes",

            "Monitor battery temperature"

        ];

    }

    else{

        recommendation=[

            "Fleet can operate normally",

            "Continue battery monitoring"

        ];

    }

    return{

        text:"Fleet AI Forecast",

        list:[

            "Weather Analysis",

            `Average Battery Temperature : ${avgTemp.toFixed(1)}°C`,

            `Average Battery Health : ${avgSOH.toFixed(1)}%`,

            `High Risk Batteries : ${highRisk}`,

            `Busy Charging Stations : ${overloaded}`,

            "",

            "AI Prediction",

            `Battery temperature may increase by ${prediction.batteryRise}°C`,

            `Driving range may reduce by ${prediction.rangeLoss}%`,

            `Charging demand may increase by ${prediction.chargingIncrease}%`,

            `Maintenance Risk : ${prediction.maintenanceRisk}`,

            "",

            "Recommended Actions",

            ...recommendation

        ],

        chart:{

            type:"bar",

            data:[

                {

                    name:"Range Loss",

                    value:prediction.rangeLoss

                },

                {

                    name:"Charging",

                    value:prediction.chargingIncrease

                },

                {

                    name:"Battery Rise",

                    value:prediction.batteryRise

                }

            ]

        }

    };

}
// ======================================================
// SMART VEHICLE RECOMMENDATION
// ======================================================

const routeMatch = query.match(/from\s+(.+?)\s+to\s+(.+)/i);
const destinationMatch = query.match(
    /(?:to|for)\s+([a-zA-Z0-9-\s]+)\??$/i
);

if (
    (routeMatch || destinationMatch) &&
    isRecommendation
    
) {

    let route;
    let destination = "";
    const routeIdMatch = query.match(/\bRT-\d{3}\b/i);

    if (routeIdMatch) {

    route = routes.find(r =>
        r.Route_ID.trim().toUpperCase() === routeIdMatch[0].toUpperCase()
    );

}
else if (routeMatch) {

    const start = routeMatch[1].trim();
    destination = routeMatch[2].trim().replace(/\?$/, "");

    route = routes.find(r =>
        r.Start.toLowerCase() === start.toLowerCase() &&
        r.Destination.toLowerCase().includes(destination.toLowerCase())
    );

}
else {

    destination = destinationMatch[1].trim().replace(/\?$/, "");

    route = routes.find(r =>
        r.Destination.toLowerCase().includes(destination.toLowerCase())
    );

}

    if (!route) {

    const matchingRoutes = routes.filter(r =>
        r.Destination.toLowerCase().includes(destination.toLowerCase()) ||
        destination.toLowerCase().includes(r.Destination.toLowerCase())
    );

    if (matchingRoutes.length > 0) {

        return {

            text: `No direct route found for "${destination}".`,

            list: [

                "Available routes:",

                "",

                ...matchingRoutes.map(r =>
                    `${r.Start} → ${r.Destination}
Distance : ${r.Distance} km
Traffic : ${r.Traffic_Level}
Expected Time : ${r.Expected_Time}`
                ),

                "",

                "Try asking:",

                ...matchingRoutes.slice(0,3).map(r =>
                    `Recommend a vehicle from ${r.Start} to ${r.Destination}`
                )

            ],

            chart: {

                type: "bar",

                data: matchingRoutes.map(r => ({

                    name: r.Start,

                    value: Number(r.Distance)

                }))

            }

        };

    }

    return {

        text: `No routes found for "${destination}".`,

        list: [

            "Available destinations:",

            "",

            ...[...new Set(routes.map(r => r.Destination))]
                .sort()
                .slice(0,15)

        ],

        chart: null

    };

}

    const recommendations = vehicles.filter(vehicle => {
        return vehicle.Current_Status === "Active" ||
        vehicle.Current_Status === "Idle"
    })
    .map(vehicle => {


        const battery = batteries.find(
            b => b.Vehicle_ID === vehicle.Vehicle_ID
        );

        const driver = drivers.find(
            d => d.Driver_ID === vehicle.Driver_ID
        );

        let score = 50;
        const reasons = [];

        // Battery Health
        if (battery) {

            score += Number(battery.Battery_Health) * 0.2;

            if (battery.Risk_Level === "Low") {
                score += 15;
                reasons.push("Low battery risk");
            }

            if (battery.Risk_Level === "Medium") {
                score += 5;
            }

            if (battery.Risk_Level === "High") {
                score -= 30;
                reasons.push("High battery risk");
            }
        }

        // Battery Charge
        score += Number(vehicle.Current_SOC || 0) * 0.15;

        if (Number(vehicle.Current_SOC) > 80) {
            reasons.push("High battery charge");
        }

        // Remaining Range
        const range = Number(vehicle.Remaining_Range || 0);
const distance = Number(route.Distance);

const extraRange = range - distance;

if (range < distance) {

    score -= 100;
    reasons.push("Cannot complete trip");

}
else if (extraRange <= 20) {

    score += 25;
    reasons.push("Ideal range for this route");

}
else if (extraRange <= 80) {

    score += 18;
    reasons.push("Well suited for this route");

}
else if (extraRange <= 150) {

    score += 10;
    reasons.push("Extra range available");

}
else {

    score += 2;
    reasons.push("More range than required");

}
// Vehicle Location
if (
    vehicle.Current_Location &&
    vehicle.Current_Location.toLowerCase() ===
    route.Start.toLowerCase()
) {

    score += 30;
    reasons.push("Already at route start");

}
else {

    score -= 15;
    reasons.push("Vehicle needs repositioning");

}

        // Driver Score
        if (driver) {

            score += Number(driver.Driving_Score || 0) * 0.15;

            if (Number(driver.Driving_Score) >= 90) {
                reasons.push("Experienced driver");
            }

        }

        // Traffic Penalty
        if (route.Traffic_Level === "High") {
            score -= 5;
            reasons.push("Heavy traffic expected");
        }

        return {
            vehicle,
            battery,
            driver,
            score: Math.round(score),
            reasons
        };

    });

    recommendations.sort((a, b) => b.score - a.score);

    console.log("Recommendations Count:", recommendations.length);
    const top = recommendations.slice(0, 3);
    console.log("Top:", top);
    lastIntent = "recommendation";
lastContext = top;
    return {

        text: `AI Vehicle Recommendation`,

        list: [

            `Route : ${route.Start}`,
            `Destination : ${route.Destination}`,
            `Distance : ${route.Distance} km`,
            `Traffic : ${route.Traffic_Level}`,
            `Expected Time : ${route.Expected_Time}`,
            "",

            ...top.flatMap((v, index) => [

                `#${index + 1} ${v.vehicle.Vehicle_ID}`,
                `AI Score : ${v.score}/100`,
                `Remaining Range : ${v.vehicle.Remaining_Range} km`,
                `Battery Health : ${v.vehicle.Current_SOH}%`,
                `Battery Charge : ${v.vehicle.Current_SOC}%`,
                ...v.reasons,
                ""

            ])

        ],

        chart: {

            type: "bar",

            data: top.map(v => ({

                name: v.vehicle.Vehicle_ID,

                value: v.score

            }))

        }

    };

}
const maintenanceMatch =
    query.match(/schedule maintenance for (FV-\d{4})/i);
if (maintenanceMatch) {

    const vehicle = vehicles.find(
        v =>
            v.Vehicle_ID.toUpperCase() ===
            maintenanceMatch[1].toUpperCase()
    );

    if (!vehicle) {
        return {
            text: "Vehicle not found.",
            list: [],
            chart: null
        };
    }

    return {

        text: "Maintenance Scheduled",

        list: [

            `Vehicle : ${vehicle.Vehicle_ID}`,
            `Current Status : ${vehicle.Current_Status}`,
            "",
            "Maintenance request created.",
            "Technician assigned.",
            "Inspection scheduled for tomorrow."

        ],

        chart: null

    };

}


  //Fallback
  const active = vehicles.filter(v => v.Current_Status === "Active").length;
  const charging = vehicles.filter(v => v.Current_Status === "Charging").length;
  const highRisk = vehicles.filter(v => v.Risk_Level === "High").length;
  return {
   text: `Sorry! This question is outside the scope of FleetMind AI. Please ask only EV fleet management related questions."`,

   list: [],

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
function drawTable(doc, headers, rows,columnWidths =[70,70,160,70,130] ) {

  const startX = 50;
  let y = doc.y;

  
  const rowHeight = 20;
  const headerHeight = 22;

   
  // Header
  doc.font("Helvetica-Bold").fontSize(10);

  let x = startX;

  headers.forEach((header, i) => {
    doc.rect(x, y, columnWidths[i], 22).stroke();
    doc.text(header, x + 5, y + 7, {
      width: columnWidths[i] - 10,
      align: "center"
    });
    x += columnWidths[i];
  });

  y += 22;

  // Rows
  doc.font("Helvetica").fontSize(9);

  rows.forEach(row => {

    // Move entire row to next page if it won't fit
    if (y + rowHeight > doc.page.height - 70) {

        doc.addPage();
        y = 50;

        // Draw header again
        let hx = startX;

        doc.font("Helvetica-Bold").fontSize(10);

        headers.forEach((header, i) => {

            doc.rect(hx, y, columnWidths[i], headerHeight).stroke();

            doc.text(header, hx + 5, y + 7, {
                width: columnWidths[i] - 10,
                align: "center"
            });

            hx += columnWidths[i];
        });

        y += headerHeight;

        doc.font("Helvetica").fontSize(9);
    }

    let x = startX;

    row.forEach((cell, i) => {

        doc.rect(x, y, columnWidths[i], rowHeight).stroke();

        doc.text(String(cell), x + 5, y + 5, {
            width: columnWidths[i] - 10,
            align: "center"
        });

        x += columnWidths[i];
    });

    y += rowHeight;
});
  doc.y = y;

  doc.moveDown(2);
  doc.y = y + 5;

}
function addHeader(doc, title) {
    doc
        .rect(0, 0, doc.page.width, 60)
        .fill("#0F172A");

    doc
        .fillColor("white")
        .fontSize(22)
        .font("Helvetica-Bold")
        .text("FleetMind AI", 50, 18);

    doc
        .fontSize(11)
        .text(title, 50, 42);

    doc.moveDown(1);
}
function sectionHeading(doc,title){

    doc.moveDown();

    doc
    .font("Helvetica-Bold")
    .fontSize(15)
    .fillColor("#2563EB")
    .text(title);

    doc.moveDown(0.5);
}

function addFooter(doc) {

    const page = doc.bufferedPageRange();

    for(let i=0;i<page.count;i++){

        doc.switchToPage(i);

        doc.fontSize(8)
           .fillColor("gray")
           .text(
               `FleetMind AI | Confidential | Page ${i+1}`,
               50,
               doc.page.height-35,
               {
                   align:"center"
               }
           );
    }

}
function formatDate(date) {
    return new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}
app.post('/api/reports/generate', async (req, res) => {
  const { reportType } = req.body || {};
  const type = REPORT_TYPES.find(r => r.id === reportType);
  const vehicles = await getVehicles();
  const batteries = await getBatteries();
  const stations = await getChargingStations();
  const alerts = await getAlerts();
  
  if (!type) return res.status(404).json({ error: 'Unknown report type' });

  const doc = new PDFDocument({
    margin: 50,
    bufferPages: true
});
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${type.id}-${Date.now()}.pdf"`);
  doc.pipe(res);

  

  
  
  
//fleet
  if (type.id === "fleet-analysis") {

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
const idleVehicles = vehicles.filter(
    v => v.Current_Status === "Idle"
).length;



const fleetHealthScore = Math.round(
    batteries.reduce(
        (sum, b) => sum + Number(b.Battery_Health),
        0
    ) / batteries.length
);
    addHeader(doc, "Fleet Analysis Report");
    const today = new Date().toISOString().slice(0, 10);

    doc.moveDown(1);

    sectionHeading(doc, "Executive Summary");

    doc.moveDown(0.5);

    doc
      .fontSize(11)
      .fillColor("#222");

    doc.text(`Total Vehicles          : ${totalVehicles}`);
    doc.text(`Active Vehicles         : ${activeVehicles}`);
    doc.text(`Charging Vehicles       : ${chargingVehicles}`);
    doc.text(`Maintenance Vehicles    : ${maintenanceVehicles}`);
    doc.text(`High Risk Vehicles      : ${highRiskVehicles}`);
    doc.text(`Fleet Health Score      : ${fleetHealthScore}%`);

    doc.moveDown(1.5);
    // ==========================================
// Fleet Status Distribution
// ==========================================

sectionHeading(doc, "Fleet Status Distribution");

doc.moveDown(0.5);

doc
  .fontSize(11)
  .fillColor("#222");

doc.text(`Active Vehicles          : ${activeVehicles}`);
doc.text(`Charging Vehicles        : ${chargingVehicles}`);
doc.text(`Maintenance Vehicles     : ${maintenanceVehicles}`);
doc.text(`Idle Vehicles            : ${idleVehicles}`);


doc.moveDown(1.5);
    // ==========================================
// Fleet Performance Metrics
// ==========================================

const avgSOC = Math.round(
  vehicles.reduce((sum, v) => sum + Number(v.Current_SOC || 0), 0) /
  vehicles.length
);

const avgSOH = Math.round(
  vehicles.reduce((sum, v) => sum + Number(v.Current_SOH || 0), 0) /
  vehicles.length
);

const avgRange = Math.round(
  vehicles.reduce((sum, v) => sum + Number(v.Remaining_Range || 0), 0) /
  vehicles.length
);

const operationalAvailability = Math.round(
  ((activeVehicles + chargingVehicles) / totalVehicles) * 100
);


sectionHeading(doc,"Fleet Performance Metrics");
doc.moveDown(0.5);


doc
  .fontSize(11)
  .fillColor("#222");

doc.text(`Average Battery Charge (SOC)      : ${avgSOC}%`);
doc.text(`Average Battery Health (SOH)      : ${avgSOH}%`);
doc.text(`Average Remaining Range           : ${avgRange} km`);
doc.text(`Operational Availability          : ${operationalAvailability}%`);

doc.moveDown(1.5);



// ==========================================
// High Risk Vehicles
// ==========================================


sectionHeading(doc, "High Risk Batteries");

doc.moveDown(0.5);

const highRows = vehicles
.filter(v=>v.Risk_Level==="High")
.map(v=>[
  v.Vehicle_ID,
  v.Current_Status=== "In Maintenance" ? "Maintenance" : v.Status,
  v.Current_Location,
  `${v.Current_SOH}%`,
  v.Risk_Level
]);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");
drawTable(
  doc,
  ["Vehicle","Status","Location","SOH","Risk"],
  highRows
  
);



// ==========================================
// Top 10 Fleet Vehicles
// ==========================================

doc.addPage();

sectionHeading(doc,"Top 10 Fleet Vehicles");



const topVehicles = [...vehicles]
  .sort((a,b)=>Number(b.Current_SOH)-Number(a.Current_SOH))
  .slice(0,10);

const rows = topVehicles.map(v=>[
  v.Vehicle_ID,
  v.Current_Status,
  `${v.Current_SOH}%`,
  `${v.Current_SOC}%`,
  `${v.Remaining_Range} km`
]);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");
drawTable(
  doc,
  ["Vehicle ID","Status","SOH","SOC","Range"],
  rows,
  [85, 120, 70, 60, 120]
  
);
// Leave some space after table
doc.moveDown(1);

// Position below table
const boxY = doc.y;
const leftX = 50;
const rightX = 310;
const boxWidth = 230;
const boxHeight = 170;

//  ai insights
doc
  .roundedRect(leftX, boxY, boxWidth, boxHeight, 8)
  .fillAndStroke("#F3F4F6", "#D1D5DB");

doc
  .fillColor("#2563EB")
  .font("Helvetica-Bold")
  .fontSize(14)
  .text("AI Fleet Insights", leftX + 10, boxY + 10);

doc
  .font("Helvetica")
  .fontSize(10)
  .fillColor("#222");

let y = boxY + 35;

[
`${activeVehicles} vehicles are currently operational.`,
`Fleet Health Score is ${fleetHealthScore}%.`,
`Average battery health (SOH) across the fleet is ${avgSOH}%.`,
`${chargingVehicles} vehicles are charging.`,
`${maintenanceVehicles} vehicles require maintenance.`,
`${highRiskVehicles} have been identified for immediate attention..`
].forEach(item=>{
    doc.text("• " + item, leftX + 12, y,{
        width: boxWidth-20
    });

    y = doc.y + 6;
});

// operational recommendation
doc
  .roundedRect(rightX, boxY, boxWidth, boxHeight, 8)
  .fillAndStroke("#F3F4F6", "#D1D5DB");

doc
  .fillColor("#2563EB")
  .font("Helvetica-Bold")
  .fontSize(14)
  .text("Operational Recommendations", rightX + 10, boxY + 10,{
      width: boxWidth-20
  });

doc
  .font("Helvetica")
  .fontSize(10)
  .fillColor("#222");

y = boxY + 5;

[
"Schedule preventive maintenance for high-risk vehicles.",
"Monitor vehicles with low battery health.",
"Optimize charging schedules during peak hours.",
"Improve route planning to maximize remaining range.",
"Continue periodic fleet health monitoring."
].forEach(item=>{
    doc.text("• " + item, rightX + 12, y,{
        width: boxWidth-20
    });

    y = doc.y + 6;
});



//battery
}

  if (type.id === 'battery-health') {
    const totalBatteries = batteries.length;

const healthyBatteries = batteries.filter(
  b => b.Risk_Level === "Low"
).length;

const mediumRiskBatteries = batteries.filter(
  b => b.Risk_Level === "Medium"
).length;

const highRiskBatteries = batteries.filter(
  b => b.Risk_Level === "High"
).length;

const averageHealth = Math.round(
  batteries.reduce(
        (sum, v) => sum + Number(v.Current_SOC || 0),
        0
    ) / batteries.length
);
addHeader(doc, "Battery Health Report");
const today = new Date().toISOString().slice(0, 10);

doc.moveDown();

sectionHeading(doc, "Executive Summary");

doc.moveDown(0.5);

doc
.fontSize(11)
.fillColor("#222");

doc.text(`Total Batteries         : ${totalBatteries}`);
doc.text(`Healthy Batteries       : ${healthyBatteries}`);
doc.text(`Medium Risk Batteries   : ${mediumRiskBatteries}`);
doc.text(`High Risk Batteries     : ${highRiskBatteries}`);
doc.text(`Average Health          : ${averageHealth}%`);

doc.moveDown(1.5);
doc
.fontSize(14)
.fillColor("#2563EB")
.text("Battery Health Distribution");

doc.moveDown(0.5);

doc
.fontSize(11)
.fillColor("#222");

doc.text(`Healthy Batteries       : ${healthyBatteries}`);
doc.text(`Medium Risk Batteries   : ${mediumRiskBatteries}`);
doc.text(`High Risk Batteries     : ${highRiskBatteries}`);

doc.moveDown(1.5);
const avgTemperature = Math.round(
    batteries.reduce(
        (sum,b)=>sum+Number(b.Current_Temperature),0
    )/batteries.length
);

const avgSOC = Math.round(
    vehicles.reduce(
        (sum,b)=>sum+Number(b.Current_SOC),0
    )/vehicles.length
);

const avgRUL = Math.round(
    batteries.reduce(
        (sum,b)=>sum+Number(b.Predicted_RUL_Months),0
    )/batteries.length
);
doc
.fontSize(14)
.fillColor("#2563EB")
.text("Fleet Battery Performance Metrics");

doc.moveDown(0.5);

doc
.fontSize(11)
.fillColor("#222");

doc.text(`Average Battery Health      : ${averageHealth}%`);
doc.text(`Average Battery Charge      : ${avgSOC}%`);
doc.text(`Average Temperature         : ${avgTemperature} °C`);
doc.text(`Average Remaining Life      : ${avgRUL} months`);

doc.moveDown(1.5);
const topBatteries = [...batteries]
.sort((a,b)=>Number(b.Battery_Health)-Number(a.Battery_Health))
.slice(0,10);

const rows = topBatteries.map(b => {

    const vehicle = vehicles.find(
        v => v.Vehicle_ID === b.Vehicle_ID
    );

    return [
        b.Battery_ID,
        b.Vehicle_ID,
        `${b.Battery_Health}%`,
        vehicle ? `${vehicle.Current_SOC}%` : "--",
        `${b.Current_Temperature}°C`
    ];

});
sectionHeading(doc, "Top 10 Healthy Batteries");
doc.moveDown(0.5);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");
drawTable(
doc,
["Battery","Vehicle","Health","SOC","Temp"],
rows

);
const attentionRows = batteries
.filter(b=>b.Risk_Level==="High")
.map(b=>[
    b.Battery_ID,
    b.Vehicle_ID,
    `${b.Battery_Health}%`,
    `${b.Current_Temperature}°C`,
    `${b.Predicted_RUL_Months} m`
]);
doc.addPage();
sectionHeading(doc, "High Risk Batteries");
doc.moveDown(0.5);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");
drawTable(
doc,
["Battery","Vehicle","Health","Temp","RUL"],
attentionRows

);
doc.moveDown(2);

const boxY = doc.y;
const leftX = 50;
const rightX = 310;
const boxWidth = 230;
const boxHeight = 170;
doc
.roundedRect(leftX, boxY, boxWidth, boxHeight, 8)
.fillAndStroke("#F3F4F6","#D1D5DB");
//ai battery insights
doc
.fillColor("#2563EB")
.font("Helvetica-Bold")
.fontSize(14)
.text("AI Battery Insights", leftX+10, boxY+10);

doc
.font("Helvetica")
.fontSize(10)
.fillColor("#222");

let y = boxY + 35;

[
`Average battery health is ${averageHealth}%.`,
`Average fleet battery charge is ${avgSOC}%.`,
`${highRiskBatteries} batteries require immediate attention.`,
`Average battery temperature is ${avgTemperature}°C.`,
`Average remaining battery life is ${avgRUL} months.`
].forEach(item=>{
    doc.text("• " + item,leftX+12,y,{
        width:boxWidth-20
    });

    y = doc.y + 6;
});
//battery recommendation
doc
.roundedRect(rightX, boxY, boxWidth, boxHeight,8)
.fillAndStroke("#F3F4F6","#D1D5DB");

doc
.fillColor("#2563EB")
.font("Helvetica-Bold")
.fontSize(14)
.text("Battery Recommendations",rightX+10,boxY+10,{
    width:boxWidth-20
});

doc
.font("Helvetica")
.fontSize(10)
.fillColor("#222");

y = boxY + 40;

[
"Replace batteries with SOH below 80%.",
"Prioritize inspection of all high-risk batteries.",
"Reduce excessive fast charging cycles.",
"Maintain battery temperature below 40°C.",
"Monitor battery health and RUL regularly."
].forEach(item=>{
    doc.text("• " + item,rightX+12,y,{
        width:boxWidth-20
    });

    y = doc.y + 6;
});
//charging
  }
  if (type.id === 'charging') {
    const totalStations = stations.length;

const totalAvailableChargers = stations.reduce(
    (sum,s)=>sum+Number(s.Available_Chargers),0
);

const totalOccupiedChargers = stations.reduce(
    (sum,s)=>sum+Number(s.Occupied_Chargers),0
);

const avgUtilization = Math.round(
    stations.reduce(
        (sum,s)=>sum+Number(s.Utilization),0
    )/stations.length
);
// ==========================================
// Charging Station Overview
// ==========================================

addHeader(doc, "Charging Report");

const today = new Date().toISOString().slice(0, 10);

doc.moveDown();

sectionHeading(doc, "Charging Station Overview");

doc.moveDown(0.5);

doc
  .fontSize(11)
  .fillColor("#222");

doc.text(`Total Charging Stations      : ${totalStations}`);
doc.text(`Available Chargers           : ${totalAvailableChargers}`);
doc.text(`Occupied Chargers            : ${totalOccupiedChargers}`);
doc.text(`Average Utilization          : ${avgUtilization}%`);

doc.moveDown(1.5);


// ==========================================
// Queue Analysis
// ==========================================


sectionHeading(doc,"Queue Analysis");

doc.moveDown(0.5);

const queueRows = stations.map(s=>[
    s.Station_ID,
    s.Location,
    `${s.Average_Waiting_Time}`,
    `${s.Utilization}%`,
    s.Available_Chargers
]);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");

drawTable(
    doc,
    ["Station","Location","Waiting","Utilization","Available"],
    queueRows,
    [65, 230, 55, 65, 55]
);

// ==========================================
// Top Busy Charging Stations
// ==========================================
doc.addPage();
sectionHeading(doc,"Top Busy Charging Stations");

doc.moveDown(0.5);

const busyStations = [...stations]
  .sort((a,b)=>Number(b.Utilization)-Number(a.Utilization))
  .slice(0,10);

const rows = busyStations.map(s=>[
    s.Station_ID,
    s.Location,
    `${s.Utilization}%`,
    s.Available_Chargers,
    s.Occupied_Chargers
]);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");
drawTable(
    doc,
    ["Station","Location","Utilization","Available","Occupied"],
    rows,
    [65, 245, 60, 60, 60]

    
);

// ==========================================
// AI Charging Insights
// ==========================================

const overloadedStations = stations.filter(
    s => Number(s.Utilization) >= 85
).length;

const waitingStations = stations.filter(
    s => Number(s.Average_Waiting_Time) >= 15
).length;

doc.moveDown(2);

const boxY = doc.y;
const leftX = 50;
const rightX = 310;
const boxWidth = 230;
const boxHeight = 170;

doc
.roundedRect(leftX, boxY, boxWidth, boxHeight,8)
.fillAndStroke("#F3F4F6","#D1D5DB");

doc
.fillColor("#2563EB")
.font("Helvetica-Bold")
.fontSize(14)
.text("AI Charging Insights",leftX+10,boxY+10);

doc
.font("Helvetica")
.fontSize(10)
.fillColor("#222");

let y = boxY + 35;

[
`Average station utilization is ${avgUtilization}%.`,
`${overloadedStations} stations are operating above 85% utilization.`,
`${waitingStations} stations have waiting times above 15 minutes.`,
`${totalOccupiedChargers} chargers are currently occupied.`,
`${totalAvailableChargers} chargers remain available.`
].forEach(item=>{

    doc.text("• " + item,leftX+12,y,{
        width:boxWidth-20
    });

    y = doc.y + 6;

});
// ==========================================
// Charging Recommendations
// ==========================================



doc
.roundedRect(rightX,boxY,boxWidth,boxHeight,8)
.fillAndStroke("#F3F4F6","#D1D5DB");

doc
.fillColor("#2563EB")
.font("Helvetica-Bold")
.fontSize(14)
.text("Charging Recommendations",rightX+10,boxY+10,{
    width:boxWidth-20
});

doc
.font("Helvetica")
.fontSize(10)
.fillColor("#222");

y = boxY + 40;

[
"Increase capacity at highly utilized stations.",
"Distribute charging demand across nearby stations.",
"Schedule charging during off-peak hours.",
"Reduce queue waiting time through smart allocation.",
"Continuously monitor charger utilization."
].forEach(item=>{

    doc.text("• " + item,rightX+12,y,{
        width:boxWidth-20
    });

    y = doc.y + 6;

});
    

    
}
//maintenance
  if (type.id === 'maintenance') {
    const maintenanceVehicles = vehicles.filter(
    v => v.Current_Status === "In Maintenance"
);

const totalMaintenance = maintenanceVehicles.length;

const preventiveVehicles = batteries.filter(
    b => Number(b.Battery_Health) >= 70 &&
         Number(b.Battery_Health) < 85
).length;

const criticalVehicles = batteries.filter(
    b => b.Risk_Level === "High"
).length;

const averageSOH = Math.round(
    batteries.reduce(
        (sum,b)=>sum+Number(b.Battery_Health),0
    )/batteries.length
);
// Executive summary //
addHeader(doc, "Maintenance Report");
const today = new Date().toISOString().slice(0, 10);

doc.moveDown();

sectionHeading(doc, "Executive Summary");

doc.moveDown(0.5);

doc
.fontSize(11)
.fillColor("#222");

doc.text(`Vehicles Under Maintenance : ${totalMaintenance}`);
doc.text(`Preventive Maintenance Due : ${preventiveVehicles}`);
doc.text(`Critical Vehicles          : ${criticalVehicles}`);
doc.text(`Average Battery Health     : ${averageSOH}%`);

doc.moveDown(1.5);
//Maintenance Status Overview
sectionHeading(doc,"Maintenance Status Overview");
doc.moveDown(0.5);

doc
.fontSize(11)
.fillColor("#222");

doc.text(`Vehicles Under Maintenance : ${totalMaintenance}`);
doc.text(`Preventive Maintenance     : ${preventiveVehicles}`);
doc.text(`Critical Maintenance       : ${criticalVehicles}`);

doc.moveDown(1.5);
//Fleet Maintenance Metrics
const maintenancePercentage = Math.round(
(totalMaintenance / vehicles.length)*100
);

sectionHeading(doc,"Fleet Maintenance Metrics");

doc.moveDown(0.5);

doc
.fontSize(11)
.fillColor("#222");

doc.text(`Maintenance Percentage : ${maintenancePercentage}%`);
doc.text(`Average Battery Health : ${averageSOH}%`);
doc.text(`Critical Vehicles      : ${criticalVehicles}`);
doc.text(`Preventive Maintenance : ${preventiveVehicles}`);
//high risk vehicles
doc.moveDown(1.5);
sectionHeading(doc,"High Risk Vehicles");
doc.moveDown(0.5);

const riskRows = batteries
.filter(b=>b.Risk_Level==="High")
.map(b=>[
    b.Vehicle_ID,
    b.Battery_ID,
    `${b.Battery_Health}%`,
    `${b.Current_Temperature}°C`,
    `${b.Predicted_RUL_Months} m`
]);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");
drawTable(
doc,
["Vehicle","Battery","Health","Temp","RUL"],
riskRows,
[75, 120, 180, 70, 75]

);

//Vehicles Under Maintenance 
doc.addPage();

sectionHeading(doc,"Vehicles Under Maintenance");

doc.moveDown(0.1);

const maintenanceRows = maintenanceVehicles.map(v=>[
    v.Vehicle_ID,
    v.Vehicle_Name,
    v.Location,
    v.Driver_Name,
    v.Current_Status
]);
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");
drawTable(
doc,
["Vehicle","Name","Location","Driver","Status"],
maintenanceRows

);

doc.moveDown(1);


const leftX = 40;
const rightX = 315;
const boxWidth = 240;
const boxHeight = 145;
const boxY = doc.y +2;

//AI Maintenance Insights
doc
.roundedRect(leftX, boxY, boxWidth, boxHeight, 8)
.fillAndStroke("#F3F4F6","#D1D5DB");

doc
.fillColor("#2563EB")
.font("Helvetica-Bold")
.fontSize(14)
.text("AI Maintenance Insights", leftX+10, boxY+10);

doc
.font("Helvetica")
.fontSize(10)
.fillColor("#222");

let y = boxY + 35;

[
`${criticalVehicles} vehicles require immediate maintenance.`,
`Average battery health is ${averageSOH}%.`,
`${preventiveVehicles} vehicles are due for preventive maintenance.`,
`${totalMaintenance} vehicles are currently under maintenance.`,
`Predictive maintenance can reduce fleet downtime.`
].forEach(item=>{
    doc.text("• " + item,leftX+12,y,{
        width:boxWidth-20
    });

    y = doc.y + 6;
});
//Maintenance Recommendation
doc
.roundedRect(rightX, boxY, boxWidth, boxHeight, 8)
.fillAndStroke("#F3F4F6","#D1D5DB");

doc
.fillColor("#2563EB")
.font("Helvetica-Bold")
.fontSize(14)
.text("Maintenance Recommendations", rightX+10, boxY+10,{
    width:boxWidth-20
});

doc
.font("Helvetica")
.fontSize(10)
.fillColor("#222");

y = boxY + 35;

[
"Prioritize maintenance for high-risk vehicles.",
"Schedule preventive maintenance monthly.",
"Replace batteries nearing end-of-life.",
"Monitor battery temperature continuously.",
"Reduce downtime using predictive maintenance."
].forEach(item=>{
    doc.text("• " + item,rightX+12,y,{
        width:boxWidth-20
    });

    y = doc.y + 6;
});
//alert
}
  
  if (type.id === 'alert-summary') {
    const totalAlerts = alerts.length;

const criticalAlerts = alerts.filter(
    a => a.Severity === "Critical"
).length;

const warningAlerts = alerts.filter(
    a => a.Severity === "Warning"
).length;

const infoAlerts = alerts.filter(
    a => a.Severity === "Info"
).length;
const activeAlerts = alerts.length;
const resolvedAlerts = 0;




//Executive summary
addHeader(doc, "Alert Summary Report");
const today = new Date().toISOString().slice(0, 10);

doc.moveDown();

sectionHeading(doc, "Executive Summary");

doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");

doc.text(`Total Alerts          : ${totalAlerts}`);

doc.text(`Critical Alerts       : ${criticalAlerts}`);
doc.text(`Warning Alerts    : ${warningAlerts}`);
doc.text(`Info Alerts       : ${infoAlerts}`);

doc.moveDown(1.5);
//Alert Severity Distribution

sectionHeading(doc,"Alert Severity Distribution");
doc.font("Helvetica");
doc.fontSize(11);
doc.fillColor("black");

doc.text(`Critical Alerts : ${criticalAlerts}`);
doc.text(`Warning Alerts  : ${warningAlerts}`);
doc.text(`Info Alerts     : ${infoAlerts}`);

doc.moveDown(1.5);
sectionHeading(doc,"AI Alert Insights");
doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");



doc.text(`• ${criticalAlerts} critical alerts require immediate action.`);

doc.text(`• ${totalAlerts} alerts were recorded in the monitoring period.`);

doc.text(`• Most alerts originate from vehicle health and charging events.`);

doc.text(`• Early intervention can prevent vehicle downtime.`);

doc.moveDown(1.5);
//Alert Recommendations
sectionHeading(doc,"Alert Recommendations");

doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");

doc.text("• Resolve critical alerts immediately.");

doc.text("• Investigate repeated alerts from the same vehicle.");

doc.text("• Enable predictive alert monitoring.");

doc.text("• Schedule inspections for vehicles generating frequent alerts.");

doc.text("• Review charging and battery systems regularly.");
// ------------------------
// Page 2 - Critical Alerts
// ------------------------

doc.addPage();

sectionHeading(doc, "Critical Alerts");
doc.moveDown(0.5);

const criticalRows = alerts
    .filter(a => a.Severity === "Critical")
    .slice(0,15)
    .map(a => [
        a.Alert_ID,
        a.Vehicle_ID,
        a.Alert_Type,
        a.Severity,
        a.Timestamp

        
    ]);
 doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black");   

drawTable(
    doc,
    ["Alert","Vehicle","Type","Severity","Time"],
    criticalRows
    
);



doc.moveDown(2.5);        // Add vertical gap
doc.x = doc.page.margins.left;   // Move to left margin

sectionHeading(doc, "Recent Alerts");
doc.moveDown(0.5);

const recentRows = [...alerts]
    .sort((a,b)=>new Date(b.Timestamp)-new Date(a.Timestamp))
    .slice(0,10)
    .map(a=>[
        a.Alert_ID,
        a.Vehicle_ID,
        a.Alert_Type,
        a.Severity,
        a.Timestamp

    ]);
   doc.font("Helvetica")
   .fontSize(11)
   .fillColor("black"); 
drawTable(
    doc,
    ["Alert","Vehicle","Type","Severity","Time"],
    recentRows
    
);
    
  }
  doc.flushPages();
  addFooter(doc);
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
