import { AppShell } from '../../components/layout/AppShell.js';
import { useTrust } from '../../features/trust/useTrust.js';
import { useAuth } from '../../features/auth/useAuth.js';
import { TrustMeter } from '../../components/trust/TrustMeter.js';
import { VerificationTierChip } from '../../components/trust/VerificationTierChip.js';
import { ShieldCheck, Clock, Award, History } from 'lucide-react';

export function TrustDashboard() {
  const { user } = useAuth();
  const { breakdown, events, isLoading } = useTrust();

  return (
    <AppShell title="Trust & Competence Verification">
      <div className="space-y-8">
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-teal-50/60 border border-teal-200/60 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-teal-500/10 via-emerald-500/5 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/10 text-teal-800 border border-teal-600/25 shadow-2xs backdrop-blur-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>C2: Wilson Trust Engine</span>
                <span className="w-1 h-1 rounded-full bg-teal-600" />
                <span className="text-[11px] text-teal-700 font-medium">Bayesian Lower-Bound 95% CI</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink tracking-tight">
                Trust Score & Verification Architecture
              </h1>
              <p className="text-slate-500 text-xs max-w-2xl leading-relaxed">
                SkillSwap computes non-manipulable statistical trust based on verified competence tiers ($V$), Wilson 95% rating lower-bounds ($Q$), completion reliability ($C$), experience volume ($R$), and penalty tracking ($P$).
              </p>
            </div>

            <div className="shrink-0 self-start md:self-auto">
              <VerificationTierChip tier={user?.verificationTier || 0} showDetails />
            </div>
          </div>
        </div>

        {/* Hero Trust Meter Card */}
        <div className="card-surface">
          <TrustMeter
            breakdown={breakdown}
            events={events}
          />
        </div>

        {/* 2 Column Architecture: Tiers & Time Decay */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Verification Hierarchy */}
          <div className="card-surface space-y-4">
            <div className="flex items-center justify-between border-b border-slate-border pb-3">
              <h2 className="font-display font-semibold text-base text-ink">
                Verification Tiers Hierarchy (C1)
              </h2>
              <Award className="w-4 h-4 text-exchange" />
            </div>

            <div className="space-y-2.5 text-xs">
              <div
                className={`p-3 rounded-btn border transition-all ${
                  user?.verificationTier === 3
                    ? 'bg-exchange-light border-exchange text-ink font-semibold ring-1 ring-exchange'
                    : 'bg-paper-subtle border-slate-border text-slate'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink">Tier 3: Skill Assessment Passed</span>
                  <span className="tabular-nums font-mono font-bold text-exchange">V = 1.00</span>
                </div>
                <p className="text-[11px] text-slate mt-0.5">
                  Passed automated AI-generated 10 MCQ assessment with $\ge 70\%$ score.
                </p>
              </div>

              <div
                className={`p-3 rounded-btn border transition-all ${
                  user?.verificationTier === 2
                    ? 'bg-exchange-light border-exchange text-ink font-semibold ring-1 ring-exchange'
                    : 'bg-paper-subtle border-slate-border text-slate'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink">Tier 2: Certificate & Portfolio Approved</span>
                  <span className="tabular-nums font-mono font-bold text-exchange">V = 0.60</span>
                </div>
                <p className="text-[11px] text-slate mt-0.5">
                  Admin-verified professional credential, degree, or GitHub portfolio. Minimum tier required to teach.
                </p>
              </div>

              <div
                className={`p-3 rounded-btn border transition-all ${
                  user?.verificationTier === 1
                    ? 'bg-exchange-light border-exchange text-ink font-semibold ring-1 ring-exchange'
                    : 'bg-paper-subtle border-slate-border text-slate'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink">Tier 1: Phone OTP Verified</span>
                  <span className="tabular-nums font-mono font-bold text-exchange">V = 0.30</span>
                </div>
                <p className="text-[11px] text-slate mt-0.5">
                  Email and phone authenticated. Can request sessions and earn initial credits.
                </p>
              </div>

              <div
                className={`p-3 rounded-btn border transition-all ${
                  user?.verificationTier === 0
                    ? 'bg-exchange-light border-exchange text-ink font-semibold ring-1 ring-exchange'
                    : 'bg-paper-subtle border-slate-border text-slate'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink">Tier 0: Email Registered</span>
                  <span className="tabular-nums font-mono font-bold text-slate">V = 0.00</span>
                </div>
                <p className="text-[11px] text-slate mt-0.5">
                  Basic account created. Cannot publish offers or request sessions.
                </p>
              </div>
            </div>
          </div>

          {/* Time Decay & Mathematical Properties */}
          <div className="card-surface space-y-4">
            <div className="flex items-center justify-between border-b border-slate-border pb-3">
              <h2 className="font-display font-semibold text-base text-ink">
                Exponential Time Decay Properties
              </h2>
              <Clock className="w-4 h-4 text-slate" />
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-slate">
              <p>
                To prevent historical ratings from dominating permanently over present performance, each session rating decays with a <strong>180-day half-life</strong> (λ = ln(2) / 180 ≈ 0.00385):
              </p>

              <div className="p-3 bg-paper-subtle rounded-btn border border-slate-border font-mono text-[11px] text-ink text-center">
                w(t) = e^(-λ · Δt)
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between p-2 bg-paper-subtle rounded border border-slate-border text-[11px]">
                  <span>Today (0 days old)</span>
                  <span className="font-semibold text-exchange tabular-nums">Weight: 1.00 (100%)</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-paper-subtle rounded border border-slate-border text-[11px]">
                  <span>6 Months (180 days old)</span>
                  <span className="font-semibold text-exchange tabular-nums">Weight: 0.50 (50%)</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-paper-subtle rounded border border-slate-border text-[11px]">
                  <span>1 Year (360 days old)</span>
                  <span className="font-semibold text-slate tabular-nums">Weight: 0.25 (25%)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Audit Log Table */}
        <div className="card-surface space-y-4">
          <div className="flex items-center justify-between border-b border-slate-border pb-3">
            <h2 className="font-display font-semibold text-base text-ink">
              Your Trust Score Audit Trail
            </h2>
            <History className="w-4 h-4 text-slate" />
          </div>

          {isLoading ? (
            <div className="text-center py-6 text-xs text-slate">Loading audit records...</div>
          ) : events.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate">
              No trust score delta events recorded yet. Complete sessions or verify skills to build history.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-border text-slate">
                    <th className="py-2 px-3 font-semibold">Event Type</th>
                    <th className="py-2 px-3 font-semibold">Date</th>
                    <th className="py-2 px-3 font-semibold">Score Delta</th>
                    <th className="py-2 px-3 font-semibold">Score After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-border">
                  {events.map((evt) => (
                    <tr key={evt.id} className="hover:bg-paper-subtle/50 transition-colors">
                      <td className="py-2.5 px-3 font-medium text-ink">{evt.kind}</td>
                      <td className="py-2.5 px-3 text-slate">{new Date(evt.createdAt).toLocaleDateString()}</td>
                      <td className="py-2.5 px-3 tabular-nums font-semibold">
                        <span className={evt.delta >= 0 ? 'text-exchange' : 'text-alert'}>
                          {evt.delta >= 0 ? `+${evt.delta}` : evt.delta}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums font-bold text-ink">{evt.scoreAfter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
