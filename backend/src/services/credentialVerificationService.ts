/**
 * Credential Verification Service
 *
 * Provides real-time verification of healthcare provider credentials
 * against official registries:
 * - US: NPPES API for NPI verification
 * - UK: GMC register verification
 * - AU: AHPRA register verification
 * - Other countries: Various national registries
 *
 * Features:
 * - Real-time credential lookup
 * - Scheduled re-verification (30-day cycle)
 * - Verification history tracking
 */

import { query } from '../config/database.js';
import { logger } from '../utils/logger.js';

// Re-verification period in days
const REVERIFICATION_PERIOD_DAYS = 30;

// Types
export type VerificationResult = 'valid' | 'invalid' | 'expired' | 'not_found' | 'error';

export interface VerificationResponse {
  result: VerificationResult;
  credentialId: string;
  credentialSystem: string;
  providerName?: string;
  specialty?: string;
  licenseStatus?: string;
  expiryDate?: Date;
  rawResponse?: Record<string, unknown>;
  errorMessage?: string;
}

export interface CredentialVerificationRecord {
  id: string;
  doctorId: string;
  credentialSystem: string;
  credentialId: string;
  verificationResult: VerificationResult;
  verificationSource: string;
  responseData: Record<string, unknown> | null;
  verifiedAt: Date;
  expiresAt: Date | null;
}

// Provider-specific verification interfaces
interface NPPESResponse {
  result_count: number;
  results?: Array<{
    number: string;
    basic: {
      first_name: string;
      last_name: string;
      credential: string;
      status: string;
      enumeration_date: string;
      last_updated: string;
    };
    taxonomies: Array<{
      code: string;
      desc: string;
      primary: boolean;
      state: string;
      license: string;
    }>;
    addresses: Array<{
      address_purpose: string;
      address_1: string;
      city: string;
      state: string;
      postal_code: string;
      country_code: string;
    }>;
  }>;
}

class CredentialVerificationService {
  private readonly nppesBaseUrl = 'https://npiregistry.cms.hhs.gov/api/';
  private readonly gmcBaseUrl = 'https://www.gmc-uk.org/api/';

  /**
   * Verify a credential based on the credential system
   */
  async verifyCredential(
    credentialId: string,
    credentialSystem: string,
    doctorId?: string
  ): Promise<VerificationResponse> {
    logger.info({ credentialId, credentialSystem }, 'Verifying credential');

    let response: VerificationResponse;

    try {
      switch (credentialSystem.toUpperCase()) {
        case 'NPI':
          response = await this.verifyNPI(credentialId);
          break;
        case 'GMC':
          response = await this.verifyGMC(credentialId);
          break;
        case 'AHPRA':
          response = await this.verifyAHPRA(credentialId);
          break;
        case 'RPPS':
          response = await this.verifyRPPS(credentialId);
          break;
        case 'CPSO':
          response = await this.verifyCPSO(credentialId);
          break;
        default:
          // For unsupported systems, return a placeholder
          response = {
            result: 'error',
            credentialId,
            credentialSystem,
            errorMessage: `Verification not available for ${credentialSystem}`,
          };
      }

      // Store verification result if doctorId is provided
      if (doctorId) {
        await this.storeVerificationResult(doctorId, response);
      }

      return response;
    } catch (error) {
      logger.error({ error, credentialId, credentialSystem }, 'Credential verification failed');

      response = {
        result: 'error',
        credentialId,
        credentialSystem,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };

      if (doctorId) {
        await this.storeVerificationResult(doctorId, response);
      }

      return response;
    }
  }

