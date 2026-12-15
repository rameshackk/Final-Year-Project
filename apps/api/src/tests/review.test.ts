import { describe, it, expect } from 'vitest';
import { ReviewSerializer } from '../modules/reviews/review.serializer.js';
import { Review as PrismaReview } from '@prisma/client';

describe('Review Serializer & Bound Anonymity (§5.4 & Phase 7)', () => {
  const mockReview: PrismaReview = {
    id: 'rev_cuid_123',
    sessionId: 'sess_cuid_456',
    authorId: 'usr_secret_author_789', // Internal private author
    subjectId: 'usr_teacher_101',
    rating: 5,
    comment: 'Exceptional deep dive on TypeScript generics and compiler API!',
    displayAnon: true,
    createdAt: new Date('2026-09-16T12:00:00Z'),
  };

  it('guarantees authorId is strictly stripped from serialized output', () => {
    const serialized = ReviewSerializer.serialize(mockReview, 'LEARNER');

    // authorId must NOT exist in the serialized DTO
    expect((serialized as any).authorId).toBeUndefined();
    expect(serialized.id).toBe('rev_cuid_123');
    expect(serialized.sessionId).toBe('sess_cuid_456');
    expect(serialized.subjectId).toBe('usr_teacher_101');
    expect(serialized.rating).toBe(5);
    expect(serialized.comment).toBe('Exceptional deep dive on TypeScript generics and compiler API!');
    expect(serialized.displayAuthor).toBe('Verified Learner');
  });

  it('sets displayAuthor appropriately for teacher reviews', () => {
    const serialized = ReviewSerializer.serialize(mockReview, 'TEACHER');
    expect((serialized as any).authorId).toBeUndefined();
    expect(serialized.displayAuthor).toBe('Verified Teacher');
  });

  it('strips authorId across batch serializeMany operations', () => {
    const reviews: PrismaReview[] = [
      mockReview,
      {
        ...mockReview,
        id: 'rev_cuid_222',
        authorId: 'usr_secret_2',
        rating: 4,
        comment: 'Great pacing and practical examples.',
      },
    ];

    const serializedList = ReviewSerializer.serializeMany(reviews);

    expect(serializedList.length).toBe(2);
    for (const item of serializedList) {
      expect((item as any).authorId).toBeUndefined();
      expect(item.displayAuthor).toBeDefined();
    }
  });
});
