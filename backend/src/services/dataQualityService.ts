/**
 * Data Quality Service
 *
 * Monitors and maintains data freshness across the doctor database.
 * Provides functionality for:
 * - Flagging stale records (>90 days since last scrape)
 * - Finding duplicate entries
 * - Generating quality reports
 * - Tracking verification status
 */

import { query, transaction } from '../config/database.js';
import { logger } from '../utils/logger.js';

// Stale threshold in days
const STALE_THRESHOLD_DAYS = 90;
const VERY_STALE_THRESHOLD_DAYS = 180;

// Types
export interface StaleRecord {
  id: string;
  name: string;
  countryCode: string;
  dataSource: string | null;
  scrapeTimestamp: Date | null;
  daysSinceUpdate: number;
}

export interface DuplicateGroup {
  credentialId: string;
  credentialSystem: string;
  count: number;
  doctorIds: string[];
}

export interface DataQualityReport {
  reportType: string;
  countryCode: string | null;
  totalRecords: number;
  flaggedRecords: number;
  details: Record<string, unknown>;
  generatedAt: Date;
}

export interface DataQualitySummary {
  totalDoctors: number;
  verifiedCount: number;
  unverifiedCount: number;
  staleCount: number;
  invalidCount: number;
  byCountry: Record<string, {
    total: number;
    verified: number;
    stale: number;
  }>;
  byDataSource: Record<string, number>;
}

class DataQualityService {
  /**
   * Get stale records that haven't been updated in the threshold period
   */
  async getStaleRecords(
    countryCode?: string,
    limit = 100
  ): Promise<StaleRecord[]> {
    try {
      let queryText = `
        SELECT
          d.id,
          CONCAT(d.first_name, ' ', d.last_name) as name,
          d.country_code,
          d.data_source,
          d.scrape_timestamp,
          COALESCE(
            EXTRACT(DAY FROM NOW() - d.scrape_timestamp)::INTEGER,
            9999
          ) as days_since_update
        FROM doctors d
        WHERE (
          d.scrape_timestamp IS NULL
          OR d.scrape_timestamp < NOW() - INTERVAL '${STALE_THRESHOLD_DAYS} days'
        )
      `;

      const params: unknown[] = [];
      let paramIndex = 1;

      if (countryCode) {
        queryText += ` AND d.country_code = $${paramIndex++}`;
        params.push(countryCode);
      }

      queryText += ` ORDER BY d.scrape_timestamp ASC NULLS FIRST LIMIT $${paramIndex}`;
      params.push(limit);

      const result = await query(queryText, params);

      return result.rows.map(row => ({
        id: row.id,
        name: row.name,
        countryCode: row.country_code,
        dataSource: row.data_source,
        scrapeTimestamp: row.scrape_timestamp,
        daysSinceUpdate: row.days_since_update,
      }));
    } catch (error) {
      logger.error({ error, countryCode }, 'Failed to get stale records');
      throw error;
    }
  }

  /**
   * Find potential duplicate records based on credential IDs
   */
  async findDuplicates(countryCode?: string): Promise<DuplicateGroup[]> {
    try {
      let queryText = `
        SELECT
          d.credential_id,
          hcs.system_code as credential_system,
          COUNT(*) as count,
          ARRAY_AGG(d.id::TEXT) as doctor_ids
        FROM doctors d
        JOIN healthcare_credential_systems hcs ON d.credential_system_id = hcs.id
        WHERE d.credential_id IS NOT NULL
      `;

      const params: unknown[] = [];
      let paramIndex = 1;

      if (countryCode) {
        queryText += ` AND d.country_code = $${paramIndex++}`;
        params.push(countryCode);
      }

      queryText += `
        GROUP BY d.credential_id, hcs.system_code
        HAVING COUNT(*) > 1
        ORDER BY COUNT(*) DESC
      `;

      const result = await query(queryText, params);

      return result.rows.map(row => ({
        credentialId: row.credential_id,
        credentialSystem: row.credential_system,
        count: parseInt(row.count, 10),
        doctorIds: row.doctor_ids,
      }));
    } catch (error) {
      logger.error({ error, countryCode }, 'Failed to find duplicates');
      throw error;
    }
  }

