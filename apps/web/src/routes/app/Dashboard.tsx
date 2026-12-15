import { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { SkillCard } from '../../components/skills/SkillCard.js';
import { SkillForm } from '../../components/skills/SkillForm.js';
import {
  ShieldCheck,
  BookOpen,
  Plus,
  Clock,
  AlertTriangle,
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
    <AppShell title="Dashboard & Competence Overview" actions={
<div className="flex items-center space-x-3  ">
              <button
                onClick={() => setIsSkillFormOpen(true)}
                className="btn-primary text-xs flex items-center space-x-2 py-2.5 px-4.5 shadow-sm hover:shadow-md hover:scale-[1.02] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Offer New Skill</span>
              </button>
            </div>
}>
      <div className="space-y-8">
        {/* 3 Metric Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Wilson Trust Score Card */}
          <div className="card-surface relative overflow-hidden group hover:border-teal-500/50 hover:shadow-xs transition-all">
            <div className="flex items-center justify-between text-xs text-slate mb-3.5">
              <span className="font-bold  text-[12.5px] text-slate-500">Wilson Trust Metric</span>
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
              <span className="font-bold  text-[12.5px] text-slate-500">Available Credits</span>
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
              <span className="font-bold  text-[12.5px] text-slate-500">Active Skill Listings</span>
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
