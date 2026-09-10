import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import ProgressBar from "../ui/ProgressBar";
import { cn } from "../../utils/cn";

export default function SubtaskList({ subtasks = [], onAdd, onToggle, onRemove }) {
  const [newTitle, setNewTitle] = useState("");
  const completed = subtasks.filter((s) => s.is_completed).length;
  const progress = subtasks.length ? Math.round((completed / subtasks.length) * 100) : 0;

  function handleAdd(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAdd(newTitle.trim());
    setNewTitle("");
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Subtasks {subtasks.length > 0 && <span className="font-normal text-slate-400">({completed}/{subtasks.length})</span>}
        </h4>
      </div>
      {subtasks.length > 0 && <ProgressBar value={progress} className="mb-3" />}

      <div className="space-y-1.5">
        {subtasks.map((s) => (
          <div key={s.id} className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/60">
            <input type="checkbox" checked={s.is_completed} onChange={() => onToggle(s.id)} className="h-4 w-4 shrink-0 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
            <span className={cn("flex-1 text-sm text-slate-700 dark:text-slate-300", s.is_completed && "text-slate-400 line-through dark:text-slate-500")}>{s.title}</span>
            <button onClick={() => onRemove(s.id)} className="rounded p-1 text-slate-300 opacity-0 hover:text-red-500 group-hover:opacity-100">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="mt-2 flex items-center gap-2">
        <Plus className="h-4 w-4 text-slate-400" />
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a subtask..."
          className="flex-1 border-none bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none dark:text-slate-200"
        />
      </form>
    </div>
  );
}
