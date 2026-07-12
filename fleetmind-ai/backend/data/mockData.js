// FleetMind AI — mock data layer
// In a production system this would be backed by Postgres / TimescaleDB
// telemetry ingestion, but for this reference build we keep a realistic,
// internally-consistent in-memory dataset.

const DRIVERS = [
  'Arjun Mehta', 'Priya Nair', 'Rohan Kulkarni', 'Sneha Iyer', 'Karan Shah',
  'Ananya Desai', 'Vikram Rao', 'Neha Joshi', 'Aditya Pillai', 'Ishita Kapoor',
  'Rahul Bhosale', 'Meera Menon', 'Siddharth Jain', 'Pooja Kamath',
  'Amit Deshmukh', 'Divya Warrier', 'Nikhil Patil', 'Kavya Reddy'
];

const LOCATIONS = [
  'Andheri East Depot', 'Bandra Kurla Complex', 'Powai Logistics Yard',
  'Thane Terminal', 'Vikhroli Hub', 'Chembur Junction', 'Malad Warehouse',
  'Goregaon Route 4', 'Mulund Checkpoint', 'Dadar Interchange',
  'Navi Mumbai Sector 18', 'Worli Sea Link Route', 'Kurla Distribution Center',
  'Ghatkopar Station Road', 'Borivali Depot', 'Vashi Charging Corridor',
  'Panvel Highway Stretch', 'Airport Cargo Route'
];

const MODELS = [
  { model: 'Tata Ace EV', manufacturer: 'Tata Motors', chemistry: 'LFP' },
  { model: 'Mahindra eSupro', manufacturer: 'Mahindra Electric', chemistry: 'NMC' },
  { model: 'Ashok Leyland eDost', manufacturer: 'Ashok Leyland', chemistry: 'LFP' },
  { model: 'Eicher Pro 2049 EV', manufacturer: 'Eicher Motors', chemistry: 'NMC' },
  { model: 'Piaggio Ape E-City', manufacturer: 'Piaggio Vehicles', chemistry: 'LFP' }
];

