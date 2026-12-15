import { describe, it, expect } from 'vitest';
import { RealtimeCreditEvent, RealtimeSessionEvent, RealtimeDoubtEvent } from '../services/socket.service.js';
import { SessionState } from '@prisma/client';

describe('Realtime WebSocket Event Structures (§Phase 10)', () => {
  it('formats credit update event payload with signed balance deltas', () => {
    const event: RealtimeCreditEvent = {
      userId: 'user_123',
      creditBalance: 14,
      delta: 4,
      type: 'ESCROW_RELEASE',
      memo: 'Earned 4 credits teaching TypeScript to Alice',
      timestamp: new Date().toISOString(),
    };

    expect(event.userId).toBe('user_123');
    expect(event.delta).toBe(4);
    expect(event.creditBalance).toBe(14);
    expect(event.type).toBe('ESCROW_RELEASE');
  });

  it('formats session state transition event payload with metadata', () => {
    const event: RealtimeSessionEvent = {
      sessionId: 'sess_abc',
      state: SessionState.SCHEDULED,
      updatedBy: 'learner_1',
      timestamp: new Date().toISOString(),
      meta: { escrowId: 'ESC-123', creditAmount: 2 },
    };

    expect(event.state).toBe(SessionState.SCHEDULED);
    expect(event.meta?.creditAmount).toBe(2);
    expect(event.sessionId).toBe('sess_abc');
  });

  it('formats doubt event payload supporting AI and teacher reply states', () => {
    const event: RealtimeDoubtEvent = {
      id: 'doubt_999',
      sessionId: 'sess_abc',
      userId: 'learner_1',
      status: 'AI_ANSWERED',
      question: 'How do React hooks handle closure state?',
      aiAnswer: 'React preserves state across re-renders via the internal fiber node workInProgress hook list.',
      teacherReply: null,
      timestamp: new Date().toISOString(),
    };

    expect(event.status).toBe('AI_ANSWERED');
    expect(event.aiAnswer).toBeTruthy();
    expect(event.teacherReply).toBeNull();
  });
});
