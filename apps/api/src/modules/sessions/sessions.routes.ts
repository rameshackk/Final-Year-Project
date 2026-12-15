import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.js';
import { SessionService } from './session.service.js';
import { SessionState } from '@prisma/client';

export const sessionsRouter = Router();

// POST /api/sessions - Request session
const requestSessionSchema = z.object({
  teacherId: z.string().min(1, 'Teacher ID is required'),
  skillId: z.string().min(1, 'Skill ID is required'),
  scheduledStart: z.string().datetime().optional().nullable(),
  scheduledEnd: z.string().datetime().optional().nullable(),
  creditAmount: z.number().int().min(1, 'Credit amount must be at least 1'),
  matchScore: z.number().optional(),
  matchExplain: z.record(z.any()).optional(),
});

sessionsRouter.post('/', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = requestSessionSchema.parse(req.body);
    const session = await SessionService.requestSession(req.user!.userId, data);
    res.status(201).json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/sessions/mine - List my sessions
const getSessionsQuerySchema = z.object({
  role: z.enum(['teacher', 'learner']).optional(),
  state: z.nativeEnum(SessionState).optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
});

sessionsRouter.get('/mine', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = getSessionsQuerySchema.parse(req.query);
    const result = await SessionService.getUserSessions(req.user!.userId, query);
    res.json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/sessions/:id - Get session by ID
sessionsRouter.get('/:id', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await SessionService.getSessionById(req.params.id, req.user!.userId);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/sessions/:id/accept - Teacher accepts session (Locks escrow)
sessionsRouter.patch('/:id/accept', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await SessionService.acceptSession(req.params.id, req.user!.userId);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/sessions/:id/decline - Teacher declines session
const declineSchema = z.object({
  reason: z.string().max(300).optional(),
});

sessionsRouter.patch('/:id/decline', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reason } = declineSchema.parse(req.body);
    const session = await SessionService.declineSession(req.params.id, req.user!.userId, reason);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/sessions/:id/start - Start session -> IN_PROGRESS
sessionsRouter.patch('/:id/start', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await SessionService.startSession(req.params.id, req.user!.userId);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/sessions/:id/end - End session -> AWAITING_CONFIRMATION
sessionsRouter.patch('/:id/end', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await SessionService.endSession(req.params.id, req.user!.userId);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/sessions/:id/confirm - Learner confirms -> COMPLETED (Releases escrow)
sessionsRouter.patch('/:id/confirm', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await SessionService.confirmSession(req.params.id, req.user!.userId);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/sessions/:id/dispute - Raise dispute -> DISPUTED
const disputeSchema = z.object({
  reason: z.string().min(5, 'Dispute reason must be at least 5 characters').max(1000),
});

sessionsRouter.post('/:id/dispute', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reason } = disputeSchema.parse(req.body);
    const session = await SessionService.disputeSession(req.params.id, req.user!.userId, reason);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/sessions/:id/cancel - Cancel session (handles refund & penalty)
const cancelSchema = z.object({
  reason: z.string().max(500).optional(),
});

sessionsRouter.patch('/:id/cancel', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reason } = cancelSchema.parse(req.body);
    const session = await SessionService.cancelSession(req.params.id, req.user!.userId, reason);
    res.json({
      status: 'success',
      data: session,
    });
  } catch (error) {
    next(error);
  }
});