  /**
   * Verify US NPI against NPPES registry
   */
  private async verifyNPI(npi: string): Promise<VerificationResponse> {
    try {
      const url = `${this.nppesBaseUrl}?version=2.1&number=${npi}`;
      const response = await fetch(url);

      if (!response.ok) {
        return {
          result: 'error',
          credentialId: npi,
          credentialSystem: 'NPI',
          errorMessage: `NPPES API error: ${response.status}`,
        };
      }

      const data = await response.json() as NPPESResponse;

      if (data.result_count === 0 || !data.results || data.results.length === 0) {
        return {
          result: 'not_found',
          credentialId: npi,
          credentialSystem: 'NPI',
        };
      }

      const provider = data.results[0];
      const primaryTaxonomy = provider.taxonomies?.find(t => t.primary);

      // Check if the NPI is active
      const isActive = provider.basic.status === 'A';

      return {
        result: isActive ? 'valid' : 'invalid',
        credentialId: npi,
        credentialSystem: 'NPI',
        providerName: `${provider.basic.first_name} ${provider.basic.last_name}`,
        specialty: primaryTaxonomy?.desc,
        licenseStatus: provider.basic.status === 'A' ? 'active' : 'inactive',
        rawResponse: data.results[0] as unknown as Record<string, unknown>,
      };
    } catch (error) {
      logger.error({ error, npi }, 'NPI verification error');
      return {
        result: 'error',
        credentialId: npi,
        credentialSystem: 'NPI',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Verify UK GMC number against GMC register
   */
  private async verifyGMC(gmcNumber: string): Promise<VerificationResponse> {
    try {
      // GMC provides a public register - in production, use their API or scrape
      // For now, we'll use a simple format validation + lookup simulation
      const isValidFormat = /^\d{7}$/.test(gmcNumber);

      if (!isValidFormat) {
        return {
          result: 'invalid',
          credentialId: gmcNumber,
          credentialSystem: 'GMC',
          errorMessage: 'Invalid GMC number format (must be 7 digits)',
        };
      }

      // In production, this would call the GMC API or web service
      // For now, return a placeholder that indicates verification was attempted
      const url = `https://www.gmc-uk.org/doctors/${gmcNumber}`;

      try {
        const response = await fetch(url, { method: 'HEAD' });

        if (response.ok) {
          return {
            result: 'valid',
            credentialId: gmcNumber,
            credentialSystem: 'GMC',
            licenseStatus: 'registered',
          };
        } else if (response.status === 404) {
          return {
            result: 'not_found',
            credentialId: gmcNumber,
            credentialSystem: 'GMC',
          };
        }
      } catch {
        // If we can't reach the GMC site, return error
      }

      return {
        result: 'error',
        credentialId: gmcNumber,
        credentialSystem: 'GMC',
        errorMessage: 'Unable to verify with GMC register',
      };
    } catch (error) {
      logger.error({ error, gmcNumber }, 'GMC verification error');
      return {
        result: 'error',
        credentialId: gmcNumber,
        credentialSystem: 'GMC',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Verify Australian AHPRA registration
   */
  private async verifyAHPRA(ahpraId: string): Promise<VerificationResponse> {
    try {
      // AHPRA IDs follow format: MED0001234567 (3 letters + 10 digits)
      const isValidFormat = /^[A-Z]{3}\d{10}$/.test(ahpraId);

      if (!isValidFormat) {
        return {
          result: 'invalid',
          credentialId: ahpraId,
          credentialSystem: 'AHPRA',
          errorMessage: 'Invalid AHPRA ID format',
        };
      }

      // AHPRA provides a public register at https://www.ahpra.gov.au/
      // In production, use their search API
      return {
        result: 'error',
        credentialId: ahpraId,
        credentialSystem: 'AHPRA',
        errorMessage: 'AHPRA verification requires manual lookup - API integration pending',
      };
    } catch (error) {
      logger.error({ error, ahpraId }, 'AHPRA verification error');
      return {
        result: 'error',
        credentialId: ahpraId,
        credentialSystem: 'AHPRA',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Verify French RPPS number
   */
  private async verifyRPPS(rppsNumber: string): Promise<VerificationResponse> {
    try {
      // RPPS numbers are 11 digits
      const isValidFormat = /^\d{11}$/.test(rppsNumber);

      if (!isValidFormat) {
        return {
          result: 'invalid',
          credentialId: rppsNumber,
          credentialSystem: 'RPPS',
          errorMessage: 'Invalid RPPS number format (must be 11 digits)',
        };
      }

      // French RPPS can be verified via annuaire.sante.fr
      // In production, integrate with their API
      return {
        result: 'error',
        credentialId: rppsNumber,
        credentialSystem: 'RPPS',
        errorMessage: 'RPPS verification requires annuaire.sante.fr integration - pending',
      };
    } catch (error) {
      logger.error({ error, rppsNumber }, 'RPPS verification error');
      return {
        result: 'error',
        credentialId: rppsNumber,
        credentialSystem: 'RPPS',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Verify Canadian CPSO (Ontario) registration
   */
  private async verifyCPSO(cpsoNumber: string): Promise<VerificationResponse> {
    try {
      // CPSO numbers are 5-6 digits
      const isValidFormat = /^\d{5,6}$/.test(cpsoNumber);

      if (!isValidFormat) {
        return {
          result: 'invalid',
          credentialId: cpsoNumber,
          credentialSystem: 'CPSO',
          errorMessage: 'Invalid CPSO number format (must be 5-6 digits)',
        };
      }

      // CPSO has a public API at doctors.cpso.on.ca
      try {
        const url = `https://doctors.cpso.on.ca/api/v1/doctors/${cpsoNumber}`;
        const response = await fetch(url);

        if (response.ok) {
          const data = await response.json() as Record<string, unknown>;
          return {
            result: 'valid',
            credentialId: cpsoNumber,
            credentialSystem: 'CPSO',
            providerName: data.name as string,
            licenseStatus: data.status as string,
            rawResponse: data,
          };
        } else if (response.status === 404) {
          return {
            result: 'not_found',
            credentialId: cpsoNumber,
            credentialSystem: 'CPSO',
          };
        }
      } catch {
        // API not reachable
      }

      return {
        result: 'error',
        credentialId: cpsoNumber,
        credentialSystem: 'CPSO',
        errorMessage: 'Unable to verify with CPSO register',
      };
    } catch (error) {
      logger.error({ error, cpsoNumber }, 'CPSO verification error');
      return {
        result: 'error',
        credentialId: cpsoNumber,
        credentialSystem: 'CPSO',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Store verification result in the database
   */
  private async storeVerificationResult(
    doctorId: string,
    response: VerificationResponse
  ): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + REVERIFICATION_PERIOD_DAYS);

      await query(
        `INSERT INTO credential_verifications (
          doctor_id, credential_system, credential_id, verification_result,
          verification_source, response_data, expires_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          doctorId,
          response.credentialSystem,
          response.credentialId,
          response.result,
          `${response.credentialSystem.toLowerCase()}_api`,
          response.rawResponse ? JSON.stringify(response.rawResponse) : null,
          expiresAt,
        ]
      );

      // Update doctor's verification status based on result
      let verificationStatus: string;
      switch (response.result) {
        case 'valid':
          verificationStatus = 'verified';
          break;
        case 'invalid':
        case 'expired':
          verificationStatus = 'invalid';
          break;
        default:
          verificationStatus = 'unverified';
      }

      await query(
        `UPDATE doctors SET verification_status = $1 WHERE id = $2`,
        [verificationStatus, doctorId]
      );

      logger.info(
        { doctorId, credentialSystem: response.credentialSystem, result: response.result },
        'Stored verification result'
      );
    } catch (error) {
      logger.error({ error, doctorId }, 'Failed to store verification result');
      // Don't throw - storing is secondary to verification
    }
  }

  /**
   * Get verification history for a doctor
   */
  async getVerificationHistory(
    doctorId: string,
    limit = 10
  ): Promise<CredentialVerificationRecord[]> {
    try {
      const result = await query(
        `SELECT id, doctor_id, credential_system, credential_id, verification_result,
                verification_source, response_data, verified_at, expires_at
         FROM credential_verifications
         WHERE doctor_id = $1
         ORDER BY verified_at DESC
         LIMIT $2`,
        [doctorId, limit]
      );

      return result.rows.map(row => ({
        id: row.id,
        doctorId: row.doctor_id,
        credentialSystem: row.credential_system,
        credentialId: row.credential_id,
        verificationResult: row.verification_result,
        verificationSource: row.verification_source,
        responseData: row.response_data,
        verifiedAt: row.verified_at,
        expiresAt: row.expires_at,
      }));
    } catch (error) {
      logger.error({ error, doctorId }, 'Failed to get verification history');
      throw error;
    }
  }

  /**
   * Get doctors that need re-verification
   */
  async getDoctorsNeedingReverification(
    countryCode?: string,
    limit = 100
  ): Promise<Array<{
    doctorId: string;
    credentialId: string;
    credentialSystem: string;
    lastVerified: Date | null;
  }>> {
    try {
      let queryText = `
        SELECT DISTINCT ON (d.id)
          d.id as doctor_id,
          d.credential_id,
          hcs.system_code as credential_system,
          cv.verified_at as last_verified
        FROM doctors d
        LEFT JOIN healthcare_credential_systems hcs ON d.credential_system_id = hcs.id
        LEFT JOIN credential_verifications cv ON d.id = cv.doctor_id
        WHERE d.credential_id IS NOT NULL
          AND (
            cv.id IS NULL
            OR cv.expires_at < NOW()
            OR cv.verification_result = 'error'
          )
      `;

      const params: unknown[] = [];
      let paramIndex = 1;

      if (countryCode) {
        queryText += ` AND d.country_code = $${paramIndex++}`;
        params.push(countryCode);
      }

      queryText += ` ORDER BY d.id, cv.verified_at DESC NULLS LAST LIMIT $${paramIndex}`;
      params.push(limit);

      const result = await query(queryText, params);

      return result.rows.map(row => ({
        doctorId: row.doctor_id,
        credentialId: row.credential_id,
        credentialSystem: row.credential_system,
        lastVerified: row.last_verified,
      }));
    } catch (error) {
      logger.error({ error, countryCode }, 'Failed to get doctors needing reverification');
      throw error;
    }
  }

  /**
   * Batch verify credentials
   */
  async batchVerify(
    doctors: Array<{
      doctorId: string;
      credentialId: string;
      credentialSystem: string;
    }>,
    options?: {
      delayMs?: number;
      maxConcurrent?: number;
    }
  ): Promise<Map<string, VerificationResponse>> {
    const results = new Map<string, VerificationResponse>();
    const delayMs = options?.delayMs ?? 200; // Default 200ms between requests to avoid rate limiting
    const maxConcurrent = options?.maxConcurrent ?? 5;

    logger.info({ count: doctors.length }, 'Starting batch verification');

    // Process in batches to respect rate limits
    for (let i = 0; i < doctors.length; i += maxConcurrent) {
      const batch = doctors.slice(i, i + maxConcurrent);

      const batchResults = await Promise.all(
        batch.map(async (doc) => {
          const response = await this.verifyCredential(
            doc.credentialId,
            doc.credentialSystem,
            doc.doctorId
          );
          return { doctorId: doc.doctorId, response };
        })
      );

      for (const { doctorId, response } of batchResults) {
        results.set(doctorId, response);
      }

      // Delay before next batch
      if (i + maxConcurrent < doctors.length) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    const summary = {
      total: doctors.length,
      valid: Array.from(results.values()).filter(r => r.result === 'valid').length,
      invalid: Array.from(results.values()).filter(r => r.result === 'invalid').length,
      notFound: Array.from(results.values()).filter(r => r.result === 'not_found').length,
      errors: Array.from(results.values()).filter(r => r.result === 'error').length,
    };

    logger.info(summary, 'Batch verification completed');

    return results;
  }

  /**
   * Run scheduled re-verification job
   */
  async runReverificationJob(options?: {
    countryCode?: string;
    batchSize?: number;
  }): Promise<{
    processed: number;
    valid: number;
    invalid: number;
    errors: number;
  }> {
    const batchSize = options?.batchSize ?? 50;

    logger.info({ countryCode: options?.countryCode, batchSize }, 'Starting reverification job');

    try {
      const doctors = await this.getDoctorsNeedingReverification(
        options?.countryCode,
        batchSize
      );

      if (doctors.length === 0) {
        logger.info('No doctors need reverification');
        return { processed: 0, valid: 0, invalid: 0, errors: 0 };
      }

      const results = await this.batchVerify(
        doctors.map(d => ({
          doctorId: d.doctorId,
          credentialId: d.credentialId,
          credentialSystem: d.credentialSystem,
        }))
      );

      const stats = {
        processed: results.size,
        valid: Array.from(results.values()).filter(r => r.result === 'valid').length,
        invalid: Array.from(results.values()).filter(r => r.result === 'invalid' || r.result === 'expired').length,
        errors: Array.from(results.values()).filter(r => r.result === 'error' || r.result === 'not_found').length,
      };

      logger.info(stats, 'Reverification job completed');

      return stats;
    } catch (error) {
      logger.error({ error }, 'Reverification job failed');
      throw error;
    }
  }

  /**
   * Get verification statistics
   */
  async getVerificationStats(countryCode?: string): Promise<{
    totalDoctors: number;
    verified: number;
    unverified: number;
    invalid: number;
    pendingReverification: number;
    bySystem: Record<string, { total: number; valid: number }>;
  }> {
    try {
      const countryFilter = countryCode ? 'AND d.country_code = $1' : '';
      const params = countryCode ? [countryCode] : [];

      const [totals, bySystem, pending] = await Promise.all([
        query(
          `SELECT
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE verification_status = 'verified') as verified,
            COUNT(*) FILTER (WHERE verification_status = 'unverified' OR verification_status IS NULL) as unverified,
            COUNT(*) FILTER (WHERE verification_status = 'invalid') as invalid
          FROM doctors d
          WHERE 1=1 ${countryFilter}`,
          params
        ),

        query(
          `SELECT
            hcs.system_code,
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE cv.verification_result = 'valid') as valid
          FROM doctors d
          JOIN healthcare_credential_systems hcs ON d.credential_system_id = hcs.id
          LEFT JOIN credential_verifications cv ON d.id = cv.doctor_id
          WHERE d.credential_id IS NOT NULL ${countryFilter}
          GROUP BY hcs.system_code`,
          params
        ),

        query(
          `SELECT COUNT(DISTINCT d.id)
          FROM doctors d
          LEFT JOIN credential_verifications cv ON d.id = cv.doctor_id
          WHERE d.credential_id IS NOT NULL
            AND (cv.id IS NULL OR cv.expires_at < NOW())
            ${countryFilter}`,
          params
        ),
      ]);

      const bySystemMap: Record<string, { total: number; valid: number }> = {};
      for (const row of bySystem.rows) {
        bySystemMap[row.system_code] = {
          total: parseInt(row.total, 10),
          valid: parseInt(row.valid, 10),
        };
      }

      return {
        totalDoctors: parseInt(totals.rows[0].total, 10),
        verified: parseInt(totals.rows[0].verified, 10),
        unverified: parseInt(totals.rows[0].unverified, 10),
        invalid: parseInt(totals.rows[0].invalid, 10),
        pendingReverification: parseInt(pending.rows[0].count, 10),
        bySystem: bySystemMap,
      };
    } catch (error) {
      logger.error({ error, countryCode }, 'Failed to get verification stats');
      throw error;
    }
  }
}

// Singleton instance
export const credentialVerificationService = new CredentialVerificationService();
