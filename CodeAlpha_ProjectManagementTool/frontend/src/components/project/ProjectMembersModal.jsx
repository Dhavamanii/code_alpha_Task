import { UserMinus, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import { Select } from "../ui/Input";
import Modal from "../ui/Modal";

export default function ProjectMembersModal({ open, onClose, project, members, allUsers, onAdd, onRemove, canManage }) {
  const [selectedUserId, setSelectedUserId] = useState("");

  const availableUsers = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.user_id));
    return allUsers.filter((u) => !memberIds.has(u.id));
  }, [allUsers, members]);

  function handleAdd() {
    if (!selectedUserId) return;
    onAdd(selectedUserId);
    setSelectedUserId("");
  }

  return (
    <Modal open={open} onClose={onClose} title={`Members · ${project?.name || ""}`} size="md">
      {canManage && (
        <div className="mb-5 flex items-end gap-2">
          <div className="flex-1">
            <Select label="Add a member" value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)}>
              <option value="">Select a teammate...</option>
              {availableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </Select>
          </div>
          <Button icon={UserPlus} onClick={handleAdd} disabled={!selectedUserId}>
            Add
          </Button>
        </div>
      )}

      <div className="space-y-1">
        {members.map((m) => (
          <div key={m.id} className="flex items-center justify-between rounded-xl px-2 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/60">
            <div className="flex items-center gap-3">
              <Avatar name={m.user?.name} color={m.user?.avatar_color} size="sm" />
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{m.user?.name}</p>
                <p className="text-xs text-slate-400">{m.user?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-500 dark:bg-slate-800 dark:text-slate-400">{m.role}</span>
              {canManage && m.role !== "owner" && (
                <button onClick={() => onRemove(m.user_id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10">
                  <UserMinus className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
