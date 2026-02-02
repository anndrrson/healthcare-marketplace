import { query } from '../config/database.js';
import {
  InvoiceFactoring,
  FactoringTerms,
  FactoringEligibilityResponse,
  FactoringConfig,
  FactoringTier,
  CreditTier,
  PaginatedResponse,
} from '../types/index.js';
import { NotFoundError } from '../utils/errors.js';
import { invoiceService } from './invoiceService.js';
import { logger } from '../utils/logger.js';

// Lending vault address - should be configured via environment
// Reserved for blockchain settlement integration
const _LENDING_VAULT_ADDRESS = process.env.LENDING_VAULT_ADDRESS || 'LENDING_VAULT_PLACEHOLDER';
export { _LENDING_VAULT_ADDRESS as LENDING_VAULT_ADDRESS };

export class FactoringService {
  /**
   * Get factoring configuration
   */
  async getConfig(): Promise<FactoringConfig> {
    const result = await query<FactoringConfig>(
      `SELECT * FROM factoring_config WHERE is_active = true LIMIT 1`
    );

    if (result.rows.length === 0) {
      throw new Error('Factoring configuration not found');
    }

    return result.rows[0];
  }

  /**
   * Get all factoring tiers
   */
  async getTiers(): Promise<FactoringTier[]> {
    const result = await query<FactoringTier>(
      `SELECT * FROM factoring_tiers ORDER BY min_score DESC`
    );
    return result.rows;
  }

  /**
   * Get tier for a specific Orni Score
   */
  async getTierForScore(orniScore: number): Promise<FactoringTier | null> {
    const result = await query<FactoringTier>(
      `SELECT * FROM factoring_tiers
       WHERE min_score <= $1
       ORDER BY min_score DESC
       LIMIT 1`,
      [orniScore]
    );
    return result.rows[0] || null;
  }

  /**
   * Check if an invoice is eligible for factoring and get terms
   */
  async checkEligibility(
    invoiceId: string,
    userId: string,
    orniScore: number
  ): Promise<FactoringEligibilityResponse> {
    const config = await this.getConfig();

    // Get invoice
    const invoice = await invoiceService.getInvoiceById(invoiceId);

    // Validation checks
    if (invoice.creator_id !== userId) {
      return { eligible: false, reason: 'Invoice does not belong to user' };
    }

    if (!['sent', 'viewed'].includes(invoice.status)) {
      return { eligible: false, reason: 'Invoice must be in sent or viewed status to factor' };
    }

    if (invoice.is_factored) {
      return { eligible: false, reason: 'Invoice is already factored' };
    }

    // Check if invoice is already factored (double-check)
    const existingFactoring = await query(
      `SELECT id FROM invoice_factoring WHERE invoice_id = $1`,
      [invoiceId]
    );
    if (existingFactoring.rows.length > 0) {
      return { eligible: false, reason: 'Invoice already has a factoring record' };
    }

    // Check due date is within allowed range
    const dueDate = new Date(invoice.due_date);
    const now = new Date();
    const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntilDue < 0) {
      return { eligible: false, reason: 'Invoice is past due' };
    }

    if (daysUntilDue > config.max_days_to_due) {
      return { eligible: false, reason: `Invoice due date must be within ${config.max_days_to_due} days` };
    }

    // Sybil prevention: client wallet cannot match creator wallet
    if (invoice.client_wallet && invoice.client_wallet === invoice.creator_wallet) {
      return { eligible: false, reason: 'Cannot factor invoices to yourself' };
    }

    // Get terms using database function
    const termsResult = await query<FactoringTerms>(
      `SELECT * FROM get_factoring_terms($1, $2, $3)`,
      [userId, orniScore, invoice.amount]
    );

    const terms = termsResult.rows[0];

    if (!terms.eligible) {
      return { eligible: false, reason: terms.ineligibility_reason || 'Not eligible' };
    }

