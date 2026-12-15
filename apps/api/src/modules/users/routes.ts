import { Router } from 'express';
import { userController } from './controller.js';
import { authMiddleware } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { updateProfileSchema, onboardingWizardSchema } from './schema.js';

const router = Router();

// Authenticated current user routes
router.get('/me', authMiddleware, (req, res, next) => {
  userController.getMe(req, res, next);
});

router.patch('/me', authMiddleware, validateBody(updateProfileSchema), (req, res, next) => {
  userController.updateProfile(req, res, next);
});

router.post('/onboarding', authMiddleware, validateBody(onboardingWizardSchema), (req, res, next) => {
  userController.completeOnboarding(req, res, next);
});

// Public user profile route
router.get('/:id', (req, res, next) => {
  userController.getPublicProfile(req, res, next);
});

export const userRoutes = router;
