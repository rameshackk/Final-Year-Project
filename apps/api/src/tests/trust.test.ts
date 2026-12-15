import { describe, it, expect } from 'vitest';
import { calculateWilsonLowerBound } from '../modules/trust/wilson.js';
import { calculateTimeDecayWeight } from '../modules/trust/decay.js';

describe('Trust Engine: Wilson Lower Bound & Time Decay Tests', () => {
  describe('Wilson Lower Bound Function (95% Confidence, z=1.96)', () => {
    it('should return 0.0 when effective sample size n is 0', () => {
      const q = calculateWilsonLowerBound(5.0, 0);
      expect(q).toBe(0.0);
    });

    it('should penalize low-volume 5.0 ratings (2 ratings of 5.0 yields ~0.342)', () => {
      // 2 sessions with 5.0 stars (p = 1.0)
      const q = calculateWilsonLowerBound(5.0, 2);
      expect(q).toBeCloseTo(0.3424, 3);
    });

    it('should reward high-volume consistent ratings (40 ratings of 4.8 yields >0.80 and beats 2 ratings of 5.0)', () => {
      // 40 sessions with 4.8 average rating (p = (4.8 - 1) / 4 = 0.95)
      const q = calculateWilsonLowerBound(4.8, 40);
      expect(q).toBeGreaterThan(0.80);
      // High volume 4.8 substantially outranks low volume 5.0
      const qSmall5 = calculateWilsonLowerBound(5.0, 2);
      expect(q).toBeGreaterThan(qSmall5 * 2);
    });

    it('should converge to normalized proportion p as n becomes very large', () => {
      const rating = 4.0; // p = 0.75
      const q = calculateWilsonLowerBound(rating, 50000);
      expect(q).toBeCloseTo(0.75, 1);
    });
  });

  describe('Exponential Time Decay (180-Day Half Life)', () => {
    it('should return weight 1.0 for an event occurring today (age = 0)', () => {
      const now = new Date();
      const w = calculateTimeDecayWeight(now, now);
      expect(w).toBeCloseTo(1.0, 4);
    });

    it('should return weight exactly 0.5 for an event 180 days old', () => {
      const ref = new Date('2026-07-01T00:00:00Z');
      const past180 = new Date('2026-01-02T00:00:00Z'); // 180 days prior
      const w = calculateTimeDecayWeight(past180, ref);
      expect(w).toBeCloseTo(0.5, 2);
    });

    it('should return weight 0.25 for an event 360 days old (two half-lives)', () => {
      const ref = new Date('2026-12-28T00:00:00Z');
      const past360 = new Date('2026-01-02T00:00:00Z'); // 360 days prior
      const w = calculateTimeDecayWeight(past360, ref);
      expect(w).toBeCloseTo(0.25, 2);
    });
  });
});
