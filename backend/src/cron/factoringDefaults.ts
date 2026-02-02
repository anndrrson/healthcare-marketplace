import { factoringService } from '../services/factoringService.js';
import { triggerLiquidation } from '../lib/factoringSettlement.js';
import { auditLog, AuditEvent } from '../lib/audit.js';
import { logger } from '../utils/logger.js';

/**
 * Calculate days between two dates
 */
function daysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.floor((date2.getTime() - date1.getTime()) / oneDay);
}

/**
 * Send overdue reminder notification
 */
async function sendOverdueReminder(
  factoringId: string,
  userId: string,
  invoiceId: string,
  daysOverdue: number
): Promise<void> {
  // In a real implementation, this would:
  // 1. Send email notification to user
  // 2. Send push notification if mobile
  // 3. Update reminder count

  await factoringService.recordReminder(factoringId);

  logger.info({
    factoringId,
    userId,
    invoiceId,
    daysOverdue,
  }, 'Sent overdue reminder');

  await auditLog(AuditEvent.FACTORING_GRACE_REMINDER, {
    userId,
    entityType: 'factoring',
    entityId: factoringId,
    metadata: { invoiceId, daysOverdue },
  });
}

/**
 * Apply collection actions for severely overdue factoring
 */
async function applyCollectionActions(
  factoringId: string,
  userId: string,
  daysOverdue: number
): Promise<void> {
  logger.info({
    factoringId,
    userId,
    daysOverdue,
  }, 'Applying collection actions');

  // Update overdue status and apply collection fee
  await factoringService.processOverdue(factoringId, daysOverdue);

  await auditLog(AuditEvent.FACTORING_COLLECTION, {
    userId,
    entityType: 'factoring',
    entityId: factoringId,
    metadata: { daysOverdue },
  });
}

/**
 * Process defaults for factored invoices
 * This should be run daily via cron
 */
export async function checkFactoringDefaults(): Promise<{
  processed: number;
  reminders: number;
  collections: number;
  defaults: number;
  errors: number;
}> {
  const stats = {
    processed: 0,
    reminders: 0,
    collections: 0,
    defaults: 0,
    errors: 0,
  };

  const config = await factoringService.getConfig();
  const now = new Date();

  // Get all overdue factored invoices
  const overdueFactorings = await factoringService.getOverdueFactorings();

  logger.info({
    count: overdueFactorings.length,
  }, 'Processing overdue factorings');

  for (const factoring of overdueFactorings) {
    stats.processed++;

    try {
      const dueDate = new Date(factoring.due_date);
      const daysOverdue = daysBetween(dueDate, now);

      if (daysOverdue >= config.default_period_days) {
        // DEFAULT: Trigger liquidation (90+ days)
        logger.warn({
          factoringId: factoring.id,
          userId: factoring.user_id,
          daysOverdue,
        }, 'Triggering liquidation for defaulted factoring');

        await triggerLiquidation(factoring.id);
        stats.defaults++;

        await auditLog(AuditEvent.FACTORING_DEFAULTED, {
          userId: factoring.user_id,
          entityType: 'factoring',
          entityId: factoring.id,
          metadata: {
            invoiceId: factoring.invoice_id,
            daysOverdue,
            advanceAmount: factoring.advance_amount,
          },
        });

      } else if (daysOverdue >= config.collection_period_days) {
        // COLLECTION: Apply collection fee and penalties (60-89 days)
        if (!factoring.collection_fee_applied) {
          await applyCollectionActions(factoring.id, factoring.user_id, daysOverdue);
          stats.collections++;
        }

      } else if (daysOverdue >= config.grace_period_days) {
        // GRACE: Send reminder (30-59 days)
        // Only send reminder once per week
        const lastReminder = factoring.last_reminder_at
          ? new Date(factoring.last_reminder_at)
          : null;
        const shouldSendReminder = !lastReminder ||
          daysBetween(lastReminder, now) >= 7;

        if (shouldSendReminder) {
          await sendOverdueReminder(
            factoring.id,
            factoring.user_id,
            factoring.invoice_id,
            daysOverdue
          );
          stats.reminders++;
        }

      } else {
        // Early overdue (1-29 days) - just update days_overdue
        await factoringService.processOverdue(factoring.id, daysOverdue);
      }

    } catch (error) {
      stats.errors++;
      logger.error({
        factoringId: factoring.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      }, 'Error processing overdue factoring');
    }
  }

  logger.info(stats, 'Factoring defaults check completed');

  return stats;
}

/**
 * Update all overdue day counts
 * This is a lighter-weight job that can run more frequently
 */
export async function updateOverdueCounts(): Promise<number> {
  const overdueFactorings = await factoringService.getOverdueFactorings();
  const now = new Date();
  let updated = 0;

  for (const factoring of overdueFactorings) {
    const dueDate = new Date(factoring.due_date);
    const daysOverdue = daysBetween(dueDate, now);

    if (daysOverdue !== factoring.days_overdue) {
      await factoringService.processOverdue(factoring.id, daysOverdue);
      updated++;
    }
  }

  logger.info({ updated }, 'Updated overdue counts');
  return updated;
}

/**
 * Get summary of current default risk
 */
export async function getDefaultRiskSummary(): Promise<{
  totalOverdue: number;
  inGracePeriod: number;
  inCollection: number;
  nearDefault: number;
  totalAtRisk: number;
}> {
  const config = await factoringService.getConfig();
  const overdueFactorings = await factoringService.getOverdueFactorings();
  const now = new Date();

  const summary = {
    totalOverdue: overdueFactorings.length,
    inGracePeriod: 0,
    inCollection: 0,
    nearDefault: 0,
    totalAtRisk: 0,
  };

  for (const factoring of overdueFactorings) {
    const dueDate = new Date(factoring.due_date);
    const daysOverdue = daysBetween(dueDate, now);

    summary.totalAtRisk += factoring.remaining_balance ||
      (factoring.advance_amount + factoring.fee_amount);

    if (daysOverdue >= config.default_period_days - 7) {
      summary.nearDefault++;
    } else if (daysOverdue >= config.collection_period_days) {
      summary.inCollection++;
    } else if (daysOverdue >= config.grace_period_days) {
      summary.inGracePeriod++;
    }
  }

  return summary;
}

export default {
  checkFactoringDefaults,
  updateOverdueCounts,
  getDefaultRiskSummary,
};
