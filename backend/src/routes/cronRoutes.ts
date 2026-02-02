import { Router } from 'express';
import { checkFactoringDefaults, updateOverdueCounts, getDefaultRiskSummary } from '../cron/factoringDefaults.js';
import { requireAdmin } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * Trigger factoring defaults check
 * POST /api/cron/factoring-defaults
 * Requires admin authentication
 */
router.post('/factoring-defaults', requireAdmin, async (_req, res) => {
  try {
    logger.info('Cron job triggered: factoring-defaults');
    const result = await checkFactoringDefaults();
    res.json({
      message: 'Factoring defaults check completed',
      result,
    });
  } catch (error) {
    logger.error({ error }, 'Factoring defaults cron job failed');
    res.status(500).json({
      message: 'Cron job failed',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Update overdue counts (lightweight daily job)
 * POST /api/cron/update-overdue
 * Requires admin authentication
 */
router.post('/update-overdue', requireAdmin, async (_req, res) => {
  try {
    logger.info('Cron job triggered: update-overdue');
    const updated = await updateOverdueCounts();
    res.json({
      message: 'Overdue counts updated',
      updated,
    });
  } catch (error) {
    logger.error({ error }, 'Update overdue cron job failed');
    res.status(500).json({
      message: 'Cron job failed',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get default risk summary (for monitoring)
 * GET /api/cron/default-risk
 * Requires admin authentication
 */
router.get('/default-risk', requireAdmin, async (_req, res) => {
  try {
    const summary = await getDefaultRiskSummary();
    res.json(summary);
  } catch (error) {
    logger.error({ error }, 'Failed to get default risk summary');
    res.status(500).json({
      message: 'Failed to get summary',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
