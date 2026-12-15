import { Request, Response, NextFunction } from 'express';
import { userService } from './service.js';

export class UserController {
  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.getMe(req.user!.userId);
      res.json(user);
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.updateProfile(req.user!.userId, req.body);
      res.json(user);
    } catch (err) {
      next(err);
    }
  }

  async completeOnboarding(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.completeOnboarding(req.user!.userId, req.body);
      res.json(user);
    } catch (err) {
      next(err);
    }
  }

  async getPublicProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.getPublicProfile(req.params.id);
      res.json(user);
    } catch (err) {
      next(err);
    }
  }
}

export const userController = new UserController();
