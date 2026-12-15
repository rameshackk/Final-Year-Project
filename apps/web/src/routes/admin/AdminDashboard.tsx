import { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell.js';
import { useAdmin } from '../../features/admin/useAdmin.js';
import { ReviewStatus } from '@skillswap/shared-types';
import { ShieldCheck, AlertOctagon, Scale, FileCheck2, Activity } from 'lucide-react';

type AdminTab = 'analytics' | 'fraud' | 'disputes' | 'verifications';

export function AdminDashboard({ initialTab = 'analytics' }: { initialTab?: AdminTab } = {}) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [selectedDisputeId, setSelectedDisputeId] = useState<string | null>(null);
  const [disputeNote, setDisputeNote] = useState('');
  const [selectedFlagId, setSelectedFlagId] = useState<string | null>(null);
  const [fraudNote, setFraudNote] = useState('');
  const [selectedVerificationId, setSelectedVerificationId] = useState<string | null>(null);
  const [verificationNote, setVerificationNote] = useState('');

  const {
    analyticsQuery,
    verificationsQuery,
    reviewVerificationMutation,
    disputesQuery,
    resolveDisputeMutation,
    fraudFlagsQuery,
    reviewFraudFlagMutation,
    runFraudScanMutation,
  } = useAdmin();

  const analytics = analyticsQuery.data;
  const verifications = verificationsQuery.data || [];
  const disputes = disputesQuery.data || [];
  const fraudFlags = fraudFlagsQuery.data || [];

  return (
    <AppShell title="Admin Command Center">
      <div className="space-y-8">
        {/* Header Command Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-rose-50/40 border border-slate-200/80 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-rose-500/10 via-amber-500/5 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-900 border border-rose-500/25 shadow-2xs backdrop-blur-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
                <span>Supervision & Trust Governance</span>
                <span className="w-1 h-1 rounded-full bg-rose-600" />
                <span className="text-[11px] text-rose-700 font-medium">Platform Administration Authority</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink tracking-tight">
                Supervisory Command & Governance
              </h1>
              <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                Automated collusion detection, escrow dispute arbitration desk, fraud radar scans, and Tier 2/3 competence credential audits.
              </p>
            </div>

            {/* Fast Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/80 shadow-2xs self-start lg:self-auto">
              <button
                onClick={() => setActiveTab('analytics')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  activeTab === 'analytics'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-slate-500 hover:text-ink'
                }`}
              >
                <Activity className="w-3.5 h-3.5 text-teal-600" />
                <span>Overview</span>
              </button>
              <button
                onClick={() => setActiveTab('fraud')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  activeTab === 'fraud'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-slate-500 hover:text-ink'
                }`}
              >
                <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
                <span>Fraud Radar</span>
                {analytics?.queues?.pendingFraudFlags ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-mono text-[10px] font-bold">
                    {analytics.queues.pendingFraudFlags}
                  </span>
                ) : null}
              </button>
              <button
                onClick={() => setActiveTab('disputes')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  activeTab === 'disputes'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-slate-500 hover:text-ink'
                }`}
              >
                <Scale className="w-3.5 h-3.5 text-amber-600" />
                <span>Dispute Desk</span>
                {disputes.length > 0 ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono text-[10px] font-bold">
                    {disputes.length}
                  </span>
                ) : null}
              </button>
              <button
                onClick={() => setActiveTab('verifications')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
                  activeTab === 'verifications'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-slate-500 hover:text-ink'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5 text-teal-600" />
                <span>Credentials</span>
                {verifications.length > 0 ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-teal-100 text-teal-800 font-mono text-[10px] font-bold">
                    {verifications.length}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </div>

        {/* TAB 1: OVERVIEW & ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card-surface p-4 space-y-1">
                <span className="text-[11px] font-medium text-slate uppercase tracking-wider">Total Users</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold font-mono text-ink">
                    {analytics?.users?.total ?? '—'}
                  </span>
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {analytics?.users?.active ?? 0} active
                  </span>
                </div>
                <div className="text-[11px] text-slate pt-1">
                  Avg Trust Score:{' '}
                  <span className="font-mono font-semibold text-ink">
                    {analytics?.users?.avgTrustScore ?? 0}
                  </span>
                  /100
                </div>
              </div>

              <div className="card-surface p-4 space-y-1">
                <span className="text-[11px] font-medium text-slate uppercase tracking-wider">Session Volume</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold font-mono text-ink">
                    {analytics?.sessions?.total ?? '—'}
                  </span>
                  <span className="text-[11px] text-teal-600 font-medium">
                    {analytics?.sessions?.completionRate ?? 0}% completed
                  </span>
                </div>
                <div className="text-[11px] text-slate pt-1">
                  {analytics?.sessions?.completed ?? 0} completed ·{' '}
                  <span className="text-amber-600 font-medium">{analytics?.sessions?.disputed ?? 0} disputes</span>
                </div>
              </div>

              <div className="card-surface p-4 space-y-1">
                <span className="text-[11px] font-medium text-slate uppercase tracking-wider">Credits in Circulation</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold font-mono text-amber-500">
                    {analytics?.economy?.totalCreditsInCirculation ?? '—'} ₡
                  </span>
                  <span className="text-[11px] text-slate">Ledger Total</span>
                </div>
                <div className="text-[11px] text-slate pt-1">
                  <span className="font-mono font-medium text-ink">
                    {analytics?.economy?.totalLedgerEntries ?? 0}
                  </span>{' '}
                  immutable ledger entries
                </div>
              </div>

              <div className="card-surface p-4 space-y-1">
                <span className="text-[11px] font-medium text-slate uppercase tracking-wider">Pending Action Queues</span>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold font-mono text-crimson">
                    {(analytics?.queues?.pendingVerifications ?? 0) +
                      (analytics?.queues?.pendingDisputes ?? 0) +
                      (analytics?.queues?.pendingFraudFlags ?? 0)}
                  </span>
                  <span className="text-[11px] text-slate">Action Required</span>
                </div>
                <div className="text-[11px] text-slate pt-1 flex gap-2">
                  <span>{analytics?.queues?.pendingFraudFlags ?? 0} fraud</span>·
                  <span>{analytics?.queues?.pendingDisputes ?? 0} disputes</span>·
                  <span>{analytics?.queues?.pendingVerifications ?? 0} certs</span>
                </div>
              </div>
            </div>

            {/* Exposure fairness (paper §5.4) */}
            {(analytics as any)?.fairness && (
              <div className="card-surface p-5 space-y-3">
                <h3 className="text-sm font-semibold text-ink">Match Exposure Fairness (§5.4, last {(analytics as any).fairness.windowDays} days)</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-surface-muted rounded-xl border border-border">
                    <div className="text-slate">Exposure Gini</div>
                    <div className="text-lg font-bold font-mono text-ink">{(analytics as any).fairness.exposureGini}</div>
                    <div className="text-[10px] text-slate">0 = perfectly even</div>
                  </div>
                  <div className="p-3 bg-surface-muted rounded-xl border border-border">
                    <div className="text-slate">Teacher coverage</div>
                    <div className="text-lg font-bold font-mono text-ink">{Math.round((analytics as any).fairness.coverage * 100)}%</div>
                    <div className="text-[10px] text-slate">listed teachers shown at least once</div>
                  </div>
                  <div className="p-3 bg-surface-muted rounded-xl border border-border">
                    <div className="text-slate">Impressions</div>
                    <div className="text-lg font-bold font-mono text-ink">{(analytics as any).fairness.totalImpressions}</div>
                  </div>
                  <div className="p-3 bg-surface-muted rounded-xl border border-border">
                    <div className="text-slate">Teachers exposed</div>
                    <div className="text-lg font-bold font-mono text-ink">
                      {(analytics as any).fairness.teachersExposed} / {(analytics as any).fairness.teachersListed}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* User Tier Breakdown */}
            <div className="card-surface p-5 space-y-4">
              <h3 className="text-sm font-semibold text-ink">Competence Tier Breakdown (§5.1 Gate)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-surface-muted rounded-xl border border-border">
                  <div className="text-[11px] text-slate">Tier 0 (Unverified)</div>
                  <div className="text-lg font-bold font-mono text-ink mt-1">
                    {analytics?.users?.tierDistribution?.tier0 ?? 0}
                  </div>
                  <div className="text-[10px] text-slate">Learner only</div>
                </div>
                <div className="p-3 bg-surface-muted rounded-xl border border-border">
                  <div className="text-[11px] text-slate">Tier 1 (Quiz Passed)</div>
                  <div className="text-lg font-bold font-mono text-ink mt-1">
                    {analytics?.users?.tierDistribution?.tier1 ?? 0}
                  </div>
                  <div className="text-[10px] text-slate">Knowledge verified</div>
                </div>
                <div className="p-3 bg-teal-50/50 dark:bg-teal-950/20 rounded-xl border border-teal-200 dark:border-teal-800/40">
                  <div className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">Tier 2 (Certified)</div>
                  <div className="text-lg font-bold font-mono text-teal-700 dark:text-teal-400 mt-1">
                    {analytics?.users?.tierDistribution?.tier2 ?? 0}
                  </div>
                  <div className="text-[10px] text-teal-600 dark:text-teal-500 font-medium">Listing eligible (C1 Gate)</div>
                </div>
                <div className="p-3 bg-purple-50/50 dark:bg-purple-950/20 rounded-xl border border-purple-200 dark:border-purple-800/40">
                  <div className="text-[11px] text-purple-700 dark:text-purple-400 font-medium">Tier 3 (Master Teacher)</div>
                  <div className="text-lg font-bold font-mono text-purple-700 dark:text-purple-400 mt-1">
                    {analytics?.users?.tierDistribution?.tier3 ?? 0}
                  </div>
                  <div className="text-[10px] text-purple-600 dark:text-purple-500 font-medium">Endorsed expert</div>
                </div>
              </div>
            </div>
          </div>
        )}


        {/* TAB 2: FRAUD & COLLUSION RADAR */}
        {activeTab === 'fraud' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink">Collusion & Sybil Detection Radar (§5.5)</h2>
                <p className="text-xs text-slate">
                  Graph analysis for reciprocity loops, pair concentration, velocity spikes, and rating anomalies
                </p>
              </div>

              <button
                onClick={() => runFraudScanMutation.mutate()}
                disabled={runFraudScanMutation.isPending}
                className="px-4 py-2 bg-exchange text-white rounded-xl text-xs font-semibold hover:bg-exchange/90 transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
              >
                {runFraudScanMutation.isPending ? 'Executing Graph Analysis...' : 'Trigger Full Scan'}
              </button>
            </div>

            {fraudFlags.length === 0 ? (
              <div className="card-surface text-center py-12 space-y-2">
                <div className="text-emerald-500 font-semibold text-sm">✓ No Anomalies Detected</div>
                <p className="text-xs text-slate">
                  All credit exchange graphs and session velocities are operating within safe baseline parameters.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {fraudFlags.map((flag) => (
                  <div
                    key={flag.id}
                    className="card-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-crimson"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-crimson/10 text-crimson">
                          {flag.kind}
                        </span>
                        <span className="text-xs font-semibold text-ink">
                          Severity {flag.severity} / 3
                        </span>
                        <span className="text-[11px] text-slate font-mono">
                          Flagged on {new Date(flag.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <p className="text-xs text-ink font-medium">
                        {flag.evidence?.reason || JSON.stringify(flag.evidence)}
                      </p>

                      <div className="text-[11px] text-slate font-mono flex gap-2">
                        <span>Involved Users: {flag.userIds.join(', ')}</span>
                      </div>
                    </div>

                    {flag.status === ReviewStatus.PENDING && (
                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                        <input
                          type="text"
                          placeholder="Auditor note..."
                          value={selectedFlagId === flag.id ? fraudNote : ''}
                          onChange={(e) => {
                            setSelectedFlagId(flag.id);
                            setFraudNote(e.target.value);
                          }}
                          className="px-2.5 py-1 text-xs bg-paper border border-border rounded-lg text-ink focus:outline-none focus:ring-1 focus:ring-exchange w-44"
                        />
                        <button
                          onClick={() =>
                            reviewFraudFlagMutation.mutate({
                              id: flag.id,
                              action: 'DISMISS',
                              adminNote: (selectedFlagId === flag.id ? fraudNote : '') || 'Dismissed as legitimate',
                            })
                          }
                          disabled={reviewFraudFlagMutation.isPending}
                          className="px-3 py-1.5 bg-surface-muted hover:bg-border text-slate text-xs font-semibold rounded-lg transition-all"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={() =>
                            reviewFraudFlagMutation.mutate({
                              id: flag.id,
                              action: 'CONFIRM_FREEZE',
                              adminNote: (selectedFlagId === flag.id ? fraudNote : '') || 'Collusion confirmed by supervisor',
                            })
                          }
                          disabled={reviewFraudFlagMutation.isPending}
                          className="px-3 py-1.5 bg-crimson text-white text-xs font-semibold rounded-lg hover:bg-crimson/90 transition-all shadow-sm"
                        >
                          Confirm & Freeze Accounts
                        </button>
                      </div>
                    )}


                    {flag.status !== ReviewStatus.PENDING && (
                      <span className="text-xs font-semibold font-mono text-slate">
                        Status: {flag.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DISPUTE RESOLUTION DESK */}
        {activeTab === 'disputes' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold text-ink">Escrow Dispute Resolution Desk (§5.4)</h2>
              <p className="text-xs text-slate">
                Arbitrate disputed learning sessions with one-click escrow release or learner refund
              </p>
            </div>

            {disputes.length === 0 ? (
              <div className="card-surface text-center py-12 space-y-2">
                <div className="text-emerald-500 font-semibold text-sm">✓ No Active Disputes</div>
                <p className="text-xs text-slate">All session escrows have been settled or confirmed smoothly.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {disputes.map((d) => (
                  <div key={d.id} className="card-surface p-5 space-y-4 border-l-4 border-l-amber-500">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-ink">
                            Dispute #{d.id.slice(-6)}: {d.skill.name}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 font-mono">
                            {d.creditAmount} ₡ Held in Escrow
                          </span>
                        </div>
                        <p className="text-xs text-slate mt-0.5">
                          Reported on {new Date(d.createdAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="text-xs text-ink bg-surface-muted px-3 py-1.5 rounded-lg border border-border">
                        Reason: <span className="font-semibold">{d.disputeReason || 'No reason specified'}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="p-3 bg-surface-muted rounded-xl border border-border">
                        <span className="text-[10px] font-medium text-slate uppercase">Teacher</span>
                        <div className="text-xs font-bold text-ink mt-0.5">{d.teacher.name}</div>
                        <div className="text-[11px] text-slate">{d.teacher.email}</div>
                        <div className="text-[11px] text-slate mt-1">
                          Trust: <span className="font-mono font-semibold">{d.teacher.trustScore}</span> · Tier{' '}
                          {d.teacher.verificationTier}
                        </div>
                      </div>

                      <div className="p-3 bg-surface-muted rounded-xl border border-border">
                        <span className="text-[10px] font-medium text-slate uppercase">Learner</span>
                        <div className="text-xs font-bold text-ink mt-0.5">{d.learner.name}</div>
                        <div className="text-[11px] text-slate">{d.learner.email}</div>
                        <div className="text-[11px] text-slate mt-1">
                          Trust: <span className="font-mono font-semibold">{d.learner.trustScore}</span> · Tier{' '}
                          {d.learner.verificationTier}
                        </div>
                      </div>
                    </div>

                    {/* Arbitration Decision Controls */}
                    <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 border-t border-border mt-3">
                      <input
                        type="text"
                        placeholder="Arbitration note / reasoning..."
                        value={selectedDisputeId === d.id ? disputeNote : ''}
                        onChange={(e) => {
                          setSelectedDisputeId(d.id);
                          setDisputeNote(e.target.value);
                        }}
                        className="px-3 py-1.5 text-xs bg-paper border border-border rounded-lg text-ink focus:outline-none focus:ring-1 focus:ring-exchange flex-1"
                      />

                      <button
                        onClick={() =>
                          resolveDisputeMutation.mutate({
                            sessionId: d.id,
                            resolution: 'RESOLVED_LEARNER',
                            adminNote: disputeNote || 'Arbitrated: full refund to learner',
                          })
                        }
                        disabled={resolveDisputeMutation.isPending}
                        className="px-3.5 py-1.5 bg-crimson text-white text-xs font-semibold rounded-lg hover:bg-crimson/90 transition-all"
                      >
                        Refund Learner ({d.creditAmount} ₡)
                      </button>

                      <button
                        onClick={() =>
                          resolveDisputeMutation.mutate({
                            sessionId: d.id,
                            resolution: 'RESOLVED_TEACHER',
                            adminNote: disputeNote || 'Arbitrated: release escrow to teacher',
                          })
                        }
                        disabled={resolveDisputeMutation.isPending}
                        className="px-3.5 py-1.5 bg-exchange text-white text-xs font-semibold rounded-lg hover:bg-exchange/90 transition-all"
                      >
                        Release to Teacher ({d.creditAmount} ₡)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CREDENTIAL VERIFICATION QUEUE */}
        {activeTab === 'verifications' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold text-ink">Tier 2/3 Credential Verification Queue (§5.1)</h2>
              <p className="text-xs text-slate">
                Review submitted certifications and portfolio proofs to elevate users to Tier 2 (Skill Listing Eligible)
              </p>
            </div>

            {verifications.length === 0 ? (
              <div className="card-surface text-center py-12 space-y-2">
                <div className="text-emerald-500 font-semibold text-sm">✓ Queue is Empty</div>
                <p className="text-xs text-slate">No pending credential verifications awaiting administrative review.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {verifications.map((item) => (
                  <div key={item.id} className="card-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-ink">{item.user.name}</span>
                        <span className="text-xs text-slate">({item.user.email})</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/10 text-teal-600 font-mono">
                          {item.method}
                        </span>
                      </div>
                      <p className="text-xs text-slate">
                        Current Tier: <span className="font-semibold text-ink">{item.user.verificationTier}</span> · Trust:{' '}
                        <span className="font-mono font-semibold text-ink">{item.user.trustScore}</span>
                      </p>
                      {item.fileUrl && (
                        <a
                          href={item.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-exchange font-medium hover:underline inline-block"
                        >
                          View Certificate / Proof Artifact →
                        </a>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                      <input
                        type="text"
                        placeholder="Reviewer note..."
                        value={selectedVerificationId === item.id ? verificationNote : ''}
                        onChange={(e) => {
                          setSelectedVerificationId(item.id);
                          setVerificationNote(e.target.value);
                        }}
                        className="px-2.5 py-1 text-xs bg-paper border border-border rounded-lg text-ink focus:outline-none focus:ring-1 focus:ring-exchange w-44"
                      />
                      <button
                        onClick={() =>
                          reviewVerificationMutation.mutate({
                            id: item.id,
                            status: ReviewStatus.REJECTED,
                            reviewNote: (selectedVerificationId === item.id ? verificationNote : '') || 'Credential rejected',
                          })
                        }
                        disabled={reviewVerificationMutation.isPending}
                        className="px-3 py-1.5 bg-surface-muted hover:bg-border text-slate text-xs font-semibold rounded-lg transition-all"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() =>
                          reviewVerificationMutation.mutate({
                            id: item.id,
                            status: ReviewStatus.APPROVED,
                            reviewNote: (selectedVerificationId === item.id ? verificationNote : '') || 'Approved: Elevate to Tier 2',
                          })
                        }
                        disabled={reviewVerificationMutation.isPending}
                        className="px-3.5 py-1.5 bg-exchange text-white text-xs font-semibold rounded-lg hover:bg-exchange/90 transition-all shadow-sm"
                      >
                        Approve & Elevate to Tier 2
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
