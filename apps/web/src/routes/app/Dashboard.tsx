import { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { SkillCard } from '../../components/skills/SkillCard.js';
import { SkillForm } from '../../components/skills/SkillForm.js';
import {
  BookOpen,
  Plus,
  Clock,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { CountUp } from '../../components/common/CountUp.js';
import { motion } from 'framer-motion';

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
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setIsSkillFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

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
        {/* Your standing: trust gauge, credits and listings */}
        <section className="grid gap-5 lg:grid-cols-[1.35fr_1fr_1fr]">
          <Link to="/trust" className="lift card-surface flex items-center gap-6">
            <TrustGauge value={user?.trustScore ?? 0} />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-ink">Trust score</h2>
              <p className="mt-1 text-sm text-slate">
                {user?.isProvisional
                  ? 'You are new, so a starting score protects you until your first reviews come in.'
                  : 'Built from verified skills, quiz results and confirmed sessions.'}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-700">
                <TrendingUp className="h-4 w-4" /> How to raise it
              </span>
            </div>
          </Link>

          <Link to="/wallet" className="lift card-surface flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Credits</h2>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#FACC15] font-display text-sm font-extrabold text-[#12142A] ring-4 ring-amber-100">c</span>
            </div>
            <div className="mt-4">
              <CountUp value={user?.creditBalance ?? 0} className="font-display text-5xl font-bold tabular-nums tracking-tight text-ink" />
              <p className="mt-1 text-sm text-slate">Each one buys an hour with a classmate.</p>
            </div>
          </Link>

          <div className="lift card-surface flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Live listings</h2>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent-100 text-accent-700">
                <BookOpen className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-4">
              <CountUp value={activeOffers.length} className="font-display text-5xl font-bold tabular-nums tracking-tight text-ink" />
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate">
                <CheckCircle2 className="h-4 w-4 text-accent-600" />
                {unverifiedOffers.length > 0 ? `${unverifiedOffers.length} waiting for verification` : 'Everything you offer is verified'}
              </p>
            </div>
          </div>
        </section>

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
              <div className="empty-float mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-accent-100 text-accent-700">
                <BookOpen className="h-7 w-7" />
              </div>
              <div className="font-display text-lg font-bold text-ink">You are not teaching anything yet</div>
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

/** Semi-circular gauge that sweeps to the user's trust score. */
function TrustGauge({ value }: { value: number }) {
  const r = 52;
  const c = Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / 100));
  return (
    <div className="relative h-[84px] w-[132px] shrink-0">
      <svg viewBox="0 0 132 76" className="h-full w-full">
        <path d="M14 70 A52 52 0 0 1 118 70" fill="none" stroke="rgb(var(--a-100))" strokeWidth="12" strokeLinecap="round" />
        <motion.path
          d="M14 70 A52 52 0 0 1 118 70"
          fill="none"
          stroke="rgb(var(--a-600))"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <CountUp value={Math.round(value)} className="font-display text-3xl font-bold tabular-nums text-ink" />
        <span className="text-sm text-slate"> /100</span>
      </div>
    </div>
  );
}
