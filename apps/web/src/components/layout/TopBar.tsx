import { ShieldCheck, Zap, ChevronRight } from 'lucide-react';
import { useAuth } from '../../features/auth/useAuth.js';
import { NotificationBell } from '../notifications/NotificationBell.js';
import { Role } from '@skillswap/shared-types';
import { Link } from 'react-router-dom';

interface TopBarProps {
  title?: string;
}

export function TopBar({ title }: TopBarProps) {
  const { user } = useAuth();

  const getTierBadge = (tier: number) => {
    switch (tier) {
      case 3:
        return { label: 'Tier 3 · Expert', bg: 'bg-teal-50 text-teal-800 border-teal-600/30' };
      case 2:
        return { label: 'Tier 2 · Verified', bg: 'bg-teal-50 text-teal-800 border-teal-600/30' };
      case 1:
        return { label: 'Tier 1 · Basic', bg: 'bg-slate-100 text-slate-700 border-slate-200' };
      default:
        return { label: 'Tier 0 · Unverified', bg: 'bg-slate-100 text-slate-600 border-slate-200' };
    }
  };

  const tierInfo = getTierBadge(user?.verificationTier ?? 0);
  const isAdmin = user?.role === Role.ADMIN;

  return (
    <header className="h-16 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-2xs transition-all">
      {/* Left Breadcrumb & Page Title */}
      <div className="flex items-center space-x-3 min-w-0">
        <div className="hidden sm:flex items-center space-x-2 text-xs font-medium text-slate-400">
          <Link to="/dashboard" className="hover:text-teal-700 transition-colors flex items-center space-x-1">
            <span className="w-2 h-2 rounded-full bg-teal-600/60" />
            <span className="font-semibold text-slate-500">SkillSwap</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
        </div>
        
        <div className="flex items-center space-x-2.5 min-w-0">
          <h2 className="font-display font-bold text-sm sm:text-base text-ink tracking-tight truncate">
            {title || 'Dashboard & Competence Overview'}
          </h2>
          <span className="hidden md:inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Online</span>
          </span>
        </div>
      </div>

      {/* Right User Controls & Status Indicators */}
      <div className="flex items-center space-x-2.5 sm:space-x-3.5 shrink-0">
        {/* Credit Quick Balance Pill */}
        {user && (
          <Link
            to="/wallet"
            className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500/10 via-amber-500/15 to-amber-500/10 text-amber-950 border border-amber-500/30 hover:border-amber-500 hover:shadow-xs hover:scale-[1.02] transition-all group"
            title="View Credit Wallet & Financial Ledger"
          >
            <Zap className="w-3.5 h-3.5 text-credit group-hover:scale-110 transition-transform fill-amber-500/20" />
            <span className="tabular-nums font-mono font-bold text-amber-900">{user.creditBalance}</span>
            <span className="text-[10px] text-amber-700 font-semibold uppercase tracking-wider">Credits</span>
          </Link>
        )}

        {/* Verification Status Pill */}
        <div className={`hidden lg:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${tierInfo.bg} shadow-2xs`}>
          <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
          <span>{tierInfo.label}</span>
        </div>

        {/* Notification Bell Dropdown */}
        <div className="flex items-center">
          <NotificationBell />
        </div>

        {/* User Profile Capsule Card */}
        {user && (
          <div className="flex items-center space-x-2.5 pl-2 sm:pl-3 border-l border-slate-200/80">
            <div className="flex items-center space-x-2.5 p-1 sm:pr-2.5 rounded-xl hover:bg-slate-100/70 border border-transparent hover:border-slate-200/60 transition-all">
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-800 via-teal-700 to-teal-600 border border-teal-600/30 flex items-center justify-center text-white font-bold text-xs shadow-xs overflow-hidden">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{user.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white ring-1 ring-emerald-500/20" />
              </div>

              <div className="hidden sm:flex flex-col text-left">
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-bold text-ink leading-none max-w-[130px] truncate">
                    {user.name}
                  </span>
                  {isAdmin ? (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200 uppercase tracking-wider leading-none">
                      Admin
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 leading-none">
                      T{user.verificationTier ?? 0}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 font-medium max-w-[140px] truncate mt-1">
                  {user.email}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
