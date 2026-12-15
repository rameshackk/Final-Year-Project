import { Request, Response, NextFunction } from 'express';
import { verificationService } from './service.js';

export class VerificationController {
  async submitCertificate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skillId, fileData, note } = req.body;
      const credential = await verificationService.submitCertificate(
        req.user!.userId,
        skillId,
        fileData,
        note
      );
      res.status(201).json(credential);
    } catch (err) {
      next(err);
    }
  }

  async getQuiz(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const quiz = await verificationService.getQuiz(req.params.skillId);
      res.json(quiz);
    } catch (err) {
      next(err);
    }
  }

  async submitQuiz(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await verificationService.submitQuiz(
        req.user!.userId,
        req.params.skillId,
        req.body.answers
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async getMyCredentials(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const credentials = await verificationService.getMyCredentials(req.user!.userId);
      res.json(credentials);
    } catch (err) {
      next(err);
    }
  }
}

export const verificationController = new VerificationController();
