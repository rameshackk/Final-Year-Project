import { useState, useRef, useEffect } from 'react';
import { Bell, CreditCard, CalendarCheck, HelpCircle, ShieldAlert, CheckCheck, Trash2, Star, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi } from '../../features/notifications/notificationsApi.js';
import { fromServer } from '../../lib/useSocket.js';
import { useNotificationStore, AppNotification } from '../../stores/notificationStore.js';
import { useSocket } from '../../lib/useSocket.js';

export function NotificationBell({ tone = 'default' }: { tone?: 'default' | 'header' } = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll, upsertServerNotifications } = useNotificationStore();
  const { isConnected } = useSocket();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Load persisted notification history once (survives refresh / offline periods)
  useEffect(() => {
    let first = true;
    const load = () =>
      notificationsApi
        .list()
        .then((r) => {
          upsertServerNotifications(r.items.map(fromServer), !first);
          first = false;
        })
        .catch(() => undefined);
    load();
    // Live pushes arrive over Socket.IO when available; this poll covers serverless hosting.
    const timer = setInterval(load, isConnected ? 60000 : 15000);
    return () => clearInterval(timer);
  }, [upsertServerNotifications, isConnected]);

  const handleOpen = (item: AppNotification) => {
    markAsRead(item.id);
    if (item.server) void notificationsApi.markRead(item.id).catch(() => undefined);
    if (item.link) {
      setIsOpen(false);
      navigate(item.link);
    }
  };

  const handleReadAll = () => {
    markAllAsRead();
    void notificationsApi.markAllRead().catch(() => undefined);
  };

  const handleClear = () => {
    clearAll();
    void notificationsApi.clear().catch(() => undefined);
  };

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'CREDIT':
        return <CreditCard className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'SESSION':
        return <CalendarCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />;
      case 'DOUBT':
        return <HelpCircle className="w-3.5 h-3.5 text-accent-500 shrink-0" />;
      case 'ADMIN':
        return <ShieldAlert className="w-3.5 h-3.5 text-crimson shrink-0" />;
      case 'REVIEW':
        return <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
      case 'CHAT':
        return <MessageSquare className="w-3.5 h-3.5 text-teal-600 shrink-0" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={
          tone === 'header'
            ? 'relative grid h-11 w-11 place-items-center rounded-2xl bg-[#14594B] text-white shadow-[0_6px_14px_-6px_rgba(0,0,0,.45)] transition-transform hover:-translate-y-0.5'
            : 'relative p-2 rounded-xl text-slate hover:text-ink hover:bg-surface-muted transition-colors border border-transparent hover:border-border'
        }
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell className={tone === 'header' ? 'h-5 w-5' : 'w-4 h-4'} />

        {/* Unread badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#E5484D] px-1 text-[10.5px] font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="dropdown-pop absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-border shadow-overlay rounded-2xl p-0 z-50 overflow-hidden">
          {/* Header */}
          <div className="p-3.5 border-b border-border flex items-center justify-between bg-surface-muted/50">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-ink">Notifications</span>
              <span
                className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                  isConnected
                    ? 'bg-emerald-500/10 text-emerald-600 font-mono'
                    : 'bg-amber-500/10 text-amber-600 font-mono'
                }`}
              >
                {isConnected ? '● Live' : '○ Connecting'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleReadAll}
                  className="text-[11px] text-teal-700 dark:text-teal-400 hover:underline flex items-center gap-1 font-medium"
                >
                  <CheckCheck className="w-3 h-3" />
                  Read all
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={handleClear}
                  className="text-slate hover:text-crimson p-1 rounded transition-colors"
                  title="Clear all"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate space-y-1">
                <Bell className="w-6 h-6 mx-auto text-slate/40 mb-2" />
                <p className="font-medium text-ink">No new notifications</p>
                <p className="text-[11px]">Real-time balance updates and session alerts will appear here.</p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleOpen(item)}
                  className={`p-3 flex items-start gap-3 cursor-pointer transition-colors ${
                    item.read ? 'hover:bg-surface-muted/30 opacity-75' : 'bg-surface-muted/40 hover:bg-surface-muted'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-paper border border-border shrink-0 mt-0.5">
                    {getIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={`text-xs truncate ${item.read ? 'font-medium text-ink' : 'font-bold text-ink'}`}>
                        {item.title}
                      </span>
                      <span className="text-[10px] text-slate font-mono shrink-0">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate mt-0.5 leading-relaxed line-clamp-2">
                      {item.message}
                    </p>
                  </div>
                  {!item.read && (
                    <span className="w-1.5 h-1.5 rounded-full bg-exchange mt-2 shrink-0" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
