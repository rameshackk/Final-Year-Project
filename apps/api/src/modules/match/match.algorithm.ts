/**
 * Pure, dependency-free pieces of the Skill-Swap matching pipeline (paper §5.3 and §5.4).
 * Kept free of Prisma so they can be unit-tested and reused by the evaluation harness.
 *
 *  Stage 1  semantic candidate generation   (cosine similarity of 384-d embeddings)
 *  Stage 2  deterministic rule-based filters (level, credits, availability, trust, collusion, cap)
 *  Stage 3  weighted scoring                 0.45 sim + 0.30 trust + 0.15 availability + 0.10 level fit
 *  Stage 4  fairness-aware re-ranking        exposure discount + minimum share for new teachers
 */
import { MATCH_CONSTANTS, FAIRNESS_CONSTANTS } from '../../config/constants.js';

export const MINUTES_PER_WEEK = 7 * 24 * 60;

export interface WeeklySlot {
  dayOfWeek: number; // 0 = Sunday
  startMin: number; // minutes from local midnight
  endMin: number;
}

/** [start, end) in UTC minutes since Sunday 00:00. */
export type WeekInterval = [number, number];

export function rawCosine(a: number[], b: number[]): number {
  if (!a?.length || !b?.length) return 0;
  const n = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** Offset of an IANA timezone from UTC in minutes (e.g. Asia/Kolkata = +330). */
export function tzOffsetMinutes(timeZone: string, at: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(at);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
    const atMinute = Math.floor(at.getTime() / 60000) * 60000;
    return Math.round((asUtc - atMinute) / 60000);
  } catch {
    return 0;
  }
}

/** Convert local weekly slots to UTC week intervals, splitting any that wrap around the week. */
export function toUtcIntervals(slots: WeeklySlot[], offsetMin: number): WeekInterval[] {
  const out: WeekInterval[] = [];
  for (const s of slots) {
    if (s.endMin <= s.startMin) continue;
    let start = s.dayOfWeek * 1440 + s.startMin - offsetMin;
    const len = s.endMin - s.startMin;
    start = ((start % MINUTES_PER_WEEK) + MINUTES_PER_WEEK) % MINUTES_PER_WEEK;
    const end = start + len;
    if (end <= MINUTES_PER_WEEK) out.push([start, end]);
    else {
      out.push([start, MINUTES_PER_WEEK]);
      out.push([0, end - MINUTES_PER_WEEK]);
    }
  }
  return out;
}

/** Overlapping windows between two sets of week intervals. */
export function intersectIntervals(a: WeekInterval[], b: WeekInterval[]): WeekInterval[] {
  const res: WeekInterval[] = [];
  for (const [s1, e1] of a) {
    for (const [s2, e2] of b) {
      const s = Math.max(s1, s2);
      const e = Math.min(e1, e2);
      if (e > s) res.push([s, e]);
    }
  }
  return res.sort((x, y) => x[0] - y[0]);
}

export function totalMinutes(intervals: WeekInterval[]): number {
  return intervals.reduce((sum, [s, e]) => sum + (e - s), 0);
}

/** 2 hours of weekly overlap (or more) counts as a perfect availability match. */
export function availabilityScore(overlapMinutes: number): number {
  return Math.max(0, Math.min(1, overlapMinutes / 120));
}

/**
 * Level fit (paper §5.4 "skill-level compatibility").
 * A teacher below the learner's target level is incompatible (0, filtered out).
 * At or above: 1.0 for an exact or one-step gap, decreasing gently for larger gaps so a
 * complete beginner is steered toward approachable teachers rather than only experts.
 */
export function levelFit(teacherProficiency: number, learnerTargetLevel: number): number {
  const gap = teacherProficiency - learnerTargetLevel;
  if (gap < 0) return 0;
  if (gap <= 1) return 1;
  return Math.max(0.4, 1 - (gap - 1) * 0.2);
}

export function weightedScore(c: { similarity: number; trust: number; availability: number; levelFit: number }): number {
  return (
    MATCH_CONSTANTS.WEIGHT_SIMILARITY * c.similarity +
    MATCH_CONSTANTS.WEIGHT_TRUST * (c.trust / 100) +
    MATCH_CONSTANTS.WEIGHT_AVAILABILITY * c.availability +
    MATCH_CONSTANTS.WEIGHT_LEVEL_FIT * c.levelFit
  );
}

