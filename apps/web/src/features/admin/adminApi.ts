import { apiClient } from '../../lib/apiClient.js';
import { ReviewStatus } from '@skillswap/shared-types';

export interface PendingVerification {
  id: string;
  userId: string;
  skillId: string;
  method: string;
  fileUrl?: string;
  quizScore?: number;
  status: ReviewStatus;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    verificationTier: number;
    trustScore: number;
  };
}

export interface DisputedSession {
  id: string;
  state: string;
  creditAmount: number;
  disputeReason?: string;
  startedAt?: string;
  endedAt?: string;
  createdAt: string;
  teacher: {
    id: string;
    name: string;
    email: string;
    trustScore: number;
    verificationTier: number;
  };
  learner: {
    id: string;
    name: string;
    email: string;
    trustScore: number;
    verificationTier: number;
  };
  skill: {
    id: string;
    name: string;
    category: string;
  };
}

export interface FraudFlagItem {
  id: string;
  kind: string;
  severity: number;
  userIds: string[];
  evidence: Record<string, any>;
  status: ReviewStatus;
  createdAt: string;
}

export interface AdminAnalytics {
  users: {
    total: number;
    active: number;
    frozen: number;
    avgTrustScore: number;
    tierDistribution: {
      tier0: number;
      tier1: number;
      tier2: number;
      tier3: number;
    };
  };
  sessions: {
    total: number;
    completed: number;
    disputed: number;
    completionRate: number;
  };
  economy: {
    totalCreditsInCirculation: number;
    totalLedgerEntries: number;
  };
  queues: {
    pendingVerifications: number;
    pendingDisputes: number;
    pendingFraudFlags: number;
  };
}

export interface FraudScanResponse {
  flagsCreated: number;
  pairConcentrationCount: number;
  cycleCount: number;
  velocityCount: number;
  ratingAnomalyCount: number;
  frozenAccountsCount: number;
}

export const adminApi = {
  // Verifications
  getPendingVerifications: async (): Promise<PendingVerification[]> => {
    const res = await apiClient.get<any>('/admin/verifications');
    return res.data?.data ?? res.data;
  },

  reviewVerification: async (
    id: string,
    status: ReviewStatus,
    reviewNote?: string
  ): Promise<PendingVerification> => {
    const res = await apiClient.patch<any>(`/admin/verifications/${id}`, { status, reviewNote });
    return res.data?.data ?? res.data;
  },

  // Disputes
  getDisputes: async (): Promise<DisputedSession[]> => {
    const res = await apiClient.get<any>('/admin/disputes');
    return res.data?.data ?? res.data;
  },

  resolveDispute: async (
    sessionId: string,
    resolution: 'RESOLVED_TEACHER' | 'RESOLVED_LEARNER',
    adminNote: string
  ): Promise<any> => {
    const res = await apiClient.post<any>(`/admin/disputes/${sessionId}/resolve`, { resolution, adminNote });
    return res.data?.data ?? res.data;
  },

  // Fraud
  getFraudFlags: async (status?: ReviewStatus): Promise<FraudFlagItem[]> => {
    const res = await apiClient.get<any>('/admin/fraud-flags', { params: status ? { status } : undefined });
    return res.data?.data ?? res.data;
  },

  reviewFraudFlag: async (
    id: string,
    action: 'DISMISS' | 'CONFIRM_FREEZE',
    adminNote?: string
  ): Promise<FraudFlagItem> => {
    const res = await apiClient.patch<any>(`/admin/fraud-flags/${id}`, { action, adminNote });
    return res.data?.data ?? res.data;
  },

  runFraudScan: async (): Promise<FraudScanResponse> => {
    const res = await apiClient.post<any>('/admin/fraud/run-scan');
    return res.data?.data ?? res.data;
  },

  // Analytics
  getAnalytics: async (): Promise<AdminAnalytics> => {
    const res = await apiClient.get<any>('/admin/analytics');
    return res.data?.data ?? res.data;
  },
};
