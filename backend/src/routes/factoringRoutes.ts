import { Router } from 'express';
import { factoringController } from '../controllers/factoringController.js';
import { bookingRateLimit } from '../middleware/rateLimit.js';

const router = Router();

// Configuration and tiers (public, no auth needed)
router.get('/config', (req, res, next) => {
  factoringController.getConfig(req, res).catch(next);
});

router.get('/tiers', (req, res, next) => {
  factoringController.getTiers(req, res).catch(next);
});

// Statistics endpoint (must come before :id routes)
router.get('/stats', (req, res, next) => {
  factoringController.getFactoringStats(req, res).catch(next);
});

// Check eligibility
router.get('/eligibility', (req, res, next) => {
  factoringController.checkEligibility(req, res).catch(next);
});

// Request factoring
router.post('/request', bookingRateLimit, (req, res, next) => {
  factoringController.requestFactoring(req, res).catch(next);
});

// Confirm disbursement
router.post('/confirm-disbursement', (req, res, next) => {
  factoringController.confirmDisbursement(req, res).catch(next);
});

// Get user's factoring records
router.get('/', (req, res, next) => {
  factoringController.getUserFactorings(req, res).catch(next);
});

// Get factoring by invoice ID
router.get('/invoice/:invoiceId', (req, res, next) => {
  factoringController.getFactoringByInvoiceId(req, res).catch(next);
});

// Get factoring by ID
router.get('/:id', (req, res, next) => {
  factoringController.getFactoringById(req, res).catch(next);
});

// Build borrow transaction
router.post('/:id/build-transaction', (req, res, next) => {
  factoringController.buildBorrowTransaction(req, res).catch(next);
});

// Record repayment
router.post('/:id/repayment', (req, res, next) => {
  factoringController.recordRepayment(req, res).catch(next);
});

export default router;
