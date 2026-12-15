import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { SessionState, type Session } from '@skillswap/shared-types';
import { AppShell } from '../../components/layout/AppShell.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { useSessions } from '../../features/sessions/useSessions.js';
import { SkillCard } from '../../components/skills/SkillCard.js';
import { SkillForm } from '../../components/skills/SkillForm.js';
import { CountUp } from '../../components/common/CountUp.js';

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const UPCOMING = new Set<string>([SessionState.REQUESTED, SessionState.ACCEPTED, SessionState.SCHEDULED, SessionState.IN_PROGRESS]);
const DONE = new Set<string>([SessionState.COMPLETED, SessionState.RESOLVED_TEACHER, SessionState.RESOLVED_LEARNER]);

const STATE_LABEL: Record<string, string> = {
  REQUESTED: 'Requested',
  ACCEPTED: 'Accepted',
  SCHEDULED: 'Scheduled',
  IN_PROGRESS: 'Live now',
  AWAITING_CONFIRMATION: 'Confirm',
};

function formatMinutes(m: number) {
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${mm} ${h >= 12 ? 'PM' : 'AM'}`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function when(s: Session) {
  const d = s.scheduledStart ? new Date(s.scheduledStart) : null;
  if (!d) return 'Time not set yet';
  return d.toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function Dashboard() {
  const { user } = useAuth();
  const { offers, deleteOffer, isLoading } = useSkills();
  const { sessions, isLoading: sessionsLoading } = useSessions({ limit: 100 });
  const [isSkillFormOpen, setIsSkillFormOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setIsSkillFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const availability = [...(user?.availability ?? [])].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMin - b.startMin);
  const verified = offers.filter((o) => o.isVerified);

  const upcoming = useMemo(
    () =>
      sessions
        .filter((s) => UPCOMING.has(s.state))
        .sort((a, b) => new Date(a.scheduledStart ?? 8.64e15).getTime() - new Date(b.scheduledStart ?? 8.64e15).getTime())
        .slice(0, 5),
    [sessions]
  );
  const completed = useMemo(() => sessions.filter((s) => DONE.has(s.state)), [sessions]);
  const taughtHours = completed.filter((s) => s.teacherId === user?.id).length;
  const learnedHours = completed.filter((s) => s.learnerId === user?.id).length;
  const firstName = user?.name?.split(' ')[0] ?? 'there';

  return (
    <AppShell header={false}>
      <div className="space-y-7">
        {/* Welcome */}
        <section className="relative overflow-hidden rounded-3xl bg-accent-700 px-6 py-7 text-white sm:px-9 sm:py-9">
          <WelcomeArt />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="text-[14px] font-medium text-white/70">{new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</p>
              <h1 className="mt-2 text-[30px] font-bold leading-tight tracking-[-0.02em] sm:text-[36px]">
                {greeting()}, {firstName}
              </h1>
              <p className="mt-2 max-w-[52ch] text-[15.5px] leading-relaxed text-white/80">
                {upcoming.length > 0
                  ? `You have ${upcoming.length} session${upcoming.length === 1 ? '' : 's'} coming up. Keep the streak going.`
                  : 'Nothing booked yet. Find a classmate who can teach you something new this week.'}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/match"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-[14.5px] font-semibold text-accent-800 shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <Search className="h-4 w-4" /> Find a teacher
                </Link>
                <button
                  onClick={() => setIsSkillFormOpen(true)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-[14.5px] font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
                >
                  <Plus className="h-4 w-4" /> Offer a skill
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <HeroStat label="Hours learned" value={learnedHours} icon={GraduationCap} />
              <HeroStat label="Hours taught" value={taughtHours} icon={BookOpen} />
            </div>
          </div>
        </section>

        {/* Key numbers */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard to="/trust" icon={ShieldCheck} label="Trust score" value={Math.round(user?.trustScore ?? 0)} suffix="/100">
            <Meter value={(user?.trustScore ?? 0) / 100} />
            <span className="mt-2 block text-[13px] text-slate">{user?.isProvisional ? 'Starting score while you build reviews' : 'From reviews, quizzes and sessions'}</span>
          </StatCard>
          <StatCard to="/wallet" icon={Wallet} label="Credits" value={user?.creditBalance ?? 0}>
            <span className="mt-1 block text-[13px] text-slate">One credit buys one hour with a classmate</span>
          </StatCard>
          <StatCard to="/sessions" icon={CalendarClock} label="Upcoming sessions" value={upcoming.length}>
            <span className="mt-1 block text-[13px] text-slate">{completed.length} completed so far</span>
          </StatCard>
          <StatCard to="/trust" icon={CheckCircle2} label="Verified skills" value={verified.length} suffix={` of ${offers.length}`}>
            <span className="mt-1 block text-[13px] text-slate">
              {offers.length - verified.length > 0 ? `${offers.length - verified.length} waiting for a quiz or certificate` : 'Everything you teach is live'}
            </span>
          </StatCard>
        </section>

        {/* Sessions and activity */}
        <section className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="card-surface p-0">
            <div className="flex items-center justify-between border-b border-slate-border px-6 py-4">
              <div>
                <h2 className="text-[17px] font-bold text-ink">Upcoming sessions</h2>
                <p className="text-[13px] text-slate">Your next swaps, in order</p>
              </div>
              <Link to="/sessions" className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-accent-700 hover:text-accent-800">
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {sessionsLoading ? (
              <div className="space-y-3 p-6">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="skeleton h-11 w-11 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-3.5 w-1/2" />
                      <div className="skeleton h-3 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : upcoming.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <span className="empty-float grid h-14 w-14 place-items-center rounded-2xl bg-accent-50 text-accent-600">
                  <CalendarDays className="h-6 w-6" />
                </span>
                <p className="mt-4 font-semibold text-ink">No sessions booked</p>
                <p className="mt-1 max-w-xs text-[13.5px] text-slate">Search for a skill and send a request. It shows up here once it is booked.</p>
                <Link to="/match" className="btn-primary mt-5 text-[14px]">
                  Find a teacher
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-border">
                {upcoming.map((s, i) => {
                  const teaching = s.teacherId === user?.id;
                  const other = teaching ? s.learner : s.teacher;
                  return (
                    <motion.li
                      key={s.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <Link to="/sessions" className="group flex items-center gap-4 px-6 py-4 transition-colors hover:bg-paper">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-100 text-[15px] font-bold text-accent-700">
                          {(other?.name ?? '?').charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14.5px] font-semibold text-ink">{s.skill?.name ?? 'Skill session'}</span>
                          <span className="block truncate text-[13px] text-slate">
                            {teaching ? 'Teaching' : 'Learning from'} {other?.name ?? 'a classmate'} · {when(s)}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                            s.state === SessionState.IN_PROGRESS ? 'bg-accent-600 text-white' : 'bg-accent-50 text-accent-700'
                          }`}
                        >
                          {STATE_LABEL[s.state] ?? s.state}
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-light transition-transform group-hover:translate-x-0.5 group-hover:text-accent-600" />
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </div>

          <ActivityCard sessions={completed} />
        </section>

        {/* Skills you teach */}
        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-[19px] font-bold text-ink">Skills you teach</h2>
              <p className="text-[13.5px] text-slate">A skill goes live once you pass its quiz or a certificate is approved.</p>
            </div>
            <button onClick={() => setIsSkillFormOpen(true)} className="btn-secondary text-[13.5px]">
              <Plus className="h-4 w-4" /> Add skill
            </button>
          </div>

          {isLoading ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="card-surface space-y-3">
                  <div className="skeleton h-3 w-1/4" />
                  <div className="skeleton h-5 w-2/3" />
                  <div className="skeleton h-3 w-full" />
                  <div className="skeleton h-3 w-4/5" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {offers.map((offer) => (
                <SkillCard key={offer.id} offer={offer} onDelete={deleteOffer} />
              ))}
              <button
                onClick={() => setIsSkillFormOpen(true)}
                className="group flex min-h-[200px] flex-col items-center justify-center rounded-card border-2 border-dashed border-slate-border bg-white/50 p-6 text-center transition-colors hover:border-accent-300 hover:bg-accent-50/50"
              >
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-accent-50 text-accent-600 transition-transform group-hover:scale-110">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="mt-3 font-semibold text-ink">{offers.length ? 'Teach another skill' : 'Teach your first skill'}</span>
                <span className="mt-1 text-[13px] text-slate">Earn a credit for every hour you teach</span>
              </button>
            </div>
          )}
        </section>

        {/* Weekly availability */}
        <section className="card-surface">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-ink">When you are free</h2>
              <p className="text-[13px] text-slate">The matcher only suggests people free at the same time</p>
            </div>
            <Link to="/settings" className="text-[13.5px] font-semibold text-accent-700 hover:text-accent-800">
              Edit times
            </Link>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {DAYS_SHORT.map((d, day) => {
              const slots = availability.filter((s) => s.dayOfWeek === day);
              return (
                <div key={d} className="min-w-0">
                  <div className="mb-2 text-center text-[12.5px] font-semibold text-slate">{d}</div>
                  <div className="flex min-h-[64px] flex-col gap-1.5 rounded-xl bg-paper p-1.5">
                    {slots.map((s) => (
                      <span
                        key={s.id ?? `${s.dayOfWeek}-${s.startMin}`}
                        className="truncate rounded-lg bg-accent-600 px-1.5 py-1.5 text-center text-[11.5px] font-semibold text-white"
                        title={`${formatMinutes(s.startMin)} to ${formatMinutes(s.endMin)}`}
                      >
                        {formatMinutes(s.startMin)}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <SkillForm isOpen={isSkillFormOpen} onClose={() => setIsSkillFormOpen(false)} />
    </AppShell>
  );
}

function HeroStat({ label, value, icon: Icon }: { label: string; value: number; icon: typeof BookOpen }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
      <Icon className="h-5 w-5 text-white/70" />
      <CountUp value={value} className="mt-3 block text-[34px] font-bold leading-none tabular-nums" />
      <span className="mt-1.5 block text-[13px] text-white/70">{label}</span>
    </div>
  );
}

function StatCard({
  to,
  icon: Icon,
  label,
  value,
  suffix,
  children,
}: {
  to: string;
  icon: typeof BookOpen;
  label: string;
  value: number;
  suffix?: string;
  children?: React.ReactNode;
}) {
  return (
    <Link to={to} className="lift spotlight card-surface block p-5">
      <div className="flex items-center justify-between">
        <span className="text-[13.5px] font-semibold text-slate">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent-50 text-accent-600">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <CountUp value={value} className="text-[32px] font-bold leading-none tabular-nums tracking-tight text-ink" />
        {suffix && <span className="text-[14px] font-medium text-slate-light">{suffix}</span>}
      </div>
      {children}
    </Link>
  );
}

function Meter({ value }: { value: number }) {
  return (
    <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-accent-100">
      <span className="bar-fill block h-full rounded-full bg-accent-600" style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }} />
    </span>
  );
}

/** Last 12 weeks of completed sessions, one square per day. */
function ActivityCard({ sessions }: { sessions: Session[] }) {
  const WEEKS = 20;
  const { cells, total, streak } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of sessions) {
      const t = s.confirmedAt ?? s.endedAt ?? s.scheduledStart;
      if (!t) continue;
      const k = new Date(t).toDateString();
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay() - (WEEKS - 1) * 7);
    const out: { date: Date; n: number; future: boolean }[] = [];
    for (let i = 0; i < WEEKS * 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      out.push({ date: d, n: counts.get(d.toDateString()) ?? 0, future: d > today });
    }
    let run = 0;
    for (let i = out.findIndex((c) => c.date.getTime() === today.getTime()); i >= 0 && out[i].n > 0; i--) run++;
    return { cells: out, total: sessions.length, streak: run };
  }, [sessions]);

  const shade = (n: number) => (n === 0 ? 'bg-paper-subtle' : n === 1 ? 'bg-accent-300' : n === 2 ? 'bg-accent-500' : 'bg-accent-700');

  return (
    <div className="card-surface flex flex-col">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[17px] font-bold text-ink">Learning activity</h2>
          <p className="text-[13px] text-slate">Completed sessions, last 20 weeks</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-2.5 py-1 text-[12.5px] font-semibold text-accent-700">
          <Sparkles className="h-3.5 w-3.5" /> {streak}-day streak
        </span>
      </div>

      <div className="mt-5 grid grid-flow-col grid-rows-7 gap-1" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}>
        {cells.map((c, i) => (
          <span
            key={i}
            title={`${c.date.toLocaleDateString([], { day: 'numeric', month: 'short' })}: ${c.n} session${c.n === 1 ? '' : 's'}`}
            className={`heat-cell aspect-square rounded-[3px] ${c.future ? 'bg-transparent' : shade(c.n)}`}
            style={{ animationDelay: `${Math.floor(i / 7) * 25}ms` }}
          />
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between pt-5 text-[12.5px] text-slate">
        <span>
          <strong className="text-ink">{total}</strong> sessions completed
        </span>
        <span className="flex items-center gap-1.5">
          Less
          {[0, 1, 2, 3].map((n) => (
            <span key={n} className={`h-3 w-3 rounded-[3px] ${shade(n)}`} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

/** Quiet line drawing in the welcome banner: two paths that cross, like a swap. */
function WelcomeArt() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 800 260" aria-hidden="true">
      <defs>
        <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.5" fill="rgba(255,255,255,.09)" />
        </pattern>
      </defs>
      <rect width="800" height="260" fill="url(#dots)" />
      <motion.path
        d="M420 300 C 520 160, 640 220, 820 40"
        fill="none"
        stroke="rgba(255,255,255,.14)"
        strokeWidth="44"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M480 -40 C 560 120, 700 80, 820 230"
        fill="none"
        stroke="rgba(255,255,255,.08)"
        strokeWidth="28"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}
