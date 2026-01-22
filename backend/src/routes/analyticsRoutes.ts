import { Router } from 'express';
import { analyticsController } from '../controllers/analyticsController.js';
import { requireAdmin } from '../middleware/auth.js';
import { adminRateLimit } from '../middleware/rateLimit.js';

const router = Router();

// All analytics routes are admin only
router.use(requireAdmin, adminRateLimit);

router.get('/dashboard', (req, res, next) => {
  analyticsController.getDashboardMetrics(req, res).catch(next);
});

router.get('/trends', (req, res, next) => {
  analyticsController.getSearchTrends(req, res).catch(next);
});

router.get('/specialties', (req, res, next) => {
  analyticsController.getPopularSpecialties(req, res).catch(next);
});

router.get('/locations', (req, res, next) => {
  analyticsController.getPopularLocations(req, res).catch(next);
});

export default router;
