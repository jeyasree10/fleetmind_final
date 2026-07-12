const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

// Generic CSV reader
function readCSV(fileName) {
  return new Promise((resolve, reject) => {
    const results = [];

    fs.createReadStream(path.join(__dirname, "../data", fileName))
      .pipe(csv())
      .on("data", (row) => results.push(row))
      .on("end", () => resolve(results))
      .on("error", (err) => reject(err));
  });
}

async function getVehicles() {
  return await readCSV("vehicles.csv");
}

async function getDrivers() {
  return await readCSV("drivers.csv");
}

async function getBatteries() {
  return await readCSV("batteries.csv");
}

async function getAlerts() {
  return await readCSV("alerts.csv");
}

async function getChargingStations() {
  return await readCSV("charging_stations.csv");
}
async function getChargingSessions() {
  return await readCSV("charging_sessions.csv");
}

async function getChargingQueue() {
  return await readCSV("charging_queue.csv");
}

async function getFleetHealth() {
  return await readCSV("fleet_health_daily.csv");
}

module.exports = {
  
  getVehicles,
  getDrivers,
  getBatteries,
  getAlerts,
  getChargingStations,
  getChargingSessions,
  getChargingQueue,
  getFleetHealth,
};