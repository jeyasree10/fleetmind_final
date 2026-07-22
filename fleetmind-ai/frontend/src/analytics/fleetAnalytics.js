// ===========================================
// FleetMind AI - Fleet Analytics Engine
// ===========================================

export function calculateFleetAnalytics(
  vehicles,
  liveStatus,
  utilization,
  fleetHistory
) {
  // ==============================
  // VEHICLE COUNTS
  // ==============================

  const totalVehicles = vehicles.length;

  const activeVehicles = vehicles.filter(
    (v) => v.Current_Status === "Active"
  ).length;

  const onRouteVehicles = vehicles.filter(
    (v) => v.Current_Status === "On Route"
  ).length;

  const chargingVehicles = vehicles.filter(
    (v) => v.Current_Status === "Charging"
  ).length;

  const maintenanceVehicles = vehicles.filter(
    (v) => v.Current_Status === "In Maintenance"
  ).length;

  const idleVehicles = vehicles.filter(
    (v) => v.Current_Status === "Idle"
  ).length;

  // ==============================
  // BATTERY
  // ==============================

  const averageSOH =
    vehicles.reduce(
      (sum, vehicle) => sum + Number(vehicle.Current_SOH),
      0
    ) / totalVehicles;

  const averageSOC =
    vehicles.reduce(
      (sum, vehicle) => sum + Number(vehicle.Current_SOC),
      0
    ) / totalVehicles;

  // ==============================
  // UTILIZATION
  // ==============================

  const averageUtilization =
    utilization.reduce(
      (sum, item) =>
        sum +
        parseFloat(
          String(item.Utilization).replace("%", "")
        ),
      0
    ) / utilization.length;

  const totalDistance =
    utilization.reduce(
      (sum, item) =>
        sum +
        parseFloat(
          String(item.Distance).replace(" km", "")
        ),
      0
    );

  const averageDistance =
    totalDistance / utilization.length;

  // ==============================
  // RISK
  // ==============================

  const highRiskVehicles = vehicles.filter(
    (v) => v.Risk_Level === "High"
  ).length;

  const mediumRiskVehicles = vehicles.filter(
    (v) => v.Risk_Level === "Medium"
  ).length;

  const lowRiskVehicles = vehicles.filter(
    (v) => v.Risk_Level === "Low"
  ).length;

  // ==============================
  // LATEST FLEET HEALTH
  // ==============================

  const latestFleet =
    fleetHistory[fleetHistory.length - 1];

  // ==============================
  // TOP UTILIZED VEHICLES
  // ==============================

  const topVehicles = [...utilization]
    .sort(
      (a, b) =>
        parseFloat(b.Utilization) -
        parseFloat(a.Utilization)
    )
    .slice(0, 10);

  // ==============================
  // LOW BATTERY VEHICLES
  // ==============================

  const lowBatteryVehicles = vehicles
    .filter((v) => Number(v.Current_SOC) < 25)
    .sort(
      (a, b) =>
        Number(a.Current_SOC) -
        Number(b.Current_SOC)
    );

  // ==============================
  // LOW SOH VEHICLES
  // ==============================

  const lowHealthVehicles = vehicles
    .filter((v) => Number(v.Current_SOH) < 92)
    .sort(
      (a, b) =>
        Number(a.Current_SOH) -
        Number(b.Current_SOH)
    );

  // ==============================
  // RETURN
  // ==============================

  return {

    totalVehicles,

    activeVehicles,

    onRouteVehicles,

    chargingVehicles,

    maintenanceVehicles,

    idleVehicles,

    averageSOH: averageSOH.toFixed(1),

    averageSOC: averageSOC.toFixed(1),

    averageUtilization:
      averageUtilization.toFixed(1),

    totalDistance:
      totalDistance.toFixed(0),

    averageDistance:
      averageDistance.toFixed(1),

    highRiskVehicles,

    mediumRiskVehicles,

    lowRiskVehicles,

    latestFleet,

    topVehicles,

    lowBatteryVehicles,

    lowHealthVehicles

  };

}