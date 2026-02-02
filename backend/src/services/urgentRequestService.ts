import { query } from '../config/database.js';
import { randomBytes } from 'crypto';
import { getCoordinatesForPostalCode, haversineDistance, formatPhoneNumber } from '../utils/geo.js';
import { logger } from '../utils/logger.js';
import { getSpecialtiesForProcedure } from '../data/procedureMappings.js';
import { crowdsourceService } from './crowdsourceService.js';

// Types
export interface UrgentRequest {
  id: string;
  patient_name: string;
  patient_email: string;
  patient_phone?: string;
  patient_token: string;
  procedure_needed: string;
  procedure_category?: string;
  specialty_needed?: string;
  description?: string;
  postal_code: string;
  city?: string;
  region?: string;
  country_code: string;
  max_distance_miles: number;
  needed_within_days: number;
  flexible_on_location: boolean;
  flexible_on_provider: boolean;
  insurance_provider?: string;
  willing_to_pay_cash: boolean;
  max_cash_price?: number;
  status: 'open' | 'responded' | 'booked' | 'expired' | 'cancelled';
  response_count: number;
  expires_at?: string;
  created_at: string;
}

export interface CreateUrgentRequest {
  patient_name: string;
  patient_email: string;
  patient_phone?: string;
  procedure_needed: string;
  procedure_category?: string;
  specialty_needed?: string;
  description?: string;
  postal_code: string;
  city?: string;
  region?: string;
  country_code?: string;
  max_distance_miles?: number;
  needed_within_days: number;
  flexible_on_location?: boolean;
  flexible_on_provider?: boolean;
  insurance_provider?: string;
  willing_to_pay_cash?: boolean;
  max_cash_price?: number;
}

export interface ProviderProfile {
  id: string;
  doctor_id?: string;
  provider_name: string;
  provider_email: string;
  provider_phone?: string;
  provider_token: string;
  practice_name?: string;
  practice_type?: string;
  address_line1?: string;
  city?: string;
  region?: string;
  postal_code?: string;
  country_code: string;
  latitude?: number;
  longitude?: number;
  credential_type?: string;
  credential_number?: string;
  status: 'pending' | 'verified' | 'suspended';
  verified_at?: string;
  max_distance_miles: number;
  accepts_insurance: boolean;
  accepts_cash: boolean;
  response_count: number;
  booking_count: number;
  created_at: string;
}

export interface CreateProviderProfile {
  provider_name: string;
  provider_email: string;
  provider_phone?: string;
  practice_name?: string;
  practice_type?: string;
  address_line1?: string;
  city?: string;
  region?: string;
  postal_code?: string;
  country_code?: string;
  credential_type?: string;
  credential_number?: string;
  procedures: Array<{
    procedure_name: string;
    procedure_category?: string;
    typical_wait_days?: number;
    can_expedite?: boolean;
    cash_price?: number;
  }>;
}

export interface RequestResponse {
  id: string;
  request_id: string;
  provider_id: string;
  available_date?: string;
  available_time?: string;
  available_within_days?: number;
  message?: string;
  accepts_patient_insurance?: boolean;
  cash_price_offered?: number;
  is_selected: boolean;
  patient_viewed: boolean;
  created_at: string;
  // Joined fields
  provider_name?: string;
  practice_name?: string;
  practice_type?: string;
  provider_city?: string;
  provider_region?: string;
}

export interface CreateRequestResponse {
  request_id: string;
  available_date?: string;
  available_time?: string;
  available_within_days?: number;
  message?: string;
  accepts_patient_insurance?: boolean;
  cash_price_offered?: number;
}

function generateToken(): string {
  return randomBytes(32).toString('hex');
}

class UrgentRequestService {
  // ============ PATIENT METHODS ============

  /**
   * Create a new urgent request
   */
  async createRequest(data: CreateUrgentRequest): Promise<{ request: UrgentRequest; token: string }> {
    const token = generateToken();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + data.needed_within_days + 3); // Expire a few days after needed

