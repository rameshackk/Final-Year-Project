import { useQuery } from '@tanstack/react-query';
import { trustApi } from './trustApi.js';

export function useTrust(userId?: string) {
  const breakdownQuery = useQuery({
    queryKey: ['trust-breakdown', userId || 'me'],
    queryFn: () => (userId ? trustApi.getUserTrustBreakdown(userId) : trustApi.getMyTrustBreakdown()),
  });

  const eventsQuery = useQuery({
    queryKey: ['trust-events', userId || 'me'],
    queryFn: () => trustApi.getUserTrustEvents(userId),
  });

  return {
    breakdown: breakdownQuery.data,
    events: eventsQuery.data || [],
    isLoading: breakdownQuery.isLoading,
    refetch: breakdownQuery.refetch,
  };
}