  /**
   * Find records with potential data quality issues
   */
  async findInvalidRecords(countryCode?: string): Promise<{
    missingCoordinates: number;
    missingPhone: number;
    missingCredential: number;
    expiredLicense: number;
  }> {
    try {
      const countryFilter = countryCode ? 'AND country_code = $1' : '';
      const params = countryCode ? [countryCode] : [];

      const [missingCoords, missingPhone, missingCred, expiredLicense] = await Promise.all([
        query(
          `SELECT COUNT(*) FROM doctors WHERE (latitude IS NULL OR longitude IS NULL) ${countryFilter}`,
          params
        ),
        query(
          `SELECT COUNT(*) FROM doctors WHERE phone IS NULL ${countryFilter}`,
          params
        ),
        query(
          `SELECT COUNT(*) FROM doctors WHERE credential_id IS NULL AND npi IS NULL ${countryFilter}`,
          params
        ),
        query(
          `SELECT COUNT(*) FROM doctors WHERE license_expiry < CURRENT_DATE ${countryFilter}`,
          params
        ),
      ]);

      return {
        missingCoordinates: parseInt(missingCoords.rows[0].count, 10),
        missingPhone: parseInt(missingPhone.rows[0].count, 10),
        missingCredential: parseInt(missingCred.rows[0].count, 10),
        expiredLicense: parseInt(expiredLicense.rows[0].count, 10),
      };
    } catch (error) {
      logger.error({ error, countryCode }, 'Failed to find invalid records');
      throw error;
    }
  }

  /**
   * Get a comprehensive data quality summary
   */
  async getQualitySummary(): Promise<DataQualitySummary> {
    try {
      const [totals, byCountry, bySource] = await Promise.all([
        // Overall totals
        query(`
          SELECT
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE verification_status = 'verified') as verified,
            COUNT(*) FILTER (WHERE verification_status = 'unverified' OR verification_status IS NULL) as unverified,
            COUNT(*) FILTER (WHERE verification_status = 'stale') as stale,
            COUNT(*) FILTER (WHERE verification_status = 'invalid') as invalid
          FROM doctors
        `),

        // By country
        query(`
          SELECT
            country_code,
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE verification_status = 'verified') as verified,
            COUNT(*) FILTER (WHERE scrape_timestamp < NOW() - INTERVAL '${STALE_THRESHOLD_DAYS} days' OR scrape_timestamp IS NULL) as stale
          FROM doctors
          GROUP BY country_code
          ORDER BY COUNT(*) DESC
        `),

        // By data source
        query(`
          SELECT
            COALESCE(data_source, 'unknown') as source,
            COUNT(*) as count
          FROM doctors
          GROUP BY data_source
          ORDER BY COUNT(*) DESC
        `),
      ]);

      const summary: DataQualitySummary = {
        totalDoctors: parseInt(totals.rows[0].total, 10),
        verifiedCount: parseInt(totals.rows[0].verified, 10),
        unverifiedCount: parseInt(totals.rows[0].unverified, 10),
        staleCount: parseInt(totals.rows[0].stale, 10),
        invalidCount: parseInt(totals.rows[0].invalid, 10),
        byCountry: {},
        byDataSource: {},
      };

      for (const row of byCountry.rows) {
        summary.byCountry[row.country_code] = {
          total: parseInt(row.total, 10),
          verified: parseInt(row.verified, 10),
          stale: parseInt(row.stale, 10),
        };
      }

      for (const row of bySource.rows) {
        summary.byDataSource[row.source] = parseInt(row.count, 10);
      }

      return summary;
    } catch (error) {
      logger.error({ error }, 'Failed to get quality summary');
      throw error;
    }
  }

  /**
   * Mark stale records and update their verification status
   */
  async markStaleRecords(): Promise<number> {
    try {
      const result = await query(`
        UPDATE doctors
        SET verification_status = 'stale'
        WHERE (
          scrape_timestamp IS NULL
          OR scrape_timestamp < NOW() - INTERVAL '${STALE_THRESHOLD_DAYS} days'
        )
        AND (verification_status IS NULL OR verification_status != 'stale')
      `);

      const count = result.rowCount || 0;
      logger.info({ count }, 'Marked stale records');
      return count;
    } catch (error) {
      logger.error({ error }, 'Failed to mark stale records');
      throw error;
    }
  }

