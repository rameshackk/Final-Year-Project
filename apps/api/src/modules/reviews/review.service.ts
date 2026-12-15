import { NotificationService } from '../notifications/notification.service.js';
import { prisma } from '../../prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { SessionState } from '@prisma/client';
import { trustService } from '../trust/trust.service.js';
import { ReviewSerializer, PublicReviewDto } from './review.serializer.js';

export class ReviewService {
  /**
   * Submit an anonymous review for a completed session.
   * Author is validated internally but stripped from all responses.
   */
  static async createReview(
    authorId: string,
    data: {
      sessionId: string;
      rating: number;
      comment: string;
      displayAnon?: boolean;
    }
  ): Promise<PublicReviewDto> {
    const { sessionId, rating, comment, displayAnon = true } = data;

    if (rating < 1 || rating > 5) {
      throw new AppError(400, 'Rating must be an integer between 1 and 5 stars.');
    }

    // 1. Verify session exists and is COMPLETED
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        state: true,
        learnerId: true,
        teacherId: true,
      },
    });

    if (!session) {
      throw new AppError(404, 'Session not found.');
    }

    if (session.state !== SessionState.COMPLETED) {
      throw new AppError(
        400,
        `Cannot review session in state '${session.state}'. Only COMPLETED sessions can be reviewed.`
      );
    }

    // 2. Validate author participated in the session
    const isLearner = session.learnerId === authorId;
    const isTeacher = session.teacherId === authorId;

    if (!isLearner && !isTeacher) {
      throw new AppError(403, 'Unauthorized: Only participating members of this session can submit a review.');
    }

    // Determine subject of the review (the other party)
    const subjectId = isLearner ? session.teacherId : session.learnerId;

    // 3. Ensure single review per participant per session
    const existing = await prisma.review.findUnique({
      where: {
        sessionId_authorId: {
          sessionId,
          authorId,
        },
      },
    });

    if (existing) {
      throw new AppError(409, 'You have already submitted a review for this session.');
    }

    // 4. Create review row (storing authorId internally for fraud audit)
    const review = await prisma.review.create({
      data: {
        sessionId,
        authorId,
        subjectId,
        rating,
        comment,
        displayAnon,
      },
    });

    // 5. Feed rating into Trust Engine recomputation
    try {
      await trustService.recomputeTrustScore(subjectId, 'REVIEW_SUBMITTED', {
        sessionId,
        rating,
      });
    } catch {
      // Non-blocking trust recompute
    }

    // Anonymous notification: the subject learns a review arrived, never who wrote it
    void NotificationService.notify(subjectId, {
      type: 'REVIEW',
      title: 'New anonymous feedback',
      body: `You received a ${rating}-star anonymous review. It now counts toward your trust score.`,
      link: '/trust',
    });

    // 6. Return strictly serialized public review (authorId omitted)
    return ReviewSerializer.serialize(review, isLearner ? 'LEARNER' : 'TEACHER');
  }

  /**
   * Get all public reviews for a subject user (author stripped)
   */
  static async getSubjectReviews(
    subjectId: string,
    options: { limit?: number; offset?: number } = {}
  ): Promise<{ reviews: PublicReviewDto[]; total: number; averageRating: number }> {
    const { limit = 20, offset = 0 } = options;

    const [reviews, total, aggregate] = await Promise.all([
      prisma.review.findMany({
        where: { subjectId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.review.count({ where: { subjectId } }),
      prisma.review.aggregate({
        where: { subjectId },
        _avg: { rating: true },
      }),
    ]);

    return {
      reviews: ReviewSerializer.serializeMany(reviews),
      total,
      averageRating: Number(aggregate._avg.rating?.toFixed(2) || 0),
    };
  }

  /**
   * Get all public reviews for a session (author stripped)
   */
  static async getSessionReviews(sessionId: string): Promise<PublicReviewDto[]> {
    const reviews = await prisma.review.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
    });

    return ReviewSerializer.serializeMany(reviews);
  }
}
