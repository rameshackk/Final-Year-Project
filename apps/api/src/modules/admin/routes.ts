import { Router } from 'express';
import { adminController } from './controller.js';
import { authMiddleware } from '../../middleware/auth.js';
import { requireAdmin } from '../../middleware/rbac.js';

const router = Router();

// RBAC strictly enforced on every /api/admin/* route
router.use(authMiddleware, requireAdmin);

// 1. Verifications Queue
router.get('/verifications', (req, res, next) => {
  adminController.getVerifications(req, res, next);
});

router.patch('/verifications/:id', (req, res, next) => {
  adminController.reviewVerification(req, res, next);
});

// 2. Dispute Resolution Desk
router.get('/disputes', (req, res, next) => {
  adminController.getDisputes(req, res, next);
});

router.post('/disputes/:id/resolve', (req, res, next) => {
  adminController.resolveDispute(req, res, next);
});

// 3. Fraud & Collusion Detection
router.get('/fraud-flags', (req, res, next) => {
  adminController.getFraudFlags(req, res, next);
});

router.patch('/fraud-flags/:id', (req, res, next) => {
  adminController.reviewFraudFlag(req, res, next);
});

router.post('/fraud/run-scan', (req, res, next) => {
  adminController.runFraudScan(req, res, next);
});

// 4. Platform Analytics & Metrics
router.get('/analytics', (req, res, next) => {
  adminController.getAnalytics(req, res, next);
});

export const adminRoutes = router;

