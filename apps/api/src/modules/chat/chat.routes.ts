import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../../middleware/auth.js';
import { ChatService, MAX_MESSAGE_LENGTH } from './chat.service.js';

// Mounted at /api/sessions/:id/messages
export const chatRouter = Router({ mergeParams: true });
chatRouter.use(authMiddleware);

chatRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await ChatService.list(req.params.id, req.user!.userId, req.user!.role);
    res.json({ status: 'success', data });
  } catch (e) {
    next(e);
  }
});

const sendSchema = z.object({ body: z.string().min(1).max(MAX_MESSAGE_LENGTH) });

chatRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { body } = sendSchema.parse(req.body);
    const data = await ChatService.send(req.params.id, req.user!.userId, body, req.user!.role);
    res.status(201).json({ status: 'success', data });
  } catch (e) {
    next(e);
  }
});
