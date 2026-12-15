import { apiClient } from '../../lib/apiClient.js';

export interface CreditPolicy {
  taught: number;
  learned: number;
  ratio: number | null;
  canLearn: boolean;
  reason: string | null;
  balance: number;
  maxBalance: number;
  atCap: boolean;
  onboardingGrant: number;
  freeLearningSessions: number;
  minTeachToLearnRatio: number;
}

export async function getCreditPolicy(): Promise<CreditPolicy> {
  const res = await apiClient.get('/credits/policy');
  return res.data.data;
}
