import { logger } from '../utils/logger.js';

/**
 * Audit event types
 */
export enum AuditEvent {
  // Invoice events
  INVOICE_CREATED = 'invoice_created',
  INVOICE_SENT = 'invoice_sent',
  INVOICE_VIEWED = 'invoice_viewed',
  INVOICE_PAID = 'invoice_paid',
  INVOICE_CANCELLED = 'invoice_cancelled',

  // Factoring events
  FACTORING_REQUESTED = 'factoring_requested',
  FACTORING_DISBURSED = 'factoring_disbursed',
  FACTORING_SETTLED = 'factoring_settled',
  FACTORING_DEFAULTED = 'factoring_defaulted',
  FACTORING_COLLECTION = 'factoring_collection',
  FACTORING_GRACE_REMINDER = 'factoring_grace_reminder',
  FACTORING_PARTIAL_PAYMENT = 'factoring_partial_payment',
  FACTORING_LIQUIDATION = 'factoring_liquidation',

  // Orni Score events
  ORNI_SCORE_UPDATED = 'orni_score_updated',
  ORNI_SCORE_PENALTY = 'orni_score_penalty',

  // Security events
  SECURITY_SYBIL_ATTEMPT = 'security_sybil_attempt',
  SECURITY_DOUBLE_FACTOR_ATTEMPT = 'security_double_factor_attempt',
  SECURITY_UNAUTHORIZED_ACCESS = 'security_unauthorized_access',
}

export interface AuditLogEntry {
  id: string;
  event: AuditEvent;
  user_id?: string;
  entity_type?: string;
  entity_id?: string;
  metadata: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

/**
 * Log an audit event
 */
export async function auditLog(
  event: AuditEvent,
  data: {
    userId?: string;
    entityType?: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  } = {}
): Promise<void> {
  const metadata = data.metadata || {};

  try {
    // For now, log to console/logger
    // In production, this should write to an audit_logs table
    logger.info({
      audit: true,
      event,
      userId: data.userId,
      entityType: data.entityType,
      entityId: data.entityId,
      metadata,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
    }, `Audit: ${event}`);

    // Optionally persist to database
    // await persistAuditLog(event, data);

  } catch (error) {
    // Audit logging should never fail silently, but also shouldn't break the app
    logger.error({
      error: error instanceof Error ? error.message : 'Unknown error',
      event,
      data,
    }, 'Failed to write audit log');
  }
}

/**
 * Persist audit log to database (optional - can be enabled in production)
 * Currently a placeholder - requires audit_logs table to be created
 */
async function persistAuditLog(
  _event: AuditEvent,
  _data: {
    userId?: string;
    entityType?: string;
    entityId?: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<void> {
  // This requires an audit_logs table to be created
  // Uncomment and import query when ready:
  // import { query } from '../config/database.js';
  // await query(
  //   `INSERT INTO audit_logs (
  //     event, user_id, entity_type, entity_id, metadata, ip_address, user_agent
  //   ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
  //   [
  //     _event,
  //     _data.userId || null,
  //     _data.entityType || null,
  //     _data.entityId || null,
  //     JSON.stringify(_data.metadata || {}),
  //     _data.ipAddress || null,
  //     _data.userAgent || null,
  //   ]
  // );
}

// Export for future use
export { persistAuditLog };

/**
 * Query audit logs (admin function)
 * Currently a placeholder - requires audit_logs table to be created
 */
export async function getAuditLogs(_options: {
  userId?: string;
  event?: AuditEvent;
  entityType?: string;
  entityId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<AuditLogEntry[]> {
  // Placeholder - would query audit_logs table
  return [];
}

/**
 * Log factoring-specific audit events with standard metadata
 */
export async function auditFactoringEvent(
  event: AuditEvent,
  factoringId: string,
  userId: string,
  invoiceId: string,
  additionalData: Record<string, unknown> = {}
): Promise<void> {
  await auditLog(event, {
    userId,
    entityType: 'factoring',
    entityId: factoringId,
    metadata: {
      invoiceId,
      ...additionalData,
    },
  });
}

/**
 * Log invoice-specific audit events with standard metadata
 */
export async function auditInvoiceEvent(
  event: AuditEvent,
  invoiceId: string,
  creatorId: string,
  additionalData: Record<string, unknown> = {}
): Promise<void> {
  await auditLog(event, {
    userId: creatorId,
    entityType: 'invoice',
    entityId: invoiceId,
    metadata: additionalData,
  });
}

/**
 * Log security events with IP and user agent
 */
export async function auditSecurityEvent(
  event: AuditEvent,
  userId: string | undefined,
  ipAddress: string,
  userAgent: string,
  details: Record<string, unknown> = {}
): Promise<void> {
  await auditLog(event, {
    userId,
    entityType: 'security',
    metadata: details,
    ipAddress,
    userAgent,
  });
}

export default {
  auditLog,
  auditFactoringEvent,
  auditInvoiceEvent,
  auditSecurityEvent,
  getAuditLogs,
  AuditEvent,
};
