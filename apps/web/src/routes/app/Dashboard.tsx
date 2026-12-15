import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarCheck2, CheckCircle2, Clock3, Inbox, Plus, ShieldAlert } from 'lucide-react';
import { SessionState, type Session } from '@skillswap/shared-types';
import { AppShell } from '../../components/layout/AppShell.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { useSessions } from '../../features/sessions/useSessions.js';
import { SkillCard } from '../../components/skills/SkillCard.js';
import { SkillForm } from '../../components/skills/SkillForm.js';
import { CountUp } from '../../components/common/CountUp.js';

const EASE = [0.16, 1, 0.3, 1] as const;
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type PeriodKey = 'month' | '3m' | '6m' | '1y';
const PERIODS: { key: PeriodKey; label: string; days: number; goal: number }[] = [
  { key: 'month', label: 'Month', days: 30, goal: 4 },
  { key: '3m', label: '3 Months', days: 90, goal: 12 },
  { key: '6m', label: '6 Months', days: 180, goal: 24 },
  { key: '1y', label: '1 Year', days: 365, goal: 48 },
];

const OPEN = new Set<string>([SessionState.REQUESTED, SessionState.ACCEPTED, SessionState.SCHEDULED, SessionState.IN_PROGRESS, SessionState.AWAITING_CONFIRMATION]);
const DONE = new Set<string>([SessionState.COMPLETED, SessionState.RESOLVED_TEACHER, SessionState.RESOLVED_LEARNER]);
const NOT_ACCEPTED = new Set<string>([SessionState.REQUESTED, SessionState.DECLINED, SessionState.CANCELLED]);

function dateOf(s: Session) {
  const t = s.scheduledStart ?? s.confirmedAt ?? s.endedAt;
  return t ? new Date(t) : null;
}

function hoursOf(s: Session) {
  if (s.scheduledStart && s.scheduledEnd) {
    const h = (new Date(s.scheduledEnd).getTime() - new Date(s.scheduledStart).getTime()) / 3.6e6;
    if (h > 0 && h < 12) return h;
  }
  return 1;
}

