import { SessionState } from '@prisma/client';
import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { CREDIT_POLICY } from '../../config/constants.js';

/**
 * Paper §5.2: guard rails that keep the barter economy circulating.
 *
 *  1. Anti-hoarding: balances are capped at CREDIT_POLICY.MAX_BALANCE. A teacher who is
 *     at (or would go over) the cap cannot accept another teaching request until they
 *     spend credits by learning something. Credits are never destroyed, they simply
 *     stop accumulating in one wallet, and the matcher stops surfacing that teacher.
 *  2. Anti free-riding ("leechers"): after FREE_LEARNING_SESSIONS completed learning
 *     sessions a member must keep taught / learned >= MIN_TEACH_TO_LEARN_RATIO before
 *     requesting more learning sessions.
 */
export interface LearningEligibility {
  taught: number;
  learned: number;
  ratio: number | null;
  canLearn: boolean;
  reason: string | null;
}

export interface CreditPolicySnapshot extends LearningEligibility {
  balance: number;
  maxBalance: number;
  atCap: boolean;
  onboardingGrant: number;
  freeLearningSessions: number;
  minTeachToLearnRatio: number;
}

const COMPLETED_STATES: SessionState[] = [SessionState.COMPLETED, SessionState.RESOLVED_TEACHER];

export class CreditPolicyService {
  /** Pure rule, exported for unit tests. */
  static evaluateLearning(taught: number, learned: number): LearningEligibility {
    const ratio = learned === 0 ? null : taught / learned;
    if (learned < CREDIT_POLICY.FREE_LEARNING_SESSIONS) {
      return { taught, learned, ratio, canLearn: true, reason: null };
    }
    const ok = (ratio ?? 0) >= CREDIT_POLICY.MIN_TEACH_TO_LEARN_RATIO;
    return {
      taught,
      learned,
      ratio,
      canLearn: ok,
      reason: ok
        ? null
        : `Teach-to-learn ratio too low (${taught} taught / ${learned} learned). ` +
          `Teach at least ${Math.ceil(learned * CREDIT_POLICY.MIN_TEACH_TO_LEARN_RATIO) - taught} more session(s) to keep learning.`,
    };
  }

  /** Pure rule, exported for unit tests. */
  static wouldExceedCap(balance: number, incoming: number): boolean {
    return balance + incoming > CREDIT_POLICY.MAX_BALANCE;
  }

  static async getCounts(userId: string) {
    const [taught, learned] = await Promise.all([
      prisma.session.count({ where: { teacherId: userId, state: { in: COMPLETED_STATES } } }),
      prisma.session.count({ where: { learnerId: userId, state: { in: COMPLETED_STATES } } }),
    ]);
    return { taught, learned };
  }

  static async getSnapshot(userId: string): Promise<CreditPolicySnapshot> {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { creditBalance: true } });
    if (!user) throw new AppError(404, 'User not found');
    const { taught, learned } = await this.getCounts(userId);
    const eligibility = this.evaluateLearning(taught, learned);
    return {
      ...eligibility,
      balance: user.creditBalance,
      maxBalance: CREDIT_POLICY.MAX_BALANCE,
      atCap: user.creditBalance >= CREDIT_POLICY.MAX_BALANCE,
      onboardingGrant: CREDIT_POLICY.ONBOARDING_GRANT,
      freeLearningSessions: CREDIT_POLICY.FREE_LEARNING_SESSIONS,
      minTeachToLearnRatio: CREDIT_POLICY.MIN_TEACH_TO_LEARN_RATIO,
    };
  }

  static async assertCanLearn(userId: string) {
    const { taught, learned } = await this.getCounts(userId);
    const result = this.evaluateLearning(taught, learned);
    if (!result.canLearn) {
      throw new AppError(403, `Free-riding guard: ${result.reason}`, 'TEACH_RATIO_TOO_LOW', result);
    }
  }

  static async assertTeacherCanEarn(teacherId: string, incoming: number) {
    const teacher = await prisma.user.findUnique({ where: { id: teacherId }, select: { creditBalance: true } });
    if (!teacher) throw new AppError(404, 'Teacher not found');
    if (this.wouldExceedCap(teacher.creditBalance, incoming)) {
      throw new AppError(
        409,
        `Anti-hoarding cap: accepting this session would take your balance to ${teacher.creditBalance + incoming}, ` +
          `above the ${CREDIT_POLICY.MAX_BALANCE}-credit limit. Spend some credits on learning first.`,
        'BALANCE_CAP_REACHED'
      );
    }
  }
}
