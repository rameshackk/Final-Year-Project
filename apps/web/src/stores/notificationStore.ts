import { create } from 'zustand';

export interface AppNotification {
  id: string;
  type: 'CREDIT' | 'SESSION' | 'DOUBT' | 'ADMIN' | 'REVIEW' | 'CHAT';
  link?: string | null;
  /** true when the notification is persisted on the server */
  server?: boolean;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  meta?: Record<string, any>;
}

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  activeToasts: AppNotification[];
  addNotification: (notification: Omit<AppNotification, 'id' | 'read' | 'timestamp'>) => void;
  /** Merge notifications loaded from / pushed by the server, de-duplicated by id. */
  upsertServerNotifications: (items: AppNotification[], toast?: boolean) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeToast: (id: string) => void;
  clearAll: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,
  activeToasts: [],

  addNotification: (item) => {
    const newNotification: AppNotification = {
      ...item,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      read: false,
    };

    set((state) => ({
      notifications: [newNotification, ...state.notifications].slice(0, 50),
      unreadCount: state.unreadCount + 1,
      activeToasts: [newNotification, ...state.activeToasts].slice(0, 4),
    }));
  },

  upsertServerNotifications: (items, toast = false) => {
    set((state) => {
      const known = new Set(state.notifications.map((n) => n.id));
      const fresh = items.filter((n) => !known.has(n.id));
      const notifications = [...fresh, ...state.notifications]
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        .slice(0, 50);
      return {
        notifications,
        unreadCount: notifications.filter((n) => !n.read).length,
        activeToasts: toast ? [...fresh, ...state.activeToasts].slice(0, 4) : state.activeToasts,
      };
    });
  },

  markAsRead: (id: string) => {
    set((state) => {
      const updated = state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      const unreadCount = updated.filter((n) => !n.read).length;
      return { notifications: updated, unreadCount };
    });
  },

  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    }));
  },

  removeToast: (id: string) => {
    set((state) => ({
      activeToasts: state.activeToasts.filter((t) => t.id !== id),
    }));
  },

  clearAll: () => {
    set({ notifications: [], unreadCount: 0, activeToasts: [] });
  },
}));
