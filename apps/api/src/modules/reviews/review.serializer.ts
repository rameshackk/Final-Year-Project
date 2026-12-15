import { Review as PrismaReview } from '@prisma/client';

export interface PublicReviewDto {
  id: string;
  sessionId: string;
  subjectId: string;
  rating: number;
  comment: string;
  displayAnon: boolean;
  displayAuthor: string;
  createdAt: Date | string;
}

export class ReviewSerializer {
  /**
   * Serializes a database Review model to a PublicReviewDto,
   * GUARANTEEING that authorId is strictly omitted at the API boundary.
   */
  static serialize(review: PrismaReview, authorRole?: 'LEARNER' | 'TEACHER'): PublicReviewDto {
    return {
      id: review.id,
      sessionId: review.sessionId,
      subjectId: review.subjectId,
      rating: review.rating,
      comment: review.comment,
      displayAnon: review.displayAnon,
      displayAuthor: review.displayAnon
        ? authorRole === 'TEACHER'
          ? 'Verified Teacher'
          : 'Verified Learner'
        : 'Community Member',
      createdAt: review.createdAt,
    };
  }

  /**
   * Batch serialize review rows
   */
  static serializeMany(reviews: PrismaReview[]): PublicReviewDto[] {
    return reviews.map((r) => this.serialize(r));
  }
}
