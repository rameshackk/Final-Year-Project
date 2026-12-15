import { TrustBreakdown, TrustEvent } from '@skillswap/shared-types';
import { X, ShieldCheck, Award, History } from 'lucide-react';

interface TrustBreakdownModalProps {
  breakdown?: TrustBreakdown;
  events?: TrustEvent[];
  isOpen: boolean;
  onClose: () => void;
}

export function TrustBreakdownModal({
  breakdown,
  events = [],
  isOpen,
  onClose,
}: TrustBreakdownModalProps) {
  if (!isOpen || !breakdown) return null;

  const comps = breakdown.components;

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-xs p-4">
      <div className="modal-panel bg-paper-pure border border-slate-border rounded-card max-w-2xl w-full p-6 shadow-overlay relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-btn text-slate hover:text-ink hover:bg-paper-subtle transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-2 text-exchange mb-1">
          <ShieldCheck className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">C2: Computed Trust Engine</span>
        </div>
        <h2 className="font-display font-bold text-xl text-ink">
          Mathematical Trust Score Breakdown
        </h2>
        <p className="text-xs text-slate mt-0.5 mb-5">
          Objective statistical rating computed via Wilson 95% confidence lower-bound and 180-day half-life decay.
        </p>

        {/* Overall Score Summary */}
        <div className="p-4 bg-exchange-light/60 border border-exchange/30 rounded-card flex items-center justify-between mb-6">
          <div>
            <div className="text-xs font-semibold text-exchange">Composite Trust Score</div>
            <div className="text-3xl font-display font-bold text-ink tabular-nums mt-0.5">
              {breakdown.totalScore.toFixed(1)}{' '}
              <span className="text-xs font-normal text-slate">/ 100</span>
            </div>
            {breakdown.isProvisional && (
              <div className="mt-1 text-[11px] text-exchange font-medium flex items-center space-x-1">
                <Award className="w-3.5 h-3.5" />
                <span>Cold-start provisional floor (40.0) applied</span>
              </div>
            )}
          </div>

          <div className="text-right text-xs text-slate">
            <div className="font-mono text-[11px] bg-paper-pure px-2.5 py-1 rounded border border-slate-border">
              100 × clamp(0.25V + 0.30Q + 0.20C + 0.15R − 0.10P, 0, 1)
            </div>
          </div>
        </div>

        {/* 5 Components Table */}
        <div className="space-y-3 mb-6">
          <div className="text-xs font-semibold text-ink uppercase tracking-wider">
            Contributing Components
          </div>

          {/* V: Verification */}
          <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border flex items-center justify-between text-xs">
            <div>
              <div className="font-semibold text-ink">
                1. Competence Verification (V · 25%)
              </div>
              <div className="text-[11px] text-slate">
                Tier {comps.verification.tier} Status · Raw V = {comps.verification.value.toFixed(2)}
              </div>
            </div>
            <div className="text-right">
              <span className="tabular-nums font-bold text-exchange text-sm">
                +{(comps.verification.weighted * 100).toFixed(1)}
              </span>
              <span className="text-[10px] text-slate block">pts</span>
            </div>
          </div>

          {/* Q: Quality / Wilson */}
          <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border flex items-center justify-between text-xs">
            <div>
              <div className="font-semibold text-ink">
                2. Rating Quality (Q · 30%)
              </div>
              <div className="text-[11px] text-slate">
                Wilson 95% lower bound = {comps.quality.wilsonScore.toFixed(3)} · Raw mean: {comps.quality.rawMeanRating.toFixed(1)} ★ ({comps.quality.effectiveRatingCount.toFixed(1)} eff. ratings)
              </div>
            </div>
            <div className="text-right">
              <span className="tabular-nums font-bold text-exchange text-sm">
                +{(comps.quality.weighted * 100).toFixed(1)}
              </span>
              <span className="text-[10px] text-slate block">pts</span>
            </div>
          </div>

          {/* C: Completion Reliability */}
          <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border flex items-center justify-between text-xs">
            <div>
              <div className="font-semibold text-ink">
                3. Completion Reliability (C · 20%)
              </div>
              <div className="text-[11px] text-slate">
                Rate: {(comps.reliability.completionRate * 100).toFixed(0)}% · {comps.reliability.completedSessions} completed, {comps.reliability.noShows} no-shows, {comps.reliability.lateCancels} cancels
              </div>
            </div>
            <div className="text-right">
              <span className="tabular-nums font-bold text-exchange text-sm">
                +{(comps.reliability.weighted * 100).toFixed(1)}
              </span>
              <span className="text-[10px] text-slate block">pts</span>
            </div>
          </div>

          {/* R: Experience Volume */}
          <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border flex items-center justify-between text-xs">
            <div>
              <div className="font-semibold text-ink">
                4. Experience Volume (R · 15%)
              </div>
              <div className="text-[11px] text-slate">
                Saturating logarithmic factor: ln(1+n)/ln(26) = {comps.volume.experienceScore.toFixed(2)}
              </div>
            </div>
            <div className="text-right">
              <span className="tabular-nums font-bold text-exchange text-sm">
                +{(comps.volume.weighted * 100).toFixed(1)}
              </span>
              <span className="text-[10px] text-slate block">pts</span>
            </div>
          </div>

          {/* P: Penalties */}
          <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border flex items-center justify-between text-xs">
            <div>
              <div className="font-semibold text-ink">
                5. Penalties (P · −10%)
              </div>
              <div className="text-[11px] text-slate">
                {comps.penalties.upheldDisputes} upheld disputes, {comps.penalties.fraudFlags} fraud flags, {comps.penalties.reports} reports
              </div>
            </div>
            <div className="text-right">
              <span className="tabular-nums font-bold text-alert text-sm">
                {(comps.penalties.weighted * 100).toFixed(1)}
              </span>
              <span className="text-[10px] text-slate block">pts</span>
            </div>
          </div>
        </div>

        {/* Audit Event Trail */}
        {events.length > 0 && (
          <div className="space-y-2 pt-4 border-t border-slate-border">
            <div className="flex items-center space-x-1.5 text-xs font-semibold text-ink uppercase tracking-wider">
              <History className="w-3.5 h-3.5 text-slate" />
              <span>Trust Event Audit Trail</span>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {events.map((evt) => (
                <div
                  key={evt.id}
                  className="p-2 bg-paper-subtle border border-slate-border rounded text-[11px] flex items-center justify-between"
                >
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-ink">{evt.kind}</span>
                    <span className="text-slate">·</span>
                    <span className="text-slate">{new Date(evt.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="tabular-nums font-mono font-medium">
                    <span className={evt.delta >= 0 ? 'text-exchange' : 'text-alert'}>
                      {evt.delta >= 0 ? `+${evt.delta}` : evt.delta}
                    </span>{' '}
                    <span className="text-slate text-[10px]">→ {evt.scoreAfter}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-5 border-t border-slate-border mt-4">
          <button
            onClick={onClose}
            className="btn-primary text-xs py-2 px-4"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}
