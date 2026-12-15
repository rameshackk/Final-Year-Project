import { Prisma, SessionState, UserStatus } from '@prisma/client';
import { prisma } from '../../prisma.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { aiServiceClient } from '../../clients/aiService.client.js';
import { formatVectorForPg } from '../../utils/vector.js';
import { CREDIT_POLICY, FAIRNESS_CONSTANTS, MATCH_CONSTANTS, TRUST_CONSTANTS } from '../../config/constants.js';
import { CreditPolicyService } from '../credits/policy.service.js';
import {
  availabilityScore,
  buildReason,
  exposureDiscount,
  fairTopK,
  intersectIntervals,
  levelFit,
  nextOccurrence,
  rawCosine,
  toUtcIntervals,
  totalMinutes,
  tzOffsetMinutes,
  weightedScore,
} from './match.algorithm.js';

export interface MatchQuery {
  skillId?: string;
  q?: string;
  targetLevel?: number;
  minTrust?: number;
  limit?: number;
  fairness?: boolean;
}

export interface FilterCounts {
  offTopic: number;
  inactiveOrSelf: number;
  lowTrust: number;
  levelMismatch: number;
  unaffordable: number;
  noAvailabilityOverlap: number;
  collusionCap: number;
  teacherAtCreditCap: number;
}

const ACTIVE_LOAD_STATES: SessionState[] = [
  SessionState.REQUESTED,
  SessionState.SCHEDULED,
  SessionState.IN_PROGRESS,
  SessionState.AWAITING_CONFIRMATION,
  SessionState.COMPLETED,
];

