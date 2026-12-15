import { Router } from 'express';
import { skillController } from './controller.js';
import { skillService } from './service.js';
import { authMiddleware } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import {
  createSkillOfferSchema,
  updateSkillOfferSchema,
  createSkillWantSchema,
  updateAvailabilitySchema,
} from './schema.js';

const router = Router();

// Public skill catalogue
router.get('/', (req, res, next) => {
  skillController.getAllSkills(req, res, next);
});

// Offers
router.get('/offers', authMiddleware, (req, res, next) => {
  skillController.getMyOffers(req, res, next);
});

router.post('/offers', authMiddleware, validateBody(createSkillOfferSchema), (req, res, next) => {
  skillController.createOffer(req, res, next);
});

router.patch('/offers/:id', authMiddleware, validateBody(updateSkillOfferSchema), (req, res, next) => {
  skillController.updateOffer(req, res, next);
});

router.delete('/offers/:id', authMiddleware, (req, res, next) => {
  skillController.deleteOffer(req, res, next);
});

// Wants
router.get('/wants', authMiddleware, (req, res, next) => {
  skillController.getMyWants(req, res, next);
});

router.post('/wants', authMiddleware, validateBody(createSkillWantSchema), (req, res, next) => {
  skillController.createWant(req, res, next);
});

router.delete('/wants/:id', authMiddleware, async (req, res, next) => {
  try {
    res.json(await skillService.deleteWant(req.user!.userId, req.params.id));
  } catch (e) {
    next(e);
  }
});

// Availability
router.get('/availability', authMiddleware, async (req, res, next) => {
  try {
    res.json(await skillService.getMyAvailability(req.user!.userId));
  } catch (e) {
    next(e);
  }
});

router.post('/availability', authMiddleware, validateBody(updateAvailabilitySchema), (req, res, next) => {
  skillController.updateAvailability(req, res, next);
});

export const skillRoutes = router;
