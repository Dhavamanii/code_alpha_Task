import { useEffect, useState } from "react";
import Button from "../ui/Button";
import { Input, Select, Textarea } from "../ui/Input";
import Modal from "../ui/Modal";
import { PRIORITIES, PROJECT_STATUSES } from "../../utils/constants";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#3b82f6"];

const EMPTY = { name: "", description: "", status: "planning", priority: "medium", start_date: "", deadline: "", color: COLORS[0] };

export default function ProjectFormModal({ open, onClose, onSubmit, initialProject = null, loading }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      if (initialProject) {
        setForm({
          name: initialProject.name || "",
          description: initialProject.description || "",
          status: initialProject.status || "planning",
          priority: initialProject.priority || "medium",
          start_date: initialProject.start_date || "",
          deadline: initialProject.deadline || "",
          color: initialProject.color || COLORS[0],
        });
      } else {
        setForm(EMPTY);
      }
      setErrors({});
    }
  }, [open, initialProject]);

  function validate() {
    const errs = {};
    if (!form.name.trim()) errs.name = "Project name is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      name: form.name.trim(),
      description: form.description,
      status: form.status,
      priority: form.priority,
      start_date: form.start_date || null,
      deadline: form.deadline || null,
      color: form.color,
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialProject ? "Edit Project" : "Create New Project"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {initialProject ? "Save changes" : "Create project"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Project name" value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Website Redesign" autoFocus />
        <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What is this project about?" />

        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Color</span>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setForm({ ...form, color: c })}
                className={`h-7 w-7 rounded-full ring-offset-2 transition-all dark:ring-offset-slate-900 ${form.color === c ? "ring-2 ring-slate-900 dark:ring-white" : ""}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {PROJECT_STATUSES.filter((s) => s.value !== "archived").map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Start date" type="date" value={form.start_date || ""} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          <Input label="Deadline" type="date" value={form.deadline || ""} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
        </div>
      </form>
    </Modal>
  );
}
