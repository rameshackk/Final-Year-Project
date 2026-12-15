import { Router } from 'express';
import { trustController } from './controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.get('/me', authMiddleware, (req, res, next) => {
  trustController.getMyTrustBreakdown(req, res, next);
});

router.get('/:id', (req, res, next) => {
  trustController.getTrustBreakdown(req, res, next);
});

router.get('/:id/events', authMiddleware, (req, res, next) => {
  trustController.getTrustEvents(req, res, next);
});

export const trustRoutes = router;
