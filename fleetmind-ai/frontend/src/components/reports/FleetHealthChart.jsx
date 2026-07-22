import{

LineChart,

Line,

CartesianGrid,

XAxis,

YAxis,

Tooltip,

ResponsiveContainer

}

from "recharts";

export default function FleetHealthChart({history}){

return(

<div className="bg-[#111827] rounded-xl p-6">

<h2 className="text-white text-xl font-bold mb-5">

Fleet Health Trend

</h2>

<div style={{height:350}}>

<ResponsiveContainer>

<LineChart data={history}>

<CartesianGrid stroke="#374151"/>

<XAxis dataKey="Date"/>

<YAxis/>

<Tooltip/>

<Line

type="monotone"

dataKey="Fleet_Health"

stroke="#10B981"

strokeWidth={3}

/>

</LineChart>

</ResponsiveContainer>

</div>

</div>

);

}