import { cn } from "../../utils/cn";

const config = {
  connected: { label: "Live", dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400", pulse: true },
  connecting: { label: "Connecting", dot: "bg-amber-500", text: "text-amber-600 dark:text-amber-400", pulse: true },
  disconnected: { label: "Offline", dot: "bg-slate-400", text: "text-slate-500 dark:text-slate-400", pulse: false },
};

export default function LiveIndicator({ status }) {
  const c = config[status] || config.disconnected;
  return (
    <div className={cn("flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium dark:bg-slate-800", c.text)}>
      <span className="relative flex h-1.5 w-1.5">
        {c.pulse && <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-75", c.dot)} />}
        <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", c.dot)} />
      </span>
      {c.label}
    </div>
  );
}
