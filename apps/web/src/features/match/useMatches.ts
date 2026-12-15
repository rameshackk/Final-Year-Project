import { useQuery } from '@tanstack/react-query';
import { matchApi, MatchParams } from './matchApi.js';

export function useMatches(params: MatchParams | null) {
  return useQuery({
    queryKey: ['matches', params],
    queryFn: () => matchApi.findTeachers(params!),
    enabled: !!params,
    staleTime: 30_000,
    retry: false,
  });
}

export function useDiscover(params: { q?: string; category?: string }) {
  return useQuery({
    queryKey: ['discover', params],
    queryFn: () => matchApi.discover(params),
    staleTime: 30_000,
  });
}
