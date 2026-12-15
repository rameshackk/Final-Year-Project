import { FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Filter, Search, Scale, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell.js';
import { MatchCard } from '../../components/match/MatchCard.js';
import { RequestSessionModal } from '../../components/match/RequestSessionModal.js';
import { useMatches, useDiscover } from '../../features/match/useMatches.js';
import { MatchCandidateDto, MatchParams } from '../../features/match/matchApi.js';
import { useSkills } from '../../features/skills/useSkills.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { cn } from '../../lib/cn.js';

const FILTER_LABELS: Record<string, string> = {
  offTopic: 'Off-topic (outside relevance band)',
  inactiveOrSelf: 'Inactive account',
  lowTrust: 'Below your trust threshold',
  levelMismatch: 'Teaching level below your target',
  unaffordable: 'Costs more than your balance',
  noAvailabilityOverlap: 'No shared weekly availability',
  collusionCap: 'Pair session cap reached (30 days)',
  teacherAtCreditCap: 'Teacher at the anti-hoarding credit cap',
};

const LEVELS = ['Complete beginner', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];

/**
 * Paper -: skill discovery plus the hybrid matching pipeline
 * (semantic candidates -> rule-based filters -> weighted score -> fairness re-rank).
 */
export function FindTeachers() {
  const { user } = useAuth();
  const { skills } = useSkills();
  const [tab, setTab] = useState<'match' | 'browse'>('match');
  const [q, setQ] = useState('');
  const [skillId, setSkillId] = useState('');
  const [targetLevel, setTargetLevel] = useState(1);
  const [minTrust, setMinTrust] = useState(40);
  const [fairness, setFairness] = useState(true);
  const [params, setParams] = useState<MatchParams | null>(null);
  const [requesting, setRequesting] = useState<MatchCandidateDto | null>(null);
  const [browseQ, setBrowseQ] = useState('');
  const [browseCategory, setBrowseCategory] = useState('');
  const [browseParams, setBrowseParams] = useState<{ q?: string; category?: string }>({});

  const match = useMatches(params);
  const discover = useDiscover(browseParams);

  const runMatch = (e?: FormEvent, override?: Partial<MatchParams>) => {
    e?.preventDefault();
    setTab('match');
    setParams({
      q: q.trim() || undefined,
      skillId: skillId || undefined,
      targetLevel,
      minTrust,
      fairness,
      limit: 10,
      ...override,
    });
  };

  const [searchParams] = useSearchParams();
  const urlQ = searchParams.get('q');
  useEffect(() => {
    if (urlQ) {
      setQ(urlQ);
      runMatch(undefined, { q: urlQ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);

  const data = match.data;
  const errorMessage = (match.error as any)?.response?.data?.error ?? (match.error as Error | null)?.message;

  return (
    <AppShell title="Find Teachers">
      <div className="space-y-6 max-w-6xl">
        <section className="card-surface space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <h1 className="font-display font-extrabold text-xl text-ink tracking-tight">What do you want to learn?</h1>
              <p className="text-sm text-slate mt-1 max-w-2xl">Plain words work best, like you would ask a friend.</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
              {(['match', 'browse'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-lg text-xs font-semibold',
                    tab === t ? 'bg-white text-teal-900 shadow-xs' : 'text-slate-500 hover:text-ink'
                  )}
                >
                  {t === 'match' ? 'Smart match' : 'Browse all skills'}
                </button>
              ))}
            </div>
          </div>

          {tab === 'match' ? (
            <form onSubmit={runMatch} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    className="input w-full pl-9 text-sm"
                    placeholder='e.g. "I want to play songs on an acoustic instrument"'
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    aria-label="Describe what you want to learn"
                  />
                </div>
                <button type="submit" className="btn-primary text-sm flex items-center gap-2 justify-center">
                  <Sparkles className="w-4 h-4" /> Find matches
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Skill (optional)</span>
                  <select className="input w-full text-xs" value={skillId} onChange={(e) => setSkillId(e.target.value)}>
                    <option value="">Any skill</option>
                    {(skills ?? []).map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Level I want to reach</span>
                  <select className="input w-full text-xs" value={targetLevel} onChange={(e) => setTargetLevel(Number(e.target.value))}>
                    {LEVELS.map((l, i) => (
                      <option key={l} value={i + 1}>
                        {i + 1}. {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 flex justify-between">
                    <span>Minimum trust</span>
                    <span className="tabular-nums text-teal-700">{minTrust}</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={minTrust}
                    onChange={(e) => setMinTrust(Number(e.target.value))}
                    className="w-full accent-teal-700"
                    aria-label="Minimum trust score"
                  />
                </label>
                <label className="flex items-center gap-2 pt-5 cursor-pointer">
                  <input type="checkbox" checked={fairness} onChange={(e) => setFairness(e.target.checked)} className="accent-teal-700" />
                  <span className="font-semibold text-slate-700">Fair exposure re-ranking</span>
                </label>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setBrowseParams({ q: browseQ.trim() || undefined, category: browseCategory || undefined });
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                className="input flex-1 text-sm"
                placeholder="Search listings by meaning, e.g. placement interview prep"
                value={browseQ}
                onChange={(e) => setBrowseQ(e.target.value)}
              />
              <select className="input text-xs sm:w-56" value={browseCategory} onChange={(e) => setBrowseCategory(e.target.value)}>
                <option value="">All categories</option>
                {(discover.data?.categories ?? []).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <button type="submit" className="btn-primary text-sm">
                Search
              </button>
            </form>
          )}
        </section>

        {tab === 'match' && (
          <>
            {data && !data.learner.canLearn && (
              <Banner tone="rose">{data.learner.policyNote}</Banner>
            )}
            {data && !data.learner.hasAvailability && (
              <Banner tone="amber">
                Add your weekly availability in <Link to="/settings" className="underline font-semibold">Profile settings</Link> so we can
                filter out teachers you could never meet and suggest a time slot.
              </Banner>
            )}

            {!params ? (
              <EmptyState onPick={(text) => { setQ(text); runMatch(undefined, { q: text }); }} />
            ) : match.isLoading ? (
              <div className="card-surface text-center text-xs text-slate py-12">Running the matching pipeline...</div>
            ) : match.isError ? (
              <Banner tone="rose">{errorMessage}</Banner>
            ) : data ? (
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
                <div className="space-y-4">
                  <p className="text-xs text-slate">
                    Showing {data.candidates.length} teacher{data.candidates.length === 1 ? '' : 's'} for "{data.query.text}"
                  </p>
                  {data.candidates.length === 0 ? (
                    <div className="card-surface text-center py-10 space-y-2">
                      <AlertTriangle className="w-6 h-6 mx-auto text-amber-500" />
                      <p className="text-sm font-bold text-ink">No teacher passed every filter</p>
                      <p className="text-xs text-slate">Try lowering the trust threshold, choosing a lower target level or widening your availability.</p>
                    </div>
                  ) : (
                    data.candidates.map((c) => <MatchCard key={c.offerId} c={c} onRequest={setRequesting} />)
                  )}
                </div>
                <PipelinePanel data={data} />
              </div>
            ) : null}
          </>
        )}

        {tab === 'browse' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {discover.isLoading && <div className="text-xs text-slate">Loading listings...</div>}
            {discover.data?.results.map((r) => (
              <div key={r.offerId} className="card-surface p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="badge bg-teal-50 text-teal-800 border-teal-600/20">{r.skill.category}</span>
                  {r.similarityPct !== null && <span className="text-[11px] text-slate">{r.similarityPct}% relevant</span>}
                </div>
                <h3 className="font-display font-bold text-sm text-ink">{r.headline}</h3>
                <p className="text-xs text-slate-600 line-clamp-3">{r.description}</p>
                <div className="flex items-center justify-between text-[11px] text-slate pt-1">
                  <span>
                    <strong className="text-ink">{r.teacher.name}</strong> · trust {r.teacher.trustScore.toFixed(0)} · {r.creditCost} credits
                  </span>
                </div>
                <button
                  onClick={() => {
                    setSkillId(r.skill.id);
                    runMatch(undefined, { skillId: r.skill.id });
                  }}
                  className="btn-secondary text-xs w-full"
                >
                  Match me for {r.skill.name}
                </button>
              </div>
            ))}
            {discover.data && discover.data.results.length === 0 && (
              <div className="text-xs text-slate">No verified listings match that search yet.</div>
            )}
          </div>
        )}
      </div>

      {requesting && (
        <RequestSessionModal candidate={requesting} balance={data?.learner.balance ?? user?.creditBalance ?? 0} onClose={() => setRequesting(null)} />
      )}
    </AppShell>
  );
}

function Banner({ tone, children }: { tone: 'rose' | 'amber'; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        'p-3.5 rounded-xl border text-xs',
        tone === 'rose' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-amber-50 border-amber-200 text-amber-900'
      )}
    >
      {children}
    </div>
  );
}

const EXAMPLES = [
  'I want to play songs on an acoustic guitar',
  'Help me crack DSA questions for placements',
  'Speak English confidently in interviews',
  'Build a REST API in Python',
  'Make posters for our college fest',
];

function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  const steps = [
    { icon: Sparkles, title: 'Matched by meaning', text: 'Your words are compared with every verified listing.' },
    { icon: Filter, title: 'Filtered to bookable', text: 'Right level, enough credits, a shared free slot.' },
    { icon: Scale, title: 'Fair to newcomers', text: 'Busy teachers are nudged down so new ones get seen.' },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-bold text-ink">Not sure what to type? Try one of these</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onPick(ex)}
              className="rounded-full border border-accent-200 bg-white px-4 py-2 text-sm text-accent-900 shadow-2xs transition-colors hover:border-accent-400 hover:bg-accent-50"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
      <ol className="grid gap-px overflow-hidden rounded-card border border-slate-border bg-slate-border md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-3 bg-paper-pure p-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-100 text-accent-700">
              <Icon className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">
                <span className="tabular-nums text-accent-600">{i + 1}.</span> {title}
              </span>
              <span className="mt-0.5 block text-[13px] text-slate">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PipelinePanel({ data }: { data: NonNullable<ReturnType<typeof useMatches>['data']> }) {
  const d = data.diagnostics;
  const stages = [
    { label: 'Verified listings considered', value: d.offersConsidered },
    { label: 'Semantic candidate pool', value: d.semanticPool },
    { label: 'Passed all filters', value: d.passedFilters },
    { label: 'Shown after fair re-ranking', value: data.candidates.length },
  ];
  const max = Math.max(1, ...stages.map((s) => s.value));
  const removed = Object.entries(d.filteredOut).filter(([, v]) => v > 0);
  return (
    <aside className="card-surface p-5 space-y-4 text-xs lg:sticky lg:top-4">
      <h2 className="font-display font-bold text-sm text-ink flex items-center gap-2">
        <Filter className="w-4 h-4 text-teal-700" /> Pipeline for this search
      </h2>
      <div className="space-y-2">
        {stages.map((s) => (
          <div key={s.label}>
            <div className="flex justify-between text-slate-700">
              <span>{s.label}</span>
              <span className="tabular-nums font-semibold text-ink">{s.value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 mt-1">
              <div className="h-1.5 rounded-full bg-teal-600" style={{ width: `${(s.value / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      {removed.length > 0 && (
        <div className="space-y-1.5">
          <div className="font-semibold text-ink">Filtered out</div>
          {removed.map(([k, v]) => (
            <div key={k} className="flex justify-between text-slate-600">
              <span>{FILTER_LABELS[k] ?? k}</span>
              <span className="tabular-nums">{v}</span>
            </div>
          ))}
        </div>
      )}
      <div className="pt-2 border-t border-slate-border space-y-1.5 text-slate-600">
        <div className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-accent-600" /> New-teacher share in results:{' '}
          <strong className="text-ink">{Math.round(d.newTeacherShare * 100)}%</strong>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> Trust threshold {data.query.minTrust}, target level {data.query.targetLevel}
        </div>
        <div>Fairness re-ranking {data.query.fairness ? 'on' : 'off'}</div>
      </div>
    </aside>
  );
}