    return {
      eligible: true,
      terms: {
        invoiceAmount: invoice.amount,
        advanceRate: Number(terms.advance_rate),
        advanceAmount: Number(terms.advance_amount),
        feePercentage: Number(terms.fee_percentage),
        feeAmount: Number(terms.fee_amount),
        creditTier: terms.tier as CreditTier,
        orniScore,
      },
    };
  }

  /**
   * Request factoring for an invoice
   */
  async requestFactoring(
    invoiceId: string,
    userId: string,
    orniScore: number
  ): Promise<InvoiceFactoring> {
    // Check eligibility first
    const eligibility = await this.checkEligibility(invoiceId, userId, orniScore);

    if (!eligibility.eligible || !eligibility.terms) {
      throw new Error(eligibility.reason || 'Not eligible for factoring');
    }

    const invoice = await invoiceService.getInvoiceById(invoiceId);
    const terms = eligibility.terms;

    // Create factoring record
    const result = await query<InvoiceFactoring>(
      `INSERT INTO invoice_factoring (
        invoice_id, user_id,
        orni_score_snapshot, credit_tier,
        invoice_amount, advance_rate, advance_amount,
        fee_percentage, fee_amount,
        due_date, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending')
      RETURNING *`,
      [
        invoiceId,
        userId,
        orniScore,
        terms.creditTier,
        terms.invoiceAmount,
        terms.advanceRate,
        terms.advanceAmount,
        terms.feePercentage,
        terms.feeAmount,
        invoice.due_date,
      ]
    );

    logger.info({
      factoringId: result.rows[0].id,
      invoiceId,
      userId,
      advanceAmount: terms.advanceAmount,
    }, 'Factoring requested');

    return result.rows[0];
  }

  /**
   * Confirm disbursement of advance
   */
  async confirmDisbursement(
    factoringId: string,
    loanStatePda: string,
    disbursementSignature: string
  ): Promise<InvoiceFactoring> {
    // Update factoring record
    const result = await query<InvoiceFactoring>(
      `UPDATE invoice_factoring
       SET status = 'disbursed',
           loan_state_pda = $2,
           disbursement_signature = $3,
           disbursed_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'pending'
       RETURNING *`,
      [factoringId, loanStatePda, disbursementSignature]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Factoring record or not in pending status');
    }

    // Mark invoice as factored
    await invoiceService.markFactored(result.rows[0].invoice_id);

    logger.info({
      factoringId,
      loanStatePda,
      disbursementSignature,
    }, 'Factoring disbursement confirmed');

    return result.rows[0];
  }

  /**
   * Get factoring record by ID
   */
  async getFactoringById(id: string): Promise<InvoiceFactoring> {
    const result = await query<InvoiceFactoring>(
      `SELECT * FROM invoice_factoring WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Factoring record');
    }

    return result.rows[0];
  }

  /**
   * Get factoring record by invoice ID
   */
  async getFactoringByInvoiceId(invoiceId: string): Promise<InvoiceFactoring | null> {
    const result = await query<InvoiceFactoring>(
      `SELECT * FROM invoice_factoring WHERE invoice_id = $1`,
      [invoiceId]
    );
    return result.rows[0] || null;
  }

  /**
   * Get factoring records for a user
   */
  async getUserFactorings(options: {
    userId: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<InvoiceFactoring & { invoice: unknown }>> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const offset = (page - 1) * limit;

    let queryText = `
      SELECT
        f.*,
        row_to_json(i.*) as invoice,
        COUNT(*) OVER() as total_count
      FROM invoice_factoring f
      JOIN invoices i ON i.id = f.invoice_id
      WHERE f.user_id = $1
    `;
    const params: unknown[] = [options.userId];
    let paramIndex = 2;

    if (options.status) {
      queryText += ` AND f.status = $${paramIndex}`;
      params.push(options.status);
      paramIndex++;
    }

    queryText += ` ORDER BY f.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await query<InvoiceFactoring & { invoice: unknown; total_count: string }>(
      queryText,
      params
    );

    const total = parseInt(result.rows[0]?.total_count || '0', 10);

    return {
      results: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    };
  }

  /**
   * Record partial or full repayment
   */
  async recordRepayment(
    factoringId: string,
    amount: number,
    signature?: string
  ): Promise<InvoiceFactoring> {
    const factoring = await this.getFactoringById(factoringId);

    if (factoring.status !== 'disbursed') {
      throw new Error('Factoring is not in disbursed status');
    }

    const newAmountRepaid = (factoring.amount_repaid || 0) + amount;
    const totalDue = factoring.advance_amount + factoring.fee_amount +
      (factoring.collection_fee_amount || 0);
    const newRemainingBalance = totalDue - newAmountRepaid;

    const isFullyRepaid = newRemainingBalance <= 0;

    const result = await query<InvoiceFactoring>(
      `UPDATE invoice_factoring
       SET amount_repaid = $2,
           remaining_balance = $3,
           status = CASE WHEN $4 THEN 'settled' ELSE status END,
           settled_at = CASE WHEN $4 THEN CURRENT_TIMESTAMP ELSE settled_at END,
           settlement_signature = COALESCE($5, settlement_signature)
       WHERE id = $1
       RETURNING *`,
      [factoringId, newAmountRepaid, Math.max(0, newRemainingBalance), isFullyRepaid, signature]
    );

    if (isFullyRepaid) {
      logger.info({ factoringId, totalRepaid: newAmountRepaid }, 'Factoring fully settled');
    }

    return result.rows[0];
  }

  /**
   * Get overdue factorings for default processing
   */
  async getOverdueFactorings(): Promise<Array<InvoiceFactoring & { invoice: unknown }>> {
    const result = await query<InvoiceFactoring & { invoice: unknown }>(
      `SELECT
        f.*,
        row_to_json(i.*) as invoice
       FROM invoice_factoring f
       JOIN invoices i ON i.id = f.invoice_id
       WHERE f.status = 'disbursed'
         AND f.due_date < CURRENT_DATE
       ORDER BY f.due_date ASC`
    );
    return result.rows;
  }

  /**
   * Update overdue days and apply collection actions
   */
  async processOverdue(factoringId: string, daysOverdue: number): Promise<void> {
    const config = await this.getConfig();
    const factoring = await this.getFactoringById(factoringId);

    // Update days overdue
    await query(
      `UPDATE invoice_factoring SET days_overdue = $2 WHERE id = $1`,
      [factoringId, daysOverdue]
    );

    // Apply collection fee if in collection period and not already applied
    if (daysOverdue >= config.collection_period_days && !factoring.collection_fee_applied) {
      const collectionFee = Math.floor(
        factoring.advance_amount * (config.collection_fee_percentage / 100)
      );

      await query(
        `UPDATE invoice_factoring
         SET collection_fee_applied = true,
             collection_fee_amount = $2,
             remaining_balance = remaining_balance + $2
         WHERE id = $1`,
        [factoringId, collectionFee]
      );

      logger.info({ factoringId, collectionFee }, 'Collection fee applied');
    }
  }

  /**
   * Mark factoring as defaulted
   */
  async markDefaulted(factoringId: string): Promise<InvoiceFactoring> {
    const result = await query<InvoiceFactoring>(
      `UPDATE invoice_factoring
       SET status = 'defaulted',
           defaulted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'disbursed'
       RETURNING *`,
      [factoringId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Factoring record or not in disbursed status');
    }

    logger.warn({ factoringId }, 'Factoring marked as defaulted');

    return result.rows[0];
  }

  /**
   * Increment reminder count
   */
  async recordReminder(factoringId: string): Promise<void> {
    await query(
      `UPDATE invoice_factoring
       SET reminder_count = reminder_count + 1,
           last_reminder_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [factoringId]
    );
  }

  /**
   * Get factoring statistics for a user
   */
  async getFactoringStats(userId: string): Promise<{
    total: number;
    pending: number;
    disbursed: number;
    settled: number;
    defaulted: number;
    totalAdvanced: number;
    totalRepaid: number;
    totalFees: number;
  }> {
    const result = await query<{
      status: string;
      count: string;
      advance_sum: string;
      repaid_sum: string;
      fee_sum: string;
    }>(
      `SELECT
        status,
        COUNT(*) as count,
        COALESCE(SUM(advance_amount), 0) as advance_sum,
        COALESCE(SUM(amount_repaid), 0) as repaid_sum,
        COALESCE(SUM(fee_amount), 0) as fee_sum
       FROM invoice_factoring
       WHERE user_id = $1
       GROUP BY status`,
      [userId]
    );

    const stats = {
      total: 0,
      pending: 0,
      disbursed: 0,
      settled: 0,
      defaulted: 0,
      totalAdvanced: 0,
      totalRepaid: 0,
      totalFees: 0,
    };

    for (const row of result.rows) {
      const count = parseInt(row.count, 10);
      stats.total += count;
      stats.totalAdvanced += parseInt(row.advance_sum, 10);
      stats.totalRepaid += parseInt(row.repaid_sum, 10);
      stats.totalFees += parseInt(row.fee_sum, 10);

      switch (row.status) {
        case 'pending':
          stats.pending = count;
          break;
        case 'disbursed':
          stats.disbursed = count;
          break;
        case 'settled':
          stats.settled = count;
          break;
        case 'defaulted':
          stats.defaulted = count;
          break;
      }
    }

    return stats;
  }

  /**
   * Build borrow transaction for orni-lending
   * Returns transaction data to be signed by user
   */
  async buildBorrowTransaction(factoringId: string): Promise<{
    factoringId: string;
    advanceAmount: number;
    borrowerWallet: string;
    // In a real implementation, this would return actual transaction bytes
    transactionMessage: string;
  }> {
    const factoring = await this.getFactoringById(factoringId);

    if (factoring.status !== 'pending') {
      throw new Error('Factoring must be in pending status to build borrow transaction');
    }

    const invoice = await invoiceService.getInvoiceById(factoring.invoice_id);

    // In a real implementation, this would:
    // 1. Connect to Solana RPC
    // 2. Build the orni-lending borrow instruction
    // 3. Create and serialize the transaction
    // 4. Return base64 encoded transaction for signing

    return {
      factoringId,
      advanceAmount: factoring.advance_amount,
      borrowerWallet: invoice.creator_wallet,
      transactionMessage: `Borrow ${factoring.advance_amount} for invoice ${invoice.invoice_number}`,
    };
  }
}

export const factoringService = new FactoringService();
