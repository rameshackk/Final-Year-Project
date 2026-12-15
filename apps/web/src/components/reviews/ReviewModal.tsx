import { useState } from 'react';
import { useCreateReview } from '../../features/reviews/useReviews.js';
import { Star, ShieldCheck, X, CheckCircle2 } from 'lucide-react';

interface ReviewModalProps {
  sessionId: string;
  skillName: string;
  recipientName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ReviewModal({
  sessionId,
  skillName,
  recipientName,
  isOpen,
  onClose,
  onSuccess,
}: ReviewModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [displayAnon, setDisplayAnon] = useState<boolean>(true);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  const createMutation = useCreateReview();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || !comment.trim()) return;

    try {
      await createMutation.mutateAsync({
        sessionId,
        rating,
        comment: comment.trim(),
        displayAnon,
      });
      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        onSuccess?.();
        onClose();
      }, 1200);
    } catch {
      // Error handled by mutation state
    }
  };

  return (
    <div className="modal-backdrop fixed inset-0 bg-ink/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="modal-panel card-surface max-w-lg w-full p-6 space-y-5 shadow-overlay animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-slate-border pb-3">
          <div>
            <h3 className="font-display font-bold text-base text-ink">
              Rate & Review Session
            </h3>
            <p className="text-xs text-slate mt-0.5">
              {skillName} with {recipientName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate hover:text-ink text-xs font-semibold p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-exchange mx-auto animate-bounce" />
            <p className="font-display font-bold text-base text-ink">
              Review Submitted!
            </p>
            <p className="text-xs text-slate">
              Your anonymous feedback was securely recorded and fed into the Wilson Trust Engine.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Bound Anonymity Callout */}
            <div className="p-3 bg-paper-subtle rounded border border-slate-border text-xs text-slate space-y-1">
              <div className="flex items-center space-x-1.5 font-semibold text-exchange">
                <ShieldCheck className="w-4 h-4" />
                <span>Bound Anonymity Guaranteed (& Phase 7)</span>
              </div>
              <p>
                Your review is bound to your verified session to prevent spam, but your identity is{' '}
                <strong>never exposed</strong> in public feeds or API responses.
              </p>
            </div>

            {/* Star Rating Selector */}
            <div className="space-y-1.5 text-center py-2">
              <label className="text-xs font-semibold text-ink block">
                Session Rating
              </label>
              <div className="flex items-center justify-center space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-110 focus:outline-none"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        (hoverRating || rating) >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-border hover:text-slate'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-xs font-medium text-slate tabular-nums">
                {hoverRating || rating} of 5 Stars
              </span>
            </div>

            {/* Comment Textarea */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-ink">
                Your Constructive Feedback
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                required
                placeholder="Share specific feedback on clarity, pacing, exercises, or takeaways..."
                className="input w-full text-xs"
              />
            </div>

            {/* Anonymous Toggle */}
            <div className="flex items-center justify-between p-2.5 bg-paper-subtle rounded border border-slate-border text-xs">
              <div>
                <p className="font-semibold text-ink">Display as Verified Anonymous</p>
                <p className="text-[11px] text-slate">Shows as "Verified Learner" with confirmed badge</p>
              </div>
              <input
                type="checkbox"
                checked={displayAnon}
                onChange={(e) => setDisplayAnon(e.target.checked)}
                className="w-4 h-4 rounded text-exchange focus:ring-exchange"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-border">
              <button
                type="button"
                onClick={onClose}
                className="btn btn-outline text-xs px-3 py-1.5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending || !comment.trim()}
                className="btn btn-primary text-xs px-4 py-1.5"
              >
                {createMutation.isPending ? 'Submitting...' : 'Submit Anonymous Review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
