import { apiClient } from '../../lib/apiClient.js';

export interface MatchTeacher {
  id: string;
  name: string;
  avatarUrl?: string | null;
  bio?: string | null;
  trustScore: number;
  isProvisional: boolean;
  verificationTier: number;
  completedSessions: number;
}

export interface MatchCandidateDto {
  rank: number;
  offerId: string;
  skill: { id: string; name: string; category: string };
  headline: string;
  description: string;
  proficiency: number;
  creditCost: number;
  verifiedVia?: string | null;
  teacher: MatchTeacher;
  score: number;
  rawScore: number;
  fairnessDiscount: number;
  isNewTeacher: boolean;
  suggestedSlot: { start: string; end: string } | null;
  explanation: {
    similarityPct: number;
    trustScore: number;
    overlappingMinutes: number | null;
    overlappingSlots: number;
    levelFit: number;
    components: { similarity: number; trust: number; availability: number; levelFit: number };
    recentSessions7d: number;
    recentImpressions7d: number;
    reason: string;
  };
}

export interface MatchResponse {
  query: { text: string; skillId: string | null; skillName: string | null; targetLevel: number; minTrust: number; fairness: boolean };
  candidates: MatchCandidateDto[];
  diagnostics: {
    offersConsidered: number;
    semanticPool: number;
    passedFilters: number;
    filteredOut: Record<string, number>;
    newTeacherShare: number;
    weights: Record<string, number>;
  };
  learner: { balance: number; hasAvailability: boolean; canLearn: boolean; policyNote: string | null };
}

export interface MatchParams {
  q?: string;
  skillId?: string;
  targetLevel?: number;
  minTrust?: number;
  fairness?: boolean;
  limit?: number;
}

export interface DiscoverResult {
  offerId: string;
  headline: string;
  description: string;
  proficiency: number;
  creditCost: number;
  skill: { id: string; name: string; category: string };
  teacher: { id: string; name: string; avatarUrl?: string | null; trustScore: number; isProvisional: boolean; verificationTier: number };
  similarityPct: number | null;
}

export const matchApi = {
  async findTeachers(params: MatchParams): Promise<MatchResponse> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) qs.append(k, String(v));
    });
    const res = await apiClient.get(`/match?${qs.toString()}`);
    return res.data.data;
  },

  async discover(params: { q?: string; category?: string }): Promise<{ categories: string[]; results: DiscoverResult[] }> {
    const qs = new URLSearchParams();
    if (params.q) qs.append('q', params.q);
    if (params.category) qs.append('category', params.category);
    const res = await apiClient.get(`/match/discover?${qs.toString()}`);
    return res.data.data;
  },
};
