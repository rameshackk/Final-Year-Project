import { NavLink, useLocation } from 'react-router-dom';
import { motion, LayoutGroup } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import { ChevronsLeft, LogOut, Search, X } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { cn } from '../../lib/cn.js';
import { Role } from '@skillswap/shared-types';
import { BrandMark } from './BrandMark.js';
import { PAGES, pageFor, type PageMeta } from './pageMeta.js';

interface NavItem {
  to: string;
  label: string;
  meta: PageMeta;
  badge?: string;
  end?: boolean;
}

const learnItems: NavItem[] = [
  { to: '/match', label: 'Find a teacher', meta: PAGES['/match'] },
  { to: '/sessions', label: 'Sessions', meta: PAGES['/sessions'] },
  { to: '/doubts', label: 'Doubt center', meta: PAGES['/doubts'], badge: 'AI' },
];

const teachItems: NavItem[] = [
  { to: '/dashboard', label: 'Your skills', meta: PAGES['/dashboard'] },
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
          className="tooltip-pop z-[80] rounded-lg bg-white px-2.5 py-1.5 text-[13px] font-semibold text-ink shadow-lift"
        >
          {label}
          <Tooltip.Arrow className="fill-white" />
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
        style={{ ['--swatch' as string]: item.meta.swatch }}
        className={cn(
          'group relative flex items-center gap-3 rounded-xl py-2 text-[13.5px] font-medium transition-colors duration-150',
          collapsed ? 'justify-center px-0' : 'px-2.5',
          isActive ? 'text-white' : 'text-white/60 hover:text-white',
        )}
      >
        {isActive && (
          <motion.span
            layoutId="rail-active"
            transition={spring}
            className="absolute inset-0 rounded-xl bg-white/[0.09] ring-1 ring-inset ring-white/10"
          />
        )}
        <span
          className={cn(
            'relative grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-[background-color,color,transform] duration-200 group-hover:scale-105',
            isActive ? 'text-rail' : 'text-[var(--swatch)]',
          )}
          style={{
            backgroundColor: isActive ? 'var(--swatch)' : 'color-mix(in srgb, var(--swatch) 16%, transparent)',
            boxShadow: isActive ? '0 6px 16px -6px var(--swatch)' : undefined,
          }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.2} />
          {collapsed && item.badge && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full ring-2 ring-rail" style={{ backgroundColor: 'var(--swatch)' }} />
          )}
        </span>
        {!collapsed && (
          <>
            <span className="relative flex-1 truncate">{item.label}</span>
            {item.badge && (
              <span className="relative rounded-md px-1.5 py-px text-[10px] font-bold text-rail" style={{ backgroundColor: 'var(--swatch)' }}>
                {item.badge}
              </span>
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
        <div className="mx-auto my-2 h-px w-6 bg-white/10" />
      ) : (
        <h3 className="px-2.5 pb-1 pt-1 font-sans text-[12px] font-semibold tracking-normal text-white/35">{label}</h3>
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
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="4" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#FACC15"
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
  const { pathname } = useLocation();
  const current = pageFor(pathname);
  // The drawer on phones is always expanded.
  const c = collapsed && !open;

  return (
    <>
      <div
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-rail/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <motion.aside
        animate={{ width: c ? 84 : 268 }}
        transition={spring}
        className={cn(
          'rail-glow fixed inset-y-0 left-0 z-50 flex shrink-0 select-none flex-col overflow-hidden bg-rail text-white transition-transform duration-300 ease-out lg:static lg:translate-x-0',
          open ? 'translate-x-0 shadow-overlay' : '-translate-x-full',
        )}
        style={{ ['--glow' as string]: current?.swatch ?? '#6366F1' }}
      >
        <div className={cn('flex items-center gap-3 pb-4 pt-6', c ? 'justify-center px-0' : 'px-5')}>
          <BrandMark className="h-9 w-9 shrink-0" />
          {!c && (
            <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="min-w-0 flex-1">
              <div className="font-display text-[19px] font-bold leading-none tracking-tight">SkillSwap</div>
              <div className="mt-1 text-[12px] text-white/45">Teach one hour, learn one hour</div>
            </motion.div>
          )}
          <button onClick={onClose} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={cn('pb-3', c ? 'px-3' : 'px-3')}>
          <Tip show={c} label="Search (Ctrl K)">
            <button
              onClick={onSearch}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] py-2 text-[13.5px] text-white/55 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white',
                c ? 'justify-center px-0' : 'px-3',
              )}
            >
              <Search className="h-4 w-4 shrink-0" />
              {!c && (
                <>
                  <span className="flex-1 text-left">Search…</span>
                  <kbd className="rounded-md border border-white/15 px-1.5 text-[11px] font-medium text-white/50">Ctrl K</kbd>
                </>
              )}
            </button>
          </Tip>
        </div>

        <LayoutGroup id="rail">
          <nav className="flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-3 pb-4 [scrollbar-color:rgba(255,255,255,0.15)_transparent]">
            <Group label="Learn" items={learnItems} collapsed={c} onNavigate={onClose} />
            <Group label="Teach" items={teachItems} collapsed={c} onNavigate={onClose} />
            {isAdmin && <Group label="Admin" items={adminItems} collapsed={c} onNavigate={onClose} />}
          </nav>
        </LayoutGroup>

        {user && (
          <div className="space-y-1 border-t border-rail-line p-3">
            <Tip show={c} label={`${user.creditBalance} credits of ${MAX_BALANCE}`}>
              <NavLink
                to="/wallet"
                onClick={onClose}
                className={cn('flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-white/[0.05]', c && 'justify-center')}
              >
                <span className="relative grid place-items-center">
                  <CreditRing value={user.creditBalance} />
                  <span className="absolute font-display text-[12px] font-bold tabular-nums">{user.creditBalance}</span>
                </span>
                {!c && (
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-semibold">{user.creditBalance} credits</span>
                    <span className="block text-[12px] text-white/45">Cap is {MAX_BALANCE}. Teach to earn more.</span>
                  </span>
                )}
              </NavLink>
            </Tip>

            <Tip show={c} label="Profile settings">
              <NavLink
                to="/settings"
                onClick={onClose}
                className={({ isActive }) =>
                  cn('flex items-center gap-3 rounded-xl p-1.5 transition-colors', isActive ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05]', c && 'justify-center')
                }
              >
                <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#0EA5E9] font-display text-sm font-bold text-rail">
                  {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : user.name.charAt(0).toUpperCase()}
                </span>
                {!c && (
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{user.name}</span>
                    <span className="block truncate text-[12px] text-white/45">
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
                    'flex items-center gap-2.5 rounded-xl py-2 text-[13px] font-medium text-white/55 transition-colors hover:bg-white/[0.05] hover:text-white',
                    c ? 'justify-center px-2.5' : 'flex-1 px-2.5',
                  )}
                >
                  <LogOut className="h-4 w-4" />
                  {!c && 'Sign out'}
                </button>
              </Tip>
              <button
                onClick={onToggleCollapse}
                className="hidden rounded-xl p-2 text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white lg:block"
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
