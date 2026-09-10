import { motion } from "framer-motion";
import { Lock, LogIn, Mail, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuthStore } from "../store/authStore";

export default function Login() {
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});

  function validate() {
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Enter a valid email address";
    if (!form.password) errs.password = "Password is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    const result = await login(form);
    if (result.success) {
      toast.success("Welcome back!");
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } else {
      toast.error(result.error);
    }
  }

  function fillDemo(role) {
    const map = {
      admin: "admin@projectflow.com",
      owner: "owner@projectflow.com",
      member: "sam@projectflow.com",
    };
    setForm({ email: map[role], password: "Demo@1234" });
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
      <div className="mb-8 flex items-center gap-2 lg:hidden">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 text-white">
          <Sparkles className="h-5 w-5" />
        </div>
        <span className="text-lg font-bold text-slate-900 dark:text-white">ProjectFlow</span>
      </div>

      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h2>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Sign in to continue to your workspace.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Input
          label="Email"
          type="email"
          icon={Mail}
          placeholder="you@company.com"
          value={form.email}
          error={errors.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Password"
          type="password"
          icon={Lock}
          placeholder="••••••••"
          value={form.password}
          error={errors.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <Button type="submit" className="w-full" size="lg" icon={LogIn} loading={isLoading}>
          Sign in
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-3 dark:border-slate-700">
        <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">Quick demo login</p>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => fillDemo("admin")} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
            Admin
          </button>
          <button onClick={() => fillDemo("owner")} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
            Project Owner
          </button>
          <button onClick={() => fillDemo("member")} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700">
            Member
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        Don't have an account?{" "}
        <Link to="/register" className="font-medium text-primary-600 hover:underline dark:text-primary-400">
          Create one
        </Link>
      </p>
    </motion.div>
  );
}
