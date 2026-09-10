import { Sparkles } from "lucide-react";
import { Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-accent-700 p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-accent-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold">ProjectFlow</span>
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-bold leading-tight">Plan, track, and ship work together.</h1>
          <p className="mt-4 text-primary-100">
            Boards, tasks, real-time collaboration and analytics — everything your team needs to move fast, in one
            beautifully designed workspace.
          </p>
          <div className="mt-8 flex items-center gap-6 text-sm text-primary-100">
            <div>
              <p className="text-2xl font-bold text-white">10k+</p>
              <p>Tasks shipped</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">500+</p>
              <p>Teams onboard</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">99.9%</p>
              <p>Uptime</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-primary-200">© {new Date().getFullYear()} ProjectFlow. All rights reserved.</p>
      </div>

      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <Outlet />
      </div>
    </div>
  );
}
