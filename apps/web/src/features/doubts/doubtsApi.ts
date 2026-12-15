import { apiClient } from '../../lib/apiClient.js';
import { Doubt, DoubtStatus } from '@skillswap/shared-types';

export interface PreSessionDigest {
  sessionId: string;
  skillName: string;
  learnerName: string;
  teacherName: string;
  generatedAt: string;
  doubtCount: number;
  unresolvedDoubts: Array<{
    id: string;
    question: string;
    aiAnswer?: string | null;
    status: DoubtStatus;
    createdAt: string;
  }>;
  agenda: {
    summary: string;
    focusAreas: string[];
    suggestedExercises: string[];
    recommendedTimeAllocation: Array<{ topic: string; minutes: number }>;
  };
}

export interface AskDoubtResponse {
  doubt: Doubt;
  isEscalated: boolean;
  escalationReason?: string;
  followUpQuestion?: string;
  suggestedActions?: string[];
}

export const doubtsApi = {
  async askDoubt(payload: {
    skillId: string;
    question: string;
    sessionId?: string | null;
    mode?: 'chat' | 'socratic' | 'practice' | 'analogy' | 'pitfalls';
    history?: { role: 'user' | 'assistant'; content: string }[];
  }): Promise<AskDoubtResponse> {
    const res = await apiClient.post<any>('/doubts', payload);
    return res.data?.data ?? res.data;
  },

  async escalateDoubt(id: string): Promise<Doubt> {
    const res = await apiClient.post<any>(`/doubts/${id}/escalate`, {});
    return res.data?.data ?? res.data;
  },

  async replyToDoubt(id: string, replyText: string): Promise<Doubt> {
    const res = await apiClient.post<any>(`/doubts/${id}/reply`, { replyText });
    return res.data?.data ?? res.data;
  },

  async getMyDoubts(): Promise<{ asked: Doubt[]; received: Doubt[] }> {
    const res = await apiClient.get<any>('/doubts/mine');
    return res.data?.data ?? res.data;
  },

  async getSessionDoubts(sessionId: string): Promise<Doubt[]> {
    const res = await apiClient.get<any>(`/doubts/session/${sessionId}`);
    return res.data?.data ?? res.data;
  },

  async getSessionDigest(sessionId: string): Promise<PreSessionDigest> {
    const res = await apiClient.get<any>(`/doubts/digest/${sessionId}`);
    return res.data?.data ?? res.data;
  },
};
