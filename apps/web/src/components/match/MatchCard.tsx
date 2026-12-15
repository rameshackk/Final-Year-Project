import { useState } from 'react';
import { CalendarClock, ChevronDown, ChevronUp, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { MatchCandidateDto } from '../../features/match/matchApi.js';
import { cn } from '../../lib/cn.js';

const COMPONENT_META: Array<{ key: keyof MatchCandidateDto['explanation']['components']; label: string; color: string; weight: number }> = [
  { key: 'similarity', label: 'Semantic similarity', color: 'bg-teal-600', weight: 0.45 },
  { key: 'trust', label: 'Trust score', color: 'bg-emerald-500', weight: 0.3 },
  { key: 'availability', label: 'Availability overlap', color: 'bg-sky-500', weight: 0.15 },
  { key: 'levelFit', label: 'Level fit', color: 'bg-amber-500', weight: 0.1 },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function MatchCard({ c, onRequest }: { c: MatchCandidateDto; onRequest: (c: MatchCandidateDto) => void }) {
  const [open, setOpen] = useState(false);
  const e = c.explanation;
  const total = Object.values(e.components).reduce((a, b) => a + b, 0) || 1;

  return (
    <article className="card-surface p-5 space-y-4 hover:border-teal-500/40 transition-colors">
      <header className="flex items-start gap-3.5">
        <div className="w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-teal-700 to-teal-500 text-white font-bold text-sm flex items-center justify-center">
          {c.teacher.avatarUrl ? (
            <img src={c.teacher.avatarUrl} alt="" className="w-full h-full rounded-xl object-cover" />
          ) : (
            initials(c.teacher.name)
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500">#{c.rank}</span>
            <h3 className="font-display font-bold text-sm text-ink truncate">{c.headline}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate">
            <span className="font-semibold text-ink">{c.teacher.name}</span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-teal-600" /> Trust {e.trustScore.toFixed(0)}
            </span>
            <span>Tier {c.teacher.verificationTier}</span>
            <span>{c.skill.name}</span>
            <span>Level {c.proficiency}/5</span>
            {c.isNewTeacher && (
              <span className="badge bg-violet-50 text-violet-700 border-violet-200">New teacher</span>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xl font-extrabold font-display text-teal-800 tabular-nums">{Math.round(c.score * 100)}</div>
          <div className="text-[10px] text-slate">match score</div>
        </div>
      </header>

      <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>

      {/* Stacked contribution bar */}
      <div className="space-y-1.5">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100" aria-label="Score breakdown">
          {COMPONENT_META.map((m) => (
            <div key={m.key} className={m.color} style={{ width: `${(e.components[m.key] / total) * 100}%` }} title={m.label} />
          ))}
        </div>
        <p className="text-[11px] text-slate-600 flex items-start gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
          <span>{e.reason}</span>
        </p>
      </div>

      {open && (
        <div className="rounded-xl border border-slate-border bg-paper-subtle/60 p-3.5 space-y-2 text-[11px]">
          {COMPONENT_META.map((m) => (
            <div key={m.key} className="flex items-center gap-2">
              <span className={cn('w-2 h-2 rounded-full', m.color)} />
              <span className="flex-1 text-slate-700">
                {m.label} <span className="text-slate">(weight {m.weight})</span>
              </span>
              <span className="tabular-nums font-semibold text-ink">+{e.components[m.key].toFixed(3)}</span>
            </div>
          ))}
          <div className="border-t border-slate-border pt-2 flex justify-between text-slate-700">
            <span>Raw score</span>
            <span className="tabular-nums font-semibold">{c.rawScore.toFixed(3)}</span>
          </div>
          <div className="flex justify-between text-slate-700">
            <span>
              Fairness exposure factor ({e.recentSessions7d} sessions, {e.recentImpressions7d} views in 7 days)
            </span>
            <span className="tabular-nums font-semibold">x {c.fairnessDiscount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-700">
            <span>Weekly overlap with your availability</span>
            <span className="tabular-nums font-semibold">
              {e.overlappingMinutes === null ? 'not set' : `${Math.round(e.overlappingMinutes / 60)} h`}
            </span>
          </div>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-3 text-[11px] text-slate">
          <span className="flex items-center gap-1 font-bold text-credit">
            <Zap className="w-3.5 h-3.5" /> {c.creditCost} credits / session
          </span>
          {c.suggestedSlot && (
            <span className="flex items-center gap-1">
              <CalendarClock className="w-3.5 h-3.5 text-sky-600" />
              {new Date(c.suggestedSlot.start).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setOpen(!open)} className="btn-ghost text-[11px] flex items-center gap-1">
            Why this match {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          <button onClick={() => onRequest(c)} className="btn-primary text-xs py-2">
            Request session
          </button>
        </div>
      </footer>
    </article>
  );
}
