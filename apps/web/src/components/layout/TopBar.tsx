import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, LogOut, Menu, Search, Settings, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Role } from '@skillswap/shared-types';
import { useAuth } from '../../features/auth/useAuth.js';
import { NotificationBell } from '../notifications/NotificationBell.js';
import { BrandMark } from './BrandMark.js';
import type { PageMeta } from './pageMeta.js';

interface TopBarProps {
  onMenu?: () => void;
  onSearch?: () => void;
}

function initials(name?: string) {
  return (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Brand bar across the top: logo, quick actions and the account menu. */
export function TopBar({ onMenu, onSearch }: TopBarProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const role = user?.role === Role.ADMIN ? 'Admin' : (user?.verificationTier ?? 0) >= 2 ? 'Teacher' : 'Learner';

  return (
    <header className="brand-bar relative z-30 shrink-0">
      <div className="flex h-[84px] items-center gap-3 px-4 sm:px-7">
        <button onClick={onMenu} className="grid h-10 w-10 place-items-center rounded-xl text-white hover:bg-white/10 lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>

        <Link to="/dashboard" className="flex min-w-0 items-center gap-3.5">
          <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,.25)]">
            <BrandMark className="h-9 w-9" />
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block font-display text-[30px] font-semibold leading-none tracking-[-0.01em] text-white">SkillSwap</span>
            <span className="mt-1.5 block text-[11px] font-semibold uppercase tracking-[0.32em] text-white/85">Peer learning network</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2.5 sm:gap-3">
          <button
            onClick={onSearch}
            className="grid h-11 w-11 place-items-center rounded-2xl bg-[#14594B] text-white shadow-[0_6px_14px_-6px_rgba(0,0,0,.45)] transition-transform hover:-translate-y-0.5"
            aria-label="Search (Ctrl K)"
            title="Search (Ctrl K)"
          >
            <Search className="h-5 w-5" />
          </button>
          <NotificationBell tone="header" />

          {user && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setOpen((v) => !v)}
                className="flex h-[58px] items-center gap-3 rounded-2xl bg-white py-2 pl-2 pr-3 shadow-[0_8px_24px_-12px_rgba(0,0,0,.35)] transition-shadow hover:shadow-[0_10px_28px_-12px_rgba(0,0,0,.45)] sm:pr-4"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-100 text-[14px] font-bold text-accent-700">
                  {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials(user.name)}
                </span>
                <span className="hidden min-w-0 text-left md:block">
                  <span className="block max-w-[160px] truncate text-[15px] font-semibold leading-tight text-ink">{user.name}</span>
                  <span className="block text-[12.5px] text-slate">
                    {role} · {user.creditBalance} credits
                  </span>
                </span>
                <motion.span animate={{ rotate: open ? 180 : 0 }} className="text-slate">
                  <ChevronDown className="h-4 w-4" />
                </motion.span>
              </button>

              <AnimatePresence>
                {open && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-[66px] w-56 origin-top-right overflow-hidden rounded-2xl border border-slate-border bg-white p-1.5 shadow-overlay"
                  >
                    <MenuLink to="/settings" icon={Settings} label="Profile settings" onClick={() => setOpen(false)} />
                    <MenuLink to="/wallet" icon={Wallet} label="Credit wallet" onClick={() => setOpen(false)} />
                    <button
                      onClick={() => logout()}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium text-[#C2283A] hover:bg-[#FDECEE]"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuLink({ to, icon: Icon, label, onClick }: { to: string; icon: typeof Settings; label: string; onClick: () => void }) {
  return (
    <Link to={to} onClick={onClick} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-paper">
      <Icon className="h-4 w-4 text-slate" /> {label}
    </Link>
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
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <motion.h1
          key={heading}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[44px]"
        >
          {heading}
        </motion.h1>
        {sub && <p className="mt-2 max-w-[68ch] text-[16px] leading-relaxed text-slate">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
