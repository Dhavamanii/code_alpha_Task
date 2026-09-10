import { Mail, Users } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import SearchInput from "../components/common/SearchInput";
import Avatar from "../components/ui/Avatar";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import { ListRowSkeleton } from "../components/ui/Skeleton";
import { userApi } from "../services";
import { useDebounce } from "../hooks/useDebounce";

const ROLE_COLORS = {
  ADMIN: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  PROJECT_OWNER: "bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-400",
  PROJECT_MEMBER: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

export default function Team() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    userApi
      .list()
      .then(setUsers)
      .catch(() => toast.error("Failed to load team"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = users.filter(
    (u) => u.name.toLowerCase().includes(debouncedSearch.toLowerCase()) || u.email.toLowerCase().includes(debouncedSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Team</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{users.length} people in your workspace</p>
        </div>
        <div className="w-full sm:w-72">
          <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email..." />
        </div>
      </div>

      {loading ? (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 5 }).map((_, i) => (
            <ListRowSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="No teammates found" description="Try a different search term." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((u) => (
            <div key={u.id} className="card p-5">
              <div className="flex items-center gap-3">
                <Avatar name={u.name} color={u.avatar_color} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{u.name}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.title || "Team member"}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                <Mail className="h-3.5 w-3.5" />
                <span className="truncate">{u.email}</span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <Badge className={ROLE_COLORS[u.role]}>{u.role.replace("_", " ")}</Badge>
                {!u.is_active && <Badge className="bg-slate-200 text-slate-500 dark:bg-slate-700">Inactive</Badge>}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-center dark:border-slate-800">
                <div>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{u.task_count}</p>
                  <p className="text-[11px] text-slate-400">Assigned Tasks</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{u.project_count}</p>
                  <p className="text-[11px] text-slate-400">Projects</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
