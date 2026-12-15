import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, PendingVerification, DisputedSession, FraudFlagItem, AdminAnalytics } from './adminApi.js';
import { ReviewStatus } from '@skillswap/shared-types';

export function useAdmin() {
  const queryClient = useQueryClient();

  // 1. Analytics
  const analyticsQuery = useQuery<AdminAnalytics>({
    queryKey: ['admin', 'analytics'],
    queryFn: () => adminApi.getAnalytics(),
    refetchInterval: 15000,
  });

  // 2. Verifications
  const verificationsQuery = useQuery<PendingVerification[]>({
    queryKey: ['admin', 'verifications'],
    queryFn: () => adminApi.getPendingVerifications(),
  });

  const reviewVerificationMutation = useMutation({
    mutationFn: ({ id, status, reviewNote }: { id: string; status: ReviewStatus; reviewNote?: string }) =>
      adminApi.reviewVerification(id, status, reviewNote),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'verifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    },
  });

  // 3. Disputes
  const disputesQuery = useQuery<DisputedSession[]>({
    queryKey: ['admin', 'disputes'],
    queryFn: () => adminApi.getDisputes(),
  });

  const resolveDisputeMutation = useMutation({
    mutationFn: ({
      sessionId,
      resolution,
      adminNote,
    }: {
      sessionId: string;
      resolution: 'RESOLVED_TEACHER' | 'RESOLVED_LEARNER';
      adminNote: string;
    }) => adminApi.resolveDispute(sessionId, resolution, adminNote),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'disputes'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    },
  });

  // 4. Fraud Flags
  const fraudFlagsQuery = useQuery<FraudFlagItem[]>({
    queryKey: ['admin', 'fraud-flags'],
    queryFn: () => adminApi.getFraudFlags(),
  });

  const reviewFraudFlagMutation = useMutation({
    mutationFn: ({
      id,
      action,
      adminNote,
    }: {
      id: string;
      action: 'DISMISS' | 'CONFIRM_FREEZE';
      adminNote?: string;
    }) => adminApi.reviewFraudFlag(id, action, adminNote),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'fraud-flags'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    },
  });

  const runFraudScanMutation = useMutation({
    mutationFn: () => adminApi.runFraudScan(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'fraud-flags'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    },
  });

  return {
    analyticsQuery,
    verificationsQuery,
    reviewVerificationMutation,
    disputesQuery,
    resolveDisputeMutation,
    fraudFlagsQuery,
    reviewFraudFlagMutation,
    runFraudScanMutation,
  };
}
