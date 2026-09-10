import { Ban, CheckCircle2, FolderKanban, ListTodo, Shield, Users } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import StatCard from "../components/charts/StatCard";
import Avatar from "../components/ui/Avatar";
import Badge from "../components/ui/Badge";
import { Select } from "../components/ui/Input";
import { ListRowSkeleton } from "../components/ui/Skeleton";
import { analyticsApi, projectApi, taskApi, userApi } from "../services";
import { USER_ROLES } from "../utils/constants";

const ROLE_COLORS = {
  ADMIN: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  PROJECT_OWNER: "bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-400",
  PROJECT_MEMBER: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const [userList, dashboard, projects] = await Promise.all([userApi.list(), analyticsApi.dashboard(), projectApi.list({ include_archived: true })]);
      setUsers(userList);
      setStats({ ...dashboard, total_projects_all: projects.length });
    } catch {
      toast.error("Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRoleChange(userId, role) {
    try {
      await userApi.updateRole(userId, role);
      toast.success("Role updated");
      load();
    } catch {
      toast.error("Failed to update role");
    }
  }

  async function toggleActive(user) {
    try {
      if (user.is_active) await userApi.deactivate(user.id);
      else await userApi.activate(user.id);
      toast.success(user.is_active ? "User deactivated" : "User activated");
      load();
    } catch {
      toast.error("Failed to update user status");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield className="h-6 w-6 text-primary-600" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage users, roles, and workspace-wide activity.</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Users} label="Total Users" value={users.length} />
          <StatCard icon={FolderKanban} label="Total Projects" value={stats.total_projects_all} colorClass="bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400" />
          <StatCard icon={ListTodo} label="Total Tasks" value={stats.total_tasks} colorClass="bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-400" />
          <StatCard icon={CheckCircle2} label="Completed Tasks" value={stats.completed_tasks} colorClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" />
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">All Users</h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <ListRowSkeleton key={i} />)
          ) : (
            users.map((u) => (
              <div key={u.id} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} color={u.avatar_color} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{u.name}</p>
                    <p className="text-xs text-slate-400">{u.email}</p>
                  </div>
                  {!u.is_active && <Badge className="bg-slate-200 text-slate-500 dark:bg-slate-700">Inactive</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <Select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} className="!h-9 w-44">
                    {USER_ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </Select>
                  <button
                    onClick={() => toggleActive(u)}
                    className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium ${
                      u.is_active ? "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-500/10" : "border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-900"
                    }`}
                  >
                    {u.is_active ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    {u.is_active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
