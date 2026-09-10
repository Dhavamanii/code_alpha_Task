import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getPriorityMeta } from "../../utils/constants";

export default function TasksByPriorityChart({ data = [] }) {
  const chartData = data.map((d) => ({ ...d, label: getPriorityMeta(d.priority).label, color: getPriorityMeta(d.priority).color }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={chartData} margin={{ left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-slate-100 dark:text-slate-800" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }} cursor={{ fill: "rgba(99,102,241,0.06)" }} />
        <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={48}>
          {chartData.map((entry) => (
            <Cell key={entry.priority} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
