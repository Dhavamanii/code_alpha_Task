import { motion } from "framer-motion";
import { Lock, Mail, Sparkles, User, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuthStore } from "../store/authStore";

export default function Register() {
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});

  function validate() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Name must be at least 2 characters";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Enter a valid email address";
    if (form.password.length < 6) errs.password = "Password must be at least 6 characters";
    if (form.password !== form.confirm) errs.confirm = "Passwords do not match";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    const result = await register({ name: form.name.trim(), email: form.email, password: form.password });
    if (result.success) {
      toast.success("Account created! Welcome to ProjectFlow.");
      navigate("/dashboard", { replace: true });
    } else {
      toast.error(result.error);
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
      <div className="mb-8 flex items-center gap-2 lg:hidden">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 text-white">
          <Sparkles className="h-5 w-5" />
        </div>
        <span className="text-lg font-bold text-slate-900 dark:text-white">ProjectFlow</span>
      </div>

      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Create your account</h2>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Start organizing your team's work in minutes.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Input label="Full name" icon={User} placeholder="Jane Cooper" value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Email" type="email" icon={Mail} placeholder="you@company.com" value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Password" type="password" icon={Lock} placeholder="At least 6 characters" value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Input label="Confirm password" type="password" icon={Lock} placeholder="Repeat your password" value={form.confirm} error={errors.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
        <Button type="submit" className="w-full" size="lg" icon={UserPlus} loading={isLoading}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-primary-600 hover:underline dark:text-primary-400">
          Sign in
        </Link>
      </p>
    </motion.div>
  );
}
