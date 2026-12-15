import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNotificationStore, AppNotification } from '../../stores/notificationStore.js';
import { Sparkles, CreditCard, CalendarCheck, HelpCircle, ShieldAlert, X } from 'lucide-react';

const DURATION = 6000;

const TONES: Record<string, { color: string; icon: typeof Sparkles }> = {
  CREDIT: { color: '#F97316', icon: CreditCard },
  SESSION: { color: '#14B8A6', icon: CalendarCheck },
  DOUBT: { color: '#EC4899', icon: HelpCircle },
  ADMIN: { color: '#F43F5E', icon: ShieldAlert },
};

export function NotificationToastContainer() {
  const { activeToasts, removeToast } = useNotificationStore();

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-full max-w-sm flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {activeToasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastItem({ toast, onClose }: { toast: AppNotification; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, DURATION);
    return () => clearTimeout(timer);
  }, [onClose]);

  const tone = TONES[toast.type] ?? { color: '#6366F1', icon: Sparkles };
  const Icon = tone.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 60, scale: 0.92 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 80, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => info.offset.x > 80 && onClose()}
      className="pointer-events-auto relative overflow-hidden rounded-2xl border border-slate-border bg-white p-3.5 shadow-overlay"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white" style={{ backgroundColor: tone.color }}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-ink">{toast.title}</div>
          <div className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-slate">{toast.message}</div>
        </div>
        <button onClick={onClose} className="rounded-lg p-1 text-slate transition-colors hover:bg-paper-subtle hover:text-ink" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
      </div>
      <motion.span
        className="absolute bottom-0 left-0 h-[3px] w-full origin-left"
        style={{ backgroundColor: tone.color }}
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: DURATION / 1000, ease: 'linear' }}
      />
    </motion.div>
  );
}
