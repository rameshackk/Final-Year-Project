import { useEffect } from 'react';
import { useNotificationStore, AppNotification } from '../../stores/notificationStore.js';
import { Sparkles, CreditCard, CalendarCheck, HelpCircle, ShieldAlert, X } from 'lucide-react';

export function NotificationToastContainer() {
  const { activeToasts, removeToast } = useNotificationStore();

  if (activeToasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {activeToasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onClose }: { toast: AppNotification; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 6000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const getIcon = () => {
    switch (toast.type) {
      case 'CREDIT':
        return <CreditCard className="w-4 h-4 text-amber-500 shrink-0" />;
      case 'SESSION':
        return <CalendarCheck className="w-4 h-4 text-teal-600 shrink-0" />;
      case 'DOUBT':
        return <HelpCircle className="w-4 h-4 text-blue-500 shrink-0" />;
      case 'ADMIN':
        return <ShieldAlert className="w-4 h-4 text-crimson shrink-0" />;
      default:
        return <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />;
    }
  };

  return (
    <div className="pointer-events-auto bg-paper border border-border shadow-lg rounded-xl p-3.5 flex items-start gap-3 animate-in slide-in-from-bottom-3 duration-200">
      <div className="p-2 rounded-lg bg-surface-muted shrink-0 mt-0.5">{getIcon()}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold text-ink truncate">{toast.title}</div>
        <div className="text-[11px] text-slate mt-0.5 line-clamp-2 leading-relaxed">
          {toast.message}
        </div>
      </div>
      <button
        onClick={onClose}
        className="p-1 text-slate hover:text-ink rounded transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
