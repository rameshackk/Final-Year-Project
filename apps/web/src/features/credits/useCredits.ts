import { useQuery } from '@tanstack/react-query';
import { creditsApi } from './creditsApi.js';
import { LedgerType } from '@skillswap/shared-types';

export function useCredits(options: { limit?: number; offset?: number; type?: LedgerType } = {}) {
  const balanceQuery = useQuery({
    queryKey: ['credits', 'balance'],
    queryFn: () => creditsApi.getBalance(),
    refetchInterval: 15000,
  });

  const ledgerQuery = useQuery({
    queryKey: ['credits', 'ledger', options],
    queryFn: () => creditsApi.getLedger(options),
  });

  return {
    balance: balanceQuery.data,
    ledger: ledgerQuery.data?.entries || [],
    totalLedgerCount: ledgerQuery.data?.total || 0,
    isLoading: balanceQuery.isLoading || ledgerQuery.isLoading,
    refetch: () => {
      balanceQuery.refetch();
      ledgerQuery.refetch();
    },
  };
}
