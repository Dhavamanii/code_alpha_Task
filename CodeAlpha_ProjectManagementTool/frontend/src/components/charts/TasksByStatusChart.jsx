import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { getStatusMeta } from "../../utils/constants";
import EmptyState from "../ui/EmptyState";
import { PieChart as PieIcon } from "lucide-react";

export default function TasksByStatusChart({ data = [] }) {
  const chartData = data.map((d) => ({ ...d, label: getStatusMeta(d.status).label, color: getStatusMeta(d.status).color }));
  const total = chartData.reduce((sum, d) => sum + d.count, 0);

  if (total === 0) return <EmptyState icon={PieIcon} title="No task data yet" description="Charts will populate as tasks are created." />;

  return (
    <div className="flex items-center gap-6">
      <ResponsiveContainer width="55%" height={200}>
        <PieChart>
          <Pie data={chartData} dataKey="count" nameKey="label" innerRadius={55} outerRadius={80} paddingAngle={3}>
            {chartData.map((entry) => (
              <Cell key={entry.status} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="space-y-2">
        {chartData.map((d) => (
          <div key={d.status} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="text-slate-600 dark:text-slate-300">{d.label}</span>
            <span className="font-semibold text-slate-900 dark:text-white">{d.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
