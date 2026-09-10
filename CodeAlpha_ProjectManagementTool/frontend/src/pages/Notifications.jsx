import { Bell, CheckCheck } from "lucide-react";
import { useEffect } from "react";
import NotificationItem from "../components/notification/NotificationItem";
import EmptyState from "../components/ui/EmptyState";
import Button from "../components/ui/Button";
import { ListRowSkeleton } from "../components/ui/Skeleton";
import { useSocketEvent } from "../hooks/useWebSocket";
import { useNotificationStore } from "../store/notificationStore";
import { useState } from "react";

export default function Notifications() {
  const { notifications, unreadCount, fetchNotifications, markRead, markAllRead, removeNotification, addNotification } = useNotificationStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications().finally(() => setLoading(false));
  }, [fetchNotifications]);

  useSocketEvent("notification_created", (data) => data?.id && addNotification(data), [addNotification]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" icon={CheckCheck} onClick={markAllRead}>
            Mark all read
          </Button>
        )}
      </div>

      <div className="card divide-y divide-slate-100 dark:divide-slate-800">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <ListRowSkeleton key={i} />)
        ) : notifications.length === 0 ? (
          <div className="p-8">
            <EmptyState icon={Bell} title="You're all caught up" description="New notifications about your tasks and projects will appear here." />
          </div>
        ) : (
          notifications.map((n) => <NotificationItem key={n.id} notification={n} onRead={markRead} onDelete={removeNotification} />)
        )}
      </div>
    </div>
  );
}