  /**
   * Update a doctor's data source and scrape timestamp
   */
  async updateDataSource(
    doctorId: string,
    dataSource: string,
    scrapeTimestamp?: Date
  ): Promise<void> {
    try {
      await query(
        `UPDATE doctors
         SET data_source = $1,
             scrape_timestamp = $2,
             verification_status = 'unverified'
         WHERE id = $3`,
        [dataSource, scrapeTimestamp || new Date(), doctorId]
      );
    } catch (error) {
      logger.error({ error, doctorId, dataSource }, 'Failed to update data source');
      throw error;
    }
  }

  /**
   * Update verification status for a doctor
   */
  async updateVerificationStatus(
    doctorId: string,
    status: 'unverified' | 'verified' | 'stale' | 'invalid'
  ): Promise<void> {
    try {
      await query(
        `UPDATE doctors SET verification_status = $1 WHERE id = $2`,
        [status, doctorId]
      );
    } catch (error) {
      logger.error({ error, doctorId, status }, 'Failed to update verification status');
      throw error;
    }
  }

  /**
   * Bulk update data source for doctors from a scrape
   */
  async bulkUpdateDataSource(
    doctorIds: string[],
    dataSource: string
  ): Promise<number> {
    if (doctorIds.length === 0) return 0;

    try {
      const result = await query(
        `UPDATE doctors
         SET data_source = $1,
             scrape_timestamp = NOW(),
             verification_status = 'unverified'
         WHERE id = ANY($2)`,
        [dataSource, doctorIds]
      );

      return result.rowCount || 0;
    } catch (error) {
      logger.error({ error, dataSource, count: doctorIds.length }, 'Failed to bulk update data source');
      throw error;
    }
  }

