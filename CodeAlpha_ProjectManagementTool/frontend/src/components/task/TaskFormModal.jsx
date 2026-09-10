import { useEffect, useState } from "react";
import Button from "../ui/Button";
import { Input, Select, Textarea } from "../ui/Input";
import Modal from "../ui/Modal";
import { PRIORITIES, TASK_STATUSES } from "../../utils/constants";

const EMPTY = { title: "", description: "", status: "todo", priority: "medium", assignee_id: "", due_date: "", labels: "" };

export default function TaskFormModal({ open, onClose, onSubmit, members = [], defaultStatus = "todo", initialTask = null, loading }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      if (initialTask) {
        setForm({
          title: initialTask.title || "",
          description: initialTask.description || "",
          status: initialTask.status || "todo",
          priority: initialTask.priority || "medium",
          assignee_id: initialTask.assignee_id || "",
          due_date: initialTask.due_date ? initialTask.due_date.slice(0, 10) : "",
          labels: (initialTask.labels || []).join(", "),
        });
      } else {
        setForm({ ...EMPTY, status: defaultStatus });
      }
      setErrors({});
    }
  }, [open, initialTask, defaultStatus]);

  function validate() {
    const errs = {};
    if (!form.title.trim()) errs.title = "Title is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      title: form.title.trim(),
      description: form.description,
      status: form.status,
      priority: form.priority,
      assignee_id: form.assignee_id || null,
      due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
      labels: form.labels.split(",").map((l) => l.trim()).filter(Boolean),
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialTask ? "Edit Task" : "Create Task"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {initialTask ? "Save changes" : "Create task"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Title" value={form.title} error={errors.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Design the onboarding flow" autoFocus />
        <Textarea label="Description" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Add more detail..." />

        <div className="grid grid-cols-2 gap-3">
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {TASK_STATUSES.map((s) => (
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
          <Select label="Assignee" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}>
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.user?.id || m.id} value={m.user?.id || m.id}>
                {m.user?.name || m.name}
              </option>
            ))}
          </Select>
          <Input label="Due date" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
        </div>

        <Input label="Labels" value={form.labels} onChange={(e) => setForm({ ...form, labels: e.target.value })} placeholder="frontend, design (comma separated)" />
      </form>
    </Modal>
  );
}
