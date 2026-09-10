import { create } from "zustand";
import { notificationApi } from "../services";

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isConnected: false,

  setConnected: (isConnected) => set({ isConnected }),

  fetchNotifications: async () => {
    const data = await notificationApi.list();
    set({ notifications: data, unreadCount: data.filter((n) => !n.is_read).length });
  },

  fetchUnreadCount: async () => {
    const { count } = await notificationApi.unreadCount();
    set({ unreadCount: count });
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },

  markRead: async (id) => {
    await notificationApi.markRead(id);
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
  },

  markAllRead: async () => {
    await notificationApi.markAllRead();
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));
  },

  removeNotification: async (id) => {
    await notificationApi.remove(id);
    set((state) => {
      const target = state.notifications.find((n) => n.id === id);
      return {
        notifications: state.notifications.filter((n) => n.id !== id),
        unreadCount: target && !target.is_read ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
      };
    });
  },
}));
