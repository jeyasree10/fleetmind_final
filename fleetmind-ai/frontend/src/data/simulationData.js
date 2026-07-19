// src/data/simulationData.js
const normalDay = [
  {
    time: "00:00:00",
    weather: "29°C",
    fleetHealth: "98%",
    batteryTemp: "29°C",
    chargingDemand: "55%",
    highRisk: "1",
    status: "Normal",
    insight: "Fleet operating under ideal conditions."
  },
  {
    time: "00:15:00",
    weather: "30°C",
    fleetHealth: "98%",
    batteryTemp: "30°C",
    chargingDemand: "56%",
    highRisk: "1",
    status: "Normal",
    insight: "No abnormal behaviour detected."
  },
  {
    time: "00:30:00",
    weather: "30°C",
    fleetHealth: "97%",
    batteryTemp: "31°C",
    chargingDemand: "58%",
    highRisk: "1",
    status: "Normal",
    insight: "Charging efficiency remains stable."
  },
  {
    time: "1:00:00",
    weather: "31°C",
    fleetHealth: "97%",
    batteryTemp: "32°C",
    chargingDemand: "60%",
    highRisk: "2",
    status: "Healthy",
    insight: "Fleet performance is within expected range."
  },
  {
    time: "3:00:00",
    weather: "32°C",
    fleetHealth: "96%",
    batteryTemp: "33°C",
    chargingDemand: "61%",
    highRisk: "2",
    status: "Healthy",
    insight: "No maintenance risks detected."
  },
  {
    time: "5:00:00",
    weather: "31°C",
    fleetHealth: "96%",
    batteryTemp: "33°C",
    chargingDemand: "60%",
    highRisk: "2",
    status: "Healthy",
    insight: "Fleet remains stable.",
    criticalTitle:"Stable Operation",

    criticalMessage:"No critical events detected.",

    recommendation:"Continue monitoring fleet."
  },
  {
    time: "8:00:00",
    weather: "30°C",
    fleetHealth: "96%",
    batteryTemp: "32°C",
    chargingDemand: "58%",
    highRisk: "2",
    status: "Completed",
    insight: "Simulation completed successfully.",
    finalRecommendation: [
         "Continue normal fleet operations",
         "Perform routine battery health checks",
         "Monitor charging utilization",
         "No immediate action required"
    ]

  }
];
const heatWave = [
  {
    time: "00:00:00",
    weather: "30°C",
    fleetHealth: "96%",
    batteryTemp: "31°C",
    chargingDemand: "62%",
    highRisk: "2",
    status: "Normal",
    insight: "Fleet is operating normally under safe weather conditions."
  },
  {
      time: "00:15:00",
      weather: "33°C",
      fleetHealth: "95%",
      batteryTemp: "33°C",
      chargingDemand: "65%",
      highRisk: "3",
      status: "Stable",
      insight: "Temperature is gradually increasing."
  },
  {
      time: "00:30:00",
      weather: "36°C",
      fleetHealth: "94%",
      batteryTemp: "36°C",
      chargingDemand: "70%",
      highRisk: "4",
      status: "Monitor",
      insight: "Battery temperature is increasing."
  },
  {
      time: "1:00:00",
      weather: "40°C",
      fleetHealth: "92%",
      batteryTemp: "39°C",
      chargingDemand: "79%",
      highRisk: "7",
      status: "Warning",
      insight: "Charging efficiency has started decreasing."
  },
  {
      time: "3:00:00",
      weather: "43°C",
      fleetHealth: "90%",
      batteryTemp: "42°C",
      chargingDemand: "86%",
      highRisk: "10",
      status: "High Risk",
      insight: "Battery stress is increasing rapidly."
    },
    {
      time: "5:00:00",
      weather: "45°C",
      fleetHealth: "89%",
      batteryTemp: "44°C",
      chargingDemand: "92%",
      highRisk: "12",
      status: "Critical",
      insight: "Critical thermal stress detected.",
      criticalTitle:"Battery Overheating",

      criticalMessage:"Battery temperature exceeded the safe operating threshold.",

      recommendation:"Reduce fast charging immediately."
    },
    {
      time: "8:00:00",
      weather: "44°C",
      fleetHealth: "87%",
      batteryTemp: "43°C",
      chargingDemand: "95%",
      highRisk: "15",
      status: "Prediction Complete",
      insight: "Simulation completed successfully.",
      finalRecommendation: [
         "Shift charging after 9 PM",
         "Reduce fast charging by 40%",
         "Activate Cooling Station C4",
         "Redistribute charging demand"
]
    }
  
];
const heavyTraffic = [
  {
    time: "0:00:00",
    weather: "31°C",
    fleetHealth: "97%",
    batteryTemp: "30°C",
    chargingDemand: "60%",
    highRisk: "2",
    status: "Normal",
    insight: "Traffic conditions are normal."
  },
  {
    time: "00:15:00",
    weather: "31°C",
    fleetHealth: "96%",
    batteryTemp: "31°C",
    chargingDemand: "64%",
    highRisk: "3",
    status: "Traffic Build-up",
    insight: "Congestion detected."
  },
  {
    time: "00:30:00",
    weather: "31°C",
    fleetHealth: "95%",
    batteryTemp: "32°C",
    chargingDemand: "69%",
    highRisk: "5",
    status: "Moderate Traffic",
    insight: "Average speed decreasing."
  },
  {
    time: "1:00:00",
    weather: "32°C",
    fleetHealth: "94%",
    batteryTemp: "34°C",
    chargingDemand: "74%",
    highRisk: "6",
    status: "Heavy Traffic",
    insight: "Energy consumption increasing."
  },
  {
    time: "3:00:00",
    weather: "32°C",
    fleetHealth: "92%",
    batteryTemp: "35°C",
    chargingDemand: "80%",
    highRisk: "8",
    status: "Congestion",
    insight: "Fleet efficiency reduced."
  },
  {
    time: "5:00:00",
    weather: "31°C",
    fleetHealth: "91%",
    batteryTemp: "36°C",
    chargingDemand: "84%",
    highRisk: "10",
    status: "Critical",
    insight: "Delivery delays predicted.",
    criticalTitle:"Traffic Congestion",

    criticalMessage:"Heavy traffic is causing major delivery delays.",

    recommendation:"Use alternate routes to reduce delay."
  },
  {
    time: "8:00:00",
    weather: "30°C",
    fleetHealth: "90%",
    batteryTemp: "35°C",
    chargingDemand: "82%",
    highRisk: "9",
    status: "Completed",
    insight: "Traffic simulation completed.",
    finalRecommendation: [
       "Use alternate delivery routes",
       "Increase charging intervals",
       "Deploy reserve vehicles",
       "Optimize traffic-aware routing"
    ]
  }
];

export const SIMULATIONS = {
  

  "normal-day": normalDay,
  "heat-wave": heatWave,

  "heavy-traffic": heavyTraffic,

  "peak-delivery": heatWave,

  "charger-failure": heavyTraffic,

  "battery-aging": heatWave

};

  