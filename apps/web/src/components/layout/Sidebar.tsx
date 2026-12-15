import { NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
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

function RailLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = item.meta.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      style={{ ['--swatch' as string]: item.meta.swatch }}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150',
          isActive ? 'bg-white/[0.09] text-white' : 'text-white/60 hover:bg-white/[0.05] hover:text-white',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'grid h-7 w-7 shrink-0 place-items-center rounded-lg transition-colors duration-150',
              isActive ? 'text-rail' : 'text-[var(--swatch)]',
            )}
            style={{
              backgroundColor: isActive ? 'var(--swatch)' : 'color-mix(in srgb, var(--swatch) 16%, transparent)',
            }}
          >
            <Icon className="h-[15px] w-[15px]" strokeWidth={2.2} />
          </span>
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge && (
            <span className="rounded-md px-1.5 py-px text-[10px] font-bold text-rail" style={{ backgroundColor: 'var(--swatch)' }}>
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

function Group({ label, items, onNavigate }: { label: string; items: NavItem[]; onNavigate?: () => void }) {
  return (
    <div className="space-y-0.5">
      <h3 className="px-2.5 pb-1.5 pt-1 font-sans text-[12px] font-semibold tracking-normal text-white/35">{label}</h3>
      {items.map((item) => (
        <RailLink key={item.to} item={item} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ open = false, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;

  return (
    <>
      {/* Scrim for the mobile drawer */}
      <div
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-40 bg-rail/50 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[260px] shrink-0 select-none flex-col bg-rail text-white transition-transform duration-300 ease-out lg:static lg:translate-x-0',
          open ? 'translate-x-0 shadow-overlay' : '-translate-x-full',
        )}
      >
        <div className="flex items-center gap-3 px-5 pb-5 pt-6">
          <BrandMark />
          <div className="min-w-0 flex-1">
            <div className="font-display text-[19px] font-bold leading-none tracking-tight">SkillSwap</div>
            <div className="mt-1 text-[12px] text-white/45">Teach one hour, learn one hour</div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 [scrollbar-color:rgba(255,255,255,0.15)_transparent]">
          <Group label="Learn" items={learnItems} onNavigate={onClose} />
          <Group label="Teach" items={teachItems} onNavigate={onClose} />
          {isAdmin && <Group label="Admin" items={adminItems} onNavigate={onClose} />}
        </nav>

        {user && (
          <div className="border-t border-rail-line p-3">
            <NavLink
              to="/settings"
              onClick={onClose}
              className={({ isActive }) =>
                cn('flex items-center gap-3 rounded-xl p-2 transition-colors', isActive ? 'bg-white/[0.09]' : 'hover:bg-white/[0.05]')
              }
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[#0EA5E9] font-display text-sm font-bold text-rail">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : user.name.charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold">{user.name}</span>
                <span className="block truncate text-[12px] text-white/45">
                  {isAdmin ? 'Administrator' : `Tier ${user.verificationTier ?? 0}`} · Settings
                </span>
              </span>
            </NavLink>
            <button
              onClick={() => logout()}
              className="mt-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-medium text-white/55 transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
