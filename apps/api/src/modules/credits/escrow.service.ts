import { PrismaClient, Prisma, SessionState, LedgerType } from '@prisma/client';
import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { LedgerService } from './ledger.service.js';
import { SessionStateMachine } from '../sessions/sessionStateMachine.js';
import { trustService } from '../trust/trust.service.js';
import { SocketService } from '../../services/socket.service.js';

export class EscrowService {
  /**
   * LOCK credits in escrow when session is accepted/scheduled.
   * Debits learner account inside an isolated Prisma transaction.
   */
  static async lockCredits(sessionId: string) {
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: {
          learner: { select: { id: true, creditBalance: true, name: true } },
          teacher: { select: { id: true, name: true } },
          skill: { select: { name: true } },
        },
      });

      if (!session) {
        throw new AppError(404, 'Session not found');
      }

      // Check state transition
      if (session.state === SessionState.SCHEDULED) {
        // Idempotency: already locked and scheduled
        return session;
      }

      SessionStateMachine.assertValidTransition(session.state, SessionState.SCHEDULED, sessionId);

      if (session.learner.creditBalance < session.creditAmount) {
        throw new AppError(
          400,
          `Learner has insufficient balance (${session.learner.creditBalance}) for session cost (${session.creditAmount}).`
        );
      }

      // 1. Record ESCROW_LOCK debit on learner
      await LedgerService.recordEntry(tx, {
        userId: session.learnerId,
        sessionId: session.id,
        type: LedgerType.ESCROW_LOCK,
        amount: -session.creditAmount,
        memo: `Escrow lock of ${session.creditAmount} credits for session #${session.id.slice(-6)} (${session.skill.name})`,
      });

      // 2. Generate escrow transaction reference id
      const escrowId = `ESC-${session.id}-${Date.now().toString(36).toUpperCase()}`;

      // 3. Update session state to SCHEDULED
      const updatedSession = await tx.session.update({
        where: { id: session.id },
        data: {
          state: SessionState.SCHEDULED,
          escrowId,
        },
      });

      try {
        SocketService.emitSessionStateChange(
          session.id,
          [session.teacherId, session.learnerId],
          {
            sessionId: session.id,
            state: SessionState.SCHEDULED,
            updatedBy: session.teacherId, // the teacher accepted
            timestamp: new Date().toISOString(),
            meta: { escrowId, creditAmount: session.creditAmount },
          }
        );
      } catch {
        // Non-blocking
      }

      return updatedSession;
    });
  }


  /**
   * RELEASE escrow to teacher upon session completion.
   * Credits teacher account inside an isolated Prisma transaction.
   */
  static async releaseCredits(sessionId: string, confirmedByUserId: string) {
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: {
          learner: { select: { id: true, name: true } },
          teacher: { select: { id: true, name: true } },
          skill: { select: { name: true } },
        },
      });

      if (!session) {
        throw new AppError(404, 'Session not found');
      }

      if (session.state === SessionState.COMPLETED) {
        // Idempotency
        return session;
      }

      SessionStateMachine.assertValidTransition(session.state, SessionState.COMPLETED, sessionId);

      // 1. Record ESCROW_RELEASE credit on teacher
      await LedgerService.recordEntry(tx, {
        userId: session.teacherId,
        sessionId: session.id,
        type: LedgerType.ESCROW_RELEASE,
        amount: session.creditAmount,
        memo: `Escrow release: earned ${session.creditAmount} credits teaching #${session.id.slice(-6)} (${session.skill.name}) to ${session.learner.name}`,
      });

      // 2. Transition session to COMPLETED
      const completedSession = await tx.session.update({
        where: { id: session.id },
        data: {
          state: SessionState.COMPLETED,
          confirmedAt: new Date(),
        },
      });

      return completedSession;
    });

    // 3. Trigger Trust Event & recomputation for teacher & learner outside transaction
    try {
      await trustService.recomputeTrustScore(result.teacherId, 'SESSION_COMPLETED', {
        sessionId: result.id,
        role: 'TEACHER',
        creditAmount: result.creditAmount,
      });
      await trustService.recomputeTrustScore(result.learnerId, 'SESSION_COMPLETED', {
        sessionId: result.id,
        role: 'LEARNER',
        creditAmount: result.creditAmount,
      });
    } catch {
      // Trust recompute failure does not block session release
    }

    try {
      SocketService.emitSessionStateChange(
        result.id,
        [result.teacherId, result.learnerId],
        {
          sessionId: result.id,
          state: SessionState.COMPLETED,
          updatedBy: confirmedByUserId,
          timestamp: new Date().toISOString(),
        }
      );
    } catch {
      // Non-blocking
    }

    return result;
  }

  /**
   * REFUND escrow upon session cancellation.
   * Handles 24h cancellation penalty rules in §5.4.
   */
  static async cancelAndRefund(
    sessionId: string,
    cancelledByUserId: string,
    cancelReason?: string
  ) {
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: {
          learner: { select: { id: true, name: true } },
          teacher: { select: { id: true, name: true } },
          skill: { select: { name: true } },
        },
      });

      if (!session) {
        throw new AppError(404, 'Session not found');
      }

      const isLearner = cancelledByUserId === session.learnerId;
      const isTeacher = cancelledByUserId === session.teacherId;

      if (!isLearner && !isTeacher) {
        throw new AppError(403, 'Only participant learner or teacher can cancel the session.');
      }

      if (session.state === SessionState.CANCELLED) {
        return { updatedSession: session, isTeacher, isLearner, wasScheduled: false };
      }

      SessionStateMachine.assertValidTransition(session.state, SessionState.CANCELLED, sessionId);

      // If credits were locked in escrow (SCHEDULED state), execute refund / penalty logic
      if (session.escrowId && session.state === SessionState.SCHEDULED) {
        const policy = SessionStateMachine.calculateCancellationPolicy({
          scheduledStart: session.scheduledStart,
          creditAmount: session.creditAmount,
          cancelledByRole: isLearner ? 'LEARNER' : 'TEACHER',
        });

        // 1. Refund learner
        if (policy.learnerRefund > 0) {
          await LedgerService.recordEntry(tx, {
            userId: session.learnerId,
            sessionId: session.id,
            type: LedgerType.ESCROW_REFUND,
            amount: policy.learnerRefund,
            memo: `Escrow refund: ${policy.memo}`,
          });
        }

        // 2. If late cancellation by learner, teacher receives compensation penalty
        if (policy.teacherCompensation > 0) {
          await LedgerService.recordEntry(tx, {
            userId: session.teacherId,
            sessionId: session.id,
            type: LedgerType.PENALTY,
            amount: policy.teacherCompensation,
            memo: `Late cancellation compensation from session #${session.id.slice(-6)}`,
          });
        }

        // 3. If late cancellation by teacher, penalty recorded
        if (isTeacher && policy.isLateCancellation && policy.cancellerPenalty > 0) {
          await LedgerService.recordEntry(tx, {
            userId: session.teacherId,
            sessionId: session.id,
            type: LedgerType.PENALTY,
            amount: -policy.cancellerPenalty,
            memo: `Late cancellation penalty (<24h notice) for session #${session.id.slice(-6)}`,
          });
        }
      }

      // Update session state
      const updatedSession = await tx.session.update({
        where: { id: session.id },
        data: {
          state: SessionState.CANCELLED,
          disputeReason: cancelReason || `Cancelled by ${isLearner ? 'learner' : 'teacher'}`,
        },
      });

      return { updatedSession, isTeacher, isLearner, wasScheduled: !!session.escrowId };
    });

    // Recompute trust if late cancellation occurred
    if (result.wasScheduled) {
      const cancellerId = result.isTeacher ? result.updatedSession.teacherId : result.updatedSession.learnerId;
      try {
        await trustService.recomputeTrustScore(cancellerId, 'LATE_CANCEL', {
          sessionId: result.updatedSession.id,
        });
      } catch {
        // Non-blocking
      }
    }

    try {
      SocketService.emitSessionStateChange(
        result.updatedSession.id,
        [result.updatedSession.teacherId, result.updatedSession.learnerId],
        {
          sessionId: result.updatedSession.id,
          state: SessionState.CANCELLED,
          updatedBy: cancelledByUserId,
          timestamp: new Date().toISOString(),
          meta: { cancelReason },
        }
      );
    } catch {
      // Non-blocking
    }

    return result.updatedSession;
  }

  /**
   * Resolve Dispute (Admin Action)
   */
  static async resolveDispute(
    sessionId: string,
    resolution: 'RESOLVED_TEACHER' | 'RESOLVED_LEARNER',
    adminNote: string
  ) {
    const resolvedSession = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: {
          learner: { select: { id: true, name: true } },
          teacher: { select: { id: true, name: true } },
          skill: { select: { name: true } },
        },
      });

      if (!session) {
        throw new AppError(404, 'Session not found');
      }

      if (session.state !== SessionState.DISPUTED) {
        throw new AppError(400, `Cannot resolve dispute for session in state ${session.state}`);
      }

      if (resolution === 'RESOLVED_TEACHER') {
        // Release escrow to teacher
        await LedgerService.recordEntry(tx, {
          userId: session.teacherId,
          sessionId: session.id,
          type: LedgerType.ESCROW_RELEASE,
          amount: session.creditAmount,
          memo: `Dispute resolved in teacher favor: ${adminNote}`,
        });

        return tx.session.update({
          where: { id: session.id },
          data: {
            state: SessionState.RESOLVED_TEACHER,
            disputeReason: `[RESOLVED_TEACHER] ${adminNote}`,
          },
        });
      } else {
        // Full refund to learner
        await LedgerService.recordEntry(tx, {
          userId: session.learnerId,
          sessionId: session.id,
          type: LedgerType.ESCROW_REFUND,
          amount: session.creditAmount,
          memo: `Dispute resolved in learner favor: ${adminNote}`,
        });

        return tx.session.update({
          where: { id: session.id },
          data: {
            state: SessionState.RESOLVED_LEARNER,
            disputeReason: `[RESOLVED_LEARNER] ${adminNote}`,
          },
        });
      }
    });

    try {
      SocketService.emitSessionStateChange(
        resolvedSession.id,
        [resolvedSession.teacherId, resolvedSession.learnerId],
        {
          sessionId: resolvedSession.id,
          state: resolvedSession.state,
          updatedBy: 'ADMIN',
          timestamp: new Date().toISOString(),
          meta: { adminNote },
        }
      );
    } catch {
      // Non-blocking
    }

    return resolvedSession;
  }
}

