import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { cn } from "../../utils/cn";
import TaskCard from "./TaskCard";

export default function KanbanColumn({ column, tasks, onTaskClick, onAddTask }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.value, data: { type: "column", status: column.value } });

  return (
    <div className="flex h-full w-[300px] shrink-0 flex-col rounded-2xl bg-slate-100/70 dark:bg-slate-900/50">
      <div className="flex shrink-0 items-center justify-between px-3.5 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: column.color }} />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{column.label}</h3>
          <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">{tasks.length}</span>
        </div>
        <button onClick={() => onAddTask?.(column.value)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200">
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={setNodeRef}
        className={cn("flex-1 space-y-2.5 overflow-y-auto px-3 pb-3 transition-colors no-scrollbar", isOver && "bg-primary-50/60 dark:bg-primary-500/5")}
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <button
            onClick={() => onAddTask?.(column.value)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-6 text-xs font-medium text-slate-400 hover:border-primary-300 hover:text-primary-500 dark:border-slate-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add task
          </button>
        )}
      </div>
    </div>
  );
}
