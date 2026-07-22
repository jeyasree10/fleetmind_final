export function generateFleetInsights(data) {

    const insights = [];

    if (data.latestFleet.Fleet_Health > 95) {

        insights.push(
            "Fleet health is excellent with minimal operational risk."
        );

    } else {

        insights.push(
            "Fleet health has decreased and requires attention."
        );

    }

    if (data.averageUtilization > 70) {

        insights.push(
            "Fleet utilization is high, indicating efficient vehicle usage."
        );

    } else {

        insights.push(
            "Vehicle utilization is relatively low. Consider optimizing assignments."
        );

    }

    if (data.lowBatteryVehicles.length > 0) {

        insights.push(
            `${data.lowBatteryVehicles.length} vehicles have battery levels below 25%.`
        );

    }

    if (data.lowHealthVehicles.length > 0) {

        insights.push(
            `${data.lowHealthVehicles.length} vehicles require battery health inspection.`
        );

    }

    if (data.highRiskVehicles > 0) {

        insights.push(
            `${data.highRiskVehicles} vehicles are classified as High Risk.`
        );

    } else {

        insights.push(
            "No high-risk vehicles detected."
        );

    }

    return insights;

}