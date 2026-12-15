import { MatchService } from '../match/match.service.js';
import { prisma } from '../../prisma.js';
import { ReviewStatus, VerifyMethod, SessionState, UserStatus } from '@prisma/client';
import { EscrowService } from '../credits/escrow.service.js';

export class AdminService {
  async getPendingVerifications() {
    return prisma.credential.findMany({
      where: { status: ReviewStatus.PENDING },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            verificationTier: true,
            trustScore: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async reviewVerification(
    adminId: string,
    credentialId: string,
    status: ReviewStatus,
    reviewNote?: string
  ) {
    const credential = await prisma.credential.findUnique({
      where: { id: credentialId },
    });

    if (!credential) {
      const err = new Error('Credential not found');
      (err as any).statusCode = 404;
      throw err;
    }

    return prisma.$transaction(async (tx) => {
      // 1. Update credential record
      const updatedCred = await tx.credential.update({
        where: { id: credentialId },
        data: {
          status,
          reviewedBy: adminId,
          reviewNote: reviewNote || `Reviewed by admin ${adminId}`,
        },
      });

      // 2. If approved, compute tier and activate skill offer
      if (status === ReviewStatus.APPROVED) {
        const user = await tx.user.findUnique({ where: { id: credential.userId } });
        if (user && user.verificationTier < 2) {
          await tx.user.update({
            where: { id: user.id },
            data: { verificationTier: 2 },
          });
        }

        // Activate and verify skill offer
        await tx.skillOffer.updateMany({
          where: {
            userId: credential.userId,
            skillId: credential.skillId,
          },
          data: {
            isVerified: true,
            verifiedVia: VerifyMethod.CERTIFICATE,
            verifiedAt: new Date(),
            isActive: true,
          },
        });
      }

      return updatedCred;
    });
  }

  async getDisputes() {
    return prisma.session.findMany({
      where: { state: SessionState.DISPUTED },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
            trustScore: true,
            verificationTier: true,
          },
        },
        learner: {
          select: {
            id: true,
            name: true,
            email: true,
            trustScore: true,
            verificationTier: true,
          },
        },
        skill: {
          select: {
            id: true,
            name: true,
            category: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async resolveDispute(
    _adminId: string,
    sessionId: string,
    resolution: 'RESOLVED_TEACHER' | 'RESOLVED_LEARNER',
    adminNote: string
  ) {
    return EscrowService.resolveDispute(sessionId, resolution, adminNote);
  }

  async getAdminAnalytics() {
    const [
      totalUsers,
      activeUsers,
      frozenUsers,
      tier0Count,
      tier1Count,
      tier2Count,
      tier3Count,
      totalSessions,
      completedSessions,
      disputedSessions,
      pendingVerifications,
      pendingDisputes,
      pendingFraudFlags,
      ledgerStats,
      allUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: UserStatus.ACTIVE } }),
      prisma.user.count({ where: { status: UserStatus.FROZEN } }),
      prisma.user.count({ where: { verificationTier: 0 } }),
      prisma.user.count({ where: { verificationTier: 1 } }),
      prisma.user.count({ where: { verificationTier: 2 } }),
      prisma.user.count({ where: { verificationTier: 3 } }),
      prisma.session.count(),
      prisma.session.count({ where: { state: SessionState.COMPLETED } }),
      prisma.session.count({ where: { state: SessionState.DISPUTED } }),
      prisma.credential.count({ where: { status: ReviewStatus.PENDING } }),
      prisma.session.count({ where: { state: SessionState.DISPUTED } }),
      prisma.fraudFlag.count({ where: { status: ReviewStatus.PENDING } }),
      prisma.ledgerEntry.aggregate({
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.user.aggregate({
        _sum: { creditBalance: true },
        _avg: { trustScore: true },
      }),
    ]);

    const fairness = await MatchService.exposureMetrics(7).catch(() => null);

    return {
      fairness,
      users: {
        total: totalUsers,
        active: activeUsers,
        frozen: frozenUsers,
        avgTrustScore: Number((allUsers._avg.trustScore || 0).toFixed(1)),
        tierDistribution: {
          tier0: tier0Count,
          tier1: tier1Count,
          tier2: tier2Count,
          tier3: tier3Count,
        },
      },
      sessions: {
        total: totalSessions,
        completed: completedSessions,
        disputed: disputedSessions,
        completionRate:
          totalSessions > 0
            ? Number(((completedSessions / totalSessions) * 100).toFixed(1))
            : 0,
      },
      economy: {
        totalCreditsInCirculation: allUsers._sum.creditBalance || 0,
        totalLedgerEntries: ledgerStats._count.id,
      },
      queues: {
        pendingVerifications,
        pendingDisputes,
        pendingFraudFlags,
      },
    };
  }
}

export const adminService = new AdminService();

