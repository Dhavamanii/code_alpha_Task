import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Flag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import TaskDetailModal from "../components/task/TaskDetailModal";
import { getPriorityMeta } from "../utils/constants";
import { commentApi, projectApi, taskApi } from "../services";
import { cn } from "../utils/cn";
import { toDate } from "../utils/date";

export default function CalendarPage() {
  const [cursor, setCursor] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [members, setMembers] = useState([]);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const projectList = await projectApi.list({});
        setProjects(projectList);
        const allTasks = await Promise.all(projectList.map((p) => taskApi.listByProject(p.id)));
        setTasks(allTasks.flat());
      } catch {
        toast.error("Failed to load calendar data");
      }
    }
    load();
  }, []);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const itemsByDay = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      if (!t.due_date) continue;
      const key = format(toDate(t.due_date), "yyyy-MM-dd");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push({ ...t, kind: "task" });
    }
    for (const p of projects) {
      if (!p.deadline) continue;
      const key = format(toDate(p.deadline), "yyyy-MM-dd");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push({ ...p, kind: "project", title: p.name });
    }
    return map;
  }, [tasks, projects]);

  async function openTask(item) {
    if (item.kind !== "task") return;
    setLoadingComments(true);
    try {
      const [fullTask, taskComments, projectMembers] = await Promise.all([
        taskApi.get(item.id),
        commentApi.list(item.id),
        projectApi.members(item.project_id),
      ]);
      setSelectedTask(fullTask);
      setComments(taskComments);
      setMembers(projectMembers);
    } finally {
      setLoadingComments(false);
    }
  }

  const selectedDayItems = selectedDay ? itemsByDay.get(format(selectedDay, "yyyy-MM-dd")) || [] : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Calendar</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Task and project deadlines at a glance.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCursor((c) => subMonths(c, 1))} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="w-32 text-center text-sm font-semibold text-slate-900 dark:text-white">{format(cursor, "MMMM yyyy")}</span>
          <button onClick={() => setCursor((c) => addMonths(c, 1))} className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-100 dark:border-slate-800">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2.5 text-center text-xs font-semibold text-slate-400">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const items = itemsByDay.get(key) || [];
            const inMonth = isSameMonth(day, cursor);
            return (
              <button
                key={key}
                onClick={() => setSelectedDay(day)}
                className={cn(
                  "flex min-h-[84px] flex-col items-start gap-1 border-b border-r border-slate-100 p-1.5 text-left dark:border-slate-800 sm:min-h-[110px] sm:p-2",
                  !inMonth && "bg-slate-50/50 dark:bg-slate-900/40",
                  selectedDay && isSameDay(day, selectedDay) && "ring-2 ring-inset ring-primary-500"
                )}
              >
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium", isToday(day) ? "bg-primary-600 text-white" : inMonth ? "text-slate-700 dark:text-slate-300" : "text-slate-300 dark:text-slate-600")}>
                  {format(day, "d")}
                </span>
                <div className="flex w-full flex-col gap-1">
                  {items.slice(0, 2).map((item, idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "truncate rounded px-1.5 py-0.5 text-[10px] font-medium",
                        item.kind === "project" ? "bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-300" : "bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300"
                      )}
                    >
                      {item.title}
                    </span>
                  ))}
                  {items.length > 2 && <span className="text-[10px] font-medium text-slate-400">+{items.length - 2} more</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedDay && (
        <div className="card p-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">{format(selectedDay, "EEEE, MMMM d, yyyy")}</h3>
          {selectedDayItems.length === 0 ? (
            <p className="text-sm text-slate-400">Nothing due this day.</p>
          ) : (
            <div className="space-y-2">
              {selectedDayItems.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => openTask(item)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <Flag className="h-4 w-4 shrink-0 text-slate-400" style={item.priority ? { color: getPriorityMeta(item.priority).color } : {}} />
                  <span className="flex-1 text-sm text-slate-700 dark:text-slate-300">{item.title}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">{item.kind}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <TaskDetailModal
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        task={selectedTask}
        members={members}
        comments={comments}
        loadingComments={loadingComments}
        onUpdate={async (patch) => { const u = await taskApi.update(selectedTask.id, patch); setSelectedTask(u); }}
        onDelete={async () => { await taskApi.remove(selectedTask.id); setSelectedTask(null); }}
        onAddSubtask={async (title) => { await taskApi.addSubtask(selectedTask.id, title); const f = await taskApi.get(selectedTask.id); setSelectedTask(f); }}
        onToggleSubtask={async (id) => { await taskApi.toggleSubtask(id); const f = await taskApi.get(selectedTask.id); setSelectedTask(f); }}
        onRemoveSubtask={async (id) => { await taskApi.removeSubtask(id); const f = await taskApi.get(selectedTask.id); setSelectedTask(f); }}
        onAddComment={async (content) => { const c = await commentApi.create(selectedTask.id, { content, mentions: [] }); setComments((prev) => [...prev, c]); }}
        onUpdateComment={async (id, content) => { const c = await commentApi.update(id, content); setComments((prev) => prev.map((x) => (x.id === id ? c : x))); }}
        onRemoveComment={async (id) => { await commentApi.remove(id); setComments((prev) => prev.filter((x) => x.id !== id)); }}
      />
    </div>
  );
}