/** Keep the vector cache warm: embed offers that were created before the AI service was up. */
async function ensureOfferEmbeddings(offerIds: string[]) {
  if (!offerIds.length) return;
  let missing: { id: string }[] = [];
  try {
    missing = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "SkillOffer" WHERE embedding IS NULL AND id IN (${Prisma.join(offerIds)})`;
  } catch {
    return;
  }
  if (!missing.length) return;
  const offers = await prisma.skillOffer.findMany({
    where: { id: { in: missing.map((m) => m.id) } },
    include: { skill: true },
  });
  const vectors = await aiServiceClient.embedTexts(offers.map(offerText));
  await Promise.all(
    offers.map((o, i) =>
      prisma
        .$executeRawUnsafe(`UPDATE "SkillOffer" SET embedding = $1::vector WHERE id = $2`, formatVectorForPg(vectors[i]), o.id)
        .catch(() => undefined)
    )
  );
}

export function offerText(o: { headline: string; description: string; skill?: { name: string; category?: string } | null }) {
  return `${o.headline}. ${o.description}. Skill: ${o.skill?.name ?? ''} ${o.skill?.category ?? ''}`.trim();
}

/** Stage 1: cosine similarity per offer id, using pgvector when available, JS fallback otherwise. */
async function semanticSimilarities(queryVec: number[], offerIds: string[]): Promise<Map<string, number>> {
  const sims = new Map<string, number>();
  if (!offerIds.length) return sims;
  try {
    const rows = await prisma.$queryRawUnsafe<{ id: string; sim: number }[]>(
      `SELECT id, 1 - (embedding <=> $1::vector) AS sim
         FROM "SkillOffer"
        WHERE embedding IS NOT NULL AND id = ANY($2::text[])
        ORDER BY embedding <=> $1::vector
        LIMIT ${FAIRNESS_CONSTANTS.CANDIDATE_POOL_SIZE}`,
      formatVectorForPg(queryVec),
      offerIds
    );
    for (const r of rows) sims.set(r.id, Math.max(0, Math.min(1, Number(r.sim))));
    if (sims.size) return sims;
  } catch (err) {
    logger.debug({ err }, 'pgvector query unavailable, falling back to in-process cosine');
  }
  const offers = await prisma.skillOffer.findMany({ where: { id: { in: offerIds } }, include: { skill: true } });
  const vecs = await aiServiceClient.embedTexts(offers.map(offerText));
  offers.forEach((o, i) => sims.set(o.id, Math.max(0, Math.min(1, rawCosine(queryVec, vecs[i])))));
  return sims;
}

export class MatchService {
  static async findTeachers(learnerId: string, query: MatchQuery) {
    const limit = Math.min(Math.max(query.limit ?? FAIRNESS_CONSTANTS.DEFAULT_TOP_K, 1), 50);
    const minTrust = query.minTrust ?? MATCH_CONSTANTS.DEFAULT_MIN_TRUST;
    const fairnessOn = query.fairness !== false;

    const learner = await prisma.user.findUnique({
      where: { id: learnerId },
      include: { availability: true, wants: { include: { skill: true } } },
    });
    if (!learner) throw new AppError(404, 'User not found');

    const skill = query.skillId ? await prisma.skill.findUnique({ where: { id: query.skillId } }) : null;
    if (query.skillId && !skill) throw new AppError(404, 'Skill not found');

    const want = skill ? learner.wants.find((w) => w.skillId === skill.id) : undefined;
    const targetLevel = query.targetLevel ?? want?.targetLevel ?? 1;
    const queryText =
      query.q?.trim() ||
      want?.description ||
      (skill ? `${skill.name}. ${skill.description}` : learner.wants.map((w) => w.description).join('. '));
    if (!queryText) {
      throw new AppError(400, 'Describe what you want to learn, pick a skill, or add a learning goal to your profile.');
    }

    // Candidate universe: verified, active offers from other active members
    const offers = await prisma.skillOffer.findMany({
      where: {
        isActive: true,
        isVerified: true,
        userId: { not: learnerId },
        ...(skill ? { skillId: skill.id } : {}),
      },
      include: {
        skill: true,
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            bio: true,
            timezone: true,
            trustScore: true,
            isProvisional: true,
            verificationTier: true,
            creditBalance: true,
            status: true,
            availability: true,
          },
        },
      },
    });

    // Stage 1: semantic candidate generation
    await ensureOfferEmbeddings(offers.map((o) => o.id));
    const queryVec = await aiServiceClient.embedSingle(queryText);
    const sims = await semanticSimilarities(queryVec, offers.map((o) => o.id));
    const pool = offers
      .filter((o) => sims.has(o.id))
      .sort((a, b) => (sims.get(b.id) ?? 0) - (sims.get(a.id) ?? 0))
      .slice(0, FAIRNESS_CONSTANTS.CANDIDATE_POOL_SIZE);
    const topSim = pool.length ? sims.get(pool[0].id) ?? 0 : 0;

    // Context for filters and fairness
    const teacherIds = [...new Set(pool.map((o) => o.userId))];
    const windowStart = new Date(Date.now() - FAIRNESS_CONSTANTS.WINDOW_DAYS * 864e5);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 864e5);
    const [recentSessions, impressions, pairSessions, completedTaught] = await Promise.all([
      prisma.session.groupBy({
        by: ['teacherId'],
        where: { teacherId: { in: teacherIds }, createdAt: { gte: windowStart }, state: { in: ACTIVE_LOAD_STATES } },
        _count: { _all: true },
      }),
      prisma.matchImpression.groupBy({
        by: ['teacherId'],
        where: { teacherId: { in: teacherIds }, createdAt: { gte: windowStart } },
        _count: { _all: true },
      }),
      prisma.session.groupBy({
        by: ['teacherId'],
        where: {
          learnerId,
          teacherId: { in: teacherIds },
          createdAt: { gte: thirtyDaysAgo },
          state: { in: [SessionState.COMPLETED, SessionState.SCHEDULED, SessionState.IN_PROGRESS] },
        },
        _count: { _all: true },
      }),
      prisma.session.groupBy({
        by: ['teacherId'],
        where: { teacherId: { in: teacherIds }, state: SessionState.COMPLETED },
        _count: { _all: true },
      }),
    ]);
    const countMap = (rows: { teacherId: string; _count: { _all: number } }[]) =>
      new Map(rows.map((r) => [r.teacherId, r._count._all]));
    const recentMap = countMap(recentSessions);
    const impressionMap = countMap(impressions);
    const pairMap = countMap(pairSessions);
    const taughtMap = countMap(completedTaught);

    const learnerIntervals = toUtcIntervals(learner.availability, tzOffsetMinutes(learner.timezone));
    const filtered: FilterCounts = {
      offTopic: 0,
      inactiveOrSelf: 0,
      lowTrust: 0,
      levelMismatch: 0,
      unaffordable: 0,
      noAvailabilityOverlap: 0,
      collusionCap: 0,
      teacherAtCreditCap: 0,
    };

    // Stage 2 + 3: filters and weighted scoring
    const scored = [];
    for (const o of pool) {
      const t = o.user;
      if (!skill && (sims.get(o.id) ?? 0) < FAIRNESS_CONSTANTS.SEMANTIC_BAND * topSim) {
        filtered.offTopic++;
        continue;
      }
      if (t.status !== UserStatus.ACTIVE || t.id === learnerId) {
        filtered.inactiveOrSelf++;
        continue;
      }
      const trust = t.trustScore || TRUST_CONSTANTS.PROVISIONAL_FLOOR;
      if (trust < minTrust) {
        filtered.lowTrust++;
        continue;
      }
      const fit = levelFit(o.proficiency, targetLevel);
      if (fit === 0) {
        filtered.levelMismatch++;
        continue;
      }
      if (o.creditCost > learner.creditBalance) {
        filtered.unaffordable++;
        continue;
      }
      if (t.creditBalance >= CREDIT_POLICY.MAX_BALANCE) {
        filtered.teacherAtCreditCap++;
        continue;
      }
      if ((pairMap.get(t.id) ?? 0) >= MATCH_CONSTANTS.COLLUSION_PAIR_CAP_30D) {
        filtered.collusionCap++;
        continue;
      }

      let overlapMinutes: number | null = null;
      let availability = 0.5; // neutral when either side has not published a schedule
      let overlap: [number, number][] = [];
      if (learnerIntervals.length && t.availability.length) {
        overlap = intersectIntervals(learnerIntervals, toUtcIntervals(t.availability, tzOffsetMinutes(t.timezone)));
        overlapMinutes = totalMinutes(overlap);
        if (overlapMinutes === 0) {
          filtered.noAvailabilityOverlap++;
          continue;
        }
        availability = availabilityScore(overlapMinutes);
      }

      const similarity = sims.get(o.id) ?? 0;
      const rawScore = weightedScore({ similarity, trust, availability, levelFit: fit });
      const isNewTeacher =
        t.isProvisional || (taughtMap.get(t.id) ?? 0) < FAIRNESS_CONSTANTS.NEW_USER_SESSION_THRESHOLD;
      const discount = fairnessOn ? exposureDiscount(recentMap.get(t.id) ?? 0, impressionMap.get(t.id) ?? 0) : 1;
      const slot = overlap.length ? overlap.map((iv) => nextOccurrence(iv)).find(Boolean) ?? null : null;

      scored.push({
        offerId: o.id,
        skill: { id: o.skill.id, name: o.skill.name, category: o.skill.category },
        headline: o.headline,
        description: o.description,
        proficiency: o.proficiency,
        creditCost: o.creditCost,
        verifiedVia: o.verifiedVia,
        teacher: {
          id: t.id,
          name: t.name,
          avatarUrl: t.avatarUrl,
          bio: t.bio,
          trustScore: trust,
          isProvisional: t.isProvisional,
          verificationTier: t.verificationTier,
          completedSessions: taughtMap.get(t.id) ?? 0,
        },
        rawScore,
        fairnessDiscount: discount,
        finalScore: rawScore * discount,
        isNewTeacher,
        suggestedSlot: slot ? { start: slot.start.toISOString(), end: slot.end.toISOString() } : null,
        explanation: {
          similarityPct: Math.round(similarity * 100),
          trustScore: Math.round(trust * 10) / 10,
          overlappingMinutes: overlapMinutes,
          overlappingSlots: overlap.length,
          levelFit: fit,
          components: {
            similarity: +(MATCH_CONSTANTS.WEIGHT_SIMILARITY * similarity).toFixed(4),
            trust: +(MATCH_CONSTANTS.WEIGHT_TRUST * (trust / 100)).toFixed(4),
            availability: +(MATCH_CONSTANTS.WEIGHT_AVAILABILITY * availability).toFixed(4),
            levelFit: +(MATCH_CONSTANTS.WEIGHT_LEVEL_FIT * fit).toFixed(4),
          },
          recentSessions7d: recentMap.get(t.id) ?? 0,
          recentImpressions7d: impressionMap.get(t.id) ?? 0,
          reason: buildReason({ similarity, trust, overlapMinutes, levelFit: fit, isNewTeacher, fairnessDiscount: discount }),
        },
      });
    }

    // Stage 4: fairness-aware re-ranking
    const ranked = fairnessOn
      ? fairTopK(scored, limit, FAIRNESS_CONSTANTS.NEW_USER_MIN_SHARE)
      : [...scored].sort((a, b) => b.finalScore - a.finalScore).slice(0, limit);

    const results = ranked.map((r, i) => ({ ...r, rank: i + 1, score: +r.finalScore.toFixed(4) }));

    // Exposure log feeds the next fairness pass and the admin exposure metrics
    if (results.length) {
      prisma.matchImpression
        .createMany({
          data: results.map((r) => ({
            learnerId,
            teacherId: r.teacher.id,
            offerId: r.offerId,
            rank: r.rank,
            score: r.score,
          })),
        })
        .catch((err) => logger.warn({ err }, 'Failed to record match impressions'));
    }

    const eligibility = await CreditPolicyService.getSnapshot(learnerId);

    return {
      query: { text: queryText, skillId: skill?.id ?? null, skillName: skill?.name ?? null, targetLevel, minTrust, fairness: fairnessOn },
      candidates: results,
      diagnostics: {
        offersConsidered: offers.length,
        semanticPool: pool.length,
        passedFilters: scored.length,
        filteredOut: filtered,
        newTeacherShare: results.length ? results.filter((r) => r.isNewTeacher).length / results.length : 0,
        weights: {
          similarity: MATCH_CONSTANTS.WEIGHT_SIMILARITY,
          trust: MATCH_CONSTANTS.WEIGHT_TRUST,
          availability: MATCH_CONSTANTS.WEIGHT_AVAILABILITY,
          levelFit: MATCH_CONSTANTS.WEIGHT_LEVEL_FIT,
        },
      },
      learner: {
        balance: learner.creditBalance,
        hasAvailability: learnerIntervals.length > 0,
        canLearn: eligibility.canLearn,
        policyNote: eligibility.reason,
      },
    };
  }

  /** Public skill discovery (paper objective 1): browse verified offers by text, no learner filters. */
  static async discover(params: { q?: string; category?: string; limit?: number }, viewerId?: string) {
    const limit = Math.min(params.limit ?? 24, 60);
    const offers = await prisma.skillOffer.findMany({
      where: {
        isActive: true,
        isVerified: true,
        ...(viewerId ? { userId: { not: viewerId } } : {}),
        ...(params.category ? { skill: { category: params.category } } : {}),
        user: { status: UserStatus.ACTIVE },
      },
      include: {
        skill: true,
        user: { select: { id: true, name: true, avatarUrl: true, trustScore: true, isProvisional: true, verificationTier: true } },
      },
      take: 500,
    });
    let ordered = offers.map((o) => ({ offer: o, similarity: null as number | null }));
    if (params.q?.trim() && offers.length) {
      await ensureOfferEmbeddings(offers.map((o) => o.id));
      const sims = await semanticSimilarities(await aiServiceClient.embedSingle(params.q), offers.map((o) => o.id));
      ordered = ordered
        .map((x) => ({ ...x, similarity: sims.get(x.offer.id) ?? 0 }))
        .sort((a, b) => (b.similarity ?? 0) - (a.similarity ?? 0));
    } else {
      ordered.sort((a, b) => b.offer.user.trustScore - a.offer.user.trustScore);
    }
    const categories = [...new Set((await prisma.skill.findMany({ select: { category: true } })).map((s) => s.category))].sort();
    return {
      categories,
      results: ordered.slice(0, limit).map(({ offer, similarity }) => ({
        offerId: offer.id,
        headline: offer.headline,
        description: offer.description,
        proficiency: offer.proficiency,
        creditCost: offer.creditCost,
        skill: { id: offer.skill.id, name: offer.skill.name, category: offer.skill.category },
        teacher: offer.user,
        similarityPct: similarity === null ? null : Math.round(similarity * 100),
      })),
    };
  }

  /** Exposure fairness metrics for the admin dashboard (last N days of impressions). */
  static async exposureMetrics(days = 7) {
    const since = new Date(Date.now() - days * 864e5);
    const rows = await prisma.matchImpression.groupBy({
      by: ['teacherId'],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
    });
    const teachersWithOffers = await prisma.skillOffer.findMany({
      where: { isActive: true, isVerified: true },
      select: { userId: true },
      distinct: ['userId'],
    });
    const counts = new Map(rows.map((r) => [r.teacherId, r._count._all]));
    const all = teachersWithOffers.map((t) => counts.get(t.userId) ?? 0).sort((a, b) => a - b);
    const n = all.length;
    const sum = all.reduce((a, b) => a + b, 0);
    let gini = 0;
    if (n > 0 && sum > 0) {
      let cum = 0;
      all.forEach((x, i) => (cum += (i + 1) * x));
      gini = (2 * cum) / (n * sum) - (n + 1) / n;
    }
    return {
      windowDays: days,
      totalImpressions: sum,
      teachersListed: n,
      teachersExposed: all.filter((x) => x > 0).length,
      coverage: n ? all.filter((x) => x > 0).length / n : 0,
      exposureGini: +gini.toFixed(4),
    };
  }
}
