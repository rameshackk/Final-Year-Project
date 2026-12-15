import { SkillOffer } from './user.js';

export interface MatchExplanation {
  similarityPct: number;
  trustScore: number;
  overlappingSlots: number;
  levelFit: number;
  reason: string;
}

export interface MatchCandidate {
  offer: SkillOffer;
  score: number;
  rawScore: number;
  fairnessDiscount: number;
  explanation: MatchExplanation;
}

export interface MatchQueryParams {
  skillId: string;
  minTrust?: number;
  wantDescription?: string;
}
