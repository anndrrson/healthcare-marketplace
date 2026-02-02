/**
 * Crowdsource Service
 * Handles user-reported availability data - the Waze model for healthcare
 *
 * Users report: "I called, got appointment for Thursday" or "Fully booked 3 weeks"
 * System aggregates reports to build real-time availability picture
 */

import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';
import crypto from 'crypto';
import { cacheService, CACHE_TTL } from './cacheService.js';

export interface AvailabilityReport {
  doctorId: string;
  reportType: 'got_appointment' | 'no_availability' | 'wrong_info' | 'closed';
  appointmentDate?: string; // YYYY-MM-DD if they got an appointment
  appointmentTime?: string; // HH:MM
  waitDays?: number; // days until appointment
  reporterId?: string; // anonymous session ID
}

export interface ReportResult {
  success: boolean;
  reportId?: string;
  pointsEarned?: number;
  message: string;
}

export interface DoctorFreshness {
  doctorId: string;
  dataFreshness: 'fresh' | 'recent' | 'stale' | 'unknown';
  confidence: number;
  reportCount: number;
  lastReport: Date | null;
}

class CrowdsourceService {
  /**
   * Submit an availability report from a user
   */
  async submitReport(
    report: AvailabilityReport,
    ipAddress?: string,
    userAgent?: string
  ): Promise<ReportResult> {
    try {
      // Hash IP for privacy but still allow spam detection
      const ipHash = ipAddress
        ? crypto.createHash('sha256').update(ipAddress + 'salt').digest('hex').substring(0, 16)
        : null;

      // Check for spam (same IP reporting same doctor within 1 hour)
      if (ipHash) {
        const recentReport = await query(
          `SELECT id FROM availability_reports
           WHERE doctor_id = $1 AND reporter_ip_hash = $2
           AND created_at > NOW() - INTERVAL '1 hour'`,
          [report.doctorId, ipHash]
        );
        if (recentReport.rows.length > 0) {
          return {
            success: false,
            message: 'You recently reported on this doctor. Please wait before reporting again.',
          };
        }
      }

      // Insert the report
      const result = await query(
        `INSERT INTO availability_reports
         (doctor_id, reporter_id, report_type, appointment_date, appointment_time,
          wait_days, reporter_ip_hash, user_agent)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          report.doctorId,
          report.reporterId || null,
          report.reportType,
          report.appointmentDate || null,
          report.appointmentTime || null,
          report.waitDays || null,
          ipHash,
          userAgent?.substring(0, 255) || null,
        ]
      );

      const reportId = result.rows[0].id;

      // Update doctor's freshness metrics
      await this.updateDoctorFreshness(report.doctorId);

      // If user got an appointment, create/update availability slot
      if (report.reportType === 'got_appointment' && report.appointmentDate) {
        await this.createSlotFromReport(report);
      }

      // If no availability, mark existing slots as potentially stale
      if (report.reportType === 'no_availability') {
        await this.markSlotsAsUncertain(report.doctorId);
      }

      // Calculate points earned (gamification)
      const pointsEarned = this.calculatePoints(report.reportType);

      logger.info({ reportId, doctorId: report.doctorId, reportType: report.reportType },
        'Availability report submitted');

      return {
        success: true,
        reportId,
        pointsEarned,
        message: `Thanks for reporting! You earned ${pointsEarned} points.`,
      };
    } catch (error) {
      logger.error({ error, report }, 'Failed to submit availability report');
      throw error;
    }
  }

  /**
   * Update doctor's freshness score based on reports
   */
  private async updateDoctorFreshness(doctorId: string): Promise<void> {
    await query(
      `UPDATE doctors SET
         last_availability_report = NOW(),
         report_count = COALESCE(report_count, 0) + 1,
         availability_confidence = LEAST(1.0, COALESCE(availability_confidence, 0.5) + 0.1)
       WHERE id = $1`,
      [doctorId]
    );
  }

  /**
   * Create availability slot from user report
   */
  private async createSlotFromReport(report: AvailabilityReport): Promise<void> {
    if (!report.appointmentDate) return;

    const time = report.appointmentTime || '09:00';

    await query(
      `INSERT INTO availability_slots
       (doctor_id, available_date, available_time, slot_type, is_booked, verification_method)
       VALUES ($1, $2, $3, 'new_patient', FALSE, 'manual')
       ON CONFLICT (doctor_id, available_date, available_time)
       DO UPDATE SET last_verified = NOW()`,
      [report.doctorId, report.appointmentDate, time]
    );
  }

  /**
   * Mark slots as uncertain when user reports no availability
   */
  private async markSlotsAsUncertain(doctorId: string): Promise<void> {
    // Reduce confidence in unverified slots for this doctor
    await query(
      `UPDATE availability_slots
       SET last_verified = last_verified - INTERVAL '7 days'
       WHERE doctor_id = $1
       AND available_date >= CURRENT_DATE
       AND verification_method = 'manual'`,
      [doctorId]
    );
  }

  /**
   * Calculate points for gamification
   */
  private calculatePoints(reportType: string): number {
    switch (reportType) {
      case 'got_appointment': return 50; // Most valuable - confirms availability
      case 'no_availability': return 30; // Helpful negative signal
      case 'wrong_info': return 40; // Helps clean data
      case 'closed': return 20; // Basic info
      default: return 10;
    }
  }

  /**
   * Get freshness info for a doctor
   */
  async getDoctorFreshness(doctorId: string): Promise<DoctorFreshness | null> {
    const result = await query(
      `SELECT
         id as "doctorId",
         CASE
           WHEN last_availability_report > NOW() - INTERVAL '1 day' THEN 'fresh'
           WHEN last_availability_report > NOW() - INTERVAL '7 days' THEN 'recent'
           WHEN last_availability_report > NOW() - INTERVAL '30 days' THEN 'stale'
           ELSE 'unknown'
         END as "dataFreshness",
         COALESCE(availability_confidence, 0.5) as confidence,
         COALESCE(report_count, 0) as "reportCount",
         last_availability_report as "lastReport"
       FROM doctors WHERE id = $1`,
      [doctorId]
    );

    return (result.rows[0] as DoctorFreshness) || null;
  }

  /**
   * Get recent reports for a doctor
   */
  async getRecentReports(doctorId: string, limit: number = 10): Promise<any[]> {
    const result = await query(
      `SELECT
         report_type,
         appointment_date,
         wait_days,
         created_at,
         confidence_score
       FROM availability_reports
       WHERE doctor_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [doctorId, limit]
    );

    return result.rows;
  }

  /**
   * Get aggregate stats for a doctor based on reports
   * Uses caching to reduce database load (10-min TTL)
   */
  async getDoctorReportStats(doctorId: string): Promise<{
    avgWaitDays: number | null;
    reportCount: number;
    lastReportDate: Date | null;
    availabilityTrend: 'improving' | 'declining' | 'stable' | 'unknown';
  }> {
    const cacheKey = cacheService.buildStatsKey(doctorId);

    return cacheService.getOrFetch(
      cacheKey,
      async () => {
        const result = await query(
          `SELECT
             AVG(wait_days) as avg_wait_days,
             COUNT(*) as report_count,
             MAX(created_at) as last_report_date,
             AVG(CASE WHEN created_at > NOW() - INTERVAL '7 days' THEN wait_days END) as recent_avg,
             AVG(CASE WHEN created_at BETWEEN NOW() - INTERVAL '14 days' AND NOW() - INTERVAL '7 days' THEN wait_days END) as older_avg
           FROM availability_reports
           WHERE doctor_id = $1 AND wait_days IS NOT NULL`,
          [doctorId]
        );

        const row = result.rows[0];
        let trend: 'improving' | 'declining' | 'stable' | 'unknown' = 'unknown';

        if (row.recent_avg !== null && row.older_avg !== null) {
          const diff = row.recent_avg - row.older_avg;
          if (diff < -2) trend = 'improving';
          else if (diff > 2) trend = 'declining';
          else trend = 'stable';
        }

        return {
          avgWaitDays: row.avg_wait_days ? parseFloat(row.avg_wait_days) : null,
          reportCount: parseInt(row.report_count),
          lastReportDate: row.last_report_date,
          availabilityTrend: trend,
        };
      },
      CACHE_TTL.CROWDSOURCE_STATS
    );
  }

  /**
   * Get aggregate stats for multiple doctors in a single batch query
   * Solves the N+1 query problem when matching doctors for urgent requests
   */
  async getBatchDoctorReportStats(doctorIds: string[]): Promise<Map<string, {
    avgWaitDays: number | null;
    reportCount: number;
    lastReportDate: Date | null;
    availabilityTrend: 'improving' | 'declining' | 'stable' | 'unknown';
  }>> {
    if (doctorIds.length === 0) {
      return new Map();
    }

    // Try to get from cache first for individual doctors
    const cacheKeys = doctorIds.map(id => cacheService.buildStatsKey(id));
    const cached = await cacheService.mget<{
      avgWaitDays: number | null;
      reportCount: number;
      lastReportDate: Date | null;
      availabilityTrend: 'improving' | 'declining' | 'stable' | 'unknown';
    }>(cacheKeys);

    // Find which doctor IDs we still need to fetch
    const cachedDoctorIds = new Set<string>();
    const result = new Map<string, {
      avgWaitDays: number | null;
      reportCount: number;
      lastReportDate: Date | null;
      availabilityTrend: 'improving' | 'declining' | 'stable' | 'unknown';
    }>();

    doctorIds.forEach((id, index) => {
      const cachedValue = cached.get(cacheKeys[index]);
      if (cachedValue) {
        result.set(id, cachedValue);
        cachedDoctorIds.add(id);
      }
    });

    const uncachedIds = doctorIds.filter(id => !cachedDoctorIds.has(id));

    if (uncachedIds.length === 0) {
      return result;
    }

    // Fetch uncached doctors in a single batch query
    const placeholders = uncachedIds.map((_, i) => `$${i + 1}`).join(', ');
    const dbResult = await query<{
      doctor_id: string;
      avg_wait_days: string | null;
      report_count: string;
      last_report_date: Date | null;
      recent_avg: string | null;
      older_avg: string | null;
    }>(
      `SELECT
         doctor_id,
         AVG(wait_days) as avg_wait_days,
         COUNT(*) as report_count,
         MAX(created_at) as last_report_date,
         AVG(CASE WHEN created_at > NOW() - INTERVAL '7 days' THEN wait_days END) as recent_avg,
         AVG(CASE WHEN created_at BETWEEN NOW() - INTERVAL '14 days' AND NOW() - INTERVAL '7 days' THEN wait_days END) as older_avg
       FROM availability_reports
       WHERE doctor_id IN (${placeholders}) AND wait_days IS NOT NULL
       GROUP BY doctor_id`,
      uncachedIds
    );

    // Process results and build cache entries
    const cacheEntries: Array<{ key: string; value: unknown; ttl: number }> = [];
    const fetchedDoctorIds = new Set<string>();

    for (const row of dbResult.rows) {
      let trend: 'improving' | 'declining' | 'stable' | 'unknown' = 'unknown';
      const recentAvg = row.recent_avg ? parseFloat(row.recent_avg) : null;
      const olderAvg = row.older_avg ? parseFloat(row.older_avg) : null;

      if (recentAvg !== null && olderAvg !== null) {
        const diff = recentAvg - olderAvg;
        if (diff < -2) trend = 'improving';
        else if (diff > 2) trend = 'declining';
        else trend = 'stable';
      }

      const stats = {
        avgWaitDays: row.avg_wait_days ? parseFloat(row.avg_wait_days) : null,
        reportCount: parseInt(row.report_count),
        lastReportDate: row.last_report_date,
        availabilityTrend: trend,
      };

      result.set(row.doctor_id, stats);
      fetchedDoctorIds.add(row.doctor_id);

      // Prepare cache entry
      cacheEntries.push({
        key: cacheService.buildStatsKey(row.doctor_id),
        value: stats,
        ttl: CACHE_TTL.CROWDSOURCE_STATS,
      });
    }

    // For doctors with no reports, set default stats
    for (const id of uncachedIds) {
      if (!fetchedDoctorIds.has(id)) {
        const defaultStats = {
          avgWaitDays: null,
          reportCount: 0,
          lastReportDate: null,
          availabilityTrend: 'unknown' as const,
        };
        result.set(id, defaultStats);

        cacheEntries.push({
          key: cacheService.buildStatsKey(id),
          value: defaultStats,
          ttl: CACHE_TTL.CROWDSOURCE_STATS,
        });
      }
    }

    // Cache the results in background
    if (cacheEntries.length > 0) {
      cacheService.mset(cacheEntries).catch((err) => {
        logger.warn({ err }, 'Failed to cache batch stats');
      });
    }

    return result;
  }

  /**
   * Get leaderboard of top reporters (gamification)
   */
  async getReporterLeaderboard(limit: number = 10): Promise<any[]> {
    const result = await query(
      `SELECT
         reporter_id,
         COUNT(*) as report_count,
         SUM(CASE report_type
           WHEN 'got_appointment' THEN 50
           WHEN 'no_availability' THEN 30
           WHEN 'wrong_info' THEN 40
           WHEN 'closed' THEN 20
           ELSE 10
         END) as total_points
       FROM availability_reports
       WHERE reporter_id IS NOT NULL
       GROUP BY reporter_id
       ORDER BY total_points DESC
       LIMIT $1`,
      [limit]
    );

    return result.rows;
  }
}

export const crowdsourceService = new CrowdsourceService();
