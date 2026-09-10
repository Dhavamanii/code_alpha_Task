import { LogOut, Menu, Moon, Search, Settings, Sun, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWebSocketConnection } from "../../hooks/useWebSocket";
import { useAuthStore } from "../../store/authStore";
import { useThemeStore } from "../../store/themeStore";
import Avatar from "../ui/Avatar";
import Dropdown, { DropdownItem } from "../ui/Dropdown";
import NotificationBell from "../notification/NotificationBell";
import LiveIndicator from "./LiveIndicator";
import MobileMenu from "./MobileMenu";

export default function Topbar({ onSearch }) {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const status = useWebSocketConnection();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
        <button onClick={() => setMenuOpen(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden">
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative hidden flex-1 max-w-md sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            onChange={(e) => onSearch?.(e.target.value)}
            placeholder="Search projects, tasks..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-primary-500 focus:bg-white btn-focus dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:focus:bg-slate-800"
          />
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className="hidden sm:block">
            <LiveIndicator status={status} />
          </div>

          <button onClick={toggleTheme} className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <NotificationBell />

          <div className="hidden sm:block">
            <Dropdown
              trigger={
                <button className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Avatar name={user?.name} color={user?.avatar_color} size="sm" />
                </button>
              }
            >
              <div className="border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user?.name}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
              </div>
              <DropdownItem icon={User} onClick={() => navigate("/profile")}>
                Profile
              </DropdownItem>
              <DropdownItem icon={Settings} onClick={() => navigate("/settings")}>
                Settings
              </DropdownItem>
              <DropdownItem icon={LogOut} danger onClick={logout}>
                Sign out
              </DropdownItem>
            </Dropdown>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
