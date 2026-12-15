import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Menu, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth.js';
import { NotificationBell } from '../notifications/NotificationBell.js';
import { CountUp } from '../common/CountUp.js';
import type { PageMeta } from './pageMeta.js';

interface TopBarProps {
  title?: string;
  meta?: PageMeta;
  onMenu?: () => void;
  onSearch?: () => void;
  actions?: ReactNode;
}

/** Credits drawn as a coin: the one currency of the exchange. */
function CreditToken({ value }: { value: number }) {
  return (
    <Link
      to="/wallet"
      title="Open your credit wallet"
      className="group inline-flex items-center gap-2 rounded-full border border-amber-300/70 bg-white py-1 pl-1 pr-3.5 shadow-2xs transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-px hover:border-amber-400 hover:shadow-sm"
    >
      <span className="coin-spin grid h-7 w-7 place-items-center rounded-full bg-[#FACC15] font-display text-[13px] font-extrabold text-[#12142A] ring-2 ring-amber-200">
        c
      </span>
      <CountUp value={value} className="tabular-nums text-[15px] font-bold text-ink" />
      <span className="hidden text-[13px] text-slate sm:inline">credits</span>
    </Link>
  );
}

export function TopBar({ title, meta, onMenu, onSearch, actions }: TopBarProps) {
  const { user } = useAuth();
  const heading = meta?.title ?? title ?? 'SkillSwap';
  const Icon = meta?.icon;

  return (
    <header className="page-band relative shrink-0 overflow-hidden border-b border-accent-200/70">
      <div className="band-orb" aria-hidden="true" />
      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pb-6 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <div className="flex items-center justify-between gap-3">
          <button onClick={onMenu} className="-ml-1 rounded-lg p-2 text-accent-900 hover:bg-accent-100 lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <button
            onClick={onSearch}
            className="hidden items-center gap-2 rounded-full border border-accent-200 bg-white/70 px-3.5 py-1.5 text-[13px] text-accent-900/70 backdrop-blur transition-colors hover:border-accent-300 hover:bg-white md:inline-flex"
          >
            <Search className="h-4 w-4" />
            Search pages and skills
            <kbd className="ml-3 rounded-md border border-accent-200 px-1.5 text-[11px] font-medium">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2.5">
            <button onClick={onSearch} className="rounded-full p-2 text-accent-900 hover:bg-accent-100 md:hidden" aria-label="Search">
              <Search className="h-5 w-5" />
            </button>
            {user && user.verificationTier >= 2 && (
              <span className="hidden items-center gap-1.5 rounded-full border border-accent-200 bg-white/80 px-3 py-1.5 text-[13px] font-medium text-accent-800 lg:inline-flex">
                <ShieldCheck className="h-4 w-4" />
                Verified · Tier {user.verificationTier}
              </span>
            )}
            {user && <CreditToken value={user.creditBalance} />}
            <NotificationBell />
          </div>
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex min-w-0 items-end gap-4">
            {Icon && (
              <motion.span
                key={meta?.key}
                initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                className="hidden h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-600 text-white shadow-lift sm:grid"
              >
                <Icon className="h-7 w-7" strokeWidth={2} />
              </motion.span>
            )}
            <div className="min-w-0">
              <motion.h1
                key={heading}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-[30px] font-bold leading-[1.05] text-accent-950 sm:text-[38px]"
              >
                {heading}
              </motion.h1>
              {meta?.subtitle && <p className="mt-1.5 max-w-[62ch] text-[15px] leading-snug text-accent-900/75">{meta.subtitle}</p>}
            </div>
          </div>
          {actions && <div className="band-actions flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
