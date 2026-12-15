import { Fragment } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, LayoutGroup } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import { LogOut, X } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { cn } from '../../lib/cn.js';
import { Role } from '@skillswap/shared-types';
import { PAGES, type PageMeta } from './pageMeta.js';

interface NavItem {
  to: string;
  label: string;
  meta: PageMeta;
  end?: boolean;
}

const GROUPS: { label: string; items: NavItem[]; admin?: boolean }[] = [
  { label: 'Home', items: [{ to: '/dashboard', label: 'Dashboard', meta: PAGES['/dashboard'] }] },
  {
    label: 'Learn',
    items: [
      { to: '/match', label: 'Find a teacher', meta: PAGES['/match'] },
      { to: '/sessions', label: 'Sessions', meta: PAGES['/sessions'] },
      { to: '/doubts', label: 'Doubt center', meta: PAGES['/doubts'] },
    ],
  },
  {
    label: 'Teach',
    items: [
      { to: '/trust', label: 'Trust & verification', meta: PAGES['/trust'] },
      { to: '/wallet', label: 'Credit wallet', meta: PAGES['/wallet'] },
      { to: '/settings', label: 'Profile settings', meta: PAGES['/settings'] },
    ],
  },
  {
    label: 'Admin',
    admin: true,
    items: [
      { to: '/admin', label: 'Admin console', meta: PAGES['/admin'], end: true },
      { to: '/admin/verifications', label: 'Verification queue', meta: PAGES['/admin/verifications'] },
      { to: '/admin/disputes', label: 'Disputes', meta: PAGES['/admin/disputes'] },
    ],
  },
];

const spring = { type: 'spring', stiffness: 520, damping: 38 } as const;

function useIsActive(item: NavItem) {
  const { pathname } = useLocation();
  const active = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(item.to + '/');
  return active && !(item.to === '/admin' && pathname !== '/admin');
}

/** One icon in the floating rail; the label shows as a tooltip. */
function RailIcon({ item }: { item: NavItem }) {
  const Icon = item.meta.icon;
  const isActive = useIsActive(item);
  return (
    <Tooltip.Root delayDuration={60}>
      <Tooltip.Trigger asChild>
        <NavLink
          to={item.to}
          end={item.end}
          aria-label={item.label}
          className={cn(
            'group relative grid h-[58px] w-[58px] place-items-center rounded-2xl transition-colors',
            isActive ? 'text-white' : 'text-[#1F3A33] hover:bg-accent-50',
          )}
        >
          {isActive && (
            <motion.span
              layoutId="rail-active"
              transition={spring}
              className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#3FA37A] to-[#1F7A5C] shadow-[0_10px_20px_-8px_rgba(31,122,92,.65)]"
            />
          )}
          <Icon className="relative h-[22px] w-[22px] transition-transform duration-200 group-hover:scale-110" strokeWidth={1.8} />
        </NavLink>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="right" sideOffset={14} className="tooltip-pop z-[80] rounded-lg bg-[#0F2240] px-2.5 py-1.5 text-[13px] font-semibold text-white shadow-lift">
          {item.label}
          <Tooltip.Arrow className="fill-[#0F2240]" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** Row with icon and label, for the phone drawer. */
function DrawerLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = item.meta.icon;
  const isActive = useIsActive(item);
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={cn(
        'flex h-12 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium',
        isActive ? 'bg-gradient-to-b from-[#3FA37A] to-[#1F7A5C] text-white' : 'text-ink hover:bg-accent-50',
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={1.8} /> {item.label}
    </NavLink>
  );
}

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ open = false, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;
  const groups = GROUPS.filter((g) => !g.admin || isAdmin);

  return (
    <>
      {/* Desktop: floating icon rail */}
      <aside className="hidden shrink-0 py-5 pl-5 lg:block">
        <LayoutGroup id="rail">
          <nav className="sticky top-5 flex max-h-[calc(100vh-124px)] w-[96px] flex-col items-center gap-2 overflow-y-auto rounded-[30px] border border-slate-border bg-white py-4 shadow-[0_12px_32px_-20px_rgba(15,34,64,.35)] [scrollbar-width:none]">
            {groups.map((g, gi) => (
              <Fragment key={g.label}>
                {gi > 0 && <span className="my-1.5 h-px w-10 shrink-0 bg-slate-border" />}
                {g.items.map((item) => (
                  <RailIcon key={item.to} item={item} />
                ))}
              </Fragment>
            ))}
          </nav>
        </LayoutGroup>
      </aside>

      {/* Phones: slide-in drawer with labels */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-40 bg-[#0F2240]/40 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={spring}
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-white p-4 shadow-overlay lg:hidden"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <span className="font-display text-[22px] font-semibold text-ink">SkillSwap</span>
                <button onClick={onClose} className="rounded-xl p-2 text-slate hover:bg-paper" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-4 overflow-y-auto">
                {groups.map((g) => (
                  <div key={g.label} className="space-y-1">
                    <h3 className="px-3 text-[12px] font-semibold text-slate-light">{g.label}</h3>
                    {g.items.map((item) => (
                      <DrawerLink key={item.to} item={item} onNavigate={onClose} />
                    ))}
                  </div>
                ))}
              </nav>
              <button
                onClick={() => logout()}
                className="mt-3 flex h-12 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium text-[#C2283A] hover:bg-[#FDECEE]"
              >
                <LogOut className="h-5 w-5" /> Sign out
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
