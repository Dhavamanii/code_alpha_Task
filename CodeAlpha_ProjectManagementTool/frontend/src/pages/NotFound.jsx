import { Home } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
      <p className="text-7xl font-bold text-primary-600">404</p>
      <h1 className="mt-3 text-xl font-semibold text-slate-900 dark:text-white">Page not found</h1>
      <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">The page you're looking for doesn't exist or has been moved.</p>
      <Link to="/dashboard" className="mt-6">
        <Button icon={Home}>Back to Dashboard</Button>
      </Link>
    </div>
  );
}