function formatMinutes(m: number) {
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  return `${((h + 11) % 12) + 1}:${mm} ${h >= 12 ? 'PM' : 'AM'}`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

export function Dashboard() {
  const { user } = useAuth();
  const { offers, deleteOffer, isLoading } = useSkills();
  const { sessions } = useSessions({ limit: 100 });
  const [isSkillFormOpen, setIsSkillFormOpen] = useState(false);
  const [period, setPeriod] = useState<PeriodKey>('month');
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setIsSkillFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const p = PERIODS.find((x) => x.key === period)!;
  const availability = [...(user?.availability ?? [])].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMin - b.startMin);

  const stats = useMemo(() => {
    const now = new Date();
    const from = new Date(now.getTime() - p.days * 864e5);
    const inPeriod = sessions.filter((s) => {
      const d = dateOf(s);
      return !d || d >= from || OPEN.has(s.state);
    });
    const done = inPeriod.filter((s) => DONE.has(s.state));
    const open = inPeriod.filter((s) => OPEN.has(s.state));
    const learned = done.filter((s) => s.learnerId === user?.id).reduce((a, s) => a + hoursOf(s), 0);
    const taught = done.filter((s) => s.teacherId === user?.id).reduce((a, s) => a + hoursOf(s), 0);
    const earned = done.filter((s) => s.teacherId === user?.id).reduce((a, s) => a + (s.creditAmount ?? 0), 0);
    const accepted = inPeriod.filter((s) => !NOT_ACCEPTED.has(s.state)).length;
    const asked = inPeriod.filter((s) => s.state !== SessionState.CANCELLED).length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 864e5);
    let dueToday = 0;
    let pastDue = 0;
    for (const s of open) {
      const d = s.scheduledStart ? new Date(s.scheduledStart) : null;
      if (!d) continue;
      if (d >= today && d < tomorrow) dueToday++;
      else if (d < today && s.state !== SessionState.REQUESTED) pastDue++;
    }

    const perSkillGoal = p.goal / 2;
    const map = new Map<string, { name: string; sessions: number; done: number; credits: number; hours: number }>();
    for (const s of inPeriod) {
      const key = s.skill?.name ?? 'Other';
      const row = map.get(key) ?? { name: key, sessions: 0, done: 0, credits: 0, hours: 0 };
      row.sessions++;
      if (DONE.has(s.state)) {
        row.done++;
        row.credits += s.creditAmount ?? 0;
        row.hours += hoursOf(s);
      }
      map.set(key, row);
    }
    const bySkill = [...map.values()].sort((a, b) => b.hours - a.hours || b.sessions - a.sessions).slice(0, 5);
    const top = bySkill[0];

    const recent = [...inPeriod].sort((a, b) => (dateOf(b)?.getTime() ?? 0) - (dateOf(a)?.getTime() ?? 0)).slice(0, 4);
    const count = (st: string) => inPeriod.filter((s) => s.state === st).length;

    return {
      total: inPeriod.length,
      learned: round1(learned),
      taught: round1(taught),
      earned,
      done: done.length,
      open: open.length,
      accepted,
      asked,
      dueToday,
      pastDue,
      bySkill,
      perSkillGoal,
      top,
      recent,
      requested: count(SessionState.REQUESTED),
      scheduled: count(SessionState.SCHEDULED) + count(SessionState.ACCEPTED),
      disputed: count(SessionState.DISPUTED),
    };
  }, [sessions, user?.id, p]);

  const activeSkills = offers.filter((o) => o.isVerified).length;
  const growing = stats.done > 0;

  return (
    <AppShell header={false}>
      <div className="space-y-7">
        {/* Greeting + period */}
        <section className="flex flex-wrap items-end justify-between gap-5">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
            <h1 className="font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[44px]">
              {greeting()}. Your learning is{' '}
              <span className="text-accent-500">{growing ? 'growing.' : 'ready to start.'}</span>
            </h1>
            <p className="mt-3 text-[15.5px] text-slate">
              {stats.pastDue === 0 ? 'No sessions past due.' : `${stats.pastDue} session${stats.pastDue === 1 ? '' : 's'} past due.`}{' '}
              <strong className="font-semibold text-ink">{stats.dueToday}</strong> due today.
            </p>
          </motion.div>

          <div className="flex rounded-full bg-white p-1.5 shadow-[0_1px_2px_rgba(15,34,64,.06),0_8px_24px_-12px_rgba(15,34,64,.18)]">
            {PERIODS.map((x) => (
              <button
                key={x.key}
                onClick={() => setPeriod(x.key)}
                className={`relative rounded-full px-4 py-2 text-[13.5px] font-semibold transition-colors sm:px-5 ${
                  period === x.key ? 'text-white' : 'text-slate hover:text-ink'
                }`}
              >
                {period === x.key && (
                  <motion.span
                    layoutId="period-pill"
                    className="absolute inset-0 rounded-full bg-gradient-to-b from-[#2F8F6A] to-[#1B6B50]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{x.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* KPI row */}
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-[1.55fr_1fr_1fr_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="navy-glow relative overflow-hidden rounded-card p-7 text-white sm:col-span-2 xl:col-span-1"
          >
            <p className="text-[12px] font-semibold uppercase tracking-[0.22em] text-white/60">Credit balance</p>
            <div className="mt-3 flex items-baseline gap-2">
              <CountUp value={user?.creditBalance ?? 0} className="font-display text-[56px] font-semibold leading-none tabular-nums" />
              <span className="text-[16px] text-white/70">credits</span>
            </div>
            <div className="mt-7 grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
              <HeroStat label="Earned this period" value={stats.earned} />
              <HeroStat label="Active skills" value={activeSkills} />
              <HeroStat label="Trust score" value={Math.round(user?.trustScore ?? 0)} />
            </div>
          </motion.div>

          <KpiCard delay={0.06} to="/sessions" label="Hours learned" value={stats.learned} goal={p.goal} unit="h" />
          <KpiCard delay={0.12} to="/sessions" label="Hours taught" value={stats.taught} goal={p.goal} unit="h" />
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.6, ease: EASE }}>
            <Link to="/sessions" className="lift card-surface flex h-full flex-col p-6">
              <span className="text-[14px] font-semibold text-slate">Requests accepted</span>
              <span className="mt-3 font-display text-[44px] font-semibold leading-none tabular-nums text-ink">
                <CountUp value={pct(stats.accepted, stats.asked)} />%
              </span>
              <span className="mt-4 inline-flex w-fit rounded-full bg-accent-50 px-3 py-1 text-[12.5px] font-semibold text-accent-700">
                {stats.accepted} of {stats.asked} accepted
              </span>
              <span className="mt-auto inline-flex items-center gap-1 pt-5 text-[13.5px] font-semibold text-accent-700">
                Details <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </motion.div>
        </section>

        {/* Table, stages, desk */}
        <section className="grid gap-5 xl:grid-cols-[1.6fr_1.05fr_1fr]">
          <div className="card-surface overflow-hidden p-0">
            <div className="flex items-center justify-between px-6 pb-3 pt-5">
              <h2 className="font-display text-[21px] font-semibold text-ink">My skills vs goal</h2>
              <Link to="/sessions" className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-accent-700">
                Details <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[14px]">
                <thead>
                  <tr className="border-y border-slate-border bg-paper text-[12px] font-semibold uppercase tracking-[0.12em] text-slate">
                    <th className="px-6 py-3">Skill</th>
                    <th className="px-3 py-3 text-right">Sessions</th>
                    <th className="px-3 py-3 text-right">Done</th>
                    <th className="px-3 py-3 text-right">Credits</th>
                    <th className="px-6 py-3">vs goal</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.bySkill.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-slate">
                        No sessions in this period yet.{' '}
                        <Link to="/match" className="font-semibold text-accent-700">
                          Find a teacher
                        </Link>
                      </td>
                    </tr>
                  ) : (
                    stats.bySkill.map((r, i) => {
                      const v = pct(r.hours, stats.perSkillGoal);
                      return (
                        <tr key={r.name} className="border-b border-slate-border/70 last:border-0">
                          <td className="px-6 py-3.5 font-semibold text-ink">{r.name}</td>
                          <td className="px-3 py-3.5 text-right tabular-nums text-slate">{r.sessions}</td>
                          <td className="px-3 py-3.5 text-right tabular-nums text-slate">{r.done}</td>
                          <td className="px-3 py-3.5 text-right tabular-nums text-slate">{r.credits}</td>
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="h-2 w-full min-w-[80px] overflow-hidden rounded-full bg-accent-50">
                                <motion.span
                                  className={`block h-full rounded-full ${v >= 50 ? 'bg-accent-500' : 'bg-[#E5484D]'}`}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${Math.max(3, Math.min(100, v))}%` }}
                                  transition={{ delay: 0.2 + i * 0.07, duration: 0.9, ease: EASE }}
                                />
                              </span>
                              <span className="w-10 text-right text-[13px] font-semibold tabular-nums text-ink">{v}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card-surface flex flex-col p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[21px] font-semibold text-ink">Session stages</h2>
              <Link to="/sessions" className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-accent-700">
                Details <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <p className="mt-1 text-[13px] text-slate">{stats.total} sessions this period</p>
            <div className="mt-5 flex h-4 overflow-hidden rounded-full bg-paper">
              <motion.span
                className="h-full bg-accent-500"
                initial={{ width: 0 }}
                animate={{ width: `${pct(stats.done, stats.total)}%` }}
                transition={{ duration: 0.9, ease: EASE }}
              />
              <motion.span
                className="h-full bg-tealx"
                initial={{ width: 0 }}
                animate={{ width: `${pct(stats.open, stats.total)}%` }}
                transition={{ delay: 0.1, duration: 0.9, ease: EASE }}
              />
            </div>
            <div className="mt-5 space-y-3">
              <StageRow color="bg-accent-500" label="Completed" value={stats.done} total={stats.total} />
              <StageRow color="bg-tealx" label="Open" value={stats.open} total={stats.total} />
              <StageRow color="bg-slate-border" label="Other" value={stats.total - stats.done - stats.open} total={stats.total} />
            </div>
            <div className="mt-auto rounded-2xl bg-accent-50 px-4 py-3 text-[13.5px] text-accent-800">
              <span className="font-semibold">Top skill:</span> {stats.top ? `${stats.top.name}, ${round1(stats.top.hours)}h done` : 'none yet'}
            </div>
          </div>

          <div className="card-surface flex flex-col p-6">
            <h2 className="font-display text-[21px] font-semibold text-ink">Sessions desk</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <DeskTile icon={Inbox} label="Requested" value={stats.requested} />
              <DeskTile icon={CalendarCheck2} label="Scheduled" value={stats.scheduled} />
              <DeskTile icon={CheckCircle2} label="Completed" value={stats.done} tone="green" />
              <DeskTile icon={ShieldAlert} label="Disputed" value={stats.disputed} tone="red" />
            </div>
            <ul className="mt-5 space-y-3">
              {stats.recent.length === 0 && <li className="text-[13.5px] text-slate">Nothing recent.</li>}
              {stats.recent.map((s) => {
                const teaching = s.teacherId === user?.id;
                const other = teaching ? s.learner : s.teacher;
                const d = dateOf(s);
                return (
                  <li key={s.id}>
                    <Link to="/sessions" className="flex items-center gap-3 rounded-xl transition-colors hover:bg-paper">
                      <Clock3 className="h-4 w-4 shrink-0 text-accent-500" />
                      <span className="min-w-0 flex-1 truncate text-[13px]">
                        <span className="font-semibold uppercase tracking-[0.06em] text-ink">{s.skill?.name ?? 'Session'}</span>
                        <span className="text-slate"> · with {other?.name ?? 'a classmate'}</span>
                      </span>
                      <span className="shrink-0 text-[12.5px] text-slate">
                        {d ? d.toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'TBD'}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Skills you teach */}
        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-[24px] font-semibold text-ink">Skills you teach</h2>
              <p className="text-[13.5px] text-slate">A skill goes live once you pass its quiz or a certificate is approved.</p>
            </div>
            <button onClick={() => setIsSkillFormOpen(true)} className="btn-primary text-[13.5px]">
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
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-50 text-accent-600 transition-transform group-hover:scale-110">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="mt-3 font-semibold text-ink">{offers.length ? 'Teach another skill' : 'Teach your first skill'}</span>
                <span className="mt-1 text-[13px] text-slate">Earn a credit for every hour you teach</span>
              </button>
            </div>
          )}
        </section>

        {/* Availability */}
        <section className="card-surface">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[21px] font-semibold text-ink">When you are free</h2>
              <p className="text-[13px] text-slate">The matcher only suggests people free at the same time</p>
            </div>
            <Link to="/settings" className="text-[13.5px] font-semibold text-accent-700">
              Edit times
            </Link>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {DAYS_SHORT.map((d, day) => {
              const slots = availability.filter((s) => s.dayOfWeek === day);
              return (
                <div key={d} className="min-w-0">
                  <div className="mb-2 text-center text-[12.5px] font-semibold text-slate">{d}</div>
                  <div className="flex min-h-[64px] flex-col gap-1.5 rounded-2xl bg-paper p-1.5">
                    {slots.map((s) => (
                      <span
                        key={s.id ?? `${s.dayOfWeek}-${s.startMin}`}
                        className="truncate rounded-xl bg-accent-600 px-1.5 py-1.5 text-center text-[11.5px] font-semibold text-white"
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

function HeroStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <CountUp value={value} className="block font-display text-[26px] font-semibold leading-none tabular-nums" />
      <span className="mt-1.5 block text-[12.5px] leading-snug text-white/60">{label}</span>
    </div>
  );
}

function KpiCard({ to, label, value, goal, unit, delay }: { to: string; label: string; value: number; goal: number; unit: string; delay: number }) {
  const v = pct(value, goal);
  const low = v < 50;
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.6, ease: EASE }}>
      <Link to={to} className="lift card-surface flex h-full flex-col p-6">
        <span className="text-[14px] font-semibold text-slate">{label}</span>
        <span className="mt-3 flex items-baseline gap-1">
          <span className="font-display text-[44px] font-semibold leading-none tabular-nums text-ink">{value}</span>
          <span className="text-[16px] text-slate">{unit}</span>
        </span>
        <span className="mt-4 flex items-center gap-2 text-[12.5px] text-slate">
          <span className={`rounded-full px-2.5 py-1 font-semibold ${low ? 'bg-[#FDECEE] text-[#C2283A]' : 'bg-accent-50 text-accent-700'}`}>{v}%</span>
          of {goal}h goal
        </span>
        <span className="mt-auto inline-flex items-center gap-1 pt-5 text-[13.5px] font-semibold text-accent-700">
          Details <ArrowRight className="h-4 w-4" />
        </span>
      </Link>
    </motion.div>
  );
}

function StageRow({ color, label, value, total }: { color: string; label: string; value: number; total: number }) {
  return (
    <div className="flex items-center gap-3 text-[13.5px]">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      <span className="flex-1 text-slate">{label}</span>
      <span className="font-semibold tabular-nums text-ink">{value}</span>
      <span className="w-10 text-right tabular-nums text-slate">{pct(value, total)}%</span>
    </div>
  );
}

function DeskTile({ icon: Icon, label, value, tone }: { icon: typeof Inbox; label: string; value: number; tone?: 'green' | 'red' }) {
  const cls =
    tone === 'green' ? 'bg-accent-50 text-accent-700' : tone === 'red' ? 'bg-[#FDECEE] text-[#C2283A]' : 'bg-paper text-ink';
  return (
    <Link to="/sessions" className={`lift rounded-2xl p-4 ${cls}`}>
      <Icon className="h-4 w-4 opacity-70" />
      <span className="mt-2 block font-display text-[28px] font-semibold leading-none tabular-nums">{value}</span>
      <span className="mt-1 block text-[12.5px] font-medium opacity-80">{label}</span>
    </Link>
  );
}
