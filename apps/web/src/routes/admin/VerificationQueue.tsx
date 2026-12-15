import { useState, useEffect } from 'react';
import { AppShell } from '../../components/layout/AppShell.js';
import { skillsApi } from '../../features/skills/skillsApi.js';
import { ShieldCheck, Check, X, FileText, ExternalLink, Clock } from 'lucide-react';

export function VerificationQueue() {
  const [verifications, setVerifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewNote, setReviewNote] = useState<Record<string, string>>({});
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchQueue = async () => {
    setIsLoading(true);
    try {
      const data = await skillsApi.getAdminVerifications();
      setVerifications(data);
    } catch (err) {
      console.error('Failed to load verification queue:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setActionLoading(id);
    try {
      await skillsApi.reviewVerification(id, status, reviewNote[id] || undefined);
      await fetchQueue();
    } catch (err) {
      console.error('Review action failed:', err);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <AppShell title="Admin Verification Queue">
      <div className="space-y-8">
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-teal-50/50 border border-teal-200/60 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-teal-500/10 via-emerald-500/5 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/10 text-teal-800 border border-teal-600/25 shadow-2xs backdrop-blur-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>C1 Competence Quality Gate</span>
                <span className="w-1 h-1 rounded-full bg-teal-600" />
                <span className="text-[11px] text-teal-700 font-medium">Credential & Certificate Audit</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink tracking-tight">
                Teacher Verification Queue
              </h1>
              <p className="text-slate-500 text-xs max-w-xl leading-relaxed">
                Inspect submitted credentials and approve or reject competence claims to unlock Tier 2 teaching privileges and Wilson rating calculations.
              </p>
            </div>

            <div className="flex items-center space-x-3 self-start md:self-auto shrink-0">
              <div className="px-4 py-2 bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs">
                Pending Review: <strong className="text-teal-800 font-bold tabular-nums ml-1 text-sm">{verifications.length}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Verification Items List */}
        {isLoading ? (
          <div className="card-surface py-12 text-center text-xs text-slate">
            Loading verification queue...
          </div>
        ) : verifications.length === 0 ? (
          <div className="card-surface py-12 text-center space-y-3">
            <Check className="w-8 h-8 text-exchange mx-auto" />
            <div className="font-display font-semibold text-base text-ink">
              Verification Queue Clean
            </div>
            <p className="text-xs text-slate max-w-sm mx-auto">
              All submitted teacher credentials and certificates have been evaluated.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {verifications.map((item) => (
              <div key={item.id} className="card-surface space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-border pb-3">
                  <div>
                    <div className="text-xs font-bold text-ink">
                      Applicant: {item.user?.name} ({item.user?.email})
                    </div>
                    <div className="text-[11px] text-slate mt-0.5 flex items-center space-x-2">
                      <span>Current Tier: {item.user?.verificationTier}</span>
                      <span>·</span>
                      <span>Trust Score: {item.user?.trustScore}</span>
                      <span>·</span>
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-slate" />
                        <span>Submitted: {new Date(item.createdAt).toLocaleDateString()}</span>
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[11px] font-semibold self-start">
                    Pending Review
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border space-y-1">
                    <div className="font-semibold text-ink flex items-center space-x-1.5">
                      <FileText className="w-4 h-4 text-exchange" />
                      <span>Submitted Document</span>
                    </div>
                    {item.fileUrl ? (
                      <a
                        href={item.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 text-exchange hover:underline text-[11px] mt-1"
                      >
                        <span>View Document Proof</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-slate italic">No file attached</span>
                    )}
                  </div>

                  <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border space-y-1">
                    <div className="font-semibold text-ink">Applicant Note</div>
                    <p className="text-slate text-[11px] leading-relaxed">
                      {item.reviewNote || 'No additional notes provided.'}
                    </p>
                  </div>
                </div>

                {/* Action Row */}
                <div className="pt-3 border-t border-slate-border flex flex-col sm:flex-row items-center justify-between gap-3">
                  <input
                    type="text"
                    placeholder="Reviewer note / feedback for applicant..."
                    value={reviewNote[item.id] || ''}
                    onChange={(e) =>
                      setReviewNote({
                        ...reviewNote,
                        [item.id]: e.target.value,
                      })
                    }
                    className="w-full sm:w-80 px-3 py-1.5 text-xs bg-paper-pure border border-slate-border rounded-input text-ink"
                  />

                  <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
                    <button
                      disabled={actionLoading === item.id}
                      onClick={() => handleReview(item.id, 'REJECTED')}
                      className="px-3 py-1.5 rounded-btn text-xs font-semibold text-alert bg-alert-light hover:bg-alert/20 border border-alert/30 transition-colors flex items-center space-x-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                    <button
                      disabled={actionLoading === item.id}
                      onClick={() => handleReview(item.id, 'APPROVED')}
                      className="btn-primary text-xs py-1.5 px-4 flex items-center space-x-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve & Elevate to Tier 2</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
