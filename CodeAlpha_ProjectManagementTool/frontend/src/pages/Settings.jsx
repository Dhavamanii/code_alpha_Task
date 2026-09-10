import { KeyRound, Laptop, Moon, Save, Sun } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { userApi } from "../services";
import { useThemeStore } from "../store/themeStore";
import { cn } from "../utils/cn";

export default function Settings() {
  const { theme, setTheme } = useThemeStore();
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [saving, setSaving] = useState(false);

  async function handlePasswordChange(e) {
    e.preventDefault();
    if (form.new_password.length < 6) return toast.error("New password must be at least 6 characters");
    if (form.new_password !== form.confirm) return toast.error("Passwords do not match");
    setSaving(true);
    try {
      await userApi.changePassword({ current_password: form.current_password, new_password: form.new_password });
      toast.success("Password updated");
      setForm({ current_password: "", new_password: "", confirm: "" });
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to update password");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage your appearance and security preferences.</p>
      </div>

      <div className="card p-6">
        <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Appearance</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setTheme("light")}
            className={cn("flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors", theme === "light" ? "border-primary-500 bg-primary-50 dark:bg-primary-500/10" : "border-slate-200 dark:border-slate-700")}
          >
            <Sun className="h-5 w-5 text-amber-500" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Light</span>
          </button>
          <button
            onClick={() => setTheme("dark")}
            className={cn("flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-colors", theme === "dark" ? "border-primary-500 bg-primary-50 dark:bg-primary-500/10" : "border-slate-200 dark:border-slate-700")}
          >
            <Moon className="h-5 w-5 text-primary-500" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Dark</span>
          </button>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <KeyRound className="h-4 w-4" /> Change Password
        </h2>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <Input label="Current password" type="password" value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} />
          <Input label="New password" type="password" value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
          <Input label="Confirm new password" type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          <Button type="submit" icon={Save} loading={saving}>
            Update password
          </Button>
        </form>
      </div>
    </div>
  );
}
