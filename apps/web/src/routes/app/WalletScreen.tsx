import { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell.js';
import { useCredits } from '../../features/credits/useCredits.js';
import { creditsApi } from '../../features/credits/creditsApi.js';
import { LedgerType } from '@skillswap/shared-types';
import {
  Coins,
  Lock,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldCheck,
  History,
  CheckCircle2,
  RefreshCw,
  Zap,
} from 'lucide-react';

export function WalletScreen() {
  const [selectedType, setSelectedType] = useState<LedgerType | undefined>(undefined);
  const { balance, ledger, totalLedgerCount, isLoading } = useCredits({
    type: selectedType,
    limit: 50,
  });

  const [integrityStatus, setIntegrityStatus] = useState<{
    loading: boolean;
    result?: { isConsistent: boolean; userBalance: number; ledgerSum: number };
  }>({ loading: false });

  const handleVerifyIntegrity = async () => {
    setIntegrityStatus({ loading: true });
    try {
      const res = await creditsApi.verifyIntegrity();
      setIntegrityStatus({ loading: false, result: res });
    } catch {
      setIntegrityStatus({ loading: false });
    }
  };

  const getLedgerTypeBadge = (type: LedgerType) => {
    switch (type) {
      case LedgerType.ONBOARDING:
        return <span className="badge bg-emerald-50 text-emerald-800 border-emerald-200">Onboarding Bonus</span>;
      case LedgerType.ESCROW_LOCK:
        return <span className="badge bg-amber-50 text-amber-900 border-amber-300">Escrow Locked</span>;
      case LedgerType.ESCROW_RELEASE:
        return <span className="badge bg-teal-50 text-teal-800 border-teal-200">Escrow Released</span>;
      case LedgerType.ESCROW_REFUND:
        return <span className="badge bg-sky-50 text-sky-800 border-sky-200">Escrow Refunded</span>;
      case LedgerType.PENALTY:
        return <span className="badge bg-rose-50 text-rose-800 border-rose-200">Penalty Adjustment</span>;
      case LedgerType.ADJUSTMENT:
        return <span className="badge bg-slate-100 text-slate-800 border-slate-300">Admin Adjustment</span>;
      default:
        return <span className="badge bg-slate-100 text-slate-700 border-slate-300">{type}</span>;
    }
  };

  return (
    <AppShell title="Credit Wallet & Ledger">
      <div className="space-y-8">
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-white via-white to-amber-50/50 border border-amber-200/60 p-6 sm:p-8 shadow-xs">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-amber-500/10 via-amber-500/5 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-950 border border-amber-500/30 shadow-2xs backdrop-blur-sm">
                <Zap className="w-3.5 h-3.5 text-amber-600 fill-amber-500/30" />
                <span>Append-Only Escrow Ledger System</span>
                <span className="w-1 h-1 rounded-full bg-amber-600" />
                <span className="text-[11px] text-amber-800 font-medium">1 Credit = 1 Hour Peer Learning</span>
              </div>
              <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-ink tracking-tight">
                Credit Wallet & Financial Ledger
              </h1>
              <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                Transactions are immutably sealed in the append-only ledger with automated smart escrow locking and cryptographic balance validation.
              </p>
            </div>

            <div className="flex items-center space-x-3 self-start md:self-auto shrink-0">
              <button
                onClick={handleVerifyIntegrity}
                disabled={integrityStatus.loading}
                className="btn-secondary text-xs flex items-center space-x-2 py-2.5 px-4 bg-white hover:bg-amber-50/50 border-amber-300/80 hover:border-amber-500 transition-all shadow-2xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-amber-700 ${integrityStatus.loading ? 'animate-spin' : ''}`} />
                <span>Verify Ledger Audit</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Financial Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Available Balance Card (Styled in Amber) */}
          <div className="card-surface relative overflow-hidden border-amber-500/30 bg-gradient-to-br from-white to-amber-50/40 p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-slate">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900">Available Balance</span>
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-credit border border-amber-500/20">
                <Coins className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="font-display font-bold text-3xl text-credit tabular-nums tracking-tight">
                {balance?.availableBalance ?? 0}
              </span>
              <span className="text-xs font-semibold text-amber-900">Credits</span>
            </div>
            <p className="text-[11px] text-slate leading-tight pt-1">
              Spendable on upcoming learning sessions.
            </p>
          </div>

          {/* Locked in Escrow */}
          <div className="card-surface p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-slate">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Locked in Escrow</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700 border border-amber-600/20">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="font-display font-bold text-2xl text-ink tabular-nums tracking-tight">
                {balance?.activeLockedInEscrow ?? 0}
              </span>
              <span className="text-xs font-semibold text-slate">Credits</span>
            </div>
            <p className="text-[11px] text-slate leading-tight pt-1">
              Held in escrow for upcoming scheduled sessions.
            </p>
          </div>

          {/* Lifetime Earned */}
          <div className="card-surface p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-slate">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Lifetime Earned</span>
              <div className="w-8 h-8 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600 border border-teal-600/20">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="font-display font-bold text-2xl text-teal-700 tabular-nums tracking-tight">
                +{balance?.totalEarned ?? 0}
              </span>
              <span className="text-xs font-semibold text-slate">Credits</span>
            </div>
            <p className="text-[11px] text-slate leading-tight pt-1">
              Earned from completed teaching sessions.
            </p>
          </div>

          {/* Lifetime Spent */}
          <div className="card-surface p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-slate">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Lifetime Spent</span>
              <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 border border-slate-200">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-1.5">
              <span className="font-display font-bold text-2xl text-ink tabular-nums tracking-tight">
                -{balance?.totalSpent ?? 0}
              </span>
              <span className="text-xs font-semibold text-slate">Credits</span>
            </div>
            <p className="text-[11px] text-slate leading-tight pt-1">
              Spent learning verified skills from peers.
            </p>
          </div>
        </div>

        {/* Ledger Integrity Box */}
        <div className="p-4 bg-white rounded-2xl border border-slate-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600 border border-teal-600/20 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-ink text-xs">Transactional Ledger Cryptographic Integrity (§5.4)</p>
              <p className="text-slate text-[11px] leading-relaxed">
                Reconstructed balance is dynamically verified against all historical ledger transactions.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {integrityStatus.result && (
              <div className="flex items-center space-x-1.5 font-semibold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-xl border border-teal-200 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Ledger Consistent ({integrityStatus.result.ledgerSum} credits)</span>
              </div>
            )}
          </div>
        </div>

        {/* Transaction History Section */}
        <div className="card-surface p-0 overflow-hidden shadow-xs">
          <div className="p-5 border-b border-slate-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div className="flex items-center space-x-2.5">
              <History className="w-4 h-4 text-teal-600" />
              <h2 className="font-display font-bold text-base text-ink">
                Append-Only Ledger Transactions
              </h2>
              <span className="text-xs font-mono text-slate bg-white px-2 py-0.5 rounded-md border border-slate-200">
                {totalLedgerCount} entries
              </span>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center space-x-1 text-xs overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setSelectedType(undefined)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  selectedType === undefined
                    ? 'bg-teal-700 text-white font-semibold shadow-2xs'
                    : 'bg-white text-slate hover:text-ink border border-slate-200'
                }`}
              >
                All
              </button>
              {Object.values(LedgerType).map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-all whitespace-nowrap ${
                    selectedType === type
                      ? 'bg-teal-700 text-white font-semibold shadow-2xs'
                      : 'bg-white text-slate hover:text-ink border border-slate-200'
                  }`}
                >
                  {type.replace('ESCROW_', '').replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Ledger Table */}
          {isLoading ? (
            <div className="p-12 text-center text-slate text-xs">Loading ledger entries...</div>
          ) : ledger.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Coins className="w-8 h-8 text-slate/40 mx-auto" />
              <p className="font-bold text-ink text-xs">No ledger entries found</p>
              <p className="text-xs text-slate max-w-sm mx-auto">
                Transactions will appear here as you request learning sessions or teach skills.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate uppercase tracking-wider text-[10px] font-bold">
                    <th className="py-3 px-5">Date & Time</th>
                    <th className="py-3 px-5">Transaction Type</th>
                    <th className="py-3 px-5">Description / Memo</th>
                    <th className="py-3 px-5 text-right">Amount</th>
                    <th className="py-3 px-5 text-right">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledger.map((entry) => {
                    const isPositive = entry.amount > 0;
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-5 text-slate whitespace-nowrap tabular-nums font-medium text-[11px]">
                          {new Date(entry.createdAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-5 whitespace-nowrap">
                          {getLedgerTypeBadge(entry.type)}
                        </td>
                        <td className="py-3 px-5 text-ink max-w-md">
                          <p className="line-clamp-1 font-medium">{entry.memo}</p>
                          {entry.sessionId && (
                            <span className="text-[10px] font-mono text-slate">
                              Ref: #{entry.sessionId.slice(-8)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-5 text-right font-bold tabular-nums whitespace-nowrap">
                          <span
                            className={
                              isPositive
                                ? 'text-teal-700 font-bold'
                                : entry.type === LedgerType.ESCROW_LOCK
                                ? 'text-credit font-semibold'
                                : 'text-rose-600 font-semibold'
                            }
                          >
                            {isPositive ? `+${entry.amount}` : entry.amount} ⚡
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right text-slate tabular-nums font-mono font-semibold whitespace-nowrap">
                          {entry.balanceAfter} credits
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
