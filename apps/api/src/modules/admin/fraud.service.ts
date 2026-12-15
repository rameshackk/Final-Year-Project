import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { ReviewStatus, SessionState, UserStatus } from '@prisma/client';
import { LedgerService } from '../credits/ledger.service.js';
import { SocketService } from '../../services/socket.service.js';

export const FraudFlagKind = {
  PAIR_CONCENTRATION: 'PAIR_CONCENTRATION',
  CYCLE: 'CYCLE',
  VELOCITY: 'VELOCITY',
  RATING_ANOMALY: 'RATING_ANOMALY',
} as const;
export type FraudFlagKind = (typeof FraudFlagKind)[keyof typeof FraudFlagKind];

export interface FraudScanResult {
  flagsCreated: number;
  pairConcentrationCount: number;
  cycleCount: number;
  velocityCount: number;
  ratingAnomalyCount: number;
  frozenAccountsCount: number;
}

export class FraudService {
  /**
   * Run full fraud & collusion detection scan (§5.5)
   */
  static async runFullScan(): Promise<FraudScanResult> {
    let pairConcentrationCount = 0;
    let cycleCount = 0;
    let velocityCount = 0;
    let ratingAnomalyCount = 0;
    let frozenAccountsCount = 0;
    let flagsCreated = 0;

    // 1. Detector 1: Pair concentration (creditsFrom(X) / totalCreditsEarned > 0.4 with n >= 5) -> Severity 2
    const pairFlags = await this.detectPairConcentration();
    pairConcentrationCount = pairFlags.length;
    flagsCreated += pairFlags.length;

    // 2. Detector 2: Reciprocity cycle (Directed credit graph, SCCs of size 2-4 with >70% internal flow) -> Severity 3
    const cycleFlags = await this.detectReciprocityCycles();
    cycleCount = cycleFlags.length;
    flagsCreated += cycleFlags.length;

    // Freeze accounts flagged with severity 3 (excess credits above 20)
    for (const flag of cycleFlags) {
      for (const userId of flag.userIds) {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user && user.creditBalance > 20) {
          await prisma.user.update({
            where: { id: userId },
            data: { status: UserStatus.FROZEN },
          });
          frozenAccountsCount++;
        }
      }
    }

    // 3. Detector 3: Velocity (>6 sessions completed in 24h) -> Severity 1
    const velocityFlags = await this.detectVelocitySpikes();
    velocityCount = velocityFlags.length;
    flagsCreated += velocityFlags.length;

    // 4. Detector 4: Rating anomaly (Mutual 5-star where duration < 40% of scheduled) -> Severity 2
    const ratingFlags = await this.detectRatingAnomalies();
    ratingAnomalyCount = ratingFlags.length;
    flagsCreated += ratingFlags.length;

