import { AlertCircle, CheckCircle2, Clock, ListTodo } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import TaskDetailModal from "../components/task/TaskDetailModal";
import { PriorityBadge, StatusBadge } from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import { ListRowSkeleton } from "../components/ui/Skeleton";
import { Select } from "../components/ui/Input";
import Tabs from "../components/ui/Tabs";
import { useSocketEvent } from "../hooks/useWebSocket";
import { commentApi, projectApi, taskApi } from "../services";
import { getPriorityMeta, getStatusMeta } from "../utils/constants";
import { formatDate, isOverdue } from "../utils/date";
import { cn } from "../utils/cn";

const SECTIONS = [
  { value: "overdue", label: "Overdue", icon: AlertCircle },
  { value: "due_today", label: "Due Today", icon: Clock },
  { value: "upcoming", label: "Upcoming", icon: ListTodo },
  { value: "completed", label: "Completed", icon: CheckCircle2 },
];

export default function MyTasks() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [activeTab, setActiveTab] = useState("overdue");

  const [selectedTask, setSelectedTask] = useState(null);
  const [members, setMembers] = useState([]);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [result, projectList] = await Promise.all([taskApi.mine(), projectApi.list({})]);
      setData(result);
      setProjects(projectList);
    } catch {
      toast.error("Failed to load your tasks");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useSocketEvent("task_updated", load, []);
  useSocketEvent("task_moved", load, []);
  useSocketEvent("task_assigned", load, []);

  const filtered = useMemo(() => {
    if (!data) return {};
    const applyFilters = (list) =>
      list.filter((t) => (!projectFilter || t.project_id === projectFilter) && (!priorityFilter || t.priority === priorityFilter));
    return {
      overdue: applyFilters(data.overdue),
      due_today: applyFilters(data.due_today),
      upcoming: applyFilters(data.upcoming),
      completed: applyFilters(data.completed),
    };
  }, [data, projectFilter, priorityFilter]);

  async function openTask(task) {
    setLoadingComments(true);
    try {
      const [fullTask, taskComments, projectMembers] = await Promise.all([
        taskApi.get(task.id),
        commentApi.list(task.id),
        projectApi.members(task.project_id),
      ]);
      setSelectedTask(fullTask);
      setComments(taskComments);
      setMembers(projectMembers);
    } catch {
      toast.error("Failed to load task");
    } finally {
      setLoadingComments(false);
    }
  }

  async function handleUpdate(patch) {
    const updated = await taskApi.update(selectedTask.id, patch);
    setSelectedTask(updated);
    load();
  }
  async function handleDelete() {
    await taskApi.remove(selectedTask.id);
    setSelectedTask(null);
    load();
  }
  async function refresh() {
    const fresh = await taskApi.get(selectedTask.id);
    setSelectedTask(fresh);
  }

  const activeList = filtered[activeTab] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Tasks</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Everything assigned to you, organized by due date.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            {["low", "medium", "high", "urgent"].map((p) => (
              <option key={p} value={p}>
                {p[0].toUpperCase() + p.slice(1)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <Tabs
        tabs={SECTIONS.map((s) => ({ value: s.value, label: s.label, count: filtered[s.value]?.length || 0 }))}
        active={activeTab}
        onChange={setActiveTab}
      />

      <div className="card divide-y divide-slate-100 dark:divide-slate-800">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <ListRowSkeleton key={i} />)
        ) : activeList.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={ListTodo} title="Nothing here" description="No tasks match this view right now." />
          </div>
        ) : (
          activeList.map((task) => {
            const project = projects.find((p) => p.id === task.project_id);
            const overdue = task.due_date && isOverdue(task.due_date) && task.status !== "done";
            return (
              <button key={task.id} onClick={() => openTask(task)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: project?.color || "#6366f1" }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{task.title}</p>
                  <p className="truncate text-xs text-slate-400">{project?.name}</p>
                </div>
                <StatusBadge meta={getStatusMeta(task.status)} />
                <PriorityBadge priority={task.priority} meta={getPriorityMeta(task.priority)} />
                {task.due_date && <span className={cn("w-20 shrink-0 text-right text-xs font-medium text-slate-400", overdue && "text-red-500")}>{formatDate(task.due_date, "MMM d")}</span>}
              </button>
            );
          })
        )}
      </div>

      <TaskDetailModal
        open={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        task={selectedTask}
        members={members}
        comments={comments}
        loadingComments={loadingComments}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
        onAddSubtask={async (title) => { await taskApi.addSubtask(selectedTask.id, title); refresh(); }}
        onToggleSubtask={async (id) => { await taskApi.toggleSubtask(id); refresh(); }}
        onRemoveSubtask={async (id) => { await taskApi.removeSubtask(id); refresh(); }}
        onAddComment={async (content) => { const c = await commentApi.create(selectedTask.id, { content, mentions: [] }); setComments((prev) => [...prev, c]); }}
        onUpdateComment={async (id, content) => { const c = await commentApi.update(id, content); setComments((prev) => prev.map((x) => (x.id === id ? c : x))); }}
        onRemoveComment={async (id) => { await commentApi.remove(id); setComments((prev) => prev.filter((x) => x.id !== id)); }}
      />
    </div>
  );
}
