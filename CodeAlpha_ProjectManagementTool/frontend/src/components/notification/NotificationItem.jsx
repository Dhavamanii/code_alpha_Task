import { Bell, CheckCircle2, MessageSquare, Trash2, UserPlus, UserMinus, AtSign } from "lucide-react";
import { Link } from "react-router-dom";
import Avatar from "../ui/Avatar";
import { formatRelative } from "../../utils/date";
import { cn } from "../../utils/cn";

const ICONS = {
  task_assigned: UserPlus,
  task_commented: MessageSquare,
  project_added: UserPlus,
  deadline_approaching: Bell,
  task_completed: CheckCircle2,
  task_mentioned: AtSign,
  member_removed: UserMinus,
};

function linkFor(n) {
  if (n.related_task_id && n.related_project_id) return `/projects/${n.related_project_id}?task=${n.related_task_id}`;
  if (n.related_project_id) return `/projects/${n.related_project_id}`;
  return "/notifications";
}

export default function NotificationItem({ notification, onRead, onDelete, compact = false }) {
  const Icon = ICONS[notification.type] || Bell;

  return (
    <div className={cn("group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60", !notification.is_read && "bg-primary-50/50 dark:bg-primary-500/5")}>
      {notification.actor ? (
        <Avatar name={notification.actor.name} color={notification.actor.avatar_color} size="sm" />
      ) : (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-600 dark:bg-primary-500/10">
          <Icon className="h-4 w-4" />
        </div>
      )}
      <Link to={linkFor(notification)} onClick={() => !notification.is_read && onRead?.(notification.id)} className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900 dark:text-white">{notification.title}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{notification.message}</p>
        <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">{formatRelative(notification.created_at)}</p>
      </Link>
      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        {!notification.is_read && <span className="h-2 w-2 rounded-full bg-primary-500" />}
        {onDelete && (
          <button onClick={() => onDelete(notification.id)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-red-500 dark:hover:bg-slate-700">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
