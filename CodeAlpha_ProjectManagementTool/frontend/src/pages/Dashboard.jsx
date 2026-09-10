import { AlertTriangle, Briefcase, CheckCircle2, Circle, Clock, FolderKanban, ListTodo } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ActivityFeed from "../components/common/ActivityFeed";
import StatCard from "../components/charts/StatCard";
import Avatar from "../components/ui/Avatar";
import Badge, { PriorityBadge } from "../components/ui/Badge";
import { CardSkeleton } from "../components/ui/Skeleton";
import { useSocketEvent } from "../hooks/useWebSocket";
import { analyticsApi } from "../services";
import { useAuthStore } from "../store/authStore";
import { getPriorityMeta } from "../utils/constants";
import { formatDate } from "../utils/date";

export default function Dashboard() {
  const { user } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const result = await analyticsApi.dashboard();
    setData(result);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  useSocketEvent("task_updated", load, []);
  useSocketEvent("task_created", load, []);
  useSocketEvent("project_created", load, []);
  useSocketEvent("activity_created", load, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {greeting}, {user?.name?.split(" ")[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Here's what's happening across your projects today.</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={FolderKanban} label="Total Projects" value={data.total_projects} />
            <StatCard icon={Briefcase} label="Active Projects" value={data.active_projects} colorClass="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400" />
            <StatCard icon={CheckCircle2} label="Completed Projects" value={data.completed_projects} colorClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" />
            <StatCard icon={AlertTriangle} label="Overdue Tasks" value={data.overdue_tasks} colorClass="bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400" />
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={ListTodo} label="Total Tasks" value={data.total_tasks} colorClass="bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400" />
            <StatCard icon={CheckCircle2} label="Completed Tasks" value={data.completed_tasks} colorClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" />
            <StatCard icon={Circle} label="Pending Tasks" value={data.pending_tasks} colorClass="bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400" />
            <StatCard icon={Clock} label="Unread Notifications" value={data.unread_notifications} colorClass="bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-400" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Projects</h2>
                <Link to="/projects" className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400">
                  View all
                </Link>
              </div>
              {data.recent_projects.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">No projects yet. Create your first one!</p>
              ) : (
                <div className="space-y-1">
                  {data.recent_projects.map((p) => (
                    <Link key={p.id} to={`/projects/${p.id}`} className="flex items-center justify-between rounded-xl px-2 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                      <div className="flex items-center gap-3">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{p.name}</span>
                      </div>
                      <Badge>{p.status.replace("_", " ")}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5">
              <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Upcoming Deadlines</h2>
              {data.upcoming_deadlines.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">Nothing due soon.</p>
              ) : (
                <div className="space-y-3">
                  {data.upcoming_deadlines.map((t) => (
                    <div key={t.id} className="flex items-center justify-between">
                      <span className="truncate text-sm text-slate-700 dark:text-slate-300">{t.title}</span>
                      <span className="shrink-0 text-xs font-medium text-slate-400">{formatDate(t.due_date, "MMM d")}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Recent Tasks</h2>
              {data.recent_tasks.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">No tasks yet.</p>
              ) : (
                <div className="space-y-1">
                  {data.recent_tasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-xl px-2 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                      <div className="flex min-w-0 items-center gap-3">
                        {t.assignee ? <Avatar name={t.assignee.name} color={t.assignee.avatar_color} size="xs" /> : <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800" />}
                        <span className="truncate text-sm text-slate-700 dark:text-slate-300">{t.title}</span>
                      </div>
                      <PriorityBadge priority={t.priority} meta={getPriorityMeta(t.priority)} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5">
              <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Recent Activity</h2>
              <ActivityFeed activities={data.recent_activity} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