/** Exposure discount: 1 / (1 + alpha * ln(1 + recentLoad)). New or idle teachers keep 1.0. */
export function exposureDiscount(recentSessions: number, recentImpressions: number): number {
  const load = recentSessions + recentImpressions / FAIRNESS_CONSTANTS.IMPRESSIONS_PER_SESSION;
  return 1 / (1 + FAIRNESS_CONSTANTS.EXPOSURE_ALPHA * Math.log(1 + load));
}

export interface Rankable {
  finalScore: number;
  isNewTeacher: boolean;
}

/**
 * Prefix-constrained fair top-k (in the spirit of FA*IR): for every prefix of length i,
 * at least floor(i * minShare) items must come from the protected group (new teachers),
 * as long as enough protected candidates passed all filters. Otherwise it is a plain sort.
 */
export function fairTopK<T extends Rankable>(items: T[], k: number, minShare: number): T[] {
  const sorted = [...items].sort((a, b) => b.finalScore - a.finalScore);
  const protectedPool = sorted.filter((x) => x.isNewTeacher);
  const otherPool = sorted.filter((x) => !x.isNewTeacher);
  const out: T[] = [];
  let newCount = 0;
  while (out.length < k && (protectedPool.length || otherPool.length)) {
    const i = out.length + 1;
    const required = Math.floor(i * minShare);
    let pick: T | undefined;
    if (newCount < required && protectedPool.length) pick = protectedPool.shift();
    else {
      const p = protectedPool[0];
      const o = otherPool[0];
      if (p && (!o || p.finalScore >= o.finalScore)) pick = protectedPool.shift();
      else pick = otherPool.shift();
    }
    if (!pick) break;
    if (pick.isNewTeacher) newCount++;
    out.push(pick);
  }
  return out;
}

/** Next concrete start time (UTC) for a week interval, at least `leadMinutes` from now. */
export function nextOccurrence(interval: WeekInterval, now: Date = new Date(), leadMinutes = 60, durationMin = 60) {
  const startOfWeek = new Date(now);
  startOfWeek.setUTCHours(0, 0, 0, 0);
  startOfWeek.setUTCDate(startOfWeek.getUTCDate() - startOfWeek.getUTCDay());
  const nowWeekMin = Math.floor((now.getTime() - startOfWeek.getTime()) / 60000);
  const [s, e] = interval;
  if (e - s < Math.min(durationMin, 30)) return null;
  const dur = Math.min(durationMin, e - s);
  let startMin = s;
  if (startMin < nowWeekMin + leadMinutes) {
    // Try later inside this week's window, else next week
    const candidate = Math.ceil((nowWeekMin + leadMinutes) / 30) * 30;
    startMin = candidate + dur <= e && candidate >= s ? candidate : s + MINUTES_PER_WEEK;
  }
  const start = new Date(startOfWeek.getTime() + startMin * 60000);
  return { start, end: new Date(start.getTime() + dur * 60000) };
}

export function buildReason(p: {
  similarity: number;
  trust: number;
  overlapMinutes: number | null;
  levelFit: number;
  isNewTeacher: boolean;
  fairnessDiscount: number;
}): string {
  const bits: string[] = [];
  const sim = Math.round(p.similarity * 100);
  bits.push(sim >= 70 ? `Strong semantic match (${sim}%)` : sim >= 45 ? `Related skill description (${sim}%)` : `Partial topic overlap (${sim}%)`);
  bits.push(p.trust >= 75 ? 'highly trusted' : p.trust >= 55 ? 'good trust record' : 'building trust');
  if (p.overlapMinutes === null) bits.push('flexible schedule');
  else bits.push(`${Math.round(p.overlapMinutes / 60)}h/week shared availability`);
  if (p.levelFit >= 1) bits.push('right level for you');
  if (p.isNewTeacher) bits.push('new teacher given fair exposure');
  else if (p.fairnessDiscount < 0.85) bits.push('popular teacher, slightly down-weighted for fairness');
  return bits.join(' · ');
}
