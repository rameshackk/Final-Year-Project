import { ShieldCheck, ShieldAlert, Award } from 'lucide-react';
import { cn } from '../../lib/cn.js';

interface TierChipProps {
  tier: number;
  className?: string;
  showDetails?: boolean;
}

export function VerificationTierChip({ tier, className, showDetails = false }: TierChipProps) {
  const getTierMeta = (t: number) => {
    switch (t) {
      case 3:
        return {
          label: 'Tier 3 · Assessment Passed',
          sub: '100% Trust Competence (V = 1.00)',
          color: 'bg-exchange-light text-exchange border-exchange/30',
          icon: Award,
        };
      case 2:
        return {
          label: 'Tier 2 · Verified Teacher',
          sub: 'Certificate & Portfolio Approved (V = 0.60)',
          color: 'bg-exchange-light text-exchange border-exchange/30',
          icon: ShieldCheck,
        };
      case 1:
        return {
          label: 'Tier 1 · Phone Verified',
          sub: 'Contact Authenticated (V = 0.30)',
          color: 'bg-paper-subtle text-slate border-slate-border',
          icon: ShieldCheck,
        };
      default:
        return {
          label: 'Tier 0 · Email Only',
          sub: 'Unverified (V = 0.00)',
          color: 'bg-paper-subtle text-slate/70 border-slate-border',
          icon: ShieldAlert,
        };
    }
  };

  const meta = getTierMeta(tier);
  const Icon = meta.icon;

  return (
    <div
      className={cn(
        'inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border',
        meta.color,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
      {showDetails && <span className="text-[10px] opacity-80 ml-1">({meta.sub})</span>}
    </div>
  );
}
