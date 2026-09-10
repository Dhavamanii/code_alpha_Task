import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

export default function StatCard({ icon: Icon, label, value, trend, colorClass = "bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400" }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card flex items-center gap-4 p-5">
      <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", colorClass)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
        <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      </div>
      {trend !== undefined && (
        <span className={cn("ml-auto shrink-0 text-xs font-semibold", trend >= 0 ? "text-emerald-500" : "text-red-500")}>
          {trend >= 0 ? "+" : ""}
          {trend}%
        </span>
      )}
    </motion.div>
  );
}
