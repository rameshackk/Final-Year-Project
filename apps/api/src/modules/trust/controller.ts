import { Request, Response, NextFunction } from 'express';
import { trustService } from './trust.service.js';

export class TrustController {
  async getTrustBreakdown(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const breakdown = await trustService.getTrustBreakdown(req.params.id);
      res.json(breakdown);
    } catch (err) {
      next(err);
    }
  }

  async getMyTrustBreakdown(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const breakdown = await trustService.getTrustBreakdown(req.user!.userId);
      res.json(breakdown);
    } catch (err) {
      next(err);
    }
  }

  async getTrustEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await trustService.getTrustEvents(req.params.id || req.user!.userId);
      res.json(events);
    } catch (err) {
      next(err);
    }
  }
}

export const trustController = new TrustController();