function seededRand(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

const STATUSES = ['Active', 'Charging', 'Maintenance', 'High Risk', 'Idle'];

const VEHICLES = Array.from({ length: 18 }).map((_, i) => {
  const id = `EV${101 + i}`;
  const n = i + 1;
  const model = MODELS[i % MODELS.length];
  const batteryHealth = Math.round(96 - seededRand(n * 3.1) * 35);
  const batteryTemp = Math.round(29 + seededRand(n * 7.7) * 20);
  const range = Math.round(180 - (100 - batteryHealth) * 1.4);
  let status = STATUSES[i % STATUSES.length];
  let risk = 'Low';
  if (batteryHealth < 65 || batteryTemp > 42) risk = 'High';
  else if (batteryHealth < 80 || batteryTemp > 36) risk = 'Medium';
  if (risk === 'High' && status !== 'Maintenance') status = 'High Risk';

  return {
    id,
    driver: DRIVERS[i % DRIVERS.length],
    model: model.model,
    manufacturer: model.manufacturer,
    chemistry: model.chemistry,
    batteryId: `BAT${101 + (i % 14)}`,
    batteryHealth,
    batteryTemp,
    stateOfCharge: Math.round(20 + seededRand(n * 4.4) * 75),
    stateOfHealth: batteryHealth - Math.round(seededRand(n * 2.2) * 4),
    range,
    status,
    location: LOCATIONS[i % LOCATIONS.length],
    route: `Route ${String.fromCharCode(65 + (i % 6))}-${10 + i}`,
    riskLevel: risk,
    chargeCycles: 180 + Math.round(seededRand(n * 5.5) * 620),
    batteryStressIndex: Math.round(20 + seededRand(n * 6.6) * 70),
    predictedRUL: `${Math.max(2, 48 - Math.round((100 - batteryHealth) * 1.1))} months`,
    warrantyStatus: n % 4 === 0 ? 'Expired' : 'Active — expires ' + (2026 + (n % 3)) + '-0' + (((n * 3) % 9) + 1),
    lastChargingTime: `Today, ${(6 + (i % 12))}:${(i * 7) % 60 < 10 ? '0' : ''}${(i * 7) % 60} ${(6 + (i % 12)) < 12 ? 'AM' : 'PM'}`,
    lastServiceDate: `2026-0${(i % 6) + 1}-${10 + (i % 18)}`,
    position: { top: 12 + ((i * 37) % 76), left: 8 + ((i * 53) % 84) },
    maintenanceHistory: [
      { date: '2026-05-14', type: 'Battery coolant inspection', notes: 'Coolant levels nominal, no leakage detected.' },
      { date: '2026-03-02', type: 'Brake pad replacement', notes: 'Front pads replaced, rear at 60% life remaining.' },
      { date: '2026-01-18', type: 'Firmware update', notes: 'BMS firmware updated to v4.2.1 for improved thermal management.' }
    ],
    aiAnalysis: batteryHealth < 75
      ? 'Battery degradation accelerating due to sustained high operating temperature and repeated DC fast-charging cycles beyond recommended frequency.'
      : 'Battery performance within expected degradation curve for vehicle age and usage profile.',
    aiRecommendation: batteryHealth < 75
      ? `Schedule maintenance within ${batteryHealth < 65 ? 3 : 5} days and limit fast-charging to twice weekly.`
      : 'Continue standard charging schedule. No immediate action required.'
  };
});

const BATTERIES = Array.from({ length: 14 }).map((_, i) => {
  const n = i + 1;
  const health = Math.round(95 - seededRand(n * 2.9) * 38);
  let risk = 'Healthy';
  if (health < 65) risk = 'High Risk';
  else if (health < 82) risk = 'Medium Risk';
  const vehicle = VEHICLES.find(v => v.batteryId === `BAT${101 + i}`);
  return {
    id: `BAT${101 + i}`,
    vehicleId: vehicle ? vehicle.id : '—',
    manufacturer: MODELS[i % MODELS.length].manufacturer,
    chemistry: MODELS[i % MODELS.length].chemistry,
    installedDate: `202${3 + (i % 3)}-0${(i % 9) + 1}-1${i % 9}`,
    warranty: i % 3 === 0 ? 'Expired' : `Valid until 202${7 + (i % 2)}`,
    health,
    stateOfCharge: Math.round(25 + seededRand(n * 8.1) * 70),
    stateOfHealth: health - Math.round(seededRand(n * 1.7) * 3),
    temperature: Math.round(28 + seededRand(n * 6.3) * 21),
    chargeCycles: 210 + Math.round(seededRand(n * 4.9) * 600),
    stressIndex: Math.round(18 + seededRand(n * 5.4) * 72),
    riskLevel: risk,
    predictedRUL: `${Math.max(2, 46 - Math.round((100 - health) * 1.05))} months`,
    tempTrend: Array.from({ length: 14 }).map((__, d) => ({
      day: `Day ${d + 1}`,
      temp: Math.round(30 + seededRand((n + d) * 3.3) * 16 + (health < 70 ? d * 0.3 : 0))
    })),
    chargingHistory: Array.from({ length: 6 }).map((__, h) => ({
      date: `2026-0${(h % 6) + 1}-1${h + 1}`,
      duration: `${1 + (h % 3)}h ${10 + h * 5}m`,
      energy: `${18 + h * 3} kWh`,
      type: h % 2 === 0 ? 'DC Fast' : 'AC Standard'
    })),
    inspectionReports: [
      { date: '2026-06-01', result: health > 80 ? 'Passed' : 'Flagged for review', inspector: 'AI Diagnostic System' },
      { date: '2026-02-11', result: 'Passed', inspector: 'Field Technician — R. Kulkarni' }
    ],
    aiPrediction: health < 70
      ? 'Cell impedance rising faster than fleet baseline; capacity fade trending toward 15% loss within 60 days.'
      : 'Degradation curve tracking normally against manufacturer specification.',
    replacementRecommendation: health < 65
      ? 'Recommend replacement within 30 days to avoid unplanned downtime.'
      : health < 82
        ? 'Monitor closely; plan replacement budget for next quarter.'
        : 'No replacement needed at this time.'
  };
});

const CHARGING_STATIONS = [
  {
    id: 'STA-A', name: 'Station A — Andheri Depot', totalChargers: 20,
    availableChargers: 4, occupiedChargers: 16, queueLength: 9,
    avgWaitingTime: '24 min', chargingEfficiency: 86, chargingCost: '₹9.20/kWh',
    avgChargingTime: '1h 42m', status: 'Overloaded',
    sessions: [
      { vehicleId: 'EV101', charger: 'C-04', progress: 78, eta: '18 min', power: '48 kW' },
      { vehicleId: 'EV106', charger: 'C-07', progress: 34, eta: '52 min', power: '44 kW' },
      { vehicleId: 'EV112', charger: 'C-11', progress: 91, eta: '6 min', power: '50 kW' }
    ]
  },
  {
    id: 'STA-B', name: 'Station B — BKC Hub', totalChargers: 16,
    availableChargers: 2, occupiedChargers: 14, queueLength: 12,
    avgWaitingTime: '31 min', chargingEfficiency: 79, chargingCost: '₹9.80/kWh',
    avgChargingTime: '1h 55m', status: 'Overloaded',
    sessions: [
      { vehicleId: 'EV103', charger: 'B-02', progress: 55, eta: '38 min', power: '46 kW' },
      { vehicleId: 'EV109', charger: 'B-08', progress: 12, eta: '1h 24m', power: '42 kW' }
    ]
  },
  {
    id: 'STA-C', name: 'Station C — Powai Yard', totalChargers: 18,
    availableChargers: 11, occupiedChargers: 7, queueLength: 1,
    avgWaitingTime: '4 min', chargingEfficiency: 95, chargingCost: '₹8.60/kWh',
    avgChargingTime: '1h 20m', status: 'Available',
    sessions: [
      { vehicleId: 'EV105', charger: 'C-03', progress: 63, eta: '24 min', power: '50 kW' },
      { vehicleId: 'EV114', charger: 'C-09', progress: 88, eta: '9 min', power: '50 kW' }
    ]
  },
  {
    id: 'STA-D', name: 'Station D — Thane Terminal', totalChargers: 14,
    availableChargers: 8, occupiedChargers: 6, queueLength: 0,
    avgWaitingTime: '0 min', chargingEfficiency: 92, chargingCost: '₹8.40/kWh',
    avgChargingTime: '1h 15m', status: 'Available',
    sessions: [
      { vehicleId: 'EV108', charger: 'D-01', progress: 41, eta: '46 min', power: '45 kW' }
    ]
  }
];

const ALERTS = [
  { id: 1, severity: 'critical', title: 'Battery Overheating', detail: 'EV104 battery temperature reached 47°C, exceeding safe threshold.', time: '8 min ago' },
  { id: 2, severity: 'critical', title: 'Charging Station Overloaded', detail: 'Station B queue length at 12 vehicles, wait time 31 minutes.', time: '22 min ago' },
  { id: 3, severity: 'warning', title: 'Maintenance Due', detail: 'EV145 due for scheduled service within 5 days.', time: '1 hr ago' },
  { id: 4, severity: 'warning', title: 'Low Battery', detail: 'EV118 state of charge at 14%, nearest station 6 km away.', time: '1 hr ago' },
  { id: 5, severity: 'warning', title: 'Battery Degrading', detail: 'BAT108 health dropped 3% in the last 7 days, faster than baseline.', time: '3 hr ago' },
  { id: 6, severity: 'info', title: 'Charging Completed', detail: 'EV112 completed charging at Station A, 91% state of charge.', time: '4 hr ago' },
  { id: 7, severity: 'info', title: 'Route Optimized', detail: 'AI rerouted 6 vehicles away from Sion flyover congestion.', time: '5 hr ago' },
  { id: 8, severity: 'info', title: 'Firmware Updated', detail: 'BMS firmware v4.2.1 deployed fleet-wide successfully.', time: 'Yesterday' }
];

const AI_INSIGHTS = [
  { id: 1, text: '3 batteries degrading faster than expected — BAT104, BAT108, BAT111.', tag: 'Battery Health' },
  { id: 2, text: 'EV104 battery temperature increased by 18% over the last 6 hours.', tag: 'Thermal' },
  { id: 3, text: 'Charging Station B overloaded — 12 vehicles queued, redirect recommended.', tag: 'Charging' },
  { id: 4, text: 'Heatwave expected today — ambient temperature forecast to reach 45°C by 3 PM.', tag: 'Weather' },
  { id: 5, text: 'Fleet-wide fast-charging frequency up 22% this week, accelerating cell wear.', tag: 'Usage Pattern' }
];

const RECOMMENDATIONS = [
  { id: 1, text: 'Replace Battery BAT102 — health at 61%, trending toward failure.' },
  { id: 2, text: 'Charge EV211 at Station C — nearest low-congestion charger.' },
  { id: 3, text: 'Schedule maintenance for EV145 — due within 5 days.' }
];

const FLEET_HEALTH_TREND = Array.from({ length: 30 }).map((_, i) => {
  const day = i + 1;
  const base = 91 - i * 0.28 + Math.sin(i / 3) * 1.4;
  return { day: `Day ${day}`, health: Math.round(base * 10) / 10 };
});

const KPIS = {
  totalVehicles: 248,
  activeVehicles: 186,
  chargingVehicles: 34,
  maintenanceVehicles: 12,
  highRiskVehicles: 9,
  fleetHealthScore: 87
};

const WEATHER = {
  location: 'Mumbai, MH',
  condition: 'Partly Cloudy',
  temp: 34,
  feelsLike: 38,
  humidity: 68,
  windKmh: 14
};

const SIMULATOR_SCENARIOS = {
  'normal-day': {
    label: 'Normal Day',
    before: { 'Vehicles Active': 186, 'Charging Demand': 34, Traffic: 'Light', 'Average Speed': '38 km/h', 'Battery Drain': 'Normal' },
    after: { 'Vehicles Active': 188, 'Charging Demand': 36, Traffic: 'Light', 'Average Speed': '37 km/h', 'Battery Drain': 'Normal' },
    aiAnalysis: 'Baseline operations remain stable with no anomalies detected across the fleet.',
    recommendations: ['Maintain current charging schedule.', 'No immediate action required.']
  },
  'heat-wave': {
    label: 'Heat Wave',
    before: { Temperature: '30°C', 'Battery Temperature': '32°C', 'Battery Health': '91%', 'Charging Efficiency': '94%', 'High Risk Vehicles': 3 },
    after: { Temperature: '45°C', 'Battery Temperature': '47°C', 'Battery Health': '88%', 'Charging Efficiency': '85%', 'High Risk Vehicles': 18 },
    aiAnalysis: 'Heatwave increases battery degradation and reduces charging efficiency fleet-wide.',
    recommendations: ['Reduce fast charging.', 'Charge vehicles during night.', 'Schedule inspection for EV104, EV118 and EV145.']
  },
  'heavy-traffic': {
    label: 'Heavy Traffic',
    before: { 'Vehicles Active': 190, 'Average Speed': '35 km/h', 'Battery Drain': 'Normal', 'Trip Delay': '4 min avg' },
    after: { 'Vehicles Active': 190, 'Average Speed': '14 km/h', 'Battery Drain': 'High', 'Trip Delay': '26 min avg' },
    aiAnalysis: 'Stop-and-go congestion increases regenerative braking cycles and raises energy consumption per km.',
    recommendations: ['Reroute non-priority deliveries.', 'Extend delivery windows for congested corridors.']
  },
  'peak-delivery': {
    label: 'Peak Delivery Hours',
    before: { 'Vehicles Active': 220, 'Charging Demand': 15, Traffic: 'Medium', 'Average Speed': '42 km/h', 'Battery Drain': 'Normal' },
    after: { 'Vehicles Active': 245, 'Charging Demand': 36, Traffic: 'Heavy', 'Average Speed': '18 km/h', 'Battery Drain': 'High' },
    aiAnalysis: 'Peak demand pushes near-total fleet utilization, straining charger availability during the return window.',
    recommendations: ['Deploy reserve vehicles.', 'Delay non-priority charging.']
  },
  'charger-failure': {
    label: 'Charger Failure',
    before: { 'Available Chargers': 20, Queue: 3, 'Waiting Time': '5 min' },
    after: { 'Available Chargers': 12, Queue: 18, 'Waiting Time': '28 min' },
    aiAnalysis: 'Loss of 8 chargers at Station A cascades into a 6x increase in queue length across the depot.',
    recommendations: ['Redirect vehicles to Station B.', 'Dispatch technician to restore failed chargers.']
  },
  'battery-aging': {
    label: 'Battery Aging',
    before: { 'Average Battery Health': '91%', 'Maintenance Cost': '₹1.2 Lakhs', 'Vehicles Needing Replacement': 3 },
    after: { 'Average Battery Health': '84%', 'Maintenance Cost': '₹3.5 Lakhs', 'Vehicles Needing Replacement': 15 },
    aiAnalysis: 'Accelerated fleet-wide aging model projects a 3x increase in replacement volume within 6 months.',
    recommendations: ['Replace oldest batteries first.', 'Stagger replacement schedule to manage cost.']
  }
};

const REPORT_TYPES = [
  { id: 'daily-fleet', name: 'Daily Fleet Report', description: 'Full snapshot of fleet status, utilization and health.' },
  { id: 'battery-health', name: 'Battery Health Report', description: 'Battery degradation, risk levels and replacement forecast.' },
  { id: 'charging', name: 'Charging Report', description: 'Station utilization, efficiency and cost breakdown.' },
  { id: 'maintenance', name: 'Maintenance Report', description: 'Service history and upcoming maintenance schedule.' },
  { id: 'utilization', name: 'Vehicle Utilization Report', description: 'Active hours, distance and route efficiency per vehicle.' },
  { id: 'alert-summary', name: 'Alert Summary Report', description: 'Critical, warning and informational alerts over the period.' }
];

module.exports = {
  VEHICLES, BATTERIES, CHARGING_STATIONS, ALERTS, AI_INSIGHTS,
  RECOMMENDATIONS, FLEET_HEALTH_TREND, KPIS, WEATHER,
  SIMULATOR_SCENARIOS, REPORT_TYPES
};
