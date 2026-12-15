import { DoubtStatus } from './enums.js';

export interface Doubt {
  id: string;
  sessionId?: string | null;
  userId: string;
  skillId: string;
  question: string;
  aiAnswer?: string | null;
  aiConfidence?: number | null;
  status: DoubtStatus;
  teacherReply?: string | null;
  createdAt: Date | string;
}

export interface DoubtDigest {
  sessionId: string;
  skillName: string;
  learnerName: string;
  unresolvedCount: number;
  keyTopics: string[];
  suggestedAgenda: string[];
}
