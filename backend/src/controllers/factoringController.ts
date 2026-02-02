import { Request, Response } from 'express';
import { factoringService } from '../services/factoringService.js';
import { FactoringStatus } from '../types/index.js';
import { z } from 'zod';

const CheckEligibilitySchema = z.object({
  invoiceId: z.string().uuid(),
  orniScore: z.coerce.number().int().min(0).max(1000),
});

const RequestFactoringSchema = z.object({
  invoiceId: z.string().uuid(),
  orniScore: z.coerce.number().int().min(0).max(1000),
});

const ConfirmDisbursementSchema = z.object({
  factoringId: z.string().uuid(),
  loanStatePda: z.string().length(44),
  disbursementSignature: z.string().min(1),
});

const RecordRepaymentSchema = z.object({
  amount: z.number().int().positive(),
  signature: z.string().optional(),
});

const GetFactoringsQuerySchema = z.object({
  status: FactoringStatus.optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export class FactoringController {
  /**
   * Check factoring eligibility for an invoice
   * GET /api/factoring/eligibility
   */
  async checkEligibility(req: Request, res: Response): Promise<void> {
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      res.status(400).json({ message: 'User ID required' });
      return;
    }

    const { invoiceId, orniScore } = CheckEligibilitySchema.parse(req.query);
    const eligibility = await factoringService.checkEligibility(invoiceId, userId, orniScore);

    res.json(eligibility);
  }

  /**
   * Request factoring for an invoice
   * POST /api/factoring/request
   */
  async requestFactoring(req: Request, res: Response): Promise<void> {
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      res.status(400).json({ message: 'User ID required' });
      return;
    }

    const { invoiceId, orniScore } = RequestFactoringSchema.parse(req.body);
    const factoring = await factoringService.requestFactoring(invoiceId, userId, orniScore);

    res.status(201).json({
      message: 'Factoring request created',
      factoring,
    });
  }

  /**
   * Build borrow transaction for signing
   * POST /api/factoring/:id/build-transaction
   */
  async buildBorrowTransaction(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const transaction = await factoringService.buildBorrowTransaction(id);

    res.json({
      message: 'Transaction built successfully',
      transaction,
    });
  }

  /**
   * Confirm disbursement of advance
   * POST /api/factoring/confirm-disbursement
   */
  async confirmDisbursement(req: Request, res: Response): Promise<void> {
    const { factoringId, loanStatePda, disbursementSignature } =
      ConfirmDisbursementSchema.parse(req.body);

    const factoring = await factoringService.confirmDisbursement(
      factoringId,
      loanStatePda,
      disbursementSignature
    );

    res.json({
      message: 'Disbursement confirmed',
      factoring,
    });
  }

  /**
   * Get factoring record by ID
   * GET /api/factoring/:id
   */
  async getFactoringById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const factoring = await factoringService.getFactoringById(id);

    res.json(factoring);
  }

  /**
   * Get factoring record by invoice ID
   * GET /api/factoring/invoice/:invoiceId
   */
  async getFactoringByInvoiceId(req: Request, res: Response): Promise<void> {
    const { invoiceId } = req.params;
    const factoring = await factoringService.getFactoringByInvoiceId(invoiceId);

    if (!factoring) {
      res.status(404).json({ message: 'No factoring record for this invoice' });
      return;
    }

    res.json(factoring);
  }

  /**
   * Get user's factoring records
   * GET /api/factoring
   */
  async getUserFactorings(req: Request, res: Response): Promise<void> {
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      res.status(400).json({ message: 'User ID required' });
      return;
    }

    const query = GetFactoringsQuerySchema.parse(req.query);

    const factorings = await factoringService.getUserFactorings({
      userId,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    res.json(factorings);
  }

  /**
   * Record repayment
   * POST /api/factoring/:id/repayment
   */
  async recordRepayment(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { amount, signature } = RecordRepaymentSchema.parse(req.body);

    const factoring = await factoringService.recordRepayment(id, amount, signature);

    res.json({
      message: 'Repayment recorded',
      factoring,
    });
  }

  /**
   * Get factoring statistics for a user
   * GET /api/factoring/stats
   */
  async getFactoringStats(req: Request, res: Response): Promise<void> {
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      res.status(400).json({ message: 'User ID required' });
      return;
    }

    const stats = await factoringService.getFactoringStats(userId);

    res.json(stats);
  }

  /**
   * Get factoring configuration
   * GET /api/factoring/config
   */
  async getConfig(_req: Request, res: Response): Promise<void> {
    const config = await factoringService.getConfig();
    res.json(config);
  }

  /**
   * Get factoring tiers
   * GET /api/factoring/tiers
   */
  async getTiers(_req: Request, res: Response): Promise<void> {
    const tiers = await factoringService.getTiers();
    res.json(tiers);
  }
}

export const factoringController = new FactoringController();
