import { FormEvent, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { X, Zap, Lock } from 'lucide-react';
import { MatchCandidateDto } from '../../features/match/matchApi.js';
import { sessionsApi } from '../../features/sessions/sessionsApi.js';

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Session scheduling step (paper ): pick a time (pre-filled from the shared
 * availability window) and send the request. Credits are only locked in escrow when
 * the teacher accepts.
 */
export function RequestSessionModal({
  candidate,
  balance,
  onClose,
}: {
  candidate: MatchCandidateDto;
  balance: number;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const initialStart = useMemo(() => {
    if (candidate.suggestedSlot) return new Date(candidate.suggestedSlot.start);
    const d = new Date(Date.now() + 24 * 3600e3);
    d.setMinutes(0, 0, 0);
    return d;
  }, [candidate]);
  const [start, setStart] = useState(toLocalInput(initialStart));
  const [duration, setDuration] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const affordable = balance >= candidate.creditCost;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const s = new Date(start);
    if (Number.isNaN(s.getTime()) || s.getTime() < Date.now()) {
      setError('Pick a start time in the future.');
      return;
    }
    setSubmitting(true);
    try {
      await sessionsApi.requestSession({
        teacherId: candidate.teacher.id,
        skillId: candidate.skill.id,
        creditAmount: candidate.creditCost,
        scheduledStart: s.toISOString(),
        scheduledEnd: new Date(s.getTime() + duration * 60000).toISOString(),
        matchScore: candidate.score,
        matchExplain: { ...candidate.explanation, rank: candidate.rank, fairnessDiscount: candidate.fairnessDiscount },
      });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      onClose();
      navigate('/sessions');
    } catch (err: any) {
      setError(err?.response?.data?.error ?? 'Could not send the request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-labelledby="req-title">
      <form onSubmit={submit} className="modal-panel card-surface w-full max-w-md space-y-4 relative shadow-overlay">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 text-slate hover:text-ink" aria-label="Close">
          <X className="w-4 h-4" />
        </button>
        <div>
          <h2 id="req-title" className="font-display font-bold text-base text-ink">Request a session</h2>
          <p className="text-xs text-slate mt-1">
            {candidate.skill.name} with <strong className="text-ink">{candidate.teacher.name}</strong>
          </p>
        </div>

        <label className="block space-y-1.5 text-xs">
          <span className="font-semibold text-ink">Start time</span>
          <input type="datetime-local" className="input w-full text-xs" value={start} onChange={(e) => setStart(e.target.value)} required />
          {candidate.suggestedSlot && <span className="text-[11px] text-slate">Pre-filled from your shared weekly availability.</span>}
        </label>

        <label className="block space-y-1.5 text-xs">
          <span className="font-semibold text-ink">Duration</span>
          <select className="input w-full text-xs" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            <option value={30}>30 minutes</option>
            <option value={60}>60 minutes</option>
            <option value={90}>90 minutes</option>
          </select>
        </label>

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs space-y-1">
          <div className="flex justify-between font-semibold text-amber-900">
            <span className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" /> Cost
            </span>
            <span>{candidate.creditCost} credits</span>
          </div>
          <div className="flex justify-between text-amber-800">
            <span>Your balance</span>
            <span>{balance} credits</span>
          </div>
          <p className="text-[11px] text-amber-800 flex items-start gap-1 pt-1">
            <Lock className="w-3 h-3 mt-0.5 shrink-0" />
            Credits move to escrow when the teacher accepts and are released only after you confirm the session.
          </p>
        </div>

        {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary text-xs">
            Cancel
          </button>
          <button type="submit" className="btn-primary text-xs" disabled={submitting || !affordable}>
            {submitting ? 'Sending...' : affordable ? 'Send request' : 'Not enough credits'}
          </button>
        </div>
      </form>
    </div>
  );
}
