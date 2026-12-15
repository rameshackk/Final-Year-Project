import { LedgerType } from './enums.js';

export interface LedgerEntry {
  id: string;
  userId: string;
  sessionId?: string | null;
  type: LedgerType;
  amount: number; // signed integer (+ or -)
  balanceAfter: number;
  memo: string;
  createdAt: Date | string;
}

export interface CreditBalanceSummary {
  userId: string;
  balance: number;
  escrowLocked: number;
  availableBalance: number;
}
