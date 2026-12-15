import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.js';
import { DoubtService } from './doubt.service.js';
import { DigestService } from './digest.service.js';

export const doubtsRouter = Router();

// POST /api/doubts - Ask a doubt
const askDoubtSchema = z.object({
  skillId: z.string().min(1, 'Skill ID is required'),
  question: z.string().min(5, 'Question must be at least 5 characters').max(1000),
  sessionId: z.string().optional().nullable(),
  mode: z.enum(['chat', 'socratic', 'practice', 'analogy', 'pitfalls']).optional(),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(8000) }))
    .max(12)
    .optional(),
});

doubtsRouter.post('/', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = askDoubtSchema.parse(req.body);
    const result = await DoubtService.askDoubt(req.user!.userId, data);
    res.status(201).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/doubts/:id/escalate - Escalate doubt to teacher
doubtsRouter.post('/:id/escalate', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doubt = await DoubtService.escalateDoubt(req.params.id, req.user!.userId);
    res.json({
      status: 'success',
      data: doubt,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/doubts/:id/reply - Teacher replies to doubt
const replyDoubtSchema = z.object({
  replyText: z.string().min(2, 'Reply text is required').max(2000),
});

doubtsRouter.post('/:id/reply', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { replyText } = replyDoubtSchema.parse(req.body);
    const doubt = await DoubtService.replyToDoubt(req.params.id, req.user!.userId, replyText);
    res.json({
      status: 'success',
      data: doubt,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/doubts/digest/:sessionId - Pre-session agenda digest
doubtsRouter.get('/digest/:sessionId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const digest = await DigestService.generateSessionDigest(req.params.sessionId, req.user!.userId);
    res.json({
      status: 'success',
      data: digest,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/doubts/mine - User's asked and received doubts
doubtsRouter.get('/mine', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doubts = await DoubtService.getUserDoubts(req.user!.userId);
    res.json({
      status: 'success',
      data: doubts,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/doubts/session/:sessionId - In-session doubts
doubtsRouter.get('/session/:sessionId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const doubts = await DoubtService.getSessionDoubts(req.params.sessionId, req.user!.userId);
    res.json({
      status: 'success',
      data: doubts,
    });
  } catch (error) {
    next(error);
  }
});
