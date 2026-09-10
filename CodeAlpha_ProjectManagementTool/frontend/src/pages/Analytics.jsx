import { BarChart3, LayoutGrid, TrendingUp, Users } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import CompletionTrendChart from "../components/charts/CompletionTrendChart";
import StatCard from "../components/charts/StatCard";
import TasksByPriorityChart from "../components/charts/TasksByPriorityChart";
import TasksByStatusChart from "../components/charts/TasksByStatusChart";
import WorkloadChart from "../components/charts/WorkloadChart";
import ProgressBar from "../components/ui/ProgressBar";
import { CardSkeleton } from "../components/ui/Skeleton";
import { analyticsApi } from "../services";

export default function Analytics() {
  const [data, setData] = useState(null);

  useEffect(() => {
    analyticsApi
      .global()
      .then(setData)
      .catch(() => toast.error("Failed to load analytics"));
  }, []);

  if (!data) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Performance across all of your projects.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={TrendingUp} label="Completion Rate" value={`${data.completion_rate}%`} />
        <StatCard icon={LayoutGrid} label="Total Projects Tracked" value={data.project_progress.length} colorClass="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400" />
        <StatCard icon={Users} label="Active Contributors" value={data.team_workload.length} colorClass="bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-400" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Tasks by Status</h3>
          <TasksByStatusChart data={data.tasks_by_status} />
        </div>
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Tasks by Priority</h3>
          <TasksByPriorityChart data={data.tasks_by_priority} />
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <BarChart3 className="h-4 w-4" /> Completed Tasks Over Time
        </h3>
        <CompletionTrendChart data={data.completion_over_time} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Team Workload (open tasks)</h3>
          <WorkloadChart data={data.team_workload} />
        </div>
        <div className="card p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Project Progress</h3>
          <div className="space-y-4">
            {data.project_progress.map((p) => (
              <div key={p.project_id}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{p.name}</span>
                  <span className="text-slate-400">{p.progress}%</span>
                </div>
                <ProgressBar value={p.progress} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
