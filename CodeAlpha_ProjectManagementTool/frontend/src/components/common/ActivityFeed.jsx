import { Activity } from "lucide-react";
import Avatar from "../ui/Avatar";
import EmptyState from "../ui/EmptyState";
import { formatRelative } from "../../utils/date";

export default function ActivityFeed({ activities = [] }) {
  if (activities.length === 0) {
    return <EmptyState icon={Activity} title="No activity yet" description="Recent actions across your projects will show up here." />;
  }

  return (
    <div className="space-y-4">
      {activities.map((a, idx) => (
        <div key={a.id} className="relative flex gap-3">
          {idx !== activities.length - 1 && <span className="absolute left-4 top-9 h-full w-px bg-slate-100 dark:bg-slate-800" />}
          <Avatar name={a.user?.name} color={a.user?.avatar_color} size="sm" />
          <div className="min-w-0 flex-1 pb-1">
            <p className="text-sm text-slate-700 dark:text-slate-300">{a.description}</p>
            <p className="mt-0.5 text-xs text-slate-400">{formatRelative(a.created_at)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
