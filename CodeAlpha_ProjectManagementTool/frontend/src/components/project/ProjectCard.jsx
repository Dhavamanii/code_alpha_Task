import { motion } from "framer-motion";
import { Archive, Calendar, CheckSquare, MoreVertical, Pencil, Trash2, Users } from "lucide-react";
import { Link } from "react-router-dom";
import Dropdown, { DropdownItem } from "../ui/Dropdown";
import ProgressBar from "../ui/ProgressBar";
import { PriorityBadge, ProjectStatusBadge } from "../ui/Badge";
import { getPriorityMeta, getProjectStatusMeta } from "../../utils/constants";
import { formatDate, isOverdue } from "../../utils/date";
import { cn } from "../../utils/cn";

export default function ProjectCard({ project, canManage, onEdit, onArchive, onDelete }) {
  const priorityMeta = getPriorityMeta(project.priority);
  const statusMeta = getProjectStatusMeta(project.status);
  const overdue = project.deadline && isOverdue(project.deadline) && project.status !== "completed";

  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card group relative flex flex-col p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <Link to={`/projects/${project.id}`} className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
            <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-400">{project.name}</h3>
          </div>
        </Link>
        {canManage && (
          <Dropdown trigger={<button className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><MoreVertical className="h-4 w-4" /></button>}>
            <DropdownItem icon={Pencil} onClick={() => onEdit(project)}>
              Edit project
            </DropdownItem>
            <DropdownItem icon={Archive} onClick={() => onArchive(project)}>
              {project.is_archived ? "Restore" : "Archive"}
            </DropdownItem>
            <DropdownItem icon={Trash2} danger onClick={() => onDelete(project)}>
              Delete
            </DropdownItem>
          </Dropdown>
        )}
      </div>

      <p className="mb-4 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{project.description || "No description provided."}</p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <ProjectStatusBadge meta={statusMeta} />
        <PriorityBadge priority={project.priority} meta={priorityMeta} />
      </div>

      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Progress</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">{project.progress}%</span>
        </div>
        <ProgressBar value={project.progress} />
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <CheckSquare className="h-3.5 w-3.5" />
            {project.completed_task_count}/{project.task_count}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {project.member_count}
          </span>
        </div>
        {project.deadline && (
          <span className={cn("flex items-center gap-1 font-medium", overdue && "text-red-500")}>
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(project.deadline)}
          </span>
        )}
      </div>
    </motion.div>
  );
}
