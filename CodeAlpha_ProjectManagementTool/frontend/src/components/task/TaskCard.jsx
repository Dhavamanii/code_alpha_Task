import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CheckSquare, MessageSquare } from "lucide-react";
import Avatar from "../ui/Avatar";
import { PriorityBadge } from "../ui/Badge";
import { getPriorityMeta } from "../../utils/constants";
import { formatDate, isDueToday, isOverdue } from "../../utils/date";
import { cn } from "../../utils/cn";

export default function TaskCard({ task, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priorityMeta = getPriorityMeta(task.priority);
  const overdue = task.due_date && isOverdue(task.due_date) && task.status !== "done";
  const dueToday = task.due_date && isDueToday(task.due_date) && task.status !== "done";

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick?.(task)}
      className={cn(
        "cursor-grab select-none rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-card active:cursor-grabbing dark:border-slate-800 dark:bg-slate-900",
        isDragging && "opacity-40"
      )}
    >
      {task.labels?.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {task.labels.slice(0, 3).map((label) => (
            <span key={label} className="rounded-md bg-primary-50 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700 dark:bg-primary-500/10 dark:text-primary-400">
              {label}
            </span>
          ))}
        </div>
      )}

      <p className="text-sm font-medium leading-snug text-slate-900 dark:text-white">{task.title}</p>

      <div className="mt-3 flex items-center justify-between">
        <PriorityBadge priority={task.priority} meta={priorityMeta} />
        {task.assignee ? <Avatar name={task.assignee.name} color={task.assignee.avatar_color} size="xs" /> : <div className="h-6 w-6 rounded-full border border-dashed border-slate-300 dark:border-slate-700" />}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
        <div className="flex items-center gap-3">
          {task.subtask_total > 0 && (
            <span className="flex items-center gap-1">
              <CheckSquare className="h-3.5 w-3.5" />
              {task.subtask_completed}/{task.subtask_total}
            </span>
          )}
          {task.comment_count > 0 && (
            <span className="flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              {task.comment_count}
            </span>
          )}
        </div>
        {task.due_date && (
          <span className={cn("font-medium", overdue && "text-red-500", dueToday && "text-amber-500")}>{formatDate(task.due_date, "MMM d")}</span>
        )}
      </div>
    </div>
  );
}
