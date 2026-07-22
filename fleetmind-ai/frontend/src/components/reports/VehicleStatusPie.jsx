import {
PieChart,
Pie,
Cell,
Tooltip,
Legend,
ResponsiveContainer
}
from "recharts";

const COLORS=[
"#10B981",
"#3B82F6",
"#F59E0B",
"#EF4444",
"#8B5CF6"
];

export default function VehicleStatusPie({analytics}){

const data=[

{
name:"Active",
value:analytics.activeVehicles
},

{
name:"On Route",
value:analytics.onRouteVehicles
},

{
name:"Charging",
value:analytics.chargingVehicles
},

{
name:"Maintenance",
value:analytics.maintenanceVehicles
},

{
name:"Idle",
value:analytics.idleVehicles
}

];

return(

<div className="bg-[#111827] rounded-xl p-6">

<h2 className="text-white text-xl font-bold mb-5">

Vehicle Status

</h2>

<div style={{width:"100%",height:350}}>

<ResponsiveContainer>

<PieChart>

<Pie

data={data}

dataKey="value"

outerRadius={120}

label

>

{

data.map((entry,index)=>(

<Cell

key={index}

fill={COLORS[index]}

/>

))

}

</Pie>

<Tooltip/>

<Legend/>

</PieChart>

</ResponsiveContainer>

</div>

</div>

);

}