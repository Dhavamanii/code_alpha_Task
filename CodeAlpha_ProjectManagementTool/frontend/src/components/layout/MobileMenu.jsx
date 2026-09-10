import { AnimatePresence, motion } from "framer-motion";
import { Bell, LogOut, Settings, Shield, Sparkles, User, Users, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import Avatar from "../ui/Avatar";
import { cn } from "../../utils/cn";

export default function MobileMenu({ open, onClose }) {
  const { user, logout } = useAuthStore();

  const items = [
    { to: "/team", label: "Team", icon: Users },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/profile", label: "Profile", icon: User },
    { to: "/settings", label: "Settings", icon: Settings },
    ...(user?.role === "ADMIN" ? [{ to: "/admin", label: "Admin Dashboard", icon: Shield }] : []),
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden" onClick={onClose} />
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "tween", duration: 0.22 }}
            className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-white dark:bg-slate-900 lg:hidden"
          >
            <div className="flex h-16 shrink-0 items-center justify-between px-5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="text-base font-bold text-slate-900 dark:text-white">ProjectFlow</span>
              </div>
              <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 border-y border-slate-100 px-5 py-4 dark:border-slate-800">
              <Avatar name={user?.name} color={user?.avatar_color} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user?.name}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
              </div>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                      isActive ? "bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-400" : "text-slate-600 dark:text-slate-300"
                    )
                  }
                >
                  <item.icon className="h-[18px] w-[18px]" />
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-slate-100 p-3 dark:border-slate-800">
              <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
                <LogOut className="h-[18px] w-[18px]" />
                Sign out
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
