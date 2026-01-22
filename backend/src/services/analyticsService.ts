import { query } from '../config/database.js';
import { DashboardMetrics } from '../types/index.js';
import { bookingService } from './bookingService.js';

export class AnalyticsService {
  /**
   * Record a search event
   */
  async recordSearch(data: {
    specialty?: string;
    location?: string;
    zip?: string;
    latitude?: number;
    longitude?: number;
    radius?: number;
    results_count: number;
    user_agent?: string;
    ip_address?: string;
  }): Promise<void> {
    await query(
      `INSERT INTO search_analytics (
        specialty, location, zip, latitude, longitude, radius,
        results_count, user_agent, ip_address
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        data.specialty || null,
        data.location || null,
        data.zip || null,
        data.latitude || null,
        data.longitude || null,
        data.radius || null,
        data.results_count,
        data.user_agent || null,
        data.ip_address || null,
      ]
    );
  }

  /**
   * Get search counts for different time periods
   */
  async getSearchCounts(): Promise<{
    searches_24h: number;
    searches_7d: number;
    searches_30d: number;
  }> {
    const result = await query<{
      period: string;
      count: string;
    }>(
      `SELECT
        CASE
          WHEN created_at >= NOW() - INTERVAL '24 hours' THEN '24h'
          WHEN created_at >= NOW() - INTERVAL '7 days' THEN '7d'
          ELSE '30d'
        END as period,
        COUNT(*) as count
      FROM search_analytics
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY period`
    );

    const counts = {
      searches_24h: 0,
      searches_7d: 0,
      searches_30d: 0,
    };

    let total = 0;
    for (const row of result.rows) {
      const count = parseInt(row.count, 10);
      total += count;
      if (row.period === '24h') {
        counts.searches_24h = count;
      }
    }

    // Cumulative counts
    counts.searches_7d = total;
    counts.searches_30d = total;

    return counts;
  }

  /**
   * Get popular specialties
   */
  async getPopularSpecialties(limit: number = 10): Promise<
    Array<{ specialty: string; count: number }>
  > {
    const result = await query<{ specialty: string; count: string }>(
      `SELECT specialty, COUNT(*) as count
       FROM search_analytics
       WHERE specialty IS NOT NULL
         AND created_at >= NOW() - INTERVAL '30 days'
       GROUP BY specialty
       ORDER BY count DESC
       LIMIT $1`,
      [limit]
    );

    return result.rows.map((row) => ({
      specialty: row.specialty,
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Get popular locations
   */
  async getPopularLocations(limit: number = 10): Promise<
    Array<{ city: string; region: string; country_code: string; count: number }>
  > {
    // Try to get location from postal code mapping or stored location
    const result = await query<{
      location: string;
      country_code: string;
      count: string;
    }>(
      `SELECT
        COALESCE(location, postal_code, zip) as location,
        COALESCE(country_code, 'US') as country_code,
        COUNT(*) as count
       FROM search_analytics
       WHERE (location IS NOT NULL OR postal_code IS NOT NULL OR zip IS NOT NULL)
         AND created_at >= NOW() - INTERVAL '30 days'
       GROUP BY COALESCE(location, postal_code, zip), COALESCE(country_code, 'US')
       ORDER BY count DESC
       LIMIT $1`,
      [limit]
    );

    return result.rows.map((row) => ({
      city: row.location || 'Unknown',
      region: '',
      country_code: row.country_code || 'US',
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Get total doctor count
   */
  async getTotalDoctors(): Promise<number> {
    const result = await query<{ count: string }>(
      `SELECT COUNT(*) as count FROM doctors WHERE license_status = 'active'`
    );
    return parseInt(result.rows[0].count, 10);
  }

  /**
   * Get doctors needing availability update count
   */
  async getDoctorsNeedingUpdateCount(): Promise<number> {
    const result = await query<{ count: string }>(
      `SELECT COUNT(DISTINCT d.id) as count
       FROM doctors d
       LEFT JOIN availability_checks ac ON ac.doctor_id = d.id
       WHERE d.license_status = 'active'
         AND d.accepts_new_patients = TRUE
         AND (
           ac.id IS NULL
           OR (SELECT MAX(check_date) FROM availability_checks WHERE doctor_id = d.id) < NOW() - INTERVAL '7 days'
         )`
    );
    return parseInt(result.rows[0].count, 10);
  }

  /**
   * Get full dashboard metrics
   */
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const [
      totalDoctors,
      searchCounts,
      popularSpecialties,
      popularLocations,
      bookingStats,
      doctorsNeedingUpdate,
      recentBookings,
    ] = await Promise.all([
      this.getTotalDoctors(),
      this.getSearchCounts(),
      this.getPopularSpecialties(5),
      this.getPopularLocations(5),
      bookingService.getBookingStats(),
      this.getDoctorsNeedingUpdateCount(),
      bookingService.getRecentBookings(10),
    ]);

    return {
      total_doctors: totalDoctors,
      searches_24h: searchCounts.searches_24h,
      searches_7d: searchCounts.searches_7d,
      searches_30d: searchCounts.searches_30d,
      popular_specialties: popularSpecialties,
      popular_locations: popularLocations,
      booking_conversion_rate: bookingStats.conversion_rate,
      doctors_needing_update: doctorsNeedingUpdate,
      pending_bookings: bookingStats.pending,
      recent_bookings: recentBookings as unknown as DashboardMetrics['recent_bookings'],
    };
  }

  /**
   * Get search trends over time
   */
  async getSearchTrends(days: number = 30): Promise<
    Array<{ date: string; count: number }>
  > {
    const result = await query<{ date: string; count: string }>(
      `SELECT
        DATE(created_at) as date,
        COUNT(*) as count
       FROM search_analytics
       WHERE created_at >= NOW() - INTERVAL '1 day' * $1
       GROUP BY DATE(created_at)
       ORDER BY date ASC`,
      [days]
    );

    return result.rows.map((row) => ({
      date: row.date,
      count: parseInt(row.count, 10),
    }));
  }
}

export const analyticsService = new AnalyticsService();
