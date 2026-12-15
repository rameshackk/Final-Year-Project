import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewsApi } from './reviewsApi.js';

export function useSubjectReviews(userId: string, options: { limit?: number; offset?: number } = {}) {
  return useQuery({
    queryKey: ['reviews', 'subject', userId, options],
    queryFn: () => reviewsApi.getSubjectReviews(userId, options),
    enabled: !!userId,
  });
}

export function useSessionReviews(sessionId: string) {
  return useQuery({
    queryKey: ['reviews', 'session', sessionId],
    queryFn: () => reviewsApi.getSessionReviews(sessionId),
    enabled: !!sessionId,
  });
}

export function useCreateReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      sessionId: string;
      rating: number;
      comment: string;
      displayAnon?: boolean;
    }) => reviewsApi.createReview(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['trust'] });
    },
  });
}
