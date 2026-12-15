import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../../middleware/auth.js';
import { NotificationService } from './notification.service.js';

export const notificationsRouter = Router();
notificationsRouter.use(authMiddleware);

// GET /api/notifications
notificationsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    res.json({ status: 'success', data: await NotificationService.list(req.user!.userId, limit) });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/notifications/read-all
notificationsRouter.patch('/read-all', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ status: 'success', data: await NotificationService.markAllRead(req.user!.userId) });
  } catch (e) {
    next(e);
  }
});

// PATCH /api/notifications/:id/read
notificationsRouter.patch('/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ status: 'success', data: await NotificationService.markRead(req.user!.userId, req.params.id) });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/notifications
notificationsRouter.delete('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ status: 'success', data: await NotificationService.clear(req.user!.userId) });
  } catch (e) {
    next(e);
  }
});
