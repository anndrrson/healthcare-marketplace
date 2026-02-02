import { query } from '../config/database.js';
import {
  Invoice,
  CreateInvoice,
  UpdateInvoice,
  InvoiceStatus,
  PaginatedResponse,
} from '../types/index.js';
import { NotFoundError } from '../utils/errors.js';

export class InvoiceService {
  /**
   * Create a new invoice
   */
  async createInvoice(data: CreateInvoice): Promise<Invoice> {
    const result = await query<Invoice>(
      `INSERT INTO invoices (
        creator_id, creator_wallet, creator_email,
        client_name, client_email, client_wallet,
        invoice_number, title, description,
        amount, currency, due_date,
        line_items, notes, terms,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'draft')
      RETURNING *`,
      [
        data.creator_id,
        data.creator_wallet,
        data.creator_email || null,
        data.client_name,
        data.client_email,
        data.client_wallet || null,
        data.invoice_number,
        data.title || null,
        data.description || null,
        data.amount,
        data.currency || 'USDC',
        data.due_date,
        JSON.stringify(data.line_items || []),
        data.notes || null,
        data.terms || null,
      ]
    );

    return result.rows[0];
  }

  /**
   * Get an invoice by ID
   */
  async getInvoiceById(id: string): Promise<Invoice> {
    const result = await query<Invoice>(
      `SELECT * FROM invoices WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice');
    }

    return result.rows[0];
  }

  /**
   * Get invoices for a user with optional filtering and pagination
   */
  async getInvoices(options: {
    creatorId: string;
    status?: InvoiceStatus;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Invoice>> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const offset = (page - 1) * limit;

    let queryText = `
      SELECT *, COUNT(*) OVER() as total_count
      FROM invoices
      WHERE creator_id = $1
    `;
    const params: unknown[] = [options.creatorId];
    let paramIndex = 2;

    if (options.status) {
      queryText += ` AND status = $${paramIndex}`;
      params.push(options.status);
      paramIndex++;
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await query<Invoice & { total_count: string }>(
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
   * Update an invoice
   */
  async updateInvoice(id: string, data: UpdateInvoice): Promise<Invoice> {
    // First check if invoice exists and isn't factored
    const existing = await this.getInvoiceById(id);

    if (existing.is_factored && (data.amount || data.due_date || data.status === 'cancelled')) {
      throw new Error('Cannot modify amount, due date, or cancel a factored invoice');
    }

    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        if (key === 'line_items') {
          updates.push(`${key} = $${paramIndex}`);
          values.push(JSON.stringify(value));
        } else {
          updates.push(`${key} = $${paramIndex}`);
          values.push(value);
        }
        paramIndex++;
      }
    }

    if (updates.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(id);

    const result = await query<Invoice>(
      `UPDATE invoices
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice');
    }

    return result.rows[0];
  }

  /**
   * Send an invoice (change status to 'sent')
   */
  async sendInvoice(id: string): Promise<Invoice> {
    const result = await query<Invoice>(
      `UPDATE invoices
       SET status = 'sent', sent_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'draft'
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice or invoice is not in draft status');
    }

    return result.rows[0];
  }

  /**
   * Mark invoice as viewed
   */
  async markViewed(id: string): Promise<Invoice> {
    const result = await query<Invoice>(
      `UPDATE invoices
       SET status = CASE WHEN status = 'sent' THEN 'viewed' ELSE status END,
           viewed_at = COALESCE(viewed_at, CURRENT_TIMESTAMP)
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice');
    }

    return result.rows[0];
  }

  /**
   * Mark invoice as factored
   */
  async markFactored(id: string): Promise<Invoice> {
    const result = await query<Invoice>(
      `UPDATE invoices
       SET status = 'factored', is_factored = true
       WHERE id = $1 AND status IN ('sent', 'viewed')
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice or invoice is not in sent/viewed status');
    }

    return result.rows[0];
  }

  /**
   * Record payment on an invoice
   */
  async recordPayment(id: string, paymentSignature: string): Promise<Invoice> {
    const result = await query<Invoice>(
      `UPDATE invoices
       SET status = 'paid',
           paid_at = CURRENT_TIMESTAMP,
           payment_signature = $2
       WHERE id = $1 AND status IN ('sent', 'viewed', 'factored')
       RETURNING *`,
      [id, paymentSignature]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice or invoice is not payable');
    }

    return result.rows[0];
  }

  /**
   * Cancel an invoice
   */
  async cancelInvoice(id: string): Promise<Invoice> {
    const result = await query<Invoice>(
      `UPDATE invoices
       SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status IN ('draft', 'sent', 'viewed') AND is_factored = false
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice, invoice is already paid/cancelled, or invoice is factored');
    }

    return result.rows[0];
  }

  /**
   * Delete an invoice (only drafts that aren't factored)
   */
  async deleteInvoice(id: string): Promise<void> {
    const result = await query(
      `DELETE FROM invoices
       WHERE id = $1 AND status = 'draft' AND is_factored = false
       RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Invoice or invoice cannot be deleted (not a draft or is factored)');
    }
  }

  /**
   * Get payment destination for an invoice
   * Returns lending vault address if factored, creator wallet otherwise
   */
  async getPaymentDestination(id: string, lendingVaultAddress: string): Promise<{
    destination: string;
    isFactored: boolean;
    factoringId?: string;
  }> {
    const invoice = await this.getInvoiceById(id);

    if (invoice.is_factored) {
      // Get factoring record to return its ID
      const factoring = await query<{ id: string }>(
        `SELECT id FROM invoice_factoring WHERE invoice_id = $1`,
        [id]
      );

      return {
        destination: lendingVaultAddress,
        isFactored: true,
        factoringId: factoring.rows[0]?.id,
      };
    }

    return {
      destination: invoice.creator_wallet,
      isFactored: false,
    };
  }

  /**
   * Get invoice statistics for a user
   */
  async getInvoiceStats(creatorId: string): Promise<{
    total: number;
    draft: number;
    sent: number;
    viewed: number;
    paid: number;
    factored: number;
    cancelled: number;
    totalAmount: number;
    paidAmount: number;
    outstandingAmount: number;
  }> {
    const result = await query<{
      status: string;
      count: string;
      amount: string;
    }>(
      `SELECT status, COUNT(*) as count, COALESCE(SUM(amount), 0) as amount
       FROM invoices
       WHERE creator_id = $1
       GROUP BY status`,
      [creatorId]
    );

    const stats = {
      total: 0,
      draft: 0,
      sent: 0,
      viewed: 0,
      paid: 0,
      factored: 0,
      cancelled: 0,
      totalAmount: 0,
      paidAmount: 0,
      outstandingAmount: 0,
    };

    for (const row of result.rows) {
      const count = parseInt(row.count, 10);
      const amount = parseInt(row.amount, 10);
      stats.total += count;
      stats.totalAmount += amount;

      switch (row.status) {
        case 'draft':
          stats.draft = count;
          break;
        case 'sent':
          stats.sent = count;
          stats.outstandingAmount += amount;
          break;
        case 'viewed':
          stats.viewed = count;
          stats.outstandingAmount += amount;
          break;
        case 'paid':
          stats.paid = count;
          stats.paidAmount += amount;
          break;
        case 'factored':
          stats.factored = count;
          stats.outstandingAmount += amount;
          break;
        case 'cancelled':
          stats.cancelled = count;
          break;
      }
    }

    return stats;
  }
}

export const invoiceService = new InvoiceService();
