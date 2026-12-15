import { Request, Response, NextFunction } from 'express';
import { adminService } from './service.js';
import { FraudService } from './fraud.service.js';
import { ReviewStatus } from '@prisma/client';

export class AdminController {
  async getVerifications(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const verifications = await adminService.getPendingVerifications();
      res.json(verifications);
    } catch (err) {
      next(err);
    }
  }

  async reviewVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, reviewNote } = req.body;
      const updated = await adminService.reviewVerification(
        req.user!.userId,
        req.params.id,
        status,
        reviewNote
      );
      res.json(updated);
    } catch (err) {
      next(err);
    }
  }

  async getDisputes(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const disputes = await adminService.getDisputes();
      res.json(disputes);
    } catch (err) {
      next(err);
    }
  }

  async resolveDispute(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { resolution, adminNote } = req.body;
      const resolved = await adminService.resolveDispute(
        req.user!.userId,
        req.params.id,
        resolution,
        adminNote || 'Resolved by admin'
      );
      res.json(resolved);
    } catch (err) {
      next(err);
    }
  }

  async getFraudFlags(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = req.query.status as ReviewStatus | undefined;
      const flags = await FraudService.getFraudFlags(status);
      res.json(flags);
    } catch (err) {
      next(err);
    }
  }

  async reviewFraudFlag(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { action, adminNote } = req.body;
      const result = await FraudService.reviewFraudFlag(req.params.id, action, adminNote);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async runFraudScan(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await FraudService.runFullScan();
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getAnalytics(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const analytics = await adminService.getAdminAnalytics();
      res.json(analytics);
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();

