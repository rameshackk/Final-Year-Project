import { apiClient } from '../../lib/apiClient.js';
import { TrustBreakdown, TrustEvent } from '@skillswap/shared-types';

export const trustApi = {
  async getMyTrustBreakdown(): Promise<TrustBreakdown> {
    const res = await apiClient.get<TrustBreakdown>('/trust/me');
    return res.data;
  },

  async getUserTrustBreakdown(userId: string): Promise<TrustBreakdown> {
    const res = await apiClient.get<TrustBreakdown>(`/trust/${userId}`);
    return res.data;
  },

  async getUserTrustEvents(userId?: string): Promise<TrustEvent[]> {
    const path = userId ? `/trust/${userId}/events` : '/trust/me/events';
    const res = await apiClient.get<TrustEvent[]>(path);
    return res.data;
  },
};
