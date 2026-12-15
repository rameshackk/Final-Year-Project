import { Router } from 'express';
import { authController } from './controller.js';
import { validateBody } from '../../middleware/validate.js';
import { authRateLimiter } from '../../middleware/rateLimit.js';
import { authMiddleware } from '../../middleware/auth.js';
import { registerSchema, loginSchema, verifyPhoneSchema } from './schema.js';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), (req, res, next) => {
  authController.register(req, res, next);
});

router.post('/login', authRateLimiter, validateBody(loginSchema), (req, res, next) => {
  authController.login(req, res, next);
});

router.post('/refresh', (req, res, next) => {
  authController.refresh(req, res, next);
});

router.post('/logout', (req, res) => {
  authController.logout(req, res);
});

router.post('/verify-phone', authMiddleware, validateBody(verifyPhoneSchema), (req, res, next) => {
  authController.verifyPhone(req, res, next);
});

export const authRoutes = router;