    const result = await query<UrgentRequest>(
      `INSERT INTO urgent_requests (
        patient_name, patient_email, patient_phone, patient_token,
        procedure_needed, procedure_category, specialty_needed, description,
        postal_code, city, region, country_code, max_distance_miles,
        needed_within_days, flexible_on_location, flexible_on_provider,
        insurance_provider, willing_to_pay_cash, max_cash_price, expires_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING *`,
      [
        data.patient_name,
        data.patient_email,
        data.patient_phone || null,
        token,
        data.procedure_needed,
        data.procedure_category || null,
        data.specialty_needed || null,
        data.description || null,
        data.postal_code,
        data.city || null,
        data.region || null,
        data.country_code || 'US',
        data.max_distance_miles || 50,
        data.needed_within_days,
        data.flexible_on_location ?? true,
        data.flexible_on_provider ?? true,
        data.insurance_provider || null,
        data.willing_to_pay_cash ?? false,
        data.max_cash_price || null,
        expiresAt.toISOString(),
      ]
    );

    logger.info({ requestId: result.rows[0].id, procedure: data.procedure_needed }, 'Urgent request created');

    return { request: result.rows[0], token };
  }

  /**
   * Get request by patient token (for patient dashboard)
   */
  async getRequestByToken(token: string): Promise<UrgentRequest | null> {
    const result = await query<UrgentRequest>(
      `SELECT * FROM urgent_requests WHERE patient_token = $1`,
      [token]
    );
    return result.rows[0] || null;
  }

  /**
   * Get all responses for a request (patient view)
   */
  async getResponsesForRequest(requestId: string, patientToken: string): Promise<RequestResponse[]> {
    // Verify patient owns this request
    const requestCheck = await query(
      `SELECT id FROM urgent_requests WHERE id = $1 AND patient_token = $2`,
      [requestId, patientToken]
    );
    if (requestCheck.rows.length === 0) {
      throw new Error('Unauthorized');
    }

    const result = await query<RequestResponse>(
      `SELECT
        rr.*,
        pp.provider_name,
        pp.practice_name,
        pp.practice_type,
        pp.city as provider_city,
        pp.region as provider_region
      FROM request_responses rr
      JOIN provider_profiles pp ON pp.id = rr.provider_id
      WHERE rr.request_id = $1
      ORDER BY rr.created_at DESC`,
      [requestId]
    );

    // Mark as viewed
    await query(
      `UPDATE request_responses SET patient_viewed = true, patient_viewed_at = NOW()
       WHERE request_id = $1 AND patient_viewed = false`,
      [requestId]
    );

    return result.rows;
  }

  /**
   * Patient selects a provider response
   */
  async selectResponse(responseId: string, patientToken: string): Promise<void> {
    // Verify patient owns the request
    const check = await query(
      `SELECT ur.id FROM urgent_requests ur
       JOIN request_responses rr ON rr.request_id = ur.id
       WHERE rr.id = $1 AND ur.patient_token = $2`,
      [responseId, patientToken]
    );
    if (check.rows.length === 0) {
      throw new Error('Unauthorized');
    }

    // Update response as selected and request as booked
    await query(
      `UPDATE request_responses SET is_selected = true WHERE id = $1`,
      [responseId]
    );

    await query(
      `UPDATE urgent_requests SET status = 'booked'
       WHERE id = (SELECT request_id FROM request_responses WHERE id = $1)`,
      [responseId]
    );

    // Update provider stats
    await query(
      `UPDATE provider_profiles SET booking_count = booking_count + 1
       WHERE id = (SELECT provider_id FROM request_responses WHERE id = $1)`,
      [responseId]
    );
  }

  /**
   * Cancel a request
   */
  async cancelRequest(token: string): Promise<void> {
    await query(
      `UPDATE urgent_requests SET status = 'cancelled' WHERE patient_token = $1`,
      [token]
    );
  }

  // ============ PROVIDER METHODS ============

  /**
   * Register a new provider
   */
  async registerProvider(data: CreateProviderProfile): Promise<{ provider: ProviderProfile; token: string }> {
    const token = generateToken();

    // Geocode if postal code provided
    let latitude: number | null = null;
    let longitude: number | null = null;
    if (data.postal_code) {
      const coords = await getCoordinatesForPostalCode(data.postal_code, data.country_code || 'US');
      if (coords) {
        latitude = coords.lat;
        longitude = coords.lon;
      }
    }

    const result = await query<ProviderProfile>(
      `INSERT INTO provider_profiles (
        provider_name, provider_email, provider_phone, provider_token,
        practice_name, practice_type, address_line1, city, region,
        postal_code, country_code, latitude, longitude,
        credential_type, credential_number
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *`,
      [
        data.provider_name,
        data.provider_email,
        data.provider_phone || null,
        token,
        data.practice_name || null,
        data.practice_type || null,
        data.address_line1 || null,
        data.city || null,
        data.region || null,
        data.postal_code || null,
        data.country_code || 'US',
        latitude,
        longitude,
        data.credential_type || null,
        data.credential_number || null,
      ]
    );

    const providerId = result.rows[0].id;

    // Add procedures
    for (const proc of data.procedures || []) {
      await query(
        `INSERT INTO provider_procedures (provider_id, procedure_name, procedure_category, typical_wait_days, can_expedite, cash_price)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [providerId, proc.procedure_name, proc.procedure_category || null, proc.typical_wait_days || null, proc.can_expedite ?? false, proc.cash_price || null]
      );
    }

    logger.info({ providerId, email: data.provider_email }, 'Provider registered');

    return { provider: result.rows[0], token };
  }

  /**
   * Get provider by token (for provider dashboard)
   */
  async getProviderByToken(token: string): Promise<ProviderProfile | null> {
    const result = await query<ProviderProfile>(
      `SELECT * FROM provider_profiles WHERE provider_token = $1`,
      [token]
    );
    return result.rows[0] || null;
  }

  /**
   * Get matching requests for a provider (based on procedures they offer and location)
   */
  async getMatchingRequests(providerToken: string): Promise<UrgentRequest[]> {
    const provider = await this.getProviderByToken(providerToken);
    if (!provider) {
      throw new Error('Provider not found');
    }

    // Get procedures this provider offers
    const procedures = await query<{ procedure_name: string; procedure_category: string }>(
      `SELECT procedure_name, procedure_category FROM provider_procedures WHERE provider_id = $1`,
      [provider.id]
    );

    if (procedures.rows.length === 0) {
      return [];
    }

    const procedureNames = procedures.rows.map(p => p.procedure_name.toLowerCase());
    const categories = [...new Set(procedures.rows.map(p => p.procedure_category).filter(Boolean))];

    // Find matching open requests
    // Match on: procedure name, category, or specialty
    // Filter by: location (within provider's max distance), not expired, open status
    const result = await query<UrgentRequest>(
      `SELECT ur.* FROM urgent_requests ur
       WHERE ur.status = 'open'
         AND ur.expires_at > NOW()
         AND (
           LOWER(ur.procedure_needed) = ANY($1::text[])
           OR ur.procedure_category = ANY($2::text[])
         )
         AND NOT EXISTS (
           SELECT 1 FROM request_responses rr
           WHERE rr.request_id = ur.id AND rr.provider_id = $3
         )
       ORDER BY ur.created_at DESC
       LIMIT 50`,
      [procedureNames, categories, provider.id]
    );

    return result.rows;
  }

  /**
   * Provider responds to a request
   */
  async respondToRequest(
    providerToken: string,
    data: CreateRequestResponse
  ): Promise<RequestResponse> {
    const provider = await this.getProviderByToken(providerToken);
    if (!provider) {
      throw new Error('Provider not found');
    }

    // Check request exists and is open
    const request = await query<UrgentRequest>(
      `SELECT * FROM urgent_requests WHERE id = $1 AND status = 'open'`,
      [data.request_id]
    );
    if (request.rows.length === 0) {
      throw new Error('Request not found or no longer open');
    }

    const result = await query<RequestResponse>(
      `INSERT INTO request_responses (
        request_id, provider_id, available_date, available_time,
        available_within_days, message, accepts_patient_insurance, cash_price_offered
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        data.request_id,
        provider.id,
        data.available_date || null,
        data.available_time || null,
        data.available_within_days || null,
        data.message || null,
        data.accepts_patient_insurance ?? null,
        data.cash_price_offered || null,
      ]
    );

    // Update counts
    await query(
      `UPDATE urgent_requests SET response_count = response_count + 1, status = 'responded' WHERE id = $1`,
      [data.request_id]
    );
    await query(
      `UPDATE provider_profiles SET response_count = response_count + 1 WHERE id = $1`,
      [provider.id]
    );

    logger.info({ requestId: data.request_id, providerId: provider.id }, 'Provider responded to request');

    return result.rows[0];
  }

  /**
   * Get provider's past responses
   */
  async getProviderResponses(providerToken: string): Promise<Array<RequestResponse & { procedure_needed: string }>> {
    const provider = await this.getProviderByToken(providerToken);
    if (!provider) {
      throw new Error('Provider not found');
    }

    const result = await query<RequestResponse & { procedure_needed: string }>(
      `SELECT rr.*, ur.procedure_needed
       FROM request_responses rr
       JOIN urgent_requests ur ON ur.id = rr.request_id
       WHERE rr.provider_id = $1
       ORDER BY rr.created_at DESC
       LIMIT 100`,
      [provider.id]
    );

    return result.rows;
  }

  // ============ PUBLIC METHODS ============

  /**
   * Get procedure categories for dropdown
   */
  async getProcedureCategories(): Promise<Array<{ name: string; description: string; examples: string[] }>> {
    const result = await query<{ name: string; description: string; examples: string[] }>(
      `SELECT name, description, examples FROM procedure_categories ORDER BY name`
    );
    return result.rows;
  }

  /**
   * Get stats for homepage
   */
  async getStats(): Promise<{ open_requests: number; providers: number; successful_bookings: number }> {
    const result = await query<{ open_requests: string; providers: string; successful_bookings: string }>(
      `SELECT
        (SELECT COUNT(*) FROM urgent_requests WHERE status = 'open') as open_requests,
        (SELECT COUNT(*) FROM provider_profiles WHERE status = 'verified') as providers,
        (SELECT COUNT(*) FROM urgent_requests WHERE status = 'booked') as successful_bookings`
    );
    return {
      open_requests: parseInt(result.rows[0].open_requests),
      providers: parseInt(result.rows[0].providers),
      successful_bookings: parseInt(result.rows[0].successful_bookings),
    };
  }

  // ============ AUTO-MATCH METHODS ============

  /**
   * Match doctors from our existing database for an urgent procedure request
   * This enables immediate value without requiring provider signup
   */
  async matchDoctors(params: {
    procedure: string;
    postal_code: string;
    radius?: number;
    needed_within_days?: number;
    country_code?: string;
    page?: number;
    limit?: number;
  }): Promise<MatchedDoctorsResult> {
    const {
      procedure,
      postal_code,
      radius = 50,
      needed_within_days = 7,
      country_code = 'US',
      page = 1,
      limit = 20,
    } = params;

    // Get specialties for this procedure
    const matchedSpecialties = getSpecialtiesForProcedure(procedure);

    if (matchedSpecialties.length === 0) {
      logger.info({ procedure }, 'No specialty mapping found for procedure');
      // Return empty result but still valid response
      return {
        procedure,
        matched_specialties: [],
        doctors: [],
        total: 0,
        page,
        pages: 0,
      };
    }

    // Get coordinates for postal code
    const coords = await getCoordinatesForPostalCode(postal_code, country_code);
    if (!coords) {
      throw new Error(`Unable to find coordinates for postal code: ${postal_code}`);
    }

    // Build bounding box for initial filtering (roughly radius * 1.5 to account for corners)
    const latDelta = (radius * 1.5) / 69; // ~69 miles per degree latitude
    const lonDelta = (radius * 1.5) / (69 * Math.cos(coords.lat * Math.PI / 180));

    const offset = (page - 1) * limit;

    // Query doctors matching specialty and location
    const result = await query<{
      id: string;
      first_name: string;
      last_name: string;
      specialty_primary: string;
      practice_name: string | null;
      address_line1: string | null;
      city: string | null;
      region: string | null;
      state: string | null;
      postal_code: string | null;
      country_code: string;
      latitude: string;
      longitude: string;
      phone: string | null;
      accepts_new_patients: boolean;
      last_availability_report: string | null;
      availability_confidence: string;
      report_count: string;
      total_count: string;
    }>(
      `SELECT
        d.id,
        d.first_name,
        d.last_name,
        d.specialty_primary,
        d.practice_name,
        d.address_line1,
        d.city,
        COALESCE(d.region, d.state) as region,
        d.state,
        COALESCE(d.postal_code, d.zip) as postal_code,
        d.country_code,
        d.latitude,
        d.longitude,
        d.phone,
        d.accepts_new_patients,
        d.last_availability_report,
        COALESCE(d.availability_confidence, 0.5) as availability_confidence,
        COALESCE(d.report_count, 0) as report_count,
        COUNT(*) OVER() as total_count
      FROM doctors d
      WHERE d.latitude BETWEEN $1 AND $2
        AND d.longitude BETWEEN $3 AND $4
        AND d.license_status = 'active'
        AND d.country_code = $5
        AND (
          ${matchedSpecialties.map((_, i) => `LOWER(d.specialty_primary) LIKE LOWER($${6 + i})`).join(' OR ')}
        )
      ORDER BY d.last_name, d.first_name
      LIMIT $${6 + matchedSpecialties.length} OFFSET $${7 + matchedSpecialties.length}`,
      [
        coords.lat - latDelta,
        coords.lat + latDelta,
        coords.lon - lonDelta,
        coords.lon + lonDelta,
        country_code,
        ...matchedSpecialties.map(s => `%${s}%`),
        limit,
        offset,
      ]
    );

    // Get all doctor IDs for batch stats query (fixes N+1 query problem)
    const doctorIds = result.rows.map(row => row.id);

    // Fetch crowdsource stats for all doctors in a single batch query
    const batchStats = await crowdsourceService.getBatchDoctorReportStats(doctorIds);

    // Process results - calculate distances and merge crowdsource data
    const doctorsWithDistance = result.rows.map((row) => {
      const docLat = parseFloat(row.latitude);
      const docLon = parseFloat(row.longitude);
      const distanceMiles = haversineDistance(coords.lat, coords.lon, docLat, docLon, 'mi');

      // Get pre-fetched crowdsource stats (from batch query)
      const reportStats = batchStats.get(row.id) || {
        avgWaitDays: null,
        reportCount: 0,
        lastReportDate: null,
        availabilityTrend: 'unknown' as const,
      };

      // Determine data freshness
      let dataFreshness: 'fresh' | 'recent' | 'stale' | 'unverified' = 'unverified';
      if (row.last_availability_report) {
        const lastReport = new Date(row.last_availability_report);
        const now = new Date();
        const daysSinceReport = (now.getTime() - lastReport.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceReport <= 1) dataFreshness = 'fresh';
        else if (daysSinceReport <= 7) dataFreshness = 'recent';
        else if (daysSinceReport <= 30) dataFreshness = 'stale';
      }

      // Determine if likely available within timeframe
      const avgWaitDays = reportStats.avgWaitDays;
      const likelyAvailable = avgWaitDays !== null && avgWaitDays <= needed_within_days;

      return {
        id: row.id,
        name: `Dr. ${row.first_name} ${row.last_name}`,
        specialty: row.specialty_primary,
        practice_name: row.practice_name,
        phone: formatPhoneNumber(row.phone, country_code),
        distance_miles: Math.round(distanceMiles * 10) / 10,
        address: {
          line1: row.address_line1,
          city: row.city,
          region: row.region,
          state: row.state,
          postal_code: row.postal_code,
          country_code: row.country_code,
        },
        // Crowdsource data
        avg_wait_days: avgWaitDays,
        report_count: reportStats.reportCount,
        data_freshness: dataFreshness,
        availability_confidence: parseFloat(row.availability_confidence),
        availability_trend: reportStats.availabilityTrend,
        // Recommendation
        likely_available: likelyAvailable,
        accepts_new_patients: row.accepts_new_patients,
      };
    });

    // Filter by actual radius and rank
    const doctorsInRadius = doctorsWithDistance
      .filter(doc => doc.distance_miles <= radius);

    const rankedDoctors = this.rankDoctors(doctorsInRadius, needed_within_days);

    const total = parseInt(result.rows[0]?.total_count || '0');

    return {
      procedure,
      matched_specialties: matchedSpecialties,
      doctors: rankedDoctors,
      total: doctorsInRadius.length,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  /**
   * Rank doctors by likelihood of fast availability
   */
  private rankDoctors(doctors: MatchedDoctor[], _neededWithinDays: number): MatchedDoctor[] {
    return doctors.sort((a, b) => {
      // 1. Prioritize doctors with recent positive reports showing availability
      const aHasFreshData = a.data_freshness === 'fresh' || a.data_freshness === 'recent';
      const bHasFreshData = b.data_freshness === 'fresh' || b.data_freshness === 'recent';
      const aLikelyAvailable = a.likely_available && aHasFreshData;
      const bLikelyAvailable = b.likely_available && bHasFreshData;

      if (aLikelyAvailable && !bLikelyAvailable) return -1;
      if (!aLikelyAvailable && bLikelyAvailable) return 1;

      // 2. Then by whether they meet the timeframe
      if (a.likely_available && !b.likely_available) return -1;
      if (!a.likely_available && b.likely_available) return 1;

      // 3. Then by data freshness (prefer verified data)
      const freshnessOrder = { fresh: 0, recent: 1, stale: 2, unverified: 3 };
      const freshnessCompare = freshnessOrder[a.data_freshness] - freshnessOrder[b.data_freshness];
      if (freshnessCompare !== 0) return freshnessCompare;

      // 4. Then by wait days (lower is better)
      if (a.avg_wait_days !== null && b.avg_wait_days !== null) {
        const waitCompare = a.avg_wait_days - b.avg_wait_days;
        if (waitCompare !== 0) return waitCompare;
      }
      // Prefer doctors with wait time data over those without
      if (a.avg_wait_days !== null && b.avg_wait_days === null) return -1;
      if (a.avg_wait_days === null && b.avg_wait_days !== null) return 1;

      // 5. Finally by distance
      return a.distance_miles - b.distance_miles;
    });
  }
}

// ============ AUTO-MATCH TYPES ============

export interface MatchedDoctor {
  id: string;
  name: string;
  specialty: string;
  practice_name: string | null;
  phone: string | null;
  distance_miles: number;
  address: {
    line1: string | null;
    city: string | null;
    region: string | null;
    state: string | null;
    postal_code: string | null;
    country_code: string;
  };
  // Crowdsource data
  avg_wait_days: number | null;
  report_count: number;
  data_freshness: 'fresh' | 'recent' | 'stale' | 'unverified';
  availability_confidence: number;
  availability_trend: 'improving' | 'declining' | 'stable' | 'unknown';
  // Recommendations
  likely_available: boolean;
  accepts_new_patients: boolean;
}

export interface MatchedDoctorsResult {
  procedure: string;
  matched_specialties: string[];
  doctors: MatchedDoctor[];
  total: number;
  page: number;
  pages: number;
}

export const urgentRequestService = new UrgentRequestService();
