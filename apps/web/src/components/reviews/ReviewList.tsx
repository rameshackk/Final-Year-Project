import { Star, UserCheck, MessageSquare } from 'lucide-react';
import { PublicReview } from '../../features/reviews/reviewsApi.js';

interface ReviewListProps {
  reviews: PublicReview[];
  averageRating?: number;
  total?: number;
  isLoading?: boolean;
}

export function ReviewList({
  reviews,
  averageRating = 0,
  total = 0,
  isLoading = false,
}: ReviewListProps) {
  if (isLoading) {
    return <div className="p-8 text-center text-xs text-slate">Loading verified reviews...</div>;
  }

  if (reviews.length === 0) {
    return (
      <div className="card-surface p-8 text-center space-y-2">
        <MessageSquare className="w-8 h-8 text-slate/40 mx-auto" />
        <p className="font-semibold text-ink text-xs">No Reviews Yet</p>
        <p className="text-[11px] text-slate max-w-sm mx-auto">
          Reviews from completed peer sessions will appear here with guaranteed bound anonymity.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Average Rating Summary */}
      {total > 0 && (
        <div className="p-4 bg-paper-subtle rounded-card border border-slate-border flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex items-baseline space-x-1.5">
              <span className="font-display font-bold text-2xl text-ink tabular-nums">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-xs text-slate">/ 5.0</span>
            </div>
            <div className="flex items-center space-x-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(averageRating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-border'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="text-xs text-slate tabular-nums font-medium">
            Based on {total} completed {total === 1 ? 'session' : 'sessions'}
          </div>
        </div>
      )}

      {/* Review Cards */}
      <div className="divide-y divide-slate-border border border-slate-border rounded-card bg-paper overflow-hidden">
        {reviews.map((rev) => (
          <div key={rev.id} className="p-4 space-y-2 hover:bg-paper-subtle/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="badge bg-emerald-50 text-exchange border-emerald-200 flex items-center space-x-1 text-[11px]">
                  <UserCheck className="w-3 h-3" />
                  <span>{rev.displayAuthor}</span>
                </span>
                <span className="text-[10px] text-slate font-mono">
                  • Bound Verification ID: #{rev.id.slice(-6)}
                </span>
              </div>
              <div className="flex items-center space-x-1 text-xs text-slate tabular-nums">
                <div className="flex items-center space-x-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3 h-3 ${
                        star <= rev.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-border'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-slate ml-1">
                  {new Date(rev.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>

            <p className="text-xs text-ink leading-relaxed">{rev.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
