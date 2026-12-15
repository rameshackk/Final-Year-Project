import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.js';
import { requireAdmin } from '../../middleware/rbac.js';
import { matchRateLimiter } from '../../middleware/rateLimit.js';
import { MatchService } from './match.service.js';

export const matchRouter = Router();

const matchQuerySchema = z.object({
  skillId: z.string().optional(),
  q: z.string().max(500).optional(),
  targetLevel: z.coerce.number().int().min(1).max(5).optional(),
  minTrust: z.coerce.number().min(0).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  fairness: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

// GET /api/match - full hybrid pipeline (semantic -> filters -> weighted score -> fairness re-rank)
matchRouter.get('/', authMiddleware, matchRateLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = matchQuerySchema.parse(req.query);
    const data = await MatchService.findTeachers(req.user!.userId, query);
    res.json({ status: 'success', data });
  } catch (e) {
    next(e);
  }
});

const discoverSchema = z.object({
  q: z.string().max(500).optional(),
  category: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(60).optional(),
});

// GET /api/match/discover - browse/search verified skill listings
matchRouter.get('/discover', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const params = discoverSchema.parse(req.query);
    res.json({ status: 'success', data: await MatchService.discover(params, req.user!.userId) });
  } catch (e) {
    next(e);
  }
});

// GET /api/match/exposure - admin exposure-fairness metrics
matchRouter.get('/exposure', authMiddleware, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = Math.min(Number(req.query.days) || 7, 90);
    res.json({ status: 'success', data: await MatchService.exposureMetrics(days) });
  } catch (e) {
    next(e);
  }
});
