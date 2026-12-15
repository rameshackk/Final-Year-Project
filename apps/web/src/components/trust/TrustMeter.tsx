import { useState } from 'react';
import { TrustBreakdown, TrustEvent } from '@skillswap/shared-types';
import { ShieldCheck, Info } from 'lucide-react';
import { TrustBreakdownModal } from './TrustBreakdownModal.js';

interface TrustMeterProps {
  breakdown?: TrustBreakdown;
  events?: TrustEvent[];
  className?: string;
}

export function TrustMeter({ breakdown, events = [], className }: TrustMeterProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  if (!breakdown) {
    return (
      <div className="p-4 bg-paper-subtle border border-slate-border rounded-card animate-pulse text-xs text-slate text-center">
        Calculating Wilson trust metrics...
      </div>
    );
  }

  const comps = breakdown.components;

  // Segment widths in percentages (max total sum = 100)
  const widthV = Math.max(0, comps.verification.weighted * 100);
  const widthQ = Math.max(0, comps.quality.weighted * 100);
  const widthC = Math.max(0, comps.reliability.weighted * 100);
  const widthR = Math.max(0, comps.volume.weighted * 100);
  const widthP = Math.max(0, Math.abs(comps.penalties.weighted * 100));

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Header with Title & Click Trigger */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-exchange" />
          <span className="font-display font-semibold text-xs text-ink uppercase tracking-wider">
            Trust Meter (Wilson C2)
          </span>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center space-x-1 text-[11px] text-exchange hover:underline font-semibold"
        >
          <span>Formula & Details</span>
          <Info className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Numerical Display */}
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline space-x-1.5">
          <span className="text-3xl font-display font-bold text-ink tabular-nums">
            {breakdown.totalScore.toFixed(0)}
          </span>
          <span className="text-xs text-slate font-medium">/ 100</span>
          {breakdown.isProvisional && (
            <span className="ml-2 px-2 py-0.5 bg-exchange-light text-exchange rounded-full text-[10px] font-bold">
              New Teacher Floor
            </span>
          )}
        </div>

        {/* Hover label readout */}
        <div className="text-[11px] text-slate truncate max-w-xs text-right font-medium">
          {hoveredSegment ? hoveredSegment : 'Hover segments for component math'}
        </div>
      </div>

      {/* Segmented Horizontal Bar */}
      <div
        onClick={() => setModalOpen(true)}
        className="w-full h-4 bg-paper-subtle border border-slate-border rounded-full flex overflow-hidden cursor-pointer hover:ring-2 hover:ring-exchange/40 transition-all p-0.5"
      >
        {/* V: Verification (Teal dark) */}
        {widthV > 0 && (
          <div
            style={{ width: `${widthV}%` }}
            onMouseEnter={() =>
              setHoveredSegment(`V: Competence Tier ${comps.verification.tier} (+${widthV.toFixed(1)} pts)`)
            }
            onMouseLeave={() => setHoveredSegment(null)}
            className="h-full bg-emerald-700 hover:brightness-110 transition-all rounded-l-full"
            title="Competence Verification"
          />
        )}

        {/* Q: Quality / Wilson Bound (Teal light) */}
        {widthQ > 0 && (
          <div
            style={{ width: `${widthQ}%` }}
            onMouseEnter={() =>
              setHoveredSegment(`Q: Wilson 95% Rating Bound (+${widthQ.toFixed(1)} pts)`)
            }
            onMouseLeave={() => setHoveredSegment(null)}
            className="h-full bg-exchange hover:brightness-110 transition-all"
            title="Rating Quality (Wilson)"
          />
        )}

        {/* C: Completion Reliability (Teal soft) */}
        {widthC > 0 && (
          <div
            style={{ width: `${widthC}%` }}
            onMouseEnter={() =>
              setHoveredSegment(`C: Completion Rate ${(comps.reliability.completionRate * 100).toFixed(0)}% (+${widthC.toFixed(1)} pts)`)
            }
            onMouseLeave={() => setHoveredSegment(null)}
            className="h-full bg-teal-500 hover:brightness-110 transition-all"
            title="Reliability & Punctuality"
          />
        )}

        {/* R: Experience Volume (Slate) */}
        {widthR > 0 && (
          <div
            style={{ width: `${widthR}%` }}
            onMouseEnter={() =>
              setHoveredSegment(`R: Session Volume Log Factor (+${widthR.toFixed(1)} pts)`)
            }
            onMouseLeave={() => setHoveredSegment(null)}
            className="h-full bg-slate-400 hover:brightness-110 transition-all"
            title="Experience Volume"
          />
        )}

        {/* P: Penalty reduction (Alert red marker) */}
        {widthP > 0 && (
          <div
            style={{ width: `${widthP}%` }}
            onMouseEnter={() =>
              setHoveredSegment(`P: Active Penalties (−${widthP.toFixed(1)} pts)`)
            }
            onMouseLeave={() => setHoveredSegment(null)}
            className="h-full bg-alert hover:brightness-110 transition-all"
            title="Penalties & Disputes"
          />
        )}
      </div>

      {/* Segment Legend */}
      <div className="grid grid-cols-5 gap-1 text-[10px] text-slate pt-1">
        <div className="flex items-center space-x-1 truncate">
          <span className="w-2 h-2 rounded-full bg-emerald-700 shrink-0" />
          <span>V (25%)</span>
        </div>
        <div className="flex items-center space-x-1 truncate">
          <span className="w-2 h-2 rounded-full bg-exchange shrink-0" />
          <span>Q (30%)</span>
        </div>
        <div className="flex items-center space-x-1 truncate">
          <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
          <span>C (20%)</span>
        </div>
        <div className="flex items-center space-x-1 truncate">
          <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
          <span>R (15%)</span>
        </div>
        <div className="flex items-center space-x-1 truncate">
          <span className="w-2 h-2 rounded-full bg-alert shrink-0" />
          <span>P (−10%)</span>
        </div>
      </div>

      {/* Modal */}
      <TrustBreakdownModal
        breakdown={breakdown}
        events={events}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
