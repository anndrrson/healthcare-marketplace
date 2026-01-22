import { Router } from 'express';
import { availabilityController } from '../controllers/availabilityController.js';
import { requireAdmin } from '../middleware/auth.js';
import { adminRateLimit } from '../middleware/rateLimit.js';

const router = Router();

// Public routes
router.get('/:doctorId', (req, res, next) => {
  availabilityController.getAvailability(req, res).catch(next);
});

// Admin routes
router.post('/check', requireAdmin, adminRateLimit, (req, res, next) => {
  availabilityController.recordCheck(req, res).catch(next);
});

router.post('/slots', requireAdmin, adminRateLimit, (req, res, next) => {
  availabilityController.createSlots(req, res).catch(next);
});

router.patch('/slots/:id', requireAdmin, adminRateLimit, (req, res, next) => {
  availabilityController.updateSlot(req, res).catch(next);
});

router.delete('/slots/:id', requireAdmin, adminRateLimit, (req, res, next) => {
  availabilityController.deleteSlot(req, res).catch(next);
});

router.get('/needs-update', requireAdmin, adminRateLimit, (req, res, next) => {
  availabilityController.getDoctorsNeedingUpdate(req, res).catch(next);
});

router.get('/history/:doctorId', requireAdmin, adminRateLimit, (req, res, next) => {
  availabilityController.getCheckHistory(req, res).catch(next);
});

export default router;
