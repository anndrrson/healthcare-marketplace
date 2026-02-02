import { Router } from 'express';
import { invoiceController } from '../controllers/invoiceController.js';
import { bookingRateLimit } from '../middleware/rateLimit.js';

const router = Router();

// Statistics endpoint (must come before :id routes)
router.get('/stats', (req, res, next) => {
  invoiceController.getInvoiceStats(req, res).catch(next);
});

// Create invoice
router.post('/', bookingRateLimit, (req, res, next) => {
  invoiceController.createInvoice(req, res).catch(next);
});

// Get user's invoices
router.get('/', (req, res, next) => {
  invoiceController.getInvoices(req, res).catch(next);
});

// Get invoice by ID
router.get('/:id', (req, res, next) => {
  invoiceController.getInvoiceById(req, res).catch(next);
});

// Update invoice
router.patch('/:id', (req, res, next) => {
  invoiceController.updateInvoice(req, res).catch(next);
});

// Delete invoice
router.delete('/:id', (req, res, next) => {
  invoiceController.deleteInvoice(req, res).catch(next);
});

// Send invoice
router.post('/:id/send', (req, res, next) => {
  invoiceController.sendInvoice(req, res).catch(next);
});

// Mark invoice as viewed (for client access)
router.post('/:id/view', (req, res, next) => {
  invoiceController.markViewed(req, res).catch(next);
});

// Cancel invoice
router.post('/:id/cancel', (req, res, next) => {
  invoiceController.cancelInvoice(req, res).catch(next);
});

// Get payment destination (used by payment flow)
router.get('/:id/payment-destination', (req, res, next) => {
  invoiceController.getPaymentDestination(req, res).catch(next);
});

// Record payment
router.post('/:id/payment', (req, res, next) => {
  invoiceController.recordPayment(req, res).catch(next);
});

export default router;
