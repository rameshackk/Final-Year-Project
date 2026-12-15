import { Role, UserStatus, VerifyMethod, ReviewStatus } from './enums.js';

export interface Skill {
  id: string;
  name: string;
  category: string;
  description: string;
}

export interface SkillOffer {
  id: string;
  userId: string;
  skillId: string;
  skill?: Skill;
  headline: string;
  description: string;
  proficiency: number; // 1..5
  creditCost: number;
  isVerified: boolean;
  verifiedVia?: VerifyMethod | null;
  verifiedAt?: Date | string | null;
  isActive: boolean;
  user?: Partial<UserProfile>;
}

export interface SkillWant {
  id: string;
  userId: string;
  skillId: string;
  skill?: Skill;
  description: string;
  targetLevel: number;
}

export interface AvailabilitySlot {
  id: string;
  userId: string;
  dayOfWeek: number; // 0..6 (0=Sun, 6=Sat)
  startMin: number;  // minutes from midnight (0..1439)
  endMin: number;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  bio?: string | null;
  timezone: string;
  role: Role;
  verificationTier: number; // 0..3
  trustScore: number;
  trustUpdatedAt?: Date | string | null;
  isProvisional: boolean;
  creditBalance: number;
  status: UserStatus;
  createdAt: Date | string;
  offers?: SkillOffer[];
  wants?: SkillWant[];
  availability?: AvailabilitySlot[];
}

export interface Credential {
  id: string;
  userId: string;
  skillId: string;
  method: VerifyMethod;
  fileUrl?: string | null;
  quizScore?: number | null;
  status: ReviewStatus;
  reviewedBy?: string | null;
  reviewNote?: string | null;
  createdAt: Date | string;
}
