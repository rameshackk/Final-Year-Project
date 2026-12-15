import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Menu, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/useAuth.js';
import { NotificationBell } from '../notifications/NotificationBell.js';
import { CountUp } from '../common/CountUp.js';
import type { PageMeta } from './pageMeta.js';

interface TopBarProps {
  meta?: PageMeta;
  onMenu?: () => void;
  onSearch?: () => void;
  /** Scroll container, so the bar can gain a shadow once content slides under it. */
  scrollRef?: RefObject<HTMLElement>;
}

/** Sticky app bar: navigation context on the left, search and account on the right. */
export function TopBar({ meta, onMenu, onSearch, scrollRef }: TopBarProps) {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const el = scrollRef?.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 4);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [scrollRef]);

  return (
    <header
      className={`sticky top-0 z-30 shrink-0 border-b bg-white/85 backdrop-blur-md transition-[border-color,box-shadow] duration-200 ${
        scrolled ? 'border-slate-border shadow-[0_6px_20px_-14px_rgba(21,23,40,.35)]' : 'border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button onClick={onMenu} className="-ml-1 rounded-lg p-2 text-slate hover:bg-paper lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>

        <nav className="hidden min-w-0 items-center gap-1.5 text-[13.5px] sm:flex" aria-label="Breadcrumb">
          <Link to="/dashboard" className="text-slate-light transition-colors hover:text-ink">
            Home
          </Link>
          {meta && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-light" />
              <span className="truncate font-semibold text-ink">{meta.title}</span>
            </>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={onSearch}
            className="hidden h-9 items-center gap-2 rounded-lg border border-slate-border bg-paper px-3 text-[13px] text-slate-light transition-colors hover:border-accent-300 hover:bg-white hover:text-ink md:inline-flex"
          >
            <Search className="h-4 w-4" />
            <span className="w-40 text-left">Search</span>
            <kbd className="rounded border border-slate-border bg-white px-1.5 text-[11px] font-medium text-slate">Ctrl K</kbd>
          </button>
          <button onClick={onSearch} className="rounded-lg p-2 text-slate hover:bg-paper md:hidden" aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
          {user && user.verificationTier >= 2 && (
            <span
              title={`Verified teacher, tier ${user.verificationTier}`}
              className="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-accent-700 lg:inline-flex"
            >
              <ShieldCheck className="h-4 w-4" />
              Tier {user.verificationTier}
            </span>
          )}
          {user && (
            <Link
              to="/wallet"
              title="Open your credit wallet"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-accent-200 bg-accent-50 pl-1.5 pr-3 transition-colors hover:border-accent-300 hover:bg-accent-100"
            >
              <span className="grid h-6 w-6 place-items-center rounded-md bg-accent-600 text-[11px] font-extrabold text-white">c</span>
              <CountUp value={user.creditBalance} className="tabular-nums text-[14px] font-bold text-accent-900" />
              <span className="hidden text-[12.5px] text-accent-800/70 sm:inline">credits</span>
            </Link>
          )}
          <NotificationBell />
        </div>
      </div>
    </header>
  );
}

interface PageHeaderProps {
  meta?: PageMeta;
  title?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

/** Title block at the top of each page's content. */
export function PageHeader({ meta, title, subtitle, actions }: PageHeaderProps) {
  const heading = meta?.title ?? title ?? 'SkillSwap';
  const sub = subtitle ?? meta?.subtitle;
  return (
    <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <motion.h1
          key={heading}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]"
        >
          {heading}
        </motion.h1>
        {sub && <p className="mt-1.5 max-w-[68ch] text-[15px] leading-relaxed text-slate">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
