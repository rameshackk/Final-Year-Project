import { apiClient } from '../../lib/apiClient.js';
import { LedgerEntry, LedgerType } from '@skillswap/shared-types';

export interface CreditBalanceSummary {
  userId: string;
  balance: number;
  availableBalance: number;
  activeLockedInEscrow: number;
  totalEarned: number;
  totalSpent: number;
  reconstructedTotal: number;
  status: string;
}

export interface LedgerHistoryResponse {
  entries: LedgerEntry[];
  total: number;
  limit: number;
  offset: number;
}

export const creditsApi = {
  async getBalance(): Promise<CreditBalanceSummary> {
    const res = await apiClient.get<any>('/credits/balance');
    return res.data?.data ?? res.data;
  },

  async getLedger(options: { limit?: number; offset?: number; type?: LedgerType } = {}): Promise<LedgerHistoryResponse> {
    const params = new URLSearchParams();
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.offset) params.append('offset', options.offset.toString());
    if (options.type) params.append('type', options.type);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<any>(`/credits/ledger${query}`);
    return res.data?.data ?? res.data;
  },

  async verifyIntegrity(): Promise<{ userId: string; userBalance: number; ledgerSum: number; isConsistent: boolean }> {
    const res = await apiClient.get<any>('/credits/verify-integrity');
    return res.data?.data ?? res.data;
  },
};
