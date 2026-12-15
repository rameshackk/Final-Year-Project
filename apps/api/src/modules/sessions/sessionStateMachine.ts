import { SessionState } from '@prisma/client';
import { AppError } from '../../middleware/errorHandler.js';

export const VALID_SESSION_TRANSITIONS: Record<SessionState, SessionState[]> = {
  [SessionState.REQUESTED]: [
    SessionState.ACCEPTED,
    // Accept + escrow lock happen atomically in EscrowService.lockCredits
    SessionState.SCHEDULED,
    SessionState.DECLINED,
    SessionState.CANCELLED,
  ],
  [SessionState.ACCEPTED]: [
    SessionState.SCHEDULED,
    SessionState.CANCELLED,
    SessionState.DECLINED,
  ],
  [SessionState.SCHEDULED]: [
    SessionState.IN_PROGRESS,
    SessionState.CANCELLED,
  ],
  [SessionState.IN_PROGRESS]: [
    SessionState.AWAITING_CONFIRMATION,
    SessionState.DISPUTED,
  ],
  [SessionState.AWAITING_CONFIRMATION]: [
    SessionState.COMPLETED,
    SessionState.DISPUTED,
  ],
  [SessionState.DISPUTED]: [
    SessionState.RESOLVED_TEACHER,
    SessionState.RESOLVED_LEARNER,
    SessionState.COMPLETED,
  ],
  [SessionState.DECLINED]: [],
  [SessionState.CANCELLED]: [],
  [SessionState.COMPLETED]: [],
  [SessionState.RESOLVED_TEACHER]: [],
  [SessionState.RESOLVED_LEARNER]: [],
};

export class SessionStateMachine {
  /**
   * Validate if a state transition is legal according to §5.4
   */
  static canTransition(from: SessionState, to: SessionState): boolean {
    const allowed = VALID_SESSION_TRANSITIONS[from];
    return allowed ? allowed.includes(to) : false;
  }

  /**
   * Assert transition is valid or throw 400 AppError
   */
  static assertValidTransition(from: SessionState, to: SessionState, sessionId?: string) {
    if (!this.canTransition(from, to)) {
      throw new AppError(
        400,
        `Invalid session state transition from ${from} to ${to}${sessionId ? ` for session ${sessionId}` : ''}.`
      );
    }
  }

  /**
   * Calculate cancellation refund & penalty breakdown
   * Section 5.4: Cancel >24h before start: full refund. <24h: 25% penalty to canceller, rest refunded.
   */
  static calculateCancellationPolicy(params: {
    scheduledStart: Date | null;
    creditAmount: number;
    cancelledByRole: 'LEARNER' | 'TEACHER';
  }): {
    isLateCancellation: boolean;
    learnerRefund: number;
    cancellerPenalty: number;
    teacherCompensation: number;
    memo: string;
  } {
    const { scheduledStart, creditAmount, cancelledByRole } = params;

    if (!scheduledStart) {
      // If no schedule was set yet, full refund
      return {
        isLateCancellation: false,
        learnerRefund: creditAmount,
        cancellerPenalty: 0,
        teacherCompensation: 0,
        memo: 'Session cancelled before scheduling: 100% refund applied.',
      };
    }

    const now = new Date();
    const hoursUntilStart = (scheduledStart.getTime() - now.getTime()) / (1000 * 60 * 60);

    const isLateCancellation = hoursUntilStart < 24;

    if (!isLateCancellation) {
      // Early cancellation (>24h): 100% full refund to learner, 0 penalty
      return {
        isLateCancellation: false,
        learnerRefund: creditAmount,
        cancellerPenalty: 0,
        teacherCompensation: 0,
        memo: `Early cancellation (>24h notice: ${hoursUntilStart.toFixed(1)}h): Full ${creditAmount} credits refunded.`,
      };
    }

    // Late cancellation (<24h notice): 25% penalty to the canceller
    const penaltyAmount = Math.max(1, Math.round(creditAmount * 0.25));

    if (cancelledByRole === 'LEARNER') {
      // Learner cancelled late: gets back 75%, 25% penalty awarded to teacher
      const learnerRefund = creditAmount - penaltyAmount;
      return {
        isLateCancellation: true,
        learnerRefund,
        cancellerPenalty: penaltyAmount,
        teacherCompensation: penaltyAmount,
        memo: `Late cancellation by learner (<24h notice: ${hoursUntilStart.toFixed(1)}h): ${learnerRefund} credits refunded, ${penaltyAmount} penalty credited to teacher.`,
      };
    } else {
      // Teacher cancelled late: learner gets 100% refund, teacher receives penalty deduction
      return {
        isLateCancellation: true,
        learnerRefund: creditAmount,
        cancellerPenalty: penaltyAmount,
        teacherCompensation: 0,
        memo: `Late cancellation by teacher (<24h notice: ${hoursUntilStart.toFixed(1)}h): Full ${creditAmount} credits refunded to learner, penalty recorded against teacher.`,
      };
    }
  }
}
