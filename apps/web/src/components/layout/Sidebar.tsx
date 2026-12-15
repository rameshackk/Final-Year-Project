import { NavLink } from 'react-router-dom';
import {
  Compass,
  CalendarCheck,
  CreditCard,
  ShieldCheck,
  HelpCircle,
  Settings,
  LogOut,
  ShieldAlert,
  Sparkles,
  Zap,
  Award,
  Search,
} from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { cn } from '../../lib/cn.js';
import { Role } from '@skillswap/shared-types';

export function Sidebar() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;

  const navItems = [
    { to: '/match', label: 'Find Teachers', icon: Search },
    { to: '/dashboard', label: 'My Skills & Dashboard', icon: Compass },
    { to: '/sessions', label: 'My Sessions', icon: CalendarCheck },
    { to: '/wallet', label: 'Credit Wallet', icon: CreditCard, highlightCredit: true },
    { to: '/trust', label: 'Trust & Verification', icon: ShieldCheck },
    { to: '/doubts', label: 'AI Doubt Center', icon: HelpCircle, badge: 'AI' },
  ];

  const adminItems = [
    { to: '/admin', label: 'Admin Console', icon: ShieldAlert },
    { to: '/admin/verifications', label: 'Verification Queue', icon: ShieldCheck },
    { to: '/admin/disputes', label: 'Dispute Arbitration', icon: Sparkles },
  ];

  return (
    <aside className="w-[256px] h-screen bg-white border-r border-slate-200/80 flex flex-col justify-between shrink-0 select-none shadow-2xs z-20">
      {/* Brand & Top Info */}
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-100 flex items-center space-x-3 bg-gradient-to-r from-white via-white to-teal-50/20">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-800 to-teal-600 flex items-center justify-center text-white font-bold text-base shadow-sm shadow-teal-700/20">
            S
          </div>
          <div>
            <div className="font-display font-bold text-base text-ink tracking-tight flex items-center space-x-1.5">
              <span>SkillSwap</span>
            </div>
            <div className="text-[10px] font-semibold text-teal-700 uppercase tracking-wider">
              Trust & Credit Exchange
            </div>
          </div>
        </div>

        {/* User Balance & Trust Snapshot Card */}
        {user && (
          <div className="mx-3.5 mt-4 p-3.5 bg-gradient-to-br from-paper-subtle to-white border border-slate-200/80 rounded-2xl shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium text-[11px] flex items-center space-x-1">
                <Zap className="w-3 h-3 text-credit" />
                <span>Ledger Balance</span>
              </span>
              <span className="tabular-nums font-bold text-credit text-xs px-2 py-0.5 rounded-full bg-amber-50 border border-amber-500/20">
                {user.creditBalance} ⚡
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium text-[11px] flex items-center space-x-1">
                <Award className="w-3 h-3 text-teal-600" />
                <span>Trust Score</span>
              </span>
              <span className="tabular-nums font-bold text-teal-700 text-xs">
                {user.trustScore.toFixed(0)} / 100
              </span>
            </div>
          </div>
        )}

        {/* Main Navigation Items */}
        <nav className="p-3.5 space-y-1.5 flex-1">
          <div className="px-3 py-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Main Platform
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all group',
                    isActive
                      ? 'bg-teal-50/80 text-teal-800 shadow-2xs font-bold border border-teal-600/10'
                      : 'text-slate hover:bg-slate-50 hover:text-ink'
                  )
                }
              >
                <div className="flex items-center space-x-3">
                  <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-105" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-teal-600 text-white shadow-xs">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

          {/* Admin Navigation */}
          {isAdmin && (
            <div className="pt-4 space-y-1">
              <div className="px-3 py-1.5 text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                Administration
              </div>
              {adminItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all',
                        isActive
                          ? 'bg-rose-50 text-rose-700 shadow-2xs font-bold border border-rose-200'
                          : 'text-slate hover:bg-slate-50 hover:text-ink'
                      )
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </nav>
      </div>

      {/* User Footer & Logout */}
      <div className="p-3.5 border-t border-slate-100 space-y-1 bg-white">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              'flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors',
              isActive ? 'bg-slate-100 text-ink font-bold' : 'text-slate hover:text-ink'
            )
          }
        >
          <Settings className="w-4 h-4" />
          <span>Profile Settings</span>
        </NavLink>

        <button
          onClick={() => logout()}
          className="w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate hover:bg-rose-50 hover:text-rose-700 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
