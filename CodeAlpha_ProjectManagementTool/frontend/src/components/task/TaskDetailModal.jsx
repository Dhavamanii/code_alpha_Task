import { Calendar, Loader2, Tag, Trash2, User } from "lucide-react";
import { useState } from "react";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import ConfirmDialog from "../ui/ConfirmDialog";
import { Select, Textarea } from "../ui/Input";
import Modal from "../ui/Modal";
import { PRIORITIES, TASK_STATUSES } from "../../utils/constants";
import { formatDate } from "../../utils/date";
import CommentSection from "./CommentSection";
import SubtaskList from "./SubtaskList";

export default function TaskDetailModal({
  open,
  onClose,
  task,
  members = [],
  comments = [],
  loadingComments,
  onUpdate,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
  onRemoveSubtask,
  onAddComment,
  onUpdateComment,
  onRemoveComment,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [description, setDescription] = useState(task?.description || "");
  const [editingDescription, setEditingDescription] = useState(false);

  if (!task) return null;

  return (
    <>
      <Modal open={open} onClose={onClose} size="xl" title={null}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="mb-4 flex items-start justify-between gap-3">
              <input
                defaultValue={task.title}
                onBlur={(e) => e.target.value.trim() && e.target.value !== task.title && onUpdate({ title: e.target.value.trim() })}
                className="w-full border-none bg-transparent text-lg font-bold text-slate-900 focus:outline-none dark:text-white"
              />
              <button onClick={() => setConfirmDelete(true)} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-5">
              <h4 className="mb-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200">Description</h4>
              {editingDescription ? (
                <Textarea
                  autoFocus
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  onBlur={() => {
                    setEditingDescription(false);
                    if (description !== task.description) onUpdate({ description });
                  }}
                />
              ) : (
                <p onClick={() => setEditingDescription(true)} className="cursor-text whitespace-pre-wrap rounded-lg p-2 -m-2 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60">
                  {task.description || "Click to add a description..."}
                </p>
              )}
            </div>

            <div className="mb-5 border-t border-slate-100 pt-5 dark:border-slate-800">
              <SubtaskList subtasks={task.subtasks || []} onAdd={onAddSubtask} onToggle={onToggleSubtask} onRemove={onRemoveSubtask} />
            </div>

            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              {loadingComments ? (
                <div className="flex justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-primary-500" />
                </div>
              ) : (
                <CommentSection comments={comments} onAdd={onAddComment} onUpdate={onUpdateComment} onRemove={onRemoveComment} />
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/40 lg:col-span-1">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Status</label>
              <Select value={task.status} onChange={(e) => onUpdate({ status: e.target.value })}>
                {TASK_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Priority</label>
              <Select value={task.priority} onChange={(e) => onUpdate({ priority: e.target.value })}>
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <User className="h-3.5 w-3.5" /> Assignee
              </label>
              <Select value={task.assignee_id || ""} onChange={(e) => onUpdate({ assignee_id: e.target.value || null })}>
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user?.id || m.id} value={m.user?.id || m.id}>
                    {m.user?.name || m.name}
                  </option>
                ))}
              </Select>
              {task.assignee && (
                <div className="mt-2 flex items-center gap-2">
                  <Avatar name={task.assignee.name} color={task.assignee.avatar_color} size="xs" />
                  <span className="text-xs text-slate-600 dark:text-slate-300">{task.assignee.name}</span>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <Calendar className="h-3.5 w-3.5" /> Due date
              </label>
              <input
                type="date"
                defaultValue={task.due_date ? task.due_date.slice(0, 10) : ""}
                onChange={(e) => onUpdate({ due_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <Tag className="h-3.5 w-3.5" /> Labels
              </label>
              <input
                defaultValue={(task.labels || []).join(", ")}
                onBlur={(e) => onUpdate({ labels: e.target.value.split(",").map((l) => l.trim()).filter(Boolean) })}
                placeholder="frontend, urgent"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="border-t border-slate-200 pt-3 text-xs text-slate-400 dark:border-slate-700">
              <p>Created {formatDate(task.created_at, "MMM d, yyyy 'at' h:mm a")}</p>
              <p>Updated {formatDate(task.updated_at, "MMM d, yyyy 'at' h:mm a")}</p>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDelete();
        }}
        title="Delete this task?"
        description="This will permanently remove the task, its subtasks, and comments."
      />
    </>
  );
}
