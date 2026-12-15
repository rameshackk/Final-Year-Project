import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.js';
import { ReviewService } from './review.service.js';

export const reviewsRouter = Router();

// POST /api/reviews
const createReviewSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  rating: z.number().int().min(1).max(5, 'Rating must be between 1 and 5'),
  comment: z.string().min(3, 'Comment must be at least 3 characters').max(1000),
  displayAnon: z.boolean().optional().default(true),
});

reviewsRouter.post('/', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createReviewSchema.parse(req.body);
    const review = await ReviewService.createReview(req.user!.userId, data);
    res.status(201).json({
      status: 'success',
      data: review,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/reviews/subject/:userId
const listQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
});

reviewsRouter.get('/subject/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const result = await ReviewService.getSubjectReviews(req.params.userId, query);
    res.json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/reviews/session/:sessionId
reviewsRouter.get('/session/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await ReviewService.getSessionReviews(req.params.sessionId);
    res.json({
      status: 'success',
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
});
