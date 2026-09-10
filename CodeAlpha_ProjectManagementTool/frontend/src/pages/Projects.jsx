import { Plus, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import ProjectCard from "../components/project/ProjectCard";
import ProjectFormModal from "../components/project/ProjectFormModal";
import SearchInput from "../components/common/SearchInput";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import { CardSkeleton } from "../components/ui/Skeleton";
import { Select } from "../components/ui/Input";
import { useDebounce } from "../hooks/useDebounce";
import { useSocketEvent } from "../hooks/useWebSocket";
import { projectApi } from "../services";
import { useAuthStore } from "../store/authStore";
import { PROJECT_STATUSES, PRIORITIES } from "../utils/constants";

export default function Projects() {
  const { user } = useAuthStore();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sortBy, setSortBy] = useState("updated_at");

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await projectApi.list({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        sort_by: sortBy,
        sort_dir: -1,
      });
      setProjects(data);
    } catch {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, priorityFilter, sortBy]);

  useSocketEvent("project_created", load, []);
  useSocketEvent("project_updated", load, []);
  useSocketEvent("project_deleted", load, []);

  async function handleSubmit(payload) {
    setSaving(true);
    try {
      if (editingProject) {
        await projectApi.update(editingProject.id, payload);
        toast.success("Project updated");
      } else {
        await projectApi.create(payload);
        toast.success("Project created");
      }
      setFormOpen(false);
      setEditingProject(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(project) {
    try {
      await projectApi.archive(project.id);
      toast.success(project.is_archived ? "Project restored" : "Project archived");
      load();
    } catch {
      toast.error("Failed to update project");
    }
  }

  async function handleDelete() {
    try {
      await projectApi.remove(deleteTarget.id);
      toast.success("Project deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete project");
    }
  }

  const canManageProject = (project) => user?.role === "ADMIN" || project.owner_id === user?.id;

  const emptyMessage = useMemo(() => {
    if (debouncedSearch || statusFilter || priorityFilter) return "Try adjusting your search or filters.";
    return "Create your first project to start organizing work with your team.";
  }, [debouncedSearch, statusFilter, priorityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Projects</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{projects.length} projects</p>
        </div>
        <Button icon={Plus} onClick={() => { setEditingProject(null); setFormOpen(true); }}>
          New Project
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <SearchInput value={search} onChange={setSearch} placeholder="Search projects..." />
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="updated_at">Recently updated</option>
            <option value="name">Name</option>
            <option value="deadline">Deadline</option>
            <option value="created_at">Date created</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No projects found"
          description={emptyMessage}
          action={
            <Button icon={Plus} onClick={() => { setEditingProject(null); setFormOpen(true); }}>
              New Project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              canManage={canManageProject(project)}
              onEdit={(p) => { setEditingProject(p); setFormOpen(true); }}
              onArchive={handleArchive}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <ProjectFormModal open={formOpen} onClose={() => setFormOpen(false)} onSubmit={handleSubmit} initialProject={editingProject} loading={saving} />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This will permanently delete the project and all of its tasks, comments, and history."
      />
    </div>
  );
}
