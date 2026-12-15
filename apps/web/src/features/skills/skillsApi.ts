import { apiClient } from '../../lib/apiClient.js';
import { Skill, SkillOffer, SkillWant, Credential } from '@skillswap/shared-types';

export interface CreateOfferPayload {
  skillId: string;
  headline: string;
  description: string;
  proficiency: number;
  creditCost: number;
  isActive?: boolean;
}

export interface QuizResponse {
  skillId: string;
  skillName: string;
  totalQuestions: number;
  passingScorePct: number;
  questions: Array<{
    id: number;
    question: string;
    options: Array<{ id: string; text: string }>;
  }>;
}

export interface QuizSubmitResult {
  scorePct: number;
  passed: boolean;
  correctCount: number;
  totalCount: number;
  breakdown: Array<{
    questionId: number;
    question: string;
    selectedOption: string;
    correctOption: string;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export const skillsApi = {
  async getAllSkills(): Promise<Skill[]> {
    const res = await apiClient.get<Skill[]>('/skills');
    return res.data;
  },

  async getMyOffers(): Promise<SkillOffer[]> {
    const res = await apiClient.get<SkillOffer[]>('/skills/offers');
    return res.data;
  },

  async createOffer(payload: CreateOfferPayload): Promise<SkillOffer> {
    const res = await apiClient.post<SkillOffer>('/skills/offers', payload);
    return res.data;
  },

  async updateOffer(id: string, payload: Partial<CreateOfferPayload>): Promise<SkillOffer> {
    const res = await apiClient.patch<SkillOffer>(`/skills/offers/${id}`, payload);
    return res.data;
  },

  async deleteOffer(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete(`/skills/offers/${id}`);
    return res.data;
  },

  async getMyWants(): Promise<SkillWant[]> {
    const res = await apiClient.get<SkillWant[]>('/skills/wants');
    return res.data;
  },

  async submitCertificate(skillId: string, fileData: string, note?: string): Promise<Credential> {
    const res = await apiClient.post<Credential>('/verification/certificate', { skillId, fileData, note });
    return res.data;
  },

  async getQuiz(skillId: string): Promise<QuizResponse> {
    const res = await apiClient.get<QuizResponse>(`/verification/quiz/${skillId}`);
    return res.data;
  },

  async submitQuiz(skillId: string, answers: Record<number, string>): Promise<QuizSubmitResult> {
    const res = await apiClient.post<QuizSubmitResult>(`/verification/quiz/${skillId}/submit`, { answers });
    return res.data;
  },

  async getAdminVerifications(): Promise<any[]> {
    const res = await apiClient.get<any[]>('/admin/verifications');
    return res.data;
  },

  async reviewVerification(id: string, status: 'APPROVED' | 'REJECTED', reviewNote?: string): Promise<any> {
    const res = await apiClient.patch(`/admin/verifications/${id}`, { status, reviewNote });
    return res.data;
  },
};
