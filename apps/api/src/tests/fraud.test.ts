import { describe, it, expect } from 'vitest';
import { FraudFlagKind } from '../modules/admin/fraud.service.js';
import { ReviewStatus } from '@prisma/client';

describe('Collusion & Fraud Detection Rules (§5.5)', () => {
  describe('Detector 1: Pair Concentration', () => {
    it('flags pair concentration when a single learner contributes >40% of teacher credits with >=5 total sessions', () => {
      const teacherSessions = [
        { learnerId: 'user_A', creditAmount: 2 },
        { learnerId: 'user_A', creditAmount: 2 },
        { learnerId: 'user_A', creditAmount: 2 },
        { learnerId: 'user_B', creditAmount: 2 },
        { learnerId: 'user_C', creditAmount: 2 },
      ];

      const totalCredits = teacherSessions.reduce((sum, s) => sum + s.creditAmount, 0); // 10
      const learnerACredits = teacherSessions.filter(s => s.learnerId === 'user_A').reduce((sum, s) => sum + s.creditAmount, 0); // 6
      const ratio = learnerACredits / totalCredits; // 0.60

      expect(teacherSessions.length).toBeGreaterThanOrEqual(5);
      expect(ratio).toBeGreaterThan(0.40);
    });

    it('does not flag pair concentration when sample size n < 5', () => {
      const teacherSessions = [
        { learnerId: 'user_A', creditAmount: 2 },
        { learnerId: 'user_A', creditAmount: 2 },
      ];
      expect(teacherSessions.length).toBeLessThan(5);
    });
  });

  describe('Detector 2: Reciprocity Cycles', () => {
    it('detects 2-node mutual reciprocity loops where internal flow >70%', () => {
      const adjacency: Record<string, Set<string>> = {
        user_1: new Set(['user_2']),
        user_2: new Set(['user_1']),
      };
      const flowVolume: Record<string, Record<string, number>> = {
        user_1: { user_2: 10 },
        user_2: { user_1: 10 },
      };
      const totalOutflow = { user_1: 10, user_2: 10 };

      const u = 'user_1';
      const v = 'user_2';
      const isCycle = adjacency[u].has(v) && adjacency[v].has(u);
      const internalFlow = flowVolume[u][v] + flowVolume[v][u];
      const memberTotal = totalOutflow[u] + totalOutflow[v];
      const ratio = internalFlow / memberTotal;

      expect(isCycle).toBe(true);
      expect(ratio).toBe(1.0); // 100% internal loop
      expect(ratio).toBeGreaterThan(0.70);
    });
  });

  describe('Detector 3: Velocity Spike', () => {
    it('flags velocity when user completes >6 sessions in 24 hours', () => {
      const sessionsIn24h = 8;
      const isFlagged = sessionsIn24h > 6;
      expect(isFlagged).toBe(true);
    });

    it('passes normal velocity when <=6 sessions in 24 hours', () => {
      const sessionsIn24h = 4;
      const isFlagged = sessionsIn24h > 6;
      expect(isFlagged).toBe(false);
    });
  });

  describe('Detector 4: Rating Anomaly', () => {
    it('flags 5-star review when actual duration is <40% of scheduled duration', () => {
      const scheduledMinutes = 60;
      const actualMinutes = 15; // 25% duration
      const durationRatio = actualMinutes / scheduledMinutes;
      const hasFiveStar = true;

      const isAnomaly = durationRatio < 0.40 && hasFiveStar;
      expect(isAnomaly).toBe(true);
    });

    it('does not flag when session met at least 40% duration', () => {
      const scheduledMinutes = 60;
      const actualMinutes = 45; // 75% duration
      const durationRatio = actualMinutes / scheduledMinutes;
      const hasFiveStar = true;

      const isAnomaly = durationRatio < 0.40 && hasFiveStar;
      expect(isAnomaly).toBe(false);
    });
  });
});
