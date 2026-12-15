import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionsApi, RequestSessionPayload } from './sessionsApi.js';
import { SessionState } from '@skillswap/shared-types';

export function useSessions(options: {
  role?: 'teacher' | 'learner';
  state?: SessionState;
  limit?: number;
  offset?: number;
} = {}) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  /** Wrap a mutation so API errors surface in the UI instead of as unhandled rejections. */
  function safe<A, R>(fn: (arg: A) => Promise<R>) {
    return async (arg: A): Promise<R | undefined> => {
      setActionError(null);
      try {
        return await fn(arg);
      } catch (err: any) {
        setActionError(err?.response?.data?.error ?? err?.message ?? 'Action failed');
        return undefined;
      }
    };
  }

  const sessionsQuery = useQuery({
    queryKey: ['sessions', options],
    queryFn: () => sessionsApi.getMySessions(options),
    refetchInterval: 10000,
  });

  const invalidateSessions = () => {
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
    queryClient.invalidateQueries({ queryKey: ['credits'] });
  };

  const requestMutation = useMutation({
    mutationFn: (payload: RequestSessionPayload) => sessionsApi.requestSession(payload),
    onSuccess: invalidateSessions,
  });

  const acceptMutation = useMutation({
    mutationFn: (id: string) => sessionsApi.acceptSession(id),
    onSuccess: invalidateSessions,
  });

  const declineMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      sessionsApi.declineSession(id, reason),
    onSuccess: invalidateSessions,
  });

  const startMutation = useMutation({
    mutationFn: (id: string) => sessionsApi.startSession(id),
    onSuccess: invalidateSessions,
  });

  const endMutation = useMutation({
    mutationFn: (id: string) => sessionsApi.endSession(id),
    onSuccess: invalidateSessions,
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => sessionsApi.confirmSession(id),
    onSuccess: invalidateSessions,
  });

  const disputeMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      sessionsApi.disputeSession(id, reason),
    onSuccess: invalidateSessions,
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      sessionsApi.cancelSession(id, reason),
    onSuccess: invalidateSessions,
  });

  return {
    sessions: sessionsQuery.data?.sessions || [],
    total: sessionsQuery.data?.total || 0,
    isLoading: sessionsQuery.isLoading,
    refetch: sessionsQuery.refetch,
    requestSession: requestMutation.mutateAsync,
    acceptSession: safe(acceptMutation.mutateAsync),
    declineSession: safe(declineMutation.mutateAsync),
    startSession: safe(startMutation.mutateAsync),
    endSession: safe(endMutation.mutateAsync),
    confirmSession: safe(confirmMutation.mutateAsync),
    disputeSession: safe(disputeMutation.mutateAsync),
    cancelSession: safe(cancelMutation.mutateAsync),
    actionError,
    clearActionError: () => setActionError(null),
    isActionLoading:
      requestMutation.isPending ||
      acceptMutation.isPending ||
      declineMutation.isPending ||
      startMutation.isPending ||
      endMutation.isPending ||
      confirmMutation.isPending ||
      disputeMutation.isPending ||
      cancelMutation.isPending,
  };
}
