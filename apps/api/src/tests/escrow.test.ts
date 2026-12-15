import { describe, it, expect } from 'vitest';
import { SessionState, LedgerType } from '@prisma/client';
import { SessionStateMachine } from '../modules/sessions/sessionStateMachine.js';

describe('Session State Machine (§5.4)', () => {
  it('allows valid forward state transitions', () => {
    expect(SessionStateMachine.canTransition(SessionState.REQUESTED, SessionState.ACCEPTED)).toBe(true);
    expect(SessionStateMachine.canTransition(SessionState.REQUESTED, SessionState.DECLINED)).toBe(true);
    expect(SessionStateMachine.canTransition(SessionState.ACCEPTED, SessionState.SCHEDULED)).toBe(true);
    expect(SessionStateMachine.canTransition(SessionState.SCHEDULED, SessionState.IN_PROGRESS)).toBe(true);
    expect(SessionStateMachine.canTransition(SessionState.IN_PROGRESS, SessionState.AWAITING_CONFIRMATION)).toBe(true);
    expect(SessionStateMachine.canTransition(SessionState.AWAITING_CONFIRMATION, SessionState.COMPLETED)).toBe(true);
    expect(SessionStateMachine.canTransition(SessionState.AWAITING_CONFIRMATION, SessionState.DISPUTED)).toBe(true);
  });

  it('rejects illegal jumps or backward transitions', () => {
    // Cannot skip directly from REQUESTED to COMPLETED without locking escrow & teaching
    expect(SessionStateMachine.canTransition(SessionState.REQUESTED, SessionState.COMPLETED)).toBe(false);
    // Cannot jump from COMPLETED back to SCHEDULED
    expect(SessionStateMachine.canTransition(SessionState.COMPLETED, SessionState.SCHEDULED)).toBe(false);
    // Cannot start a DECLINED session
    expect(SessionStateMachine.canTransition(SessionState.DECLINED, SessionState.IN_PROGRESS)).toBe(false);
    // Cannot confirm a CANCELLED session
    expect(SessionStateMachine.canTransition(SessionState.CANCELLED, SessionState.COMPLETED)).toBe(false);
  });

  it('throws AppError on assertValidTransition for illegal transition', () => {
    expect(() => {
      SessionStateMachine.assertValidTransition(SessionState.REQUESTED, SessionState.COMPLETED, 'sess_123');
    }).toThrow(/Invalid session state transition/);
  });
});

describe('Cancellation & Refund Policy (§5.4)', () => {
  it('awards 100% refund with 0 penalty when cancelled >24 hours prior to start', () => {
    const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours in future
    const policy = SessionStateMachine.calculateCancellationPolicy({
      scheduledStart: futureDate,
      creditAmount: 4,
      cancelledByRole: 'LEARNER',
    });

    expect(policy.isLateCancellation).toBe(false);
    expect(policy.learnerRefund).toBe(4);
    expect(policy.cancellerPenalty).toBe(0);
    expect(policy.teacherCompensation).toBe(0);
  });

  it('deducts 25% penalty from learner and compensates teacher when cancelled <24 hours by learner', () => {
    const nearDate = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours in future
    const policy = SessionStateMachine.calculateCancellationPolicy({
      scheduledStart: nearDate,
      creditAmount: 4,
      cancelledByRole: 'LEARNER',
    });

    expect(policy.isLateCancellation).toBe(true);
    expect(policy.learnerRefund).toBe(3); // 75% of 4
    expect(policy.cancellerPenalty).toBe(1); // 25% of 4
    expect(policy.teacherCompensation).toBe(1);
  });

  it('refunds 100% to learner and penalizes teacher when cancelled <24 hours by teacher', () => {
    const nearDate = new Date(Date.now() + 5 * 60 * 60 * 1000); // 5 hours in future
    const policy = SessionStateMachine.calculateCancellationPolicy({
      scheduledStart: nearDate,
      creditAmount: 4,
      cancelledByRole: 'TEACHER',
    });

    expect(policy.isLateCancellation).toBe(true);
    expect(policy.learnerRefund).toBe(4); // 100% refund to innocent learner
    expect(policy.cancellerPenalty).toBe(1); // 25% penalty charged to teacher
    expect(policy.teacherCompensation).toBe(0);
  });
});
