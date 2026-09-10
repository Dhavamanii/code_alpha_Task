import { ArrowLeft, BarChart3, Calendar, LayoutGrid, ListChecks, Pencil, Plus, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ActivityFeed from "../components/common/ActivityFeed";
import TasksByPriorityChart from "../components/charts/TasksByPriorityChart";
import TasksByStatusChart from "../components/charts/TasksByStatusChart";
import WorkloadChart from "../components/charts/WorkloadChart";
import ProjectFormModal from "../components/project/ProjectFormModal";
import ProjectMembersModal from "../components/project/ProjectMembersModal";
import KanbanBoard from "../components/task/KanbanBoard";
import TaskDetailModal from "../components/task/TaskDetailModal";
import TaskFormModal from "../components/task/TaskFormModal";
import { AvatarGroup } from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import { PriorityBadge, ProjectStatusBadge } from "../components/ui/Badge";
import ProgressBar from "../components/ui/ProgressBar";
import Tabs from "../components/ui/Tabs";
import { useSocketEvent } from "../hooks/useWebSocket";
import { activityApi, analyticsApi, commentApi, projectApi, taskApi, userApi } from "../services";
import { useAuthStore } from "../store/authStore";
import { getPriorityMeta, getProjectStatusMeta } from "../utils/constants";
import { formatDate } from "../utils/date";

export default function ProjectDetails() {
  const { projectId } = useParams();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activities, setActivities] = useState([]);
  const [tab, setTab] = useState("board");

  const [editOpen, setEditOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [taskFormStatus, setTaskFormStatus] = useState("todo");

  const [selectedTask, setSelectedTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);

  const canManage = project && (user?.role === "ADMIN" || project.owner_id === user?.id);

  const loadCore = useCallback(async () => {
    try {
      const [p, m, t] = await Promise.all([projectApi.get(projectId), projectApi.members(projectId), taskApi.listByProject(projectId)]);
      setProject(p);
      setMembers(m);
      setTasks(t);
    } catch {
      toast.error("Failed to load project");
      navigate("/projects");
    }
  }, [projectId, navigate]);

  useEffect(() => {
    loadCore();
    userApi.list().then(setAllUsers).catch(() => {});
  }, [loadCore]);

  useEffect(() => {
    if (tab === "analytics") analyticsApi.project(projectId).then(setAnalytics).catch(() => {});
    if (tab === "activity") activityApi.list({ project_id: projectId }).then(setActivities).catch(() => {});
  }, [tab, projectId]);

  const openTaskDetail = useCallback(
    async (task) => {
      setSelectedTask(task);
      setLoadingComments(true);
      try {
        const [fullTask, taskComments] = await Promise.all([taskApi.get(task.id), commentApi.list(task.id)]);
        setSelectedTask(fullTask);
        setComments(taskComments);
      } catch {
        toast.error("Failed to load task");
      } finally {
        setLoadingComments(false);
      }
    },
    []
  );

  useEffect(() => {
    const taskIdInUrl = searchParams.get("task");
    if (taskIdInUrl && tasks.length > 0 && !selectedTask) {
      const t = tasks.find((x) => x.id === taskIdInUrl);
      if (t) openTaskDetail(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, searchParams]);

  function closeTaskDetail() {
    setSelectedTask(null);
    setComments([]);
    if (searchParams.get("task")) {
      searchParams.delete("task");
      setSearchParams(searchParams, { replace: true });
    }
  }

  // ---- realtime ----
  useSocketEvent(
    "task_created",
    (data) => {
      if (data.project_id === projectId) setTasks((prev) => (prev.some((t) => t.id === data.id) ? prev : [...prev, data]));
    },
    [projectId]
  );
  useSocketEvent(
    "task_updated",
    (data) => {
      if (data.project_id !== projectId) return;
      setTasks((prev) => prev.map((t) => (t.id === data.id ? data : t)));
      setSelectedTask((prev) => (prev && prev.id === data.id ? { ...prev, ...data } : prev));
    },
    [projectId]
  );
  useSocketEvent(
    "task_moved",
    (data) => {
      if (data.project_id !== projectId) return;
      setTasks((prev) => prev.map((t) => (t.id === data.id ? { ...t, ...data } : t)));
    },
    [projectId]
  );
  useSocketEvent(
    "task_deleted",
    (data) => {
      if (data.project_id !== projectId) return;
      setTasks((prev) => prev.filter((t) => t.id !== data.id));
    },
    [projectId]
  );
  useSocketEvent(
    "comment_added",
    (data) => {
      setComments((prev) => (selectedTask && data.task_id === selectedTask.id ? [...prev, data] : prev));
      setTasks((prev) => prev.map((t) => (t.id === data.task_id ? { ...t, comment_count: (t.comment_count || 0) + 1 } : t)));
    },
    [selectedTask]
  );
  useSocketEvent("member_added", loadCore, [loadCore]);
  useSocketEvent("member_removed", loadCore, [loadCore]);
  useSocketEvent("project_updated", (data) => data.id === projectId && setProject(data), [projectId]);

  // ---- task actions ----
  async function handleMoveTask(task, newStatus, newPosition) {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: newStatus, position: newPosition } : t)));
    try {
      await taskApi.move(task.id, { status: newStatus, position: newPosition });
    } catch {
      toast.error("Failed to move task");
      loadCore();
    }
  }

  async function handleCreateTask(payload) {
    try {
      const created = await taskApi.create(projectId, payload);
      setTasks((prev) => [...prev, created]);
      toast.success("Task created");
      setTaskFormOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to create task");
    }
  }

  async function handleUpdateSelectedTask(patch) {
    if (!selectedTask) return;
    try {
      const updated = await taskApi.update(selectedTask.id, patch);
      setSelectedTask(updated);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch {
      toast.error("Failed to update task");
    }
  }

  async function handleDeleteSelectedTask() {
    if (!selectedTask) return;
    try {
      await taskApi.remove(selectedTask.id);
      setTasks((prev) => prev.filter((t) => t.id !== selectedTask.id));
      toast.success("Task deleted");
      closeTaskDetail();
    } catch {
      toast.error("Failed to delete task");
    }
  }

  async function refreshSelectedTask() {
    if (!selectedTask) return;
    const fresh = await taskApi.get(selectedTask.id);
    setSelectedTask(fresh);
    setTasks((prev) => prev.map((t) => (t.id === fresh.id ? fresh : t)));
  }

  async function handleAddSubtask(title) {
    await taskApi.addSubtask(selectedTask.id, title);
    await refreshSelectedTask();
  }
  async function handleToggleSubtask(id) {
    await taskApi.toggleSubtask(id);
    await refreshSelectedTask();
  }
  async function handleRemoveSubtask(id) {
    await taskApi.removeSubtask(id);
    await refreshSelectedTask();
  }

  async function handleAddComment(content) {
    const created = await commentApi.create(selectedTask.id, { content, mentions: [] });
    setComments((prev) => [...prev, created]);
    setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? { ...t, comment_count: (t.comment_count || 0) + 1 } : t)));
  }
  async function handleUpdateComment(id, content) {
    const updated = await commentApi.update(id, content);
    setComments((prev) => prev.map((c) => (c.id === id ? updated : c)));
  }
  async function handleRemoveComment(id) {
    await commentApi.remove(id);
    setComments((prev) => prev.filter((c) => c.id !== id));
    setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? { ...t, comment_count: Math.max(0, (t.comment_count || 1) - 1) } : t)));
  }

  async function handleProjectEdit(payload) {
    const updated = await projectApi.update(projectId, payload);
    setProject(updated);
    setEditOpen(false);
    toast.success("Project updated");
  }

  async function handleAddMember(userId) {
    try {
      await projectApi.addMember(projectId, { user_id: userId, role: "member" });
      toast.success("Member added");
      loadCore();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to add member");
    }
  }
  async function handleRemoveMember(userId) {
    try {
      await projectApi.removeMember(projectId, userId);
      toast.success("Member removed");
      loadCore();
    } catch {
      toast.error("Failed to remove member");
    }
  }

  if (!project) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" /></div>;
  }

  const statusMeta = getProjectStatusMeta(project.status);
  const priorityMeta = getPriorityMeta(project.priority);

  return (
    <div className="flex h-full flex-col">
      <Link to="/projects" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary-600 dark:text-slate-400">
        <ArrowLeft className="h-4 w-4" /> Back to projects
      </Link>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: project.color }} />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{project.name}</h1>
            <ProjectStatusBadge meta={statusMeta} />
            <PriorityBadge priority={project.priority} meta={priorityMeta} />
          </div>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{project.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            {project.deadline && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> Due {formatDate(project.deadline)}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <ListChecks className="h-3.5 w-3.5" /> {project.completed_task_count}/{project.task_count} tasks done
            </span>
            <div className="w-32">
              <ProgressBar value={project.progress} showLabel />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button onClick={() => setMembersOpen(true)} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            <AvatarGroup users={members.map((m) => m.user).filter(Boolean)} max={4} />
            <Users className="h-4 w-4 text-slate-400" />
          </button>
          {canManage && (
            <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          )}
          <Button icon={Plus} onClick={() => { setTaskFormStatus("todo"); setTaskFormOpen(true); }}>
            Task
          </Button>
        </div>
      </div>

      <Tabs
        className="mb-5 w-fit"
        active={tab}
        onChange={setTab}
        tabs={[
          { value: "board", label: "Board" },
          { value: "analytics", label: "Analytics" },
          { value: "activity", label: "Activity" },
        ]}
      />

      {tab === "board" && (
        <div className="min-h-0 flex-1">
          <KanbanBoard
            tasks={tasks}
            onTaskClick={openTaskDetail}
            onMoveTask={handleMoveTask}
            onAddTask={(status) => {
              setTaskFormStatus(status);
              setTaskFormOpen(true);
            }}
          />
        </div>
      )}

      {tab === "analytics" && analytics && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <LayoutGrid className="h-4 w-4" /> Tasks by Status
            </h3>
            <TasksByStatusChart data={analytics.tasks_by_status} />
          </div>
          <div className="card p-5">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <BarChart3 className="h-4 w-4" /> Tasks by Priority
            </h3>
            <TasksByPriorityChart data={analytics.tasks_by_priority} />
          </div>
          <div className="card p-5 lg:col-span-2">
            <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Users className="h-4 w-4" /> Team Workload
            </h3>
            <WorkloadChart data={analytics.team_workload.map((w) => ({ name: w.name, task_count: w.total }))} />
          </div>
        </div>
      )}

      {tab === "activity" && (
        <div className="card max-w-2xl p-5">
          <ActivityFeed activities={activities} />
        </div>
      )}

      <TaskFormModal open={taskFormOpen} onClose={() => setTaskFormOpen(false)} onSubmit={handleCreateTask} members={members} defaultStatus={taskFormStatus} />

      <TaskDetailModal
        open={!!selectedTask}
        onClose={closeTaskDetail}
        task={selectedTask}
        members={members}
        comments={comments}
        loadingComments={loadingComments}
        onUpdate={handleUpdateSelectedTask}
        onDelete={handleDeleteSelectedTask}
        onAddSubtask={handleAddSubtask}
        onToggleSubtask={handleToggleSubtask}
        onRemoveSubtask={handleRemoveSubtask}
        onAddComment={handleAddComment}
        onUpdateComment={handleUpdateComment}
        onRemoveComment={handleRemoveComment}
      />

      <ProjectFormModal open={editOpen} onClose={() => setEditOpen(false)} onSubmit={handleProjectEdit} initialProject={project} />

      <ProjectMembersModal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        project={project}
        members={members}
        allUsers={allUsers}
        onAdd={handleAddMember}
        onRemove={handleRemoveMember}
        canManage={canManage}
      />
    </div>
  );
}
