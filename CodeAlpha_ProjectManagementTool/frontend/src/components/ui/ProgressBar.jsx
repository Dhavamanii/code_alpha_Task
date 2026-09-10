import { cn } from "../../utils/cn";

export default function ProgressBar({ value = 0, className, barClassName, showLabel = false }) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="h-1.5 w-full flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={cn("h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500 transition-all duration-500", barClassName)}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{clamped}%</span>}
    </div>
  );
}
