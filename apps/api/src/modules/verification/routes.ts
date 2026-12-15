import { Router } from 'express';
import { verificationController } from './controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

router.post('/certificate', authMiddleware, (req, res, next) => {
  verificationController.submitCertificate(req, res, next);
});

router.get('/quiz/:skillId', authMiddleware, (req, res, next) => {
  verificationController.getQuiz(req, res, next);
});

router.post('/quiz/:skillId/submit', authMiddleware, (req, res, next) => {
  verificationController.submitQuiz(req, res, next);
});

router.get('/mine', authMiddleware, (req, res, next) => {
  verificationController.getMyCredentials(req, res, next);
});

export const verificationRoutes = router;
