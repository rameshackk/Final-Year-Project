import { NavLink, useLocation } from 'react-router-dom';
import { motion, LayoutGroup } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import { ChevronsLeft, LogOut, Search, X } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { cn } from '../../lib/cn.js';
import { Role } from '@skillswap/shared-types';
import { BrandMark } from './BrandMark.js';
import { PAGES, type PageMeta } from './pageMeta.js';

interface NavItem {
  to: string;
  label: string;
  meta: PageMeta;
  badge?: string;
  end?: boolean;
}

const homeItems: NavItem[] = [{ to: '/dashboard', label: 'Dashboard', meta: PAGES['/dashboard'] }];

const learnItems: NavItem[] = [
  { to: '/match', label: 'Find a teacher', meta: PAGES['/match'] },
  { to: '/sessions', label: 'Sessions', meta: PAGES['/sessions'] },
  { to: '/doubts', label: 'Doubt center', meta: PAGES['/doubts'], badge: 'AI' },
];

const teachItems: NavItem[] = [
  { to: '/trust', label: 'Trust & verification', meta: PAGES['/trust'] },
  { to: '/wallet', label: 'Credit wallet', meta: PAGES['/wallet'] },
];

const adminItems: NavItem[] = [
  { to: '/admin', label: 'Admin console', meta: PAGES['/admin'], end: true },
  { to: '/admin/verifications', label: 'Verification queue', meta: PAGES['/admin/verifications'] },
  { to: '/admin/disputes', label: 'Disputes', meta: PAGES['/admin/disputes'] },
];

const MAX_BALANCE = 60;
const spring = { type: 'spring', stiffness: 520, damping: 40 } as const;

