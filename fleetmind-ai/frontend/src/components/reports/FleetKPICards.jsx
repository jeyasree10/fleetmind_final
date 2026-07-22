import {
    Car,
    BatteryCharging,
    Activity,
    AlertTriangle,
    Route,
    Gauge
} from "lucide-react";

const cards = [
    {
        title: "Fleet Health",
        key: "Fleet_Health",
        icon: Activity,
        color: "bg-green-500"
    },
    {
        title: "Total Vehicles",
        key: "totalVehicles",
        icon: Car,
        color: "bg-blue-500"
    },
    {
        title: "Charging",
        key: "chargingVehicles",
        icon: BatteryCharging,
        color: "bg-purple-500"
    },
    {
        title: "Maintenance",
        key: "maintenanceVehicles",
        icon: AlertTriangle,
        color: "bg-red-500"
    },
    {
        title: "On Route",
        key: "onRouteVehicles",
        icon: Route,
        color: "bg-orange-500"
    },
    {
        title: "Utilization",
        key: "averageUtilization",
        icon: Gauge,
        color: "bg-cyan-500"
    }
];

export default function FleetKPICards({ analytics }) {

    return (

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

            {cards.map((card) => {

                const Icon = card.icon;

                let value;

                if(card.key==="Fleet_Health")
                    value=analytics.latestFleet.Fleet_Health+"%";
                else if(card.key==="averageUtilization")
                    value=analytics.averageUtilization+"%";
                else
                    value=analytics[card.key];

                return(

                    <div
                    key={card.title}
                    className="bg-[#111827] rounded-2xl p-6 shadow-xl border border-gray-700">

                        <div className="flex justify-between items-center">

                            <div>

                                <p className="text-gray-400">

                                    {card.title}

                                </p>

                                <h2 className="text-4xl font-bold text-white mt-2">

                                    {value}

                                </h2>

                            </div>

                            <div className={`${card.color} p-4 rounded-xl`}>

                                <Icon color="white" size={30}/>

                            </div>

                        </div>

                    </div>

                );

            })}

        </div>

    );

}