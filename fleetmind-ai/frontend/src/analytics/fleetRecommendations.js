export function generateRecommendations(data){

    const recommendations=[];

    if(data.lowBatteryVehicles.length>0){

        recommendations.push(
            "Schedule charging for vehicles below 25% battery."
        );

    }

    if(data.lowHealthVehicles.length>0){

        recommendations.push(
            "Inspect vehicles with battery SOH below 92%."
        );

    }

    if(data.averageUtilization<60){

        recommendations.push(
            "Increase utilization by redistributing fleet routes."
        );

    }

    if(data.highRiskVehicles>0){

        recommendations.push(
            "Prioritize maintenance for high-risk vehicles."
        );

    }

    recommendations.push(
        "Continue monitoring fleet performance using FleetMind AI."
    );

    return recommendations;

}