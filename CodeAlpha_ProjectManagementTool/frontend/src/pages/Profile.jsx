import { Save, User } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import { Input, Textarea } from "../components/ui/Input";
import { userApi } from "../services";
import { useAuthStore } from "../store/authStore";

export default function Profile() {
  const { user, updateUser } = useAuthStore();
  const [form, setForm] = useState({ name: user?.name || "", title: user?.title || "", bio: user?.bio || "" });
  const [saving, setSaving] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await userApi.updateMe(form);
      updateUser(updated);
      toast.success("Profile updated");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage how your teammates see you.</p>
      </div>

      <div className="card p-6">
        <div className="mb-6 flex items-center gap-4">
          <Avatar name={user?.name} color={user?.avatar_color} size="lg" />
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{user?.name}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
            <span className="mt-1 inline-block rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700 dark:bg-primary-500/10 dark:text-primary-400">
              {user?.role?.replace("_", " ")}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} icon={User} />
          <Input label="Job title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Product Designer" />
          <Textarea label="Bio" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="A short bio about yourself..." />
          <Button type="submit" icon={Save} loading={saving}>
            Save changes
          </Button>
        </form>
      </div>
    </div>
  );
}
