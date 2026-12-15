import { Fragment } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, LayoutGroup } from 'framer-motion';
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

/** One row in the floating rail: icon only, label slides in when the rail expands on hover. */
function RailItem({ item }: { item: NavItem }) {
  const Icon = item.meta.icon;
  const isActive = useIsActive(item);
  return (
    <NavLink
      to={item.to}
      end={item.end}
      aria-label={item.label}
      title={item.label}
      className={cn(
        'group/item relative flex h-[58px] w-full shrink-0 items-center rounded-2xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent-300',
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
      <span className="relative grid h-[58px] w-[58px] shrink-0 place-items-center">
        <Icon className="h-[22px] w-[22px] transition-transform duration-200 group-hover/item:scale-110" strokeWidth={1.8} />
      </span>
      <span className="relative -translate-x-1 whitespace-nowrap pr-4 text-[15px] font-medium opacity-0 transition-all duration-200 group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-within/rail:translate-x-0 group-focus-within/rail:opacity-100">
        {item.label}
      </span>
    </NavLink>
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
      {/* Desktop: floating icon rail that expands into a labelled panel on hover.
          The aside keeps a fixed width so the page never shifts; the panel overlays it. */}
      <aside className="relative z-30 hidden w-[116px] shrink-0 py-5 pl-5 lg:block">
        <LayoutGroup id="rail">
          <nav
            aria-label="Main"
            className="group/rail sticky top-5 flex max-h-[calc(100vh-124px)] w-[96px] flex-col gap-2 overflow-y-auto overflow-x-hidden rounded-[30px] border border-slate-border bg-white px-[18px] py-4 shadow-[0_12px_32px_-20px_rgba(15,34,64,.35)] transition-[width,box-shadow] duration-300 ease-[cubic-bezier(.22,1,.36,1)] [scrollbar-width:none] hover:w-[272px] hover:shadow-[0_24px_48px_-20px_rgba(15,34,64,.45)] focus-within:w-[272px]"
          >
            {groups.map((g, gi) => (
              <Fragment key={g.label}>
                {gi > 0 && (
                  <span className="my-1.5 ml-[9px] h-px w-10 shrink-0 bg-slate-border transition-all duration-300 group-hover/rail:ml-0 group-hover/rail:w-full" />
                )}
                {g.items.map((item) => (
                  <RailItem key={item.to} item={item} />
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
