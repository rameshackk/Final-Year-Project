import { Request, Response, NextFunction } from 'express';
import { skillService } from './service.js';

export class SkillController {
  async getAllSkills(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const skills = await skillService.getAllSkills();
      res.json(skills);
    } catch (err) {
      next(err);
    }
  }

  async getMyOffers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const offers = await skillService.getMyOffers(req.user!.userId);
      res.json(offers);
    } catch (err) {
      next(err);
    }
  }

  async createOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const offer = await skillService.createOffer(req.user!.userId, req.body);
      res.status(201).json(offer);
    } catch (err) {
      next(err);
    }
  }

  async updateOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const offer = await skillService.updateOffer(req.user!.userId, req.params.id, req.body);
      res.json(offer);
    } catch (err) {
      next(err);
    }
  }

  async deleteOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await skillService.deleteOffer(req.user!.userId, req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  async createWant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const want = await skillService.createWant(req.user!.userId, req.body);
      res.status(201).json(want);
    } catch (err) {
      next(err);
    }
  }

  async getMyWants(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const wants = await skillService.getMyWants(req.user!.userId);
      res.json(wants);
    } catch (err) {
      next(err);
    }
  }

  async updateAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const slots = await skillService.updateAvailability(req.user!.userId, req.body);
      res.json(slots);
    } catch (err) {
      next(err);
    }
  }
}

export const skillController = new SkillController();
