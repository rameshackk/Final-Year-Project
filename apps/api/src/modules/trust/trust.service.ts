import { prisma } from '../../prisma.js';
import { calculateWilsonLowerBound } from './wilson.js';
import { calculateTimeDecayWeight } from './decay.js';
import { TRUST_CONSTANTS } from '../../config/constants.js';
import { TrustBreakdown } from '@skillswap/shared-types';

export class TrustService {
  /**
   * Computes the verification tier value V in [0, 1]
   */
  getVerificationValue(tier: number): number {
    switch (tier) {
      case 3:
        return 1.0;
      case 2:
        return 0.6;
      case 1:
        return 0.3;
      default:
        return 0.0;
    }
  }

  /**
   * Recomputes user's trust score from primary database tables,
   * writes audit event trail if delta changed, and caches the score on User table.
   */
  async recomputeTrustScore(userId: string, eventKind?: string, meta?: Record<string, unknown>) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        taughtSessions: {
          include: {
            reviews: { where: { subjectId: userId } },
          },
        },
      },
    });

    if (!user) {
      const err = new Error('User not found');
      (err as any).statusCode = 404;
      throw err;
    }

    // 1. Verification component V
    const V = this.getVerificationValue(user.verificationTier);

    // 2. Rating quality Q (with 180-day half-life decay)
    const allReviews = await prisma.review.findMany({
      where: { subjectId: userId },
    });

    let effectiveN = 0;
    let weightedRatingSum = 0;
    let rawRatingSum = 0;

    for (const review of allReviews) {
      const weight = calculateTimeDecayWeight(review.createdAt);
      effectiveN += weight;
      weightedRatingSum += review.rating * weight;
      rawRatingSum += review.rating;
    }

    const weightedAvgRating = effectiveN > 0 ? weightedRatingSum / effectiveN : 0;
    const rawMeanRating = allReviews.length > 0 ? rawRatingSum / allReviews.length : 0;
    const Q = effectiveN > 0 ? calculateWilsonLowerBound(weightedAvgRating, effectiveN) : 0;

    // 3. Reliability component C
    const sessions = user.taughtSessions || [];
    const completedCount = sessions.filter((s) => s.state === 'COMPLETED').length;
    const noShowEvents = await prisma.trustEvent.count({
      where: { userId, kind: 'NO_SHOW' },
    });
    const cancelledCount = sessions.filter((s) => s.state === 'CANCELLED').length;
    
    const reliabilityDenominator = completedCount + noShowEvents + cancelledCount;
    const C = reliabilityDenominator > 0 ? completedCount / reliabilityDenominator : 1.0;

    // 4. Experience volume component R
    const rawR = Math.log(1 + completedCount) / Math.log(1 + 25);
    const R = Math.min(1.0, Math.max(0.0, rawR));

    // 5. Penalties component P
    const upheldDisputes = sessions.filter((s) => s.state === 'RESOLVED_LEARNER').length;
    const fraudFlags = await prisma.fraudFlag.count({
      where: { userIds: { has: userId } },
    });
    const reports = 0;

    const rawP = 0.3 * upheldDisputes + 0.5 * fraudFlags + 0.2 * reports;
    const P = Math.min(1.0, Math.max(0.0, rawP));

    // Calculate raw formula score
    const rawFormulaScore =
      100 *
      (TRUST_CONSTANTS.WEIGHT_V * V +
        TRUST_CONSTANTS.WEIGHT_Q * Q +
        TRUST_CONSTANTS.WEIGHT_C * C +
        TRUST_CONSTANTS.WEIGHT_R * R -
        TRUST_CONSTANTS.WEIGHT_P * P);

    const clampedFormulaScore = Math.max(0, Math.min(100, rawFormulaScore));

    // Check cold-start provisional floor (40)
    const isProvisional =
      user.verificationTier >= 2 &&
      completedCount < TRUST_CONSTANTS.PROVISIONAL_SESSION_THRESHOLD;

    const finalTrustScore = isProvisional
      ? Math.max(clampedFormulaScore, TRUST_CONSTANTS.PROVISIONAL_FLOOR)
      : clampedFormulaScore;

    const previousScore = user.trustScore;
    const delta = Number((finalTrustScore - previousScore).toFixed(2));

    // Update user cache and audit log in transaction
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          trustScore: Number(finalTrustScore.toFixed(2)),
          isProvisional,
          trustUpdatedAt: new Date(),
        },
      });

      if (eventKind) {
        await tx.trustEvent.create({
          data: {
            userId,
            kind: eventKind,
            delta,
            scoreAfter: Number(finalTrustScore.toFixed(2)),
            meta: meta ? (meta as any) : undefined,
          },
        });
      }
    });

    return {
      userId,
      trustScore: Number(finalTrustScore.toFixed(2)),
      isProvisional,
      components: {
        verification: { tier: user.verificationTier, value: V, weighted: TRUST_CONSTANTS.WEIGHT_V * V },
        quality: { wilsonScore: Q, rawMeanRating, effectiveRatingCount: effectiveN, weighted: TRUST_CONSTANTS.WEIGHT_Q * Q },
        reliability: { completionRate: C, completedSessions: completedCount, noShows: noShowEvents, lateCancels: cancelledCount, weighted: TRUST_CONSTANTS.WEIGHT_C * C },
        volume: { experienceScore: R, weighted: TRUST_CONSTANTS.WEIGHT_R * R },
        penalties: { penaltyScore: P, upheldDisputes, fraudFlags, reports, weighted: -TRUST_CONSTANTS.WEIGHT_P * P },
      },
      formula: '100 * clamp(0.25*V + 0.30*Q + 0.20*C + 0.15*R - 0.10*P, 0, 1)',
    };
  }

  async getTrustBreakdown(userId: string): Promise<TrustBreakdown> {
    const result = await this.recomputeTrustScore(userId);
    return {
      totalScore: result.trustScore,
      isProvisional: result.isProvisional,
      components: result.components,
      formula: result.formula,
    };
  }

  async getTrustEvents(userId: string) {
    return prisma.trustEvent.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }
}

export const trustService = new TrustService();
