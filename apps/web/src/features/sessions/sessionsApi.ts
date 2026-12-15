import { apiClient } from '../../lib/apiClient.js';
import { Session, SessionState } from '@skillswap/shared-types';

export interface RequestSessionPayload {
  teacherId: string;
  skillId: string;
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  creditAmount: number;
  matchScore?: number;
  matchExplain?: Record<string, unknown>;
}

export interface UserSessionsResponse {
  sessions: Session[];
  total: number;
  limit: number;
  offset: number;
}

export const sessionsApi = {
  async requestSession(payload: RequestSessionPayload): Promise<Session> {
    const res = await apiClient.post<any>('/sessions', payload);
    return res.data?.data ?? res.data;
  },

  async getMySessions(options: {
    role?: 'teacher' | 'learner';
    state?: SessionState;
    limit?: number;
    offset?: number;
  } = {}): Promise<UserSessionsResponse> {
    const params = new URLSearchParams();
    if (options.role) params.append('role', options.role);
    if (options.state) params.append('state', options.state);
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.offset) params.append('offset', options.offset.toString());

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<any>(`/sessions/mine${query}`);
    return res.data?.data ?? res.data;
  },

  async getSessionById(id: string): Promise<Session> {
    const res = await apiClient.get<any>(`/sessions/${id}`);
    return res.data?.data ?? res.data;
  },

  async acceptSession(id: string): Promise<Session> {
    const res = await apiClient.patch<any>(`/sessions/${id}/accept`, {});
    return res.data?.data ?? res.data;
  },

  async declineSession(id: string, reason?: string): Promise<Session> {
    const res = await apiClient.patch<any>(`/sessions/${id}/decline`, { reason });
    return res.data?.data ?? res.data;
  },

  async startSession(id: string): Promise<Session> {
    const res = await apiClient.patch<any>(`/sessions/${id}/start`, {});
    return res.data?.data ?? res.data;
  },

  async endSession(id: string): Promise<Session> {
    const res = await apiClient.patch<any>(`/sessions/${id}/end`, {});
    return res.data?.data ?? res.data;
  },

  async confirmSession(id: string): Promise<Session> {
    const res = await apiClient.patch<any>(`/sessions/${id}/confirm`, {});
    return res.data?.data ?? res.data;
  },

  async disputeSession(id: string, reason: string): Promise<Session> {
    const res = await apiClient.post<any>(`/sessions/${id}/dispute`, { reason });
    return res.data?.data ?? res.data;
  },

  async cancelSession(id: string, reason?: string): Promise<Session> {
    const res = await apiClient.patch<any>(`/sessions/${id}/cancel`, { reason });
    return res.data?.data ?? res.data;
  },
};