  /**
   * Generate and store a data quality report
   */
  async generateReport(
    reportType: string,
    countryCode?: string
  ): Promise<DataQualityReport> {
    try {
      let totalRecords = 0;
      let flaggedRecords = 0;
      let details: Record<string, unknown> = {};

      switch (reportType) {
        case 'stale_records': {
          const staleRecords = await this.getStaleRecords(countryCode, 1000);
          const countResult = await query(
            countryCode
              ? `SELECT COUNT(*) FROM doctors WHERE country_code = $1`
              : `SELECT COUNT(*) FROM doctors`,
            countryCode ? [countryCode] : []
          );
          totalRecords = parseInt(countResult.rows[0].count, 10);
          flaggedRecords = staleRecords.length;
          details = {
            thresholdDays: STALE_THRESHOLD_DAYS,
            sampleRecords: staleRecords.slice(0, 10),
          };
          break;
        }

        case 'duplicates': {
          const duplicates = await this.findDuplicates(countryCode);
          flaggedRecords = duplicates.reduce((sum, d) => sum + d.count - 1, 0);
          totalRecords = flaggedRecords + duplicates.length;
          details = {
            duplicateGroups: duplicates.length,
            samples: duplicates.slice(0, 10),
          };
          break;
        }

        case 'invalid_credentials': {
          const invalid = await this.findInvalidRecords(countryCode);
          flaggedRecords = invalid.missingCredential;
          const countResult = await query(
            countryCode
              ? `SELECT COUNT(*) FROM doctors WHERE country_code = $1`
              : `SELECT COUNT(*) FROM doctors`,
            countryCode ? [countryCode] : []
          );
          totalRecords = parseInt(countResult.rows[0].count, 10);
          details = invalid;
          break;
        }

        default:
          throw new Error(`Unknown report type: ${reportType}`);
      }

      const report: DataQualityReport = {
        reportType,
        countryCode: countryCode || null,
        totalRecords,
        flaggedRecords,
        details,
        generatedAt: new Date(),
      };

      // Store the report
      await query(
        `INSERT INTO data_quality_reports (report_type, country_code, total_records, flagged_records, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [reportType, countryCode || null, totalRecords, flaggedRecords, JSON.stringify(details)]
      );

      logger.info({ reportType, countryCode, flaggedRecords }, 'Generated data quality report');
      return report;
    } catch (error) {
      logger.error({ error, reportType, countryCode }, 'Failed to generate report');
      throw error;
    }
  }

  /**
   * Get historical quality reports
   */
  async getReportHistory(
    reportType?: string,
    countryCode?: string,
    limit = 30
  ): Promise<DataQualityReport[]> {
    try {
      let queryText = `
        SELECT report_type, country_code, total_records, flagged_records, details, generated_at
        FROM data_quality_reports
        WHERE 1=1
      `;

      const params: unknown[] = [];
      let paramIndex = 1;

      if (reportType) {
        queryText += ` AND report_type = $${paramIndex++}`;
        params.push(reportType);
      }

      if (countryCode) {
        queryText += ` AND country_code = $${paramIndex++}`;
        params.push(countryCode);
      }

      queryText += ` ORDER BY generated_at DESC LIMIT $${paramIndex}`;
      params.push(limit);

      const result = await query(queryText, params);

      return result.rows.map(row => ({
        reportType: row.report_type,
        countryCode: row.country_code,
        totalRecords: row.total_records,
        flaggedRecords: row.flagged_records,
        details: row.details,
        generatedAt: row.generated_at,
      }));
    } catch (error) {
      logger.error({ error, reportType, countryCode }, 'Failed to get report history');
      throw error;
    }
  }

  /**
   * Clean up very stale records that haven't been updated in a long time
   * This is a destructive operation and should be used carefully
   */
  async archiveVeryStaleRecords(countryCode?: string, dryRun = true): Promise<{
    count: number;
    ids: string[];
  }> {
    try {
      let queryText = `
        SELECT id FROM doctors
        WHERE (
          scrape_timestamp IS NULL
          OR scrape_timestamp < NOW() - INTERVAL '${VERY_STALE_THRESHOLD_DAYS} days'
        )
        AND verification_status = 'stale'
      `;

      const params: unknown[] = [];

      if (countryCode) {
        queryText += ` AND country_code = $1`;
        params.push(countryCode);
      }

      queryText += ' LIMIT 1000';

      const result = await query(queryText, params);
      const ids = result.rows.map(row => row.id);

      if (!dryRun && ids.length > 0) {
        // In production, you might want to archive to a separate table instead of deleting
        await transaction(async (client) => {
          // Archive to a historical table (assuming it exists)
          // await client.query(
          //   `INSERT INTO doctors_archive SELECT * FROM doctors WHERE id = ANY($1)`,
          //   [ids]
          // );

          // For now, just update status
          await client.query(
            `UPDATE doctors SET verification_status = 'invalid' WHERE id = ANY($1)`,
            [ids]
          );
        });

        logger.warn({ count: ids.length, countryCode }, 'Archived very stale records');
      }

      return { count: ids.length, ids: dryRun ? ids : [] };
    } catch (error) {
      logger.error({ error, countryCode, dryRun }, 'Failed to archive stale records');
      throw error;
    }
  }

  /**
   * Get records that need re-verification
   */
  async getRecordsForReverification(
    countryCode?: string,
    limit = 100
  ): Promise<{ id: string; credentialId: string | null; credentialSystem: string | null }[]> {
    try {
      let queryText = `
        SELECT
          d.id,
          d.credential_id,
          hcs.system_code as credential_system
        FROM doctors d
        LEFT JOIN healthcare_credential_systems hcs ON d.credential_system_id = hcs.id
        LEFT JOIN credential_verifications cv ON d.id = cv.doctor_id
        WHERE (
          cv.id IS NULL
          OR cv.expires_at < NOW()
          OR cv.verification_result != 'valid'
        )
        AND d.credential_id IS NOT NULL
      `;

      const params: unknown[] = [];
      let paramIndex = 1;

      if (countryCode) {
        queryText += ` AND d.country_code = $${paramIndex++}`;
        params.push(countryCode);
      }

      queryText += ` ORDER BY cv.verified_at ASC NULLS FIRST LIMIT $${paramIndex}`;
      params.push(limit);

      const result = await query(queryText, params);

      return result.rows.map(row => ({
        id: row.id,
        credentialId: row.credential_id,
        credentialSystem: row.credential_system,
      }));
    } catch (error) {
      logger.error({ error, countryCode }, 'Failed to get records for reverification');
      throw error;
    }
  }
}

// Singleton instance
export const dataQualityService = new DataQualityService();
