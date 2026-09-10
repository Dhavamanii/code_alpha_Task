import { cn } from "../../utils/cn";

export default function Tabs({ tabs, active, onChange, className }) {
  return (
    <div className={cn("flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl bg-slate-100 p-1 dark:bg-slate-800/60", className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
            active === tab.value
              ? "bg-white text-primary-700 shadow-sm dark:bg-slate-900 dark:text-primary-400"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-semibold", active === tab.value ? "bg-primary-100 text-primary-700 dark:bg-primary-500/20" : "bg-slate-200 text-slate-500 dark:bg-slate-700")}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
