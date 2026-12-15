import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.js';
import { LedgerService } from './ledger.service.js';
import { LedgerType } from '@prisma/client';
import { CreditPolicyService } from './policy.service.js';

export const creditsRouter = Router();

// GET /api/credits/balance
creditsRouter.get('/balance', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await LedgerService.getUserBalance(req.user!.userId);
    res.json({
      status: 'success',
      data: summary,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/credits/ledger
const ledgerQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(20),
  offset: z.coerce.number().min(0).default(0),
  type: z.nativeEnum(LedgerType).optional(),
});

creditsRouter.get('/ledger', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = ledgerQuerySchema.parse(req.query);
    const history = await LedgerService.getLedgerHistory(req.user!.userId, query);
    res.json({
      status: 'success',
      data: history,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/credits/verify-integrity
creditsRouter.get('/verify-integrity', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const integrity = await LedgerService.verifyBalanceIntegrity(req.user!.userId);
    res.json({
      status: 'success',
      data: integrity,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/credits/policy - barter-economy guard rails for the current user (paper §5.2)
creditsRouter.get('/policy', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const snapshot = await CreditPolicyService.getSnapshot(req.user!.userId);
    res.json({ status: 'success', data: snapshot });
  } catch (error) {
    next(error);
  }
});
