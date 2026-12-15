import { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { SkillCard } from '../../components/skills/SkillCard.js';
import { SkillForm } from '../../components/skills/SkillForm.js';
import {
  ShieldCheck,
  Sparkles,
  BookOpen,
  Plus,
  Clock,
  AlertTriangle,
  Award,
  Zap,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function formatMinutes(m: number) {
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${mm} ${suffix}`;
}

export function Dashboard() {
  const { user } = useAuth();
  const availability = [...(user?.availability ?? [])].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMin - b.startMin);
  const { offers, deleteOffer, isLoading } = useSkills();
  const [isSkillFormOpen, setIsSkillFormOpen] = useState(false);

  const activeOffers = offers.filter((o) => o.isVerified);
  const unverifiedOffers = offers.filter((o) => !o.isVerified);

  return (
    <AppShell title="Dashboard & Competence Overview">
      <div className="space-y-8">
        {/* Hero Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-teal-50/60 border border-slate-200/80 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-teal-500/10 via-emerald-500/5 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/10 text-teal-800 border border-teal-600/25 shadow-2xs backdrop-blur-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-500/30" />
                <span>Verified Peer Knowledge Exchange</span>
                <span className="w-1 h-1 rounded-full bg-teal-600" />
                <span className="text-[11px] text-teal-700 font-medium">C2 Bayesian Engine</span>
              </div>

              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink tracking-tight">
                Welcome back, <span className="bg-gradient-to-r from-ink via-slate-800 to-teal-900 bg-clip-text text-transparent">{user?.name}</span>
              </h1>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate pt-0.5">
                <span className="flex items-center space-x-1.5 font-medium bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs text-slate-700">
                  <Award className="w-4 h-4 text-teal-600" />
                  <span>Verification Tier: <strong className="text-teal-900 font-bold ml-1">Tier {user?.verificationTier ?? 0}</strong></span>
                </span>
                <span className="flex items-center space-x-1.5 font-medium bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs text-slate-700">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>Trust Score: <strong className="text-teal-700 font-bold tabular-nums ml-1">{user?.trustScore?.toFixed(1) ?? '0'} / 100</strong></span>
                </span>
                <span className="flex items-center space-x-1.5 font-medium bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-500/20 text-emerald-800">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[11px] font-semibold">Account Active</span>
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-3 self-start md:self-auto shrink-0">
              <button
                onClick={() => setIsSkillFormOpen(true)}
                className="btn-primary text-xs flex items-center space-x-2 py-2.5 px-4.5 shadow-sm hover:shadow-md hover:scale-[1.02] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Offer New Skill</span>
              </button>
              <Link
                to="/wallet"
                className="btn-secondary text-xs flex items-center space-x-2 py-2.5 px-4.5 bg-white hover:bg-amber-50/50 hover:border-amber-500/40 hover:scale-[1.02] transition-all shadow-2xs"
              >
                <Zap className="w-4 h-4 text-credit fill-amber-500/20" />
                <span className="tabular-nums font-bold text-credit">{user?.creditBalance ?? 0} Credits</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 3 Metric Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Wilson Trust Score Card */}
          <div className="card-surface relative overflow-hidden group hover:border-teal-500/50 hover:shadow-xs transition-all">
            <div className="flex items-center justify-between text-xs text-slate mb-3.5">
              <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500">Wilson Trust Metric</span>
              <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-700 border border-teal-600/20 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
              </div>
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-3xl font-extrabold font-display text-ink tabular-nums tracking-tight">
                {user?.trustScore?.toFixed(0) ?? '0'}
              </span>
              <span className="text-xs text-slate-500 font-medium">/ 100 Score</span>
            </div>
            <div className="mt-3 flex items-center space-x-1.5 text-[11px] text-slate-600">
              <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
              <span>{user?.isProvisional ? 'Provisional rating floor active' : 'Bayesian lower-bound confidence'}</span>
            </div>
          </div>

          {/* Available Credits Card */}
          <div className="card-surface relative overflow-hidden group hover:border-amber-500/50 hover:shadow-xs transition-all">
            <div className="flex items-center justify-between text-xs text-slate mb-3.5">
              <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500">Available Credits</span>
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-credit border border-amber-500/25 group-hover:scale-105 transition-transform">
                <Zap className="w-4 h-4 text-credit fill-amber-500/20" />
              </div>
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-3xl font-extrabold font-display text-credit tabular-nums tracking-tight">
                {user?.creditBalance ?? 0}
              </span>
              <span className="text-xs text-slate-500 font-medium">⚡ Balance</span>
            </div>
            <div className="mt-3 flex items-center space-x-1.5 text-[11px] text-slate-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-credit" />
              <span>Append-only transactional ledger</span>
            </div>
          </div>

          {/* Active Offers Card */}
          <div className="card-surface relative overflow-hidden group hover:border-teal-500/50 hover:shadow-xs transition-all">
            <div className="flex items-center justify-between text-xs text-slate mb-3.5">
              <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500">Active Skill Listings</span>
              <div className="w-8 h-8 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-700 border border-teal-600/20 group-hover:scale-105 transition-transform">
                <BookOpen className="w-4 h-4 text-teal-700" />
              </div>
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-3xl font-extrabold font-display text-ink tabular-nums tracking-tight">
                {activeOffers.length}
              </span>
              <span className="text-xs text-slate-500 font-medium">Live Listings</span>
            </div>
            <div className="mt-3 flex items-center space-x-1.5 text-[11px] text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{unverifiedOffers.length > 0 ? `${unverifiedOffers.length} pending verification` : 'All offerings verified'}</span>
            </div>
          </div>
        </div>

        {/* Skill Offers Section Header */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-slate-200/80">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <h2 className="font-display font-bold text-lg text-ink tracking-tight">
                  Your Teaching Skill Listings
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-600/20">
                  {offers.length} Total
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Offerings go live once verified through AI quiz evaluation or certificate audit.
              </p>
            </div>
            <button
              onClick={() => setIsSkillFormOpen(true)}
              className="btn-secondary text-xs flex items-center space-x-1.5 py-2 px-3.5 self-start sm:self-auto hover:border-teal-600/40"
            >
              <Plus className="w-3.5 h-3.5 text-teal-700" />
              <span>Add Skill</span>
            </button>
          </div>

          {isLoading ? (
            <div className="card-surface text-center py-12 text-xs text-slate">
              Loading your skill listings...
            </div>
          ) : offers.length === 0 ? (
            <div className="card-surface text-center py-12 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="font-bold text-sm text-ink">No Skill Listings Active</div>
              <p className="text-xs text-slate max-w-sm mx-auto leading-relaxed">
                List skills you want to teach to earn platform credits. Complete a quick 10-question AI quiz or upload a certificate to activate.
              </p>
              <button
                onClick={() => setIsSkillFormOpen(true)}
                className="btn-primary text-xs py-2.5 px-5"
              >
                Create First Listing
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {offers.map((offer) => (
                <SkillCard
                  key={offer.id}
                  offer={offer}
                  onDelete={deleteOffer}
                />
              ))}
            </div>
          )}
        </div>

        {/* Weekly Availability Summary */}
        <div className="card-surface space-y-4">
          <div className="flex items-center justify-between border-b border-slate-border pb-3.5">
            <div>
              <h2 className="font-display font-bold text-base text-ink">
                Your Weekly Matching Schedule
              </h2>
              <p className="text-xs text-slate">Available timeslots for matching sessions with peers.</p>
            </div>
            <Clock className="w-4 h-4 text-teal-600" />
          </div>

          {availability.length === 0 ? (
            <div className="text-xs text-slate">
              No availability published yet.{' '}
              <Link to="/settings" className="text-teal-700 font-semibold hover:underline">
                Add your weekly slots
              </Link>{' '}
              so the matcher can pair you with peers who are free at the same time.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
              {availability.map((slot) => (
                <div key={slot.id ?? `${slot.dayOfWeek}-${slot.startMin}`} className="p-3.5 bg-paper-subtle rounded-xl border border-slate-border">
                  <div className="font-bold text-ink">{DAY_NAMES[slot.dayOfWeek]}</div>
                  <div className="text-slate tabular-nums mt-1 font-medium">
                    {formatMinutes(slot.startMin)} – {formatMinutes(slot.endMin)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Skill Form Modal */}
      <SkillForm
        isOpen={isSkillFormOpen}
        onClose={() => setIsSkillFormOpen(false)}
      />
    </AppShell>
  );
}
