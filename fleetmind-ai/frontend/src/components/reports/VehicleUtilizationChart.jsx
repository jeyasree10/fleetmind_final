import{

BarChart,

Bar,

CartesianGrid,

XAxis,

YAxis,

Tooltip,

ResponsiveContainer

}

from "recharts";

export default function VehicleUtilizationChart({vehicles}){

return(

<div className="bg-[#111827] rounded-xl p-6">

<h2 className="text-white text-xl font-bold mb-5">

Top Utilized Vehicles

</h2>

<div style={{height:350}}>

<ResponsiveContainer>

<BarChart data={vehicles}>

<CartesianGrid stroke="#374151"/>

<XAxis dataKey="Vehicle_ID"/>

<YAxis/>

<Tooltip/>

<Bar

dataKey="Utilization"

fill="#3B82F6"

/>

</BarChart>

</ResponsiveContainer>

</div>

</div>

);

}