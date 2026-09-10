import { forwardRef } from "react";
import { cn } from "../../utils/cn";

export const Input = forwardRef(function Input({ className, label, error, icon: Icon, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>}
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
        <input
          ref={ref}
          className={cn(
            "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-primary-500 btn-focus dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100",
            Icon && "pl-9",
            error && "border-red-400 focus:border-red-500",
            className
          )}
          {...props}
        />
      </div>
      {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
    </label>
  );
});

export const Textarea = forwardRef(function Textarea({ className, label, error, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>}
      <textarea
        ref={ref}
        className={cn(
          "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-primary-500 btn-focus dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100",
          error && "border-red-400 focus:border-red-500",
          className
        )}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
    </label>
  );
});

export const Select = forwardRef(function Select({ className, label, error, children, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>}
      <select
        ref={ref}
        className={cn(
          "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 transition-colors focus:border-primary-500 btn-focus dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100",
          error && "border-red-400",
          className
        )}
        {...props}
      >
        {children}
      </select>
    </label>
  );
});
