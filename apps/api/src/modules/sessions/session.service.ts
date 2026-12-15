import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { SessionState, Prisma } from '@prisma/client';
import { EscrowService } from '../credits/escrow.service.js';
import { SessionStateMachine } from './sessionStateMachine.js';
import { CreditPolicyService } from '../credits/policy.service.js';
import { NotificationService } from '../notifications/notification.service.js';
import { SocketService } from '../../services/socket.service.js';

function broadcast(updated: { id: string; teacherId: string; learnerId: string; state: SessionState }, by: string) {
  try {
    SocketService.emitSessionStateChange(updated.id, [updated.teacherId, updated.learnerId], {
      sessionId: updated.id,
      state: updated.state,
      updatedBy: by,
      timestamp: new Date().toISOString(),
    });
  } catch {
    // non-blocking
  }
}

export class SessionService {
  /**
   * Request a new skill-swap session
   */
  static async requestSession(
    learnerId: string,
    data: {
      teacherId: string;
      skillId: string;
      scheduledStart?: Date | string | null;
      scheduledEnd?: Date | string | null;
      creditAmount: number;
      matchScore?: number;
      matchExplain?: Record<string, unknown>;
    }
  ) {
    const { teacherId, skillId, scheduledStart, scheduledEnd, creditAmount, matchScore, matchExplain } = data;

    if (learnerId === teacherId) {
      throw new AppError(400, 'Cannot request a skill-swap session with yourself.');
    }

    // 1. Verify learner balance
    const learner = await prisma.user.findUnique({
      where: { id: learnerId },
      select: { id: true, creditBalance: true, status: true },
    });

    if (!learner) {
      throw new AppError(404, 'Learner account not found');
    }

    if (learner.status !== 'ACTIVE') {
      throw new AppError(403, 'Your account status must be ACTIVE to request sessions.');
    }

    // Paper §5.2 anti free-riding guard (minimum teach-to-learn ratio)
    await CreditPolicyService.assertCanLearn(learnerId);

    if (learner.creditBalance < creditAmount) {
      throw new AppError(
        400,
        `Insufficient credits: You need ${creditAmount} credits, but have ${learner.creditBalance}. Teach a session to earn more.`
      );
    }

    // 2. Verify teacher offer
    const offer = await prisma.skillOffer.findUnique({
      where: {
        userId_skillId: {
          userId: teacherId,
          skillId,
        },
      },
      include: { user: { select: { status: true, name: true } } },
    });

    if (!offer || !offer.isActive) {
      throw new AppError(404, 'Selected skill offer is not active or available.');
    }

    if (offer.user.status !== 'ACTIVE') {
      throw new AppError(400, 'Teacher account is currently inactive.');
    }

    // 3. Collusion check (§5.3 Stage 2: pairSessionCount < 3 in last 30d)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentPairSessions = await prisma.session.count({
      where: {
        teacherId,
        learnerId,
        createdAt: { gte: thirtyDaysAgo },
        state: { in: [SessionState.COMPLETED, SessionState.SCHEDULED, SessionState.IN_PROGRESS] },
      },
    });

    if (recentPairSessions >= 3) {
      throw new AppError(
        429,
        'Collusion Safeguard: Maximum 3 sessions per 30-day window allowed between the same pair of members.'
      );
    }

    // 4. Create session in REQUESTED state
    const session = await prisma.session.create({
      data: {
        learnerId,
        teacherId,
        skillId,
        creditAmount,
        state: SessionState.REQUESTED,
        scheduledStart: scheduledStart ? new Date(scheduledStart) : null,
        scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : null,
        matchScore: matchScore ?? null,
        matchExplain: matchExplain ? (matchExplain as Prisma.InputJsonValue) : Prisma.JsonNull,
      },
      include: {
        skill: true,
        teacher: { select: { id: true, name: true, avatarUrl: true, trustScore: true } },
        learner: { select: { id: true, name: true, avatarUrl: true, trustScore: true } },
      },
    });

    void NotificationService.notify(teacherId, {
      type: 'SESSION',
      title: 'New session request',
      body: `${session.learner.name} wants to learn ${session.skill.name} for ${creditAmount} credits.`,
      link: '/sessions',
    });

    return session;
  }

  /**
   * Teacher accepts session -> triggers escrow lock -> SCHEDULED
   */
  static async acceptSession(sessionId: string, teacherId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    if (session.teacherId !== teacherId) {
      throw new AppError(403, 'Only the designated teacher can accept this session request.');
    }

    if (session.state !== SessionState.REQUESTED) {
      throw new AppError(400, `Cannot accept session in state ${session.state}`);
    }

    // Paper §5.2 anti-hoarding cap: teacher must have room to earn these credits
    await CreditPolicyService.assertTeacherCanEarn(teacherId, session.creditAmount);

    // Lock credits in escrow and set state to SCHEDULED
    return EscrowService.lockCredits(sessionId);
  }

  /**
   * Teacher declines session request
   */
  static async declineSession(sessionId: string, teacherId: string, reason?: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    if (session.teacherId !== teacherId) {
      throw new AppError(403, 'Only the designated teacher can decline this session request.');
    }

    SessionStateMachine.assertValidTransition(session.state, SessionState.DECLINED, sessionId);

    const updated = await prisma.session.update({
      where: { id: sessionId },
      data: {
        state: SessionState.DECLINED,
        disputeReason: reason || 'Declined by teacher',
      },
    });
    broadcast(updated, teacherId);
    return updated;
  }

  /**
   * Start session -> IN_PROGRESS
   */
  static async startSession(sessionId: string, userId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new AppError(403, 'Unauthorized to start this session.');
    }

    SessionStateMachine.assertValidTransition(session.state, SessionState.IN_PROGRESS, sessionId);

    const updated = await prisma.session.update({
      where: { id: sessionId },
      data: {
        state: SessionState.IN_PROGRESS,
        startedAt: new Date(),
      },
    });
    broadcast(updated, userId);
    return updated;
  }

  /**
   * End session -> AWAITING_CONFIRMATION
   */
  static async endSession(sessionId: string, userId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new AppError(403, 'Unauthorized to end this session.');
    }

    SessionStateMachine.assertValidTransition(session.state, SessionState.AWAITING_CONFIRMATION, sessionId);

    const updated = await prisma.session.update({
      where: { id: sessionId },
      data: {
        state: SessionState.AWAITING_CONFIRMATION,
        endedAt: new Date(),
      },
    });
    broadcast(updated, userId);
    return updated;
  }

  /**
   * Learner confirms session -> COMPLETED (releases escrow)
   */
  static async confirmSession(sessionId: string, learnerId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    if (session.learnerId !== learnerId) {
      throw new AppError(403, 'Only the learner can confirm and release escrow for this session.');
    }

    return EscrowService.releaseCredits(sessionId, learnerId);
  }

  /**
   * Raise dispute -> DISPUTED
   */
  static async disputeSession(sessionId: string, userId: string, disputeReason: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new AppError(403, 'Only session participants can file a dispute.');
    }

    SessionStateMachine.assertValidTransition(session.state, SessionState.DISPUTED, sessionId);

    const updated = await prisma.session.update({
      where: { id: sessionId },
      data: {
        state: SessionState.DISPUTED,
        disputeReason,
      },
    });
    broadcast(updated, userId);
    return updated;
  }

  /**
   * Cancel session
   */
  static async cancelSession(sessionId: string, userId: string, cancelReason?: string) {
    return EscrowService.cancelAndRefund(sessionId, userId, cancelReason);
  }

  /**
   * Get user's sessions (taught, learned, or both)
   */
  static async getUserSessions(
    userId: string,
    options: {
      role?: 'teacher' | 'learner';
      state?: SessionState;
      limit?: number;
      offset?: number;
    } = {}
  ) {
    const { role, state, limit = 20, offset = 0 } = options;

    const where: Prisma.SessionWhereInput = {
      ...(state ? { state } : {}),
      ...(role === 'teacher'
        ? { teacherId: userId }
        : role === 'learner'
        ? { learnerId: userId }
        : {
            OR: [{ teacherId: userId }, { learnerId: userId }],
          }),
    };

    const [sessions, total] = await Promise.all([
      prisma.session.findMany({
        where,
        include: {
          skill: true,
          teacher: {
            select: { id: true, name: true, avatarUrl: true, trustScore: true, verificationTier: true },
          },
          learner: {
            select: { id: true, name: true, avatarUrl: true, trustScore: true, verificationTier: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.session.count({ where }),
    ]);

    return { sessions, total, limit, offset };
  }

  /**
   * Get single session details
   */
  static async getSessionById(sessionId: string, userId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        skill: true,
        teacher: {
          select: { id: true, name: true, avatarUrl: true, trustScore: true, verificationTier: true },
        },
        learner: {
          select: { id: true, name: true, avatarUrl: true, trustScore: true, verificationTier: true },
        },
        doubts: true,
        reviews: {
          select: {
            id: true,
            sessionId: true,
            subjectId: true,
            rating: true,
            comment: true,
            displayAnon: true,
            createdAt: true,
          },
        },
      },
    });

    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    if (session.teacherId !== userId && session.learnerId !== userId) {
      throw new AppError(403, 'Unauthorized access to session details.');
    }

    return session;
  }
}
