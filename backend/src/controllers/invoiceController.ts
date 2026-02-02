import { Request, Response } from 'express';
import { invoiceService } from '../services/invoiceService.js';
import { CreateInvoiceSchema, UpdateInvoiceSchema, InvoiceStatus } from '../types/index.js';
import { z } from 'zod';

const GetInvoicesQuerySchema = z.object({
  status: InvoiceStatus.optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const GetPaymentDestinationSchema = z.object({
  lendingVaultAddress: z.string().length(44),
});

export class InvoiceController {
  /**
   * Create a new invoice
   * POST /api/invoices
   */
  async createInvoice(req: Request, res: Response): Promise<void> {
    const data = CreateInvoiceSchema.parse(req.body);
    const invoice = await invoiceService.createInvoice(data);

    res.status(201).json({
      message: 'Invoice created successfully',
      invoice,
    });
  }

  /**
   * Get an invoice by ID
   * GET /api/invoices/:id
   */
  async getInvoiceById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const invoice = await invoiceService.getInvoiceById(id);

    res.json(invoice);
  }

  /**
   * Get invoices for a user
   * GET /api/invoices
   */
  async getInvoices(req: Request, res: Response): Promise<void> {
    const creatorId = req.headers['x-user-id'] as string;

    if (!creatorId) {
      res.status(400).json({ message: 'User ID required' });
      return;
    }

    const query = GetInvoicesQuerySchema.parse(req.query);

    const invoices = await invoiceService.getInvoices({
      creatorId,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    res.json(invoices);
  }

  /**
   * Update an invoice
   * PATCH /api/invoices/:id
   */
  async updateInvoice(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const data = UpdateInvoiceSchema.parse(req.body);
    const invoice = await invoiceService.updateInvoice(id, data);

    res.json({
      message: 'Invoice updated successfully',
      invoice,
    });
  }

  /**
   * Send an invoice
   * POST /api/invoices/:id/send
   */
  async sendInvoice(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const invoice = await invoiceService.sendInvoice(id);

    res.json({
      message: 'Invoice sent successfully',
      invoice,
    });
  }

  /**
   * Mark invoice as viewed
   * POST /api/invoices/:id/view
   */
  async markViewed(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const invoice = await invoiceService.markViewed(id);

    res.json({
      message: 'Invoice marked as viewed',
      invoice,
    });
  }

  /**
   * Cancel an invoice
   * POST /api/invoices/:id/cancel
   */
  async cancelInvoice(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const invoice = await invoiceService.cancelInvoice(id);

    res.json({
      message: 'Invoice cancelled successfully',
      invoice,
    });
  }

  /**
   * Delete an invoice
   * DELETE /api/invoices/:id
   */
  async deleteInvoice(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    await invoiceService.deleteInvoice(id);

    res.json({
      message: 'Invoice deleted successfully',
    });
  }

  /**
   * Get payment destination for an invoice
   * GET /api/invoices/:id/payment-destination
   */
  async getPaymentDestination(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { lendingVaultAddress } = GetPaymentDestinationSchema.parse(req.query);

    const destination = await invoiceService.getPaymentDestination(id, lendingVaultAddress);

    res.json(destination);
  }

  /**
   * Record payment on an invoice
   * POST /api/invoices/:id/payment
   */
  async recordPayment(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { paymentSignature } = z.object({
      paymentSignature: z.string().min(1),
    }).parse(req.body);

    const invoice = await invoiceService.recordPayment(id, paymentSignature);

    res.json({
      message: 'Payment recorded successfully',
      invoice,
    });
  }

  /**
   * Get invoice statistics for a user
   * GET /api/invoices/stats
   */
  async getInvoiceStats(req: Request, res: Response): Promise<void> {
    const creatorId = req.headers['x-user-id'] as string;

    if (!creatorId) {
      res.status(400).json({ message: 'User ID required' });
      return;
    }

    const stats = await invoiceService.getInvoiceStats(creatorId);

    res.json(stats);
  }
}

export const invoiceController = new InvoiceController();
