import { Request, Response } from 'express';
import { analyticsService } from '../services/analyticsService.js';
import { z } from 'zod';

const TrendsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

export class AnalyticsController {
  /**
   * Get dashboard metrics (admin only)
   * GET /api/analytics/dashboard
   */
  async getDashboardMetrics(_req: Request, res: Response): Promise<void> {
    const metrics = await analyticsService.getDashboardMetrics();
    res.json(metrics);
  }

  /**
   * Get search trends (admin only)
   * GET /api/analytics/trends
   */
  async getSearchTrends(req: Request, res: Response): Promise<void> {
    const query = TrendsQuerySchema.parse(req.query);
    const trends = await analyticsService.getSearchTrends(query.days);

    res.json({
      days: query.days,
      trends,
    });
  }

  /**
   * Get popular specialties (admin only)
   * GET /api/analytics/specialties
   */
  async getPopularSpecialties(req: Request, res: Response): Promise<void> {
    const limit = req.query.limit
      ? parseInt(req.query.limit as string, 10)
      : 10;

    const specialties = await analyticsService.getPopularSpecialties(limit);
    res.json(specialties);
  }

  /**
   * Get popular locations (admin only)
   * GET /api/analytics/locations
   */
  async getPopularLocations(req: Request, res: Response): Promise<void> {
    const limit = req.query.limit
      ? parseInt(req.query.limit as string, 10)
      : 10;

    const locations = await analyticsService.getPopularLocations(limit);
    res.json(locations);
  }
}

export const analyticsController = new AnalyticsController();