function Tip({ show, label, children }: { show: boolean; label: string; children: React.ReactNode }) {
  if (!show) return <>{children}</>;
  return (
    <Tooltip.Root delayDuration={80}>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={12}
          className="tooltip-pop z-[80] rounded-lg bg-ink px-2.5 py-1.5 text-[13px] font-semibold text-white shadow-lift"
        >
          {label}
          <Tooltip.Arrow className="fill-ink" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function RailLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const Icon = item.meta.icon;
  const { pathname } = useLocation();
  const active = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(item.to + '/');
  const exactAdmin = item.to === '/admin' && pathname !== '/admin';
  const isActive = active && !exactAdmin;

  return (
    <Tip show={collapsed} label={item.label}>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={cn(
          'group relative flex h-10 items-center gap-3 rounded-lg text-[14px] font-medium transition-colors duration-150',
          collapsed ? 'justify-center px-0' : 'px-3',
          isActive ? 'text-accent-700' : 'text-slate hover:bg-paper hover:text-ink',
        )}
      >
        {isActive && (
          <motion.span layoutId="rail-active" transition={spring} className="absolute inset-0 rounded-lg bg-accent-50">
            <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-accent-600" />
          </motion.span>
        )}
        <span className="relative grid h-5 w-5 shrink-0 place-items-center transition-transform duration-200 group-hover:scale-110">
          <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.3 : 1.9} />
          {collapsed && item.badge && <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-accent-600 ring-2 ring-white" />}
        </span>
        {!collapsed && (
          <>
            <span className="relative flex-1 truncate">{item.label}</span>
            {item.badge && (
              <span className="relative rounded-md bg-accent-100 px-1.5 py-px text-[10.5px] font-bold text-accent-700">{item.badge}</span>
            )}
          </>
        )}
      </NavLink>
    </Tip>
  );
}

function Group({ label, items, collapsed, onNavigate }: { label: string; items: NavItem[]; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <div className="space-y-1">
      {collapsed ? (
        <div className="mx-auto my-2 h-px w-6 bg-slate-border" />
      ) : (
        <h3 className="px-3 pb-1 pt-1 text-[12px] font-semibold text-slate-light">{label}</h3>
      )}
      {items.map((item) => (
        <RailLink key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

/** Balance drawn against the 60-credit cap, so users see how close they are. */
function CreditRing({ value, size = 40 }: { value: number; size?: number }) {
  const r = size / 2 - 3.5;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / MAX_BALANCE);
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--a-100))" strokeWidth="4" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="rgb(var(--a-600))"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - pct) }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

interface SidebarProps {
  open?: boolean;
  collapsed?: boolean;
  onClose?: () => void;
  onToggleCollapse?: () => void;
  onSearch?: () => void;
}

export function Sidebar({ open = false, collapsed = false, onClose, onToggleCollapse, onSearch }: SidebarProps) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;
  // The drawer on phones is always expanded.
  const c = collapsed && !open;

  return (
    <>
      <div
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <motion.aside
        animate={{ width: c ? 76 : 256 }}
        transition={spring}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex shrink-0 select-none flex-col overflow-hidden border-r border-slate-border bg-white text-ink transition-transform duration-300 ease-out lg:static lg:translate-x-0',
          open ? 'translate-x-0 shadow-overlay' : '-translate-x-full',
        )}
      >
        <div className={cn('flex items-center gap-3 pb-4 pt-6', c ? 'justify-center px-0' : 'px-5')}>
          <BrandMark className="h-9 w-9 shrink-0" />
          {!c && (
            <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="min-w-0 flex-1">
              <div className="font-display text-[19px] font-bold leading-none tracking-tight">SkillSwap</div>
              <div className="mt-1 text-[12px] text-slate-light">Peer learning network</div>
            </motion.div>
          )}
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate hover:bg-paper lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={cn('pb-3', c ? 'px-3' : 'px-3')}>
          <Tip show={c} label="Search (Ctrl K)">
            <button
              onClick={onSearch}
              className={cn(
                'flex h-10 w-full items-center gap-2.5 rounded-lg border border-slate-border bg-paper text-[13.5px] text-slate-light transition-colors hover:border-accent-300 hover:bg-white hover:text-ink',
                c ? 'justify-center px-0' : 'px-3',
              )}
            >
              <Search className="h-4 w-4 shrink-0" />
              {!c && (
                <>
                  <span className="flex-1 text-left">Search…</span>
                  <kbd className="rounded-md border border-slate-border bg-white px-1.5 text-[11px] font-medium text-slate">Ctrl K</kbd>
                </>
              )}
            </button>
          </Tip>
        </div>

        <LayoutGroup id="rail">
          <nav className="flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-3 pb-4 [scrollbar-color:rgba(40,46,90,0.15)_transparent]">
            <div className="space-y-1">
              {homeItems.map((item) => (
                <RailLink key={item.to} item={item} collapsed={c} onNavigate={onClose} />
              ))}
            </div>
            <Group label="Learn" items={learnItems} collapsed={c} onNavigate={onClose} />
            <Group label="Teach" items={teachItems} collapsed={c} onNavigate={onClose} />
            {isAdmin && <Group label="Admin" items={adminItems} collapsed={c} onNavigate={onClose} />}
          </nav>
        </LayoutGroup>

        {user && (
          <div className="space-y-1 border-t border-slate-border p-3">
            <Tip show={c} label={`${user.creditBalance} credits of ${MAX_BALANCE}`}>
              <NavLink
                to="/wallet"
                onClick={onClose}
                className={cn('flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-paper', c && 'justify-center')}
              >
                <span className="relative grid place-items-center">
                  <CreditRing value={user.creditBalance} />
                  <span className="absolute text-[12px] font-bold tabular-nums text-accent-700">{user.creditBalance}</span>
                </span>
                {!c && (
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-semibold">{user.creditBalance} credits</span>
                    <span className="block text-[12px] text-slate-light">Teach an hour to earn one</span>
                  </span>
                )}
              </NavLink>
            </Tip>

            <Tip show={c} label="Profile settings">
              <NavLink
                to="/settings"
                onClick={onClose}
                className={({ isActive }) =>
                  cn('flex items-center gap-3 rounded-lg p-1.5 transition-colors', isActive ? 'bg-accent-50' : 'hover:bg-paper', c && 'justify-center')
                }
              >
                <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-600 text-sm font-bold text-white">
                  {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : user.name.charAt(0).toUpperCase()}
                </span>
                {!c && (
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{user.name}</span>
                    <span className="block truncate text-[12px] text-slate-light">
                      {isAdmin ? 'Administrator' : `Tier ${user.verificationTier ?? 0}`} · Settings
                    </span>
                  </span>
                )}
              </NavLink>
            </Tip>

            <div className={cn('flex items-center', c ? 'flex-col gap-1' : 'gap-1')}>
              <Tip show={c} label="Sign out">
                <button
                  onClick={() => logout()}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg py-2 text-[13px] font-medium text-slate transition-colors hover:bg-paper hover:text-ink',
                    c ? 'justify-center px-2.5' : 'flex-1 px-2.5',
                  )}
                >
                  <LogOut className="h-4 w-4" />
                  {!c && 'Sign out'}
                </button>
              </Tip>
              <button
                onClick={onToggleCollapse}
                className="hidden rounded-lg p-2 text-slate-light transition-colors hover:bg-paper hover:text-ink lg:block"
                aria-label={c ? 'Expand sidebar' : 'Collapse sidebar'}
                title={c ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                <motion.span animate={{ rotate: c ? 180 : 0 }} transition={spring} className="block">
                  <ChevronsLeft className="h-4 w-4" />
                </motion.span>
              </button>
            </div>
          </div>
        )}
      </motion.aside>
    </>
  );
}
