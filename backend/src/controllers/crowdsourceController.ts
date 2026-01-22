/**
 * Crowdsource Controller
 * Public API endpoints for user-reported availability data
 */

import { Request, Response } from 'express';
import { crowdsourceService, AvailabilityReport } from '../services/crowdsourceService.js';
import { logger } from '../utils/logger.js';

export const crowdsourceController = {
  /**
   * POST /api/crowdsource/report
   * Submit an availability report
   */
  async submitReport(req: Request, res: Response): Promise<void> {
    try {
      const { doctorId, reportType, appointmentDate, appointmentTime, waitDays, reporterId } = req.body;

      if (!doctorId || !reportType) {
        res.status(400).json({
          error: { message: 'doctorId and reportType are required', code: 'VALIDATION_ERROR' },
        });
        return;
      }

      const validTypes = ['got_appointment', 'no_availability', 'wrong_info', 'closed'];
      if (!validTypes.includes(reportType)) {
        res.status(400).json({
          error: {
            message: `reportType must be one of: ${validTypes.join(', ')}`,
            code: 'VALIDATION_ERROR',
          },
        });
        return;
      }

      const report: AvailabilityReport = {
        doctorId,
        reportType,
        appointmentDate,
        appointmentTime,
        waitDays: waitDays ? parseInt(waitDays) : undefined,
        reporterId,
      };

      const ipAddress = req.ip || req.headers['x-forwarded-for']?.toString();
      const userAgent = req.headers['user-agent'];

      const result = await crowdsourceService.submitReport(report, ipAddress, userAgent);

      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(429).json({ error: { message: result.message, code: 'RATE_LIMITED' } });
      }
    } catch (error) {
      logger.error({ error }, 'Error submitting availability report');
      res.status(500).json({
        error: { message: 'Failed to submit report', code: 'INTERNAL_ERROR' },
      });
    }
  },

  /**
   * GET /api/crowdsource/doctor/:doctorId/freshness
   * Get data freshness info for a doctor
   */
  async getDoctorFreshness(req: Request, res: Response): Promise<void> {
    try {
      const { doctorId } = req.params;

      const freshness = await crowdsourceService.getDoctorFreshness(doctorId);

      if (!freshness) {
        res.status(404).json({
          error: { message: 'Doctor not found', code: 'NOT_FOUND' },
        });
        return;
      }

      res.json(freshness);
    } catch (error) {
      logger.error({ error }, 'Error getting doctor freshness');
      res.status(500).json({
        error: { message: 'Failed to get freshness data', code: 'INTERNAL_ERROR' },
      });
    }
  },

  /**
   * GET /api/crowdsource/doctor/:doctorId/reports
   * Get recent reports for a doctor
   */
  async getDoctorReports(req: Request, res: Response): Promise<void> {
    try {
      const { doctorId } = req.params;
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

      const reports = await crowdsourceService.getRecentReports(doctorId, limit);
      const stats = await crowdsourceService.getDoctorReportStats(doctorId);

      res.json({
        reports,
        stats,
      });
    } catch (error) {
      logger.error({ error }, 'Error getting doctor reports');
      res.status(500).json({
        error: { message: 'Failed to get reports', code: 'INTERNAL_ERROR' },
      });
    }
  },

  /**
   * GET /api/crowdsource/leaderboard
   * Get top reporters leaderboard
   */
  async getLeaderboard(req: Request, res: Response): Promise<void> {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);

      const leaderboard = await crowdsourceService.getReporterLeaderboard(limit);

      res.json({
        leaderboard,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      logger.error({ error }, 'Error getting leaderboard');
      res.status(500).json({
        error: { message: 'Failed to get leaderboard', code: 'INTERNAL_ERROR' },
      });
    }
  },
};
