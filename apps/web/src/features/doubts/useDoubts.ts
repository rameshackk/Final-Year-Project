import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { doubtsApi } from './doubtsApi.js';

export function useMyDoubts() {
  return useQuery({
    queryKey: ['doubts', 'mine'],
    queryFn: () => doubtsApi.getMyDoubts(),
    refetchInterval: 10000,
  });
}

export function useSessionDoubts(sessionId: string) {
  return useQuery({
    queryKey: ['doubts', 'session', sessionId],
    queryFn: () => doubtsApi.getSessionDoubts(sessionId),
    enabled: !!sessionId,
    refetchInterval: 5000,
  });
}

export function useSessionDigest(sessionId: string) {
  return useQuery({
    queryKey: ['doubts', 'digest', sessionId],
    queryFn: () => doubtsApi.getSessionDigest(sessionId),
    enabled: !!sessionId,
  });
}

export function useDoubtMutations() {
  const queryClient = useQueryClient();

  const askMutation = useMutation({
    mutationFn: (payload: {
      skillId: string;
      question: string;
      sessionId?: string | null;
      mode?: 'chat' | 'socratic' | 'practice' | 'analogy' | 'pitfalls';
      history?: { role: 'user' | 'assistant'; content: string }[];
    }) => doubtsApi.askDoubt(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doubts'] });
    },
  });

  const escalateMutation = useMutation({
    mutationFn: (id: string) => doubtsApi.escalateDoubt(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doubts'] });
    },
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, replyText }: { id: string; replyText: string }) =>
      doubtsApi.replyToDoubt(id, replyText),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doubts'] });
    },
  });

  return {
    askDoubt: askMutation.mutateAsync,
    escalateDoubt: escalateMutation.mutateAsync,
    replyToDoubt: replyMutation.mutateAsync,
    isAsking: askMutation.isPending,
    isEscalating: escalateMutation.isPending,
    isReplying: replyMutation.isPending,
  };
}
