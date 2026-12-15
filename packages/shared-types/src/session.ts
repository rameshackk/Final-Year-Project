import { SessionState } from './enums.js';
import { UserProfile, Skill } from './user.js';

export interface Session {
  id: string;
  teacherId: string;
  learnerId: string;
  skillId: string;
  state: SessionState;
  scheduledStart?: Date | string | null;
  scheduledEnd?: Date | string | null;
  creditAmount: number;
  escrowId?: string | null;
  matchScore?: number | null;
  matchExplain?: Record<string, unknown> | null;
  startedAt?: Date | string | null;
  endedAt?: Date | string | null;
  confirmedAt?: Date | string | null;
  disputeReason?: string | null;

  teacher?: Partial<UserProfile>;
  learner?: Partial<UserProfile>;
  skill?: Skill;
}

export interface Review {
  id: string;
  sessionId: string;
  subjectId: string;
  rating: number; // 1..5
  comment: string;
  displayAnon: boolean;
  createdAt: Date | string;
}
