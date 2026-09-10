export const TASK_STATUSES = [
  { value: "todo", label: "To Do", color: "#64748b" },
  { value: "in_progress", label: "In Progress", color: "#6366f1" },
  { value: "review", label: "Review", color: "#f59e0b" },
  { value: "done", label: "Done", color: "#10b981" },
];

export const PRIORITIES = [
  { value: "low", label: "Low", color: "#10b981", bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-400", dot: "bg-emerald-500" },
  { value: "medium", label: "Medium", color: "#3b82f6", bg: "bg-blue-50 dark:bg-blue-500/10", text: "text-blue-700 dark:text-blue-400", dot: "bg-blue-500" },
  { value: "high", label: "High", color: "#f59e0b", bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500" },
  { value: "urgent", label: "Urgent", color: "#ef4444", bg: "bg-red-50 dark:bg-red-500/10", text: "text-red-700 dark:text-red-400", dot: "bg-red-500" },
];

export const PROJECT_STATUSES = [
  { value: "planning", label: "Planning", bg: "bg-slate-100 dark:bg-slate-500/10", text: "text-slate-700 dark:text-slate-300" },
  { value: "active", label: "Active", bg: "bg-primary-50 dark:bg-primary-500/10", text: "text-primary-700 dark:text-primary-400" },
  { value: "on_hold", label: "On Hold", bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-700 dark:text-amber-400" },
  { value: "completed", label: "Completed", bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-400" },
  { value: "archived", label: "Archived", bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-500 dark:text-slate-400" },
];

export const USER_ROLES = [
  { value: "ADMIN", label: "Admin" },
  { value: "PROJECT_OWNER", label: "Project Owner" },
  { value: "PROJECT_MEMBER", label: "Project Member" },
];

export function getPriorityMeta(value) {
  return PRIORITIES.find((p) => p.value === value) || PRIORITIES[1];
}

export function getStatusMeta(value) {
  return TASK_STATUSES.find((s) => s.value === value) || TASK_STATUSES[0];
}

export function getProjectStatusMeta(value) {
  return PROJECT_STATUSES.find((s) => s.value === value) || PROJECT_STATUSES[0];
}
