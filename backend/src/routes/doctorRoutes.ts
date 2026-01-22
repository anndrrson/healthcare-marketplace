import { Router } from 'express';
import { doctorController } from '../controllers/doctorController.js';
import { requireAdmin } from '../middleware/auth.js';
import { searchRateLimit, adminRateLimit } from '../middleware/rateLimit.js';

const router = Router();

// Public routes
router.get('/search', searchRateLimit, (req, res, next) => {
  doctorController.searchDoctors(req, res).catch(next);
});

router.get('/specialties', (req, res, next) => {
  doctorController.getSpecialties(req, res).catch(next);
});

router.get('/insurance', (req, res, next) => {
  doctorController.getInsuranceProviders(req, res).catch(next);
});

router.get('/:id', (req, res, next) => {
  doctorController.getDoctorById(req, res).catch(next);
});

// Admin routes
router.post('/', requireAdmin, adminRateLimit, (req, res, next) => {
  doctorController.createDoctor(req, res).catch(next);
});

router.patch('/:id', requireAdmin, adminRateLimit, (req, res, next) => {
  doctorController.updateDoctor(req, res).catch(next);
});

router.post('/bulk-import', requireAdmin, adminRateLimit, (req, res, next) => {
  doctorController.bulkImportDoctors(req, res).catch(next);
});

export default router;
