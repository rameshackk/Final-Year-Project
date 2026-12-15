import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell.js';
import { useSessions } from '../../features/sessions/useSessions.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { Session, SessionState } from '@skillswap/shared-types';
import { ReviewModal } from '../../components/reviews/ReviewModal.js';
import { SessionChat } from '../../components/chat/SessionChat.js';
import { MessageSquare, X } from 'lucide-react';
import {
  Calendar,
  Clock,
  Coins,
  CheckCircle2,
  XCircle,
  Play,
  Square,
  AlertTriangle,
  Lock,
  Sparkles,
  Star,
  Video,
} from 'lucide-react';

export function SessionsView() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [roleFilter, setRoleFilter] = useState<'all' | 'teacher' | 'learner'>('all');
  const [reviewModalSession, setReviewModalSession] = useState<Session | null>(null);
  const [activeModal, setActiveModal] = useState<{
    type: 'dispute' | 'cancel' | 'none';
    session?: Session;
  }>({ type: 'none' });

  const [modalText, setModalText] = useState('');
  const [chatSession, setChatSession] = useState<Session | null>(null);

  const {
    sessions,
    isLoading,
    acceptSession,
    declineSession,
    startSession,
    endSession,
    confirmSession,
    disputeSession,
    cancelSession,
    isActionLoading,
    actionError,
    clearActionError,
  } = useSessions({
    role: roleFilter === 'all' ? undefined : roleFilter,
  });

  const getStatusBadge = (state: SessionState) => {
    switch (state) {
      case SessionState.REQUESTED:
        return (
          <span className="badge bg-amber-50 text-amber-900 border-amber-300 flex items-center space-x-1">
            <Clock className="w-3 h-3" />
            <span>Pending Acceptance</span>
          </span>
        );
      case SessionState.SCHEDULED:
        return (
          <span className="badge bg-exchange/10 text-exchange border-exchange/30 flex items-center space-x-1">
            <Lock className="w-3 h-3 text-amber-600" />
            <span>Escrow Locked & Scheduled</span>
          </span>
        );
      case SessionState.IN_PROGRESS:
        return (
          <span className="badge bg-emerald-50 text-emerald-800 border-emerald-300 animate-pulse flex items-center space-x-1">
            <Play className="w-3 h-3 text-emerald-600" />
            <span>Live Session in Progress</span>
          </span>
        );
      case SessionState.AWAITING_CONFIRMATION:
        return (
          <span className="badge bg-amber-50 text-amber-900 border-amber-300 flex items-center space-x-1">
            <Clock className="w-3 h-3" />
            <span>Awaiting Confirmation (48h auto-release)</span>
          </span>
        );
      case SessionState.COMPLETED:
        return (
          <span className="badge bg-emerald-50 text-emerald-800 border-emerald-200 flex items-center space-x-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Completed & Settled</span>
          </span>
        );
      case SessionState.DISPUTED:
        return (
          <span className="badge bg-alert/10 text-alert border-alert/30 flex items-center space-x-1">
            <AlertTriangle className="w-3 h-3 text-alert" />
            <span>Under Dispute Review</span>
          </span>
        );
      case SessionState.CANCELLED:
        return (
          <span className="badge bg-slate-100 text-slate-700 border-slate-300 flex items-center space-x-1">
            <XCircle className="w-3 h-3" />
            <span>Cancelled & Refunded</span>
          </span>
        );
      default:
        return <span className="badge bg-paper-subtle text-slate">{state}</span>;
    }
  };

  const handleDisputeSubmit = async () => {
    if (!activeModal.session || !modalText.trim()) return;
    await disputeSession({ id: activeModal.session.id, reason: modalText });
    setActiveModal({ type: 'none' });
    setModalText('');
  };

  const handleCancelSubmit = async () => {
    if (!activeModal.session) return;
    await cancelSession({ id: activeModal.session.id, reason: modalText });
    setActiveModal({ type: 'none' });
    setModalText('');
  };

  return (
    <AppShell title="Live Sessions & Escrow Workspace">
      <div className="space-y-7 max-w-6xl">
        {actionError && (
          <div role="alert" className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800">
            <span>{actionError}</span>
            <button onClick={clearActionError} className="font-semibold hover:underline shrink-0">Dismiss</button>
          </div>
        )}

        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-teal-50/50 border border-slate-200/80 p-6 sm:p-7 shadow-xs">
          <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/10 text-teal-800 border border-teal-600/25 shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>§5.4 Escrow State Machine & Live Learning</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink tracking-tight">
                Peer Learning Sessions
              </h1>
              <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                Live knowledge exchange sessions with automated smart escrow locking, 48-hour auto-release, and Wilson rating updates.
              </p>
            </div>

            {/* Role Filter Tabs */}
            <div className="flex items-center space-x-1.5 p-1.5 bg-slate-100/80 rounded-xl border border-slate-200/80 shadow-2xs self-start md:self-auto">
              <button
                onClick={() => setRoleFilter('all')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  roleFilter === 'all'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-500 hover:text-ink'
                }`}
              >
                All Sessions
              </button>
              <button
                onClick={() => setRoleFilter('teacher')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  roleFilter === 'teacher'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-500 hover:text-ink'
                }`}
              >
                Teaching
              </button>
              <button
                onClick={() => setRoleFilter('learner')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  roleFilter === 'learner'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-500 hover:text-ink'
                }`}
              >
                Learning
              </button>
            </div>
          </div>
        </div>

        {/* Sessions List */}
        {isLoading ? (
          <div className="p-12 text-center text-slate text-sm">Loading sessions...</div>
        ) : sessions.length === 0 ? (
          <div className="card-surface p-12 text-center space-y-3">
            <Calendar className="w-10 h-10 text-slate/40 mx-auto" />
            <h3 className="font-display font-semibold text-base text-ink">
              No sessions found
            </h3>
            <p className="text-xs text-slate max-w-md mx-auto">
              Explore verified skills and request a knowledge exchange session to begin learning!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {sessions.map((session) => {
              const isTeacher = session.teacherId === user?.id;
              const isLearner = session.learnerId === user?.id;
              const otherParty = isTeacher ? session.learner : session.teacher;

              return (
                <div
                  key={session.id}
                  className="card-surface p-5 space-y-4 hover:border-slate transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-border pb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-paper-subtle border border-slate-border flex items-center justify-center font-bold text-exchange text-sm">
                        {otherParty?.name?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-display font-semibold text-sm text-ink">
                            {session.skill?.name || 'Skill Exchange'}
                          </h3>
                          <span className="text-[11px] text-slate font-medium">
                            • {isTeacher ? 'Learner: ' : 'Teacher: '} {otherParty?.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate font-mono">
                          ID: #{session.id.slice(-8)}
                          {session.escrowId && ` · Escrow Ref: ${session.escrowId}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-1 text-xs font-semibold text-credit tabular-nums bg-amber-50/50 px-2.5 py-1 rounded border border-amber-200">
                        <Coins className="w-3.5 h-3.5" />
                        <span>{session.creditAmount} Credits</span>
                      </div>
                      {getStatusBadge(session.state)}
                    </div>
                  </div>

                  {/* Scheduled Times & Match Insight */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-3.5 h-3.5 text-slate shrink-0" />
                      <span>
                        {session.scheduledStart
                          ? new Date(session.scheduledStart).toLocaleString(undefined, {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Schedule to be confirmed'}
                      </span>
                    </div>

                    {session.matchScore && (
                      <div className="flex items-center space-x-1.5 text-exchange font-medium">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>AI Match Score: {(session.matchScore * 100).toFixed(0)}%</span>
                      </div>
                    )}
                  </div>

                  {/* State Machine Action Controls */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-border">
                    <button
                      onClick={() => setChatSession(session)}
                      className="btn btn-outline text-xs px-3 py-1.5 flex items-center space-x-1.5 mr-auto"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                      <span>Chat</span>
                    </button>
                    {/* Teacher: REQUESTED -> Accept / Decline */}
                    {isTeacher && session.state === SessionState.REQUESTED && (
                      <>
                        <button
                          disabled={isActionLoading}
                          onClick={() => declineSession({ id: session.id })}
                          className="btn btn-outline text-xs px-3 py-1.5 text-alert hover:bg-alert/10"
                        >
                          Decline
                        </button>
                        <button
                          disabled={isActionLoading}
                          onClick={() => acceptSession(session.id)}
                          className="btn btn-primary text-xs px-3 py-1.5 flex items-center space-x-1.5"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Accept & Lock {session.creditAmount} Credits</span>
                        </button>
                      </>
                    )}

                    {/* Learner: REQUESTED -> Cancel */}
                    {isLearner && session.state === SessionState.REQUESTED && (
                      <button
                        disabled={isActionLoading}
                        onClick={() => cancelSession({ id: session.id })}
                        className="btn btn-outline text-xs px-3 py-1.5 text-slate hover:text-alert"
                      >
                        Cancel Request
                      </button>
                    )}

                    {/* Participant: SCHEDULED -> Start Video Call / Cancel */}
                    {session.state === SessionState.SCHEDULED && (
                      <>
                        <button
                          disabled={isActionLoading}
                          onClick={() => setActiveModal({ type: 'cancel', session })}
                          className="btn btn-outline text-xs px-3 py-1.5 text-alert hover:bg-alert/10"
                        >
                          Cancel Session
                        </button>
                        <button
                          disabled={isActionLoading}
                          onClick={() => {
                            if (isTeacher) {
                              startSession(session.id);
                            }
                            navigate(`/sessions/${session.id}/room`);
                          }}
                          className="btn btn-primary text-xs px-3.5 py-1.5 flex items-center space-x-1.5 bg-teal-600 hover:bg-teal-700 shadow-xs"
                        >
                          <Video className="w-3.5 h-3.5 text-white" />
                          <span>Join Video Call Room</span>
                        </button>
                      </>
                    )}

                    {/* Participant: IN_PROGRESS -> Open Video Room / End Session */}
                    {session.state === SessionState.IN_PROGRESS && (
                      <>
                        <button
                          onClick={() => navigate(`/sessions/${session.id}/room`)}
                          className="btn btn-primary text-xs px-3.5 py-1.5 flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 animate-pulse shadow-xs"
                        >
                          <Video className="w-3.5 h-3.5 text-white" />
                          <span>Enter Video Room</span>
                        </button>
                        <button
                          disabled={isActionLoading}
                          onClick={() => endSession(session.id)}
                          className="btn btn-outline text-xs px-3 py-1.5 flex items-center space-x-1.5 text-slate-700 hover:bg-slate-100"
                        >
                          <Square className="w-3 h-3 text-slate-500" />
                          <span>End Session</span>
                        </button>
                      </>
                    )}

                    {/* Learner: AWAITING_CONFIRMATION -> Confirm & Release / Dispute */}
                    {isLearner && session.state === SessionState.AWAITING_CONFIRMATION && (
                      <>
                        <button
                          disabled={isActionLoading}
                          onClick={() => setActiveModal({ type: 'dispute', session })}
                          className="btn btn-outline text-xs px-3 py-1.5 text-alert hover:bg-alert/10"
                        >
                          Dispute Session
                        </button>
                        <button
                          disabled={isActionLoading}
                          onClick={() => confirmSession(session.id)}
                          className="btn btn-primary text-xs px-3 py-1.5 flex items-center space-x-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Confirm & Release {session.creditAmount} Credits</span>
                        </button>
                      </>
                    )}

                    {/* Teacher: AWAITING_CONFIRMATION notice */}
                    {isTeacher && session.state === SessionState.AWAITING_CONFIRMATION && (
                      <div className="text-[11px] text-slate flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Awaiting learner confirmation (or 48h auto-release)</span>
                      </div>
                    )}

                    {/* COMPLETED badge & review button */}
                    {session.state === SessionState.COMPLETED && (
                      <div className="flex items-center space-x-2">
                        <span className="text-[11px] text-exchange font-medium flex items-center space-x-1 mr-2">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Credits Settled</span>
                        </span>
                        <button
                          onClick={() => setReviewModalSession(session)}
                          className="btn btn-outline text-xs px-3 py-1.5 flex items-center space-x-1 text-exchange border-exchange/40 hover:bg-exchange/10"
                        >
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>Rate & Review</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Review Modal */}
        {reviewModalSession && (
          <ReviewModal
            sessionId={reviewModalSession.id}
            skillName={reviewModalSession.skill?.name || 'Skill Swap Session'}
            recipientName={
              reviewModalSession.teacherId === user?.id
                ? reviewModalSession.learner?.name || 'Learner'
                : reviewModalSession.teacher?.name || 'Teacher'
            }
            isOpen={!!reviewModalSession}
            onClose={() => setReviewModalSession(null)}
          />
        )}

        {/* Dispute / Cancel Modal */}
        {activeModal.type !== 'none' && activeModal.session && (
          <div className="fixed inset-0 bg-ink/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="card-surface max-w-lg w-full p-6 space-y-4 shadow-overlay animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-border pb-3">
                <h3 className="font-display font-bold text-base text-ink flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-alert" />
                  <span>
                    {activeModal.type === 'dispute' ? 'File Session Dispute' : 'Cancel Session'}
                  </span>
                </h3>
                <button
                  onClick={() => setActiveModal({ type: 'none' })}
                  className="text-slate hover:text-ink text-xs font-semibold"
                >
                  ✕
                </button>
              </div>

              {activeModal.type === 'cancel' && (
                <div className="p-3 bg-amber-50 rounded border border-amber-200 text-xs text-amber-900 space-y-1">
                  <p className="font-semibold">Cancellation Policy (§5.4):</p>
                  <p>• Cancel &gt;24h prior: 100% full refund to learner.</p>
                  <p>• Cancel &lt;24h prior: 25% penalty charged to the canceller.</p>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-semibold text-ink">
                  {activeModal.type === 'dispute' ? 'Reason for Dispute' : 'Reason for Cancellation'}
                </label>
                <textarea
                  value={modalText}
                  onChange={(e) => setModalText(e.target.value)}
                  rows={3}
                  placeholder={
                    activeModal.type === 'dispute'
                      ? 'Describe what went wrong during the session (e.g. teacher no-show, wrong topic covered)...'
                      : 'Provide a short reason for cancelling this session...'
                  }
                  className="input w-full text-xs"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  onClick={() => setActiveModal({ type: 'none' })}
                  className="btn btn-outline text-xs px-3 py-1.5"
                >
                  Close
                </button>
                <button
                  disabled={isActionLoading || (activeModal.type === 'dispute' && !modalText.trim())}
                  onClick={
                    activeModal.type === 'dispute' ? handleDisputeSubmit : handleCancelSubmit
                  }
                  className="btn btn-primary text-xs px-4 py-1.5 bg-alert hover:bg-alert/90"
                >
                  Confirm {activeModal.type === 'dispute' ? 'Dispute' : 'Cancellation'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {chatSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg relative">
            <button
              onClick={() => setChatSession(null)}
              className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-white border border-slate-border shadow flex items-center justify-center"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
            <SessionChat
              sessionId={chatSession.id}
              peerName={chatSession.teacherId === user?.id ? chatSession.learner?.name : chatSession.teacher?.name}
            />
          </div>
        </div>
      )}
    </AppShell>
  );
}