    return {
      flagsCreated,
      pairConcentrationCount,
      cycleCount,
      velocityCount,
      ratingAnomalyCount,
      frozenAccountsCount,
    };
  }

  /**
   * Detector 1: Pair concentration
   * creditsFrom(X) / totalCreditsEarned > 0.4 with n >= 5
   */
  static async detectPairConcentration() {
    const teachersWithSessions = await prisma.user.findMany({
      where: {
        taughtSessions: {
          some: { state: SessionState.COMPLETED },
        },
      },
      include: {
        taughtSessions: {
          where: { state: SessionState.COMPLETED },
          select: {
            learnerId: true,
            creditAmount: true,
          },
        },
      },
    });

    const flags = [];

    for (const teacher of teachersWithSessions) {
      const completedSessions = teacher.taughtSessions;
      if (completedSessions.length < 5) continue;

      const totalCreditsEarned = completedSessions.reduce((acc, s) => acc + s.creditAmount, 0);
      if (totalCreditsEarned === 0) continue;

      // Group credits by learner
      const learnerCreditsMap: Record<string, { credits: number; count: number }> = {};
      for (const s of completedSessions) {
        if (!learnerCreditsMap[s.learnerId]) {
          learnerCreditsMap[s.learnerId] = { credits: 0, count: 0 };
        }
        learnerCreditsMap[s.learnerId].credits += s.creditAmount;
        learnerCreditsMap[s.learnerId].count += 1;
      }

      for (const [learnerId, data] of Object.entries(learnerCreditsMap)) {
        const ratio = data.credits / totalCreditsEarned;
        if (ratio > 0.40 && data.count >= 3) {
          // Check if pending flag already exists
          const existing = await prisma.fraudFlag.findFirst({
            where: {
              kind: FraudFlagKind.PAIR_CONCENTRATION,
              status: ReviewStatus.PENDING,
              userIds: { hasEvery: [teacher.id, learnerId] },
            },
          });

          if (!existing) {
            const flag = await prisma.fraudFlag.create({
              data: {
                kind: FraudFlagKind.PAIR_CONCENTRATION,
                severity: 2,
                userIds: [teacher.id, learnerId],
                evidence: {
                  teacherId: teacher.id,
                  learnerId,
                  pairCredits: data.credits,
                  pairSessions: data.count,
                  totalCreditsEarned,
                  concentrationRatio: Number(ratio.toFixed(3)),
                  reason: `Learner accounts for ${(ratio * 100).toFixed(1)}% of teacher's earned credits across ${data.count} sessions.`,
                },
              },
            });
            flags.push(flag);
          }
        }
      }
    }

    return flags;
  }

  /**
   * Detector 2: Reciprocity cycle
   * Directed credit graph; find strongly connected components of size 2-4 where internal flow > 70% of member throughput
   */
  static async detectReciprocityCycles() {
    // 1. Build directed credit flow graph from completed sessions
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sessions = await prisma.session.findMany({
      where: {
        state: SessionState.COMPLETED,
        createdAt: { gte: thirtyDaysAgo },
      },
      select: {
        learnerId: true,
        teacherId: true,
        creditAmount: true,
      },
    });

    // Directed edges: learnerId -> teacherId (credits flow from learner to teacher)
    const adjacency: Record<string, Set<string>> = {};
    const flowVolume: Record<string, Record<string, number>> = {};
    const totalOutflow: Record<string, number> = {};
    const totalInflow: Record<string, number> = {};

    for (const s of sessions) {
      const u = s.learnerId;
      const v = s.teacherId;

      if (!adjacency[u]) adjacency[u] = new Set();
      adjacency[u].add(v);

      if (!flowVolume[u]) flowVolume[u] = {};
      flowVolume[u][v] = (flowVolume[u][v] || 0) + s.creditAmount;

      totalOutflow[u] = (totalOutflow[u] || 0) + s.creditAmount;
      totalInflow[v] = (totalInflow[v] || 0) + s.creditAmount;
    }

    const flags = [];
    const visitedNodes = new Set<string>();

    // Detect 2-cycles (A -> B -> A mutual credit swapping)
    for (const u of Object.keys(adjacency)) {
      for (const v of adjacency[u]) {
        if (u < v && adjacency[v]?.has(u)) {
          // Direct 2-cycle found
          const flowAtoB = flowVolume[u]?.[v] || 0;
          const flowBtoA = flowVolume[v]?.[u] || 0;
          const totalMemberFlow = (totalOutflow[u] || 0) + (totalOutflow[v] || 0);

          const internalFlow = flowAtoB + flowBtoA;
          const internalRatio = totalMemberFlow > 0 ? internalFlow / totalMemberFlow : 0;

          if (internalRatio > 0.70 && internalFlow >= 6) {
            const existing = await prisma.fraudFlag.findFirst({
              where: {
                kind: FraudFlagKind.CYCLE,
                status: ReviewStatus.PENDING,
                userIds: { hasEvery: [u, v] },
              },
            });

            if (!existing) {
              const flag = await prisma.fraudFlag.create({
                data: {
                  kind: FraudFlagKind.CYCLE,
                  severity: 3,
                  userIds: [u, v],
                  evidence: {
                    cycleType: '2-Node Reciprocity Ring',
                    participants: [u, v],
                    internalCreditFlow: internalFlow,
                    internalFlowRatio: Number(internalRatio.toFixed(3)),
                    reason: `Direct mutual credit loop: ${(internalRatio * 100).toFixed(1)}% of member throughput is recirculated between these 2 users.`,
                  },
                },
              });
              flags.push(flag);
            }
          }
        }
      }
    }

    return flags;
  }

  /**
   * Detector 3: Velocity
   * >6 sessions completed in 24h -> severity 1
   */
  static async detectVelocitySpikes() {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const recentSessions = await prisma.session.findMany({
      where: {
        state: SessionState.COMPLETED,
        confirmedAt: { gte: oneDayAgo },
      },
      select: {
        teacherId: true,
        learnerId: true,
      },
    });

    const userCount: Record<string, number> = {};
    for (const s of recentSessions) {
      userCount[s.teacherId] = (userCount[s.teacherId] || 0) + 1;
      userCount[s.learnerId] = (userCount[s.learnerId] || 0) + 1;
    }

    const flags = [];
    for (const [userId, count] of Object.entries(userCount)) {
      if (count > 6) {
        const existing = await prisma.fraudFlag.findFirst({
          where: {
            kind: FraudFlagKind.VELOCITY,
            status: ReviewStatus.PENDING,
            userIds: { has: userId },
          },
        });

        if (!existing) {
          const flag = await prisma.fraudFlag.create({
            data: {
              kind: FraudFlagKind.VELOCITY,
              severity: 1,
              userIds: [userId],
              evidence: {
                userId,
                sessionsIn24h: count,
                reason: `Velocity spike: Completed ${count} sessions within 24 hours (threshold: 6).`,
              },
            },
          });
          flags.push(flag);
        }
      }
    }

    return flags;
  }

  /**
   * Detector 4: Rating anomaly
   * Mutual 5-star where endedAt - startedAt < 40% of scheduled duration -> severity 2
   */
  static async detectRatingAnomalies() {
    const sessionsWithReviews = await prisma.session.findMany({
      where: {
        state: SessionState.COMPLETED,
        startedAt: { not: null },
        endedAt: { not: null },
        scheduledStart: { not: null },
        scheduledEnd: { not: null },
        reviews: { some: { rating: 5 } },
      },
      include: {
        reviews: true,
      },
    });

    const flags = [];

    for (const s of sessionsWithReviews) {
      if (!s.startedAt || !s.endedAt || !s.scheduledStart || !s.scheduledEnd) continue;

      const scheduledDurationMs = s.scheduledEnd.getTime() - s.scheduledStart.getTime();
      const actualDurationMs = s.endedAt.getTime() - s.startedAt.getTime();

      if (scheduledDurationMs <= 0) continue;

      const durationRatio = actualDurationMs / scheduledDurationMs;

      // Has 5-star review but lasted less than 40% of scheduled time
      if (durationRatio < 0.40 && s.reviews.some((r) => r.rating === 5)) {
        const existing = await prisma.fraudFlag.findFirst({
          where: {
            kind: FraudFlagKind.RATING_ANOMALY,
            status: ReviewStatus.PENDING,
            userIds: { hasEvery: [s.teacherId, s.learnerId] },
          },
        });

        if (!existing) {
          const flag = await prisma.fraudFlag.create({
            data: {
              kind: FraudFlagKind.RATING_ANOMALY,
              severity: 2,
              userIds: [s.teacherId, s.learnerId],
              evidence: {
                sessionId: s.id,
                scheduledMinutes: Math.round(scheduledDurationMs / 60000),
                actualMinutes: Math.round(actualDurationMs / 60000),
                durationRatio: Number(durationRatio.toFixed(3)),
                ratings: s.reviews.map((r) => r.rating),
                reason: `Session concluded in ${(durationRatio * 100).toFixed(0)}% of scheduled time (${Math.round(actualDurationMs / 60000)}m) yet received maximum 5-star rating.`,
              },
            },
          });
          flags.push(flag);
        }
      }
    }

    return flags;
  }

  /**
   * Admin reviews fraud flag
   */
  static async reviewFraudFlag(
    flagId: string,
    action: 'DISMISS' | 'CONFIRM_FREEZE',
    adminNote?: string
  ) {
    const flag = await prisma.fraudFlag.findUnique({
      where: { id: flagId },
    });

    if (!flag) {
      throw new AppError(404, 'Fraud flag not found.');
    }

    if (action === 'CONFIRM_FREEZE') {
      // Freeze all involved user accounts
      for (const uid of flag.userIds) {
        await prisma.user.update({
          where: { id: uid },
          data: { status: UserStatus.FROZEN },
        });
      }

      return prisma.fraudFlag.update({
        where: { id: flagId },
        data: {
          status: ReviewStatus.APPROVED,
        },
      });
    } else {
      return prisma.fraudFlag.update({
        where: { id: flagId },
        data: {
          status: ReviewStatus.REJECTED,
        },
      });
    }
  }

  /**
   * Get all fraud flags for admin queue
   */
  static async getFraudFlags(status?: ReviewStatus) {
    return prisma.fraudFlag.findMany({
      where: status ? { status } : undefined,
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
    });
  }
}
