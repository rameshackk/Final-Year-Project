import { describe, it, expect } from 'vitest';
import {
  levelFit,
  weightedScore,
  exposureDiscount,
  fairTopK,
  toUtcIntervals,
  intersectIntervals,
  totalMinutes,
  rawCosine,
} from '../modules/match/match.algorithm.js';
import { CreditPolicyService } from '../modules/credits/policy.service.js';

describe('Matching pipeline (paper §5.3/§5.4)', () => {
  it('rejects teachers below the learner target level and prefers close levels', () => {
    expect(levelFit(2, 3)).toBe(0);
    expect(levelFit(3, 3)).toBe(1);
    expect(levelFit(4, 3)).toBe(1);
    expect(levelFit(5, 1)).toBeLessThan(1);
  });

  it('combines components with 0.45/0.30/0.15/0.10 weights', () => {
    expect(weightedScore({ similarity: 1, trust: 100, availability: 1, levelFit: 1 })).toBeCloseTo(1);
    expect(weightedScore({ similarity: 1, trust: 0, availability: 0, levelFit: 0 })).toBeCloseTo(0.45);
  });

  it('discounts heavily exposed teachers but leaves idle ones untouched', () => {
    expect(exposureDiscount(0, 0)).toBe(1);
    expect(exposureDiscount(10, 100)).toBeLessThan(0.6);
  });

  it('reserves a minimum share of the top-k for new teachers', () => {
    const items = [
      ...Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, finalScore: 0.9 - i * 0.01, isNewTeacher: false })),
      { id: 'n1', finalScore: 0.3, isNewTeacher: true },
      { id: 'n2', finalScore: 0.2, isNewTeacher: true },
    ];
    const top = fairTopK(items, 5, 0.3);
    expect(top.filter((x) => x.isNewTeacher).length).toBeGreaterThanOrEqual(1);
    expect(top[0].id).toBe('p0');
  });

  it('computes weekly availability overlap across time zones', () => {
    // Learner in IST Monday 19:00-21:00 = 13:30-15:30 UTC; teacher in UTC Monday 14:00-16:00
    const learner = toUtcIntervals([{ dayOfWeek: 1, startMin: 19 * 60, endMin: 21 * 60 }], 330);
    const teacher = toUtcIntervals([{ dayOfWeek: 1, startMin: 14 * 60, endMin: 16 * 60 }], 0);
    expect(totalMinutes(intersectIntervals(learner, teacher))).toBe(90);
  });

  it('cosine similarity of identical vectors is 1', () => {
    expect(rawCosine([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
  });
});

describe('Credit policy (paper §5.2)', () => {
  it('allows free learning sessions, then enforces teach-to-learn ratio', () => {
    expect(CreditPolicyService.evaluateLearning(0, 2).canLearn).toBe(true);
    expect(CreditPolicyService.evaluateLearning(0, 3).canLearn).toBe(false);
    expect(CreditPolicyService.evaluateLearning(2, 5).canLearn).toBe(true);
  });

  it('caps balances to prevent hoarding', () => {
    expect(CreditPolicyService.wouldExceedCap(58, 3)).toBe(true);
    expect(CreditPolicyService.wouldExceedCap(50, 3)).toBe(false);
  });
});
