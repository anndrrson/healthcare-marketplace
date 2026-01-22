import { Router } from 'express';
import { bookingController } from '../controllers/bookingController.js';
import { requireAdmin } from '../middleware/auth.js';
import { bookingRateLimit, adminRateLimit } from '../middleware/rateLimit.js';

const router = Router();

// Public routes
router.post('/', bookingRateLimit, (req, res, next) => {
  bookingController.createBooking(req, res).catch(next);
});

// Admin routes
router.get('/stats', requireAdmin, adminRateLimit, (req, res, next) => {
  bookingController.getBookingStats(req, res).catch(next);
});

router.get('/', requireAdmin, adminRateLimit, (req, res, next) => {
  bookingController.getBookings(req, res).catch(next);
});

router.get('/:id', requireAdmin, adminRateLimit, (req, res, next) => {
  bookingController.getBookingById(req, res).catch(next);
});

router.patch('/:id', requireAdmin, adminRateLimit, (req, res, next) => {
  bookingController.updateBooking(req, res).catch(next);
});

export default router;
