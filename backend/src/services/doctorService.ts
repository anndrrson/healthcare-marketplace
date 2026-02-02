import { query, transaction } from '../config/database.js';
import {
  Doctor,
  CreateDoctor,
  DoctorSearch,
  DoctorSearchResult,
  PaginatedResponse,
  BulkImportDoctor,
  DistanceUnit,
} from '../types/index.js';
import {
  haversineDistance,
  getBoundingBox,
  getCoordinatesForZip,
  getCoordinatesForPostalCode,
  formatPhoneNumber,
  convertDistance,
} from '../utils/geo.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import { countryService } from './countryService.js';
import { cacheService, CACHE_TTL } from './cacheService.js';

export class DoctorService {
  /**
   * Search for doctors based on specialty, location, and other criteria
   * Supports international searches with country_code and distance_unit
   * Uses caching with 5-minute TTL to reduce database load
   */
  async searchDoctors(
    params: DoctorSearch
  ): Promise<PaginatedResponse<DoctorSearchResult>> {
    // Build cache key
    const countryCode = params.country_code || 'US';
    const postalCode = params.postal_code || params.zip;
    const cacheKey = cacheService.buildSearchKey({
      country: countryCode,
      specialty: params.specialty,
      postal: postalCode,
      radius: params.radius,
      page: params.page,
      limit: params.limit,
    });

    // Try cache first
    const cached = await cacheService.get<PaginatedResponse<DoctorSearchResult>>(cacheKey);
    if (cached) {
      logger.debug({ cacheKey }, 'Doctor search cache hit');
      return cached;
    }

    let latitude = params.latitude;
    let longitude = params.longitude;
    const countryCode = params.country_code || 'US';

    // Determine distance unit (use provided, or country default)
    let distanceUnit: DistanceUnit = params.distance_unit as DistanceUnit;
    if (!distanceUnit) {
      distanceUnit = await countryService.getDistanceUnit(countryCode);
    }

    // Get postal code (support both postal_code and legacy zip parameter)
    const postalCode = params.postal_code || params.zip;

    // If postal code is provided but no coordinates, get coordinates
    if (!latitude || !longitude) {
      if (postalCode) {
        // Use async geocoding for international support
        const coords = await getCoordinatesForPostalCode(postalCode, countryCode);
        if (coords) {
          latitude = coords.lat;
          longitude = coords.lon;
        } else {
          // Fallback to legacy ZIP lookup for US
          if (countryCode === 'US') {
            const zipCoords = getCoordinatesForZip(postalCode);
            if (zipCoords) {
              latitude = zipCoords.lat;
              longitude = zipCoords.lon;
            }
          }
        }

        if (!latitude || !longitude) {
          throw new ValidationError('Unable to find coordinates for provided postal code');
        }
      } else {
        throw new ValidationError('Either latitude/longitude or postal code is required');
      }
    }

    // Convert radius to miles for internal calculations if needed
    const radiusInMiles = distanceUnit === 'km' ? params.radius * 0.621371 : params.radius;

    // Get bounding box for initial filtering (always uses miles internally)
    const bbox = getBoundingBox(latitude, longitude, radiusInMiles, 'mi');

    // Build the query with country filter
    let queryText = `
      WITH doctor_availability AS (
        SELECT
          doctor_id,
          MIN(available_date || ' ' || available_time) as next_available_slot,
          MAX(last_verified) as last_verified
        FROM availability_slots
        WHERE available_date >= CURRENT_DATE
          AND is_booked = FALSE
        GROUP BY doctor_id
      ),
      doctor_insurance AS (
        SELECT
          di.doctor_id,
          array_agg(ip.name) as insurance_names
        FROM doctor_insurance di
        JOIN insurance_providers ip ON ip.id = di.insurance_id
        GROUP BY di.doctor_id
      )
      SELECT
        d.id,
        d.first_name,
        d.last_name,
        d.specialty_primary,
        d.practice_name,
        d.address_line1,
        d.address_line2,
        d.city,
        COALESCE(d.region, d.state) as region,
        d.state,
        COALESCE(d.postal_code, d.zip) as postal_code,
        d.zip,
        d.country_code,
        d.latitude,
        d.longitude,
        d.phone,
        d.accepts_new_patients,
        d.board_certified,
        d.credential_id,
        cs.system_name as credential_system,
        da.next_available_slot,
        da.last_verified,
        COALESCE(dins.insurance_names, ARRAY[]::text[]) as insurance_accepted,
        COUNT(*) OVER() as total_count,
        d.last_availability_report,
        COALESCE(d.availability_confidence, 0.5) as availability_confidence,
        COALESCE(d.report_count, 0) as report_count,
        CASE
          WHEN d.last_availability_report > NOW() - INTERVAL '1 day' THEN 'fresh'
          WHEN d.last_availability_report > NOW() - INTERVAL '7 days' THEN 'recent'
          WHEN d.last_availability_report > NOW() - INTERVAL '30 days' THEN 'stale'
          ELSE 'unverified'
        END as data_freshness
      FROM doctors d
      LEFT JOIN doctor_availability da ON da.doctor_id = d.id
      LEFT JOIN doctor_insurance dins ON dins.doctor_id = d.id
      LEFT JOIN healthcare_credential_systems cs ON cs.id = d.credential_system_id
      WHERE d.latitude BETWEEN $1 AND $2
        AND d.longitude BETWEEN $3 AND $4
        AND d.license_status = 'active'
        AND d.country_code = $5
    `;

    const queryParams: unknown[] = [
      bbox.minLat,
      bbox.maxLat,
      bbox.minLon,
      bbox.maxLon,
      countryCode,
    ];

    let paramIndex = 6;

    // Filter by specialty (optional)
    if (params.specialty) {
      queryText += ` AND LOWER(d.specialty_primary) LIKE LOWER($${paramIndex})`;
      queryParams.push(`%${params.specialty}%`);
      paramIndex++;
    }

    // Filter by accepts_new_patients
    if (params.accepts_new_patients !== undefined) {
      queryText += ` AND d.accepts_new_patients = $${paramIndex}`;
      queryParams.push(params.accepts_new_patients);
      paramIndex++;
    }

    // Filter by insurance
    if (params.insurance) {
      queryText += ` AND EXISTS (
        SELECT 1 FROM doctor_insurance di
        JOIN insurance_providers ip ON ip.id = di.insurance_id
        WHERE di.doctor_id = d.id
          AND (LOWER(ip.name) LIKE LOWER($${paramIndex}) OR ip.common_names && ARRAY[LOWER($${paramIndex})]::text[])
      )`;
      queryParams.push(`%${params.insurance}%`);
      paramIndex++;
    }

    // Add sorting
    switch (params.sort_by) {
      case 'next_available':
        queryText += ` ORDER BY da.next_available_slot ASC NULLS LAST`;
        break;
      case 'name':
        queryText += ` ORDER BY d.last_name ASC, d.first_name ASC`;
        break;
      case 'distance':
      default:
        queryText += ` ORDER BY d.last_name ASC`;
        break;
    }

    // Add pagination
    const offset = (params.page - 1) * params.limit;
    queryText += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(params.limit, offset);

    const result = await query<{
      id: string;
      first_name: string;
      last_name: string;
      specialty_primary: string;
      practice_name: string | null;
      address_line1: string | null;
      address_line2: string | null;
      city: string | null;
      region: string | null;
      state: string | null;
      postal_code: string | null;
      zip: string | null;
      country_code: string;
      latitude: string | null;
      longitude: string | null;
      phone: string | null;
      accepts_new_patients: boolean;
      board_certified: boolean;
      credential_id: string | null;
      credential_system: string | null;
      next_available_slot: string | null;
      last_verified: string | null;
      insurance_accepted: string[];
      total_count: string;
      last_availability_report: string | null;
      availability_confidence: string;
      report_count: string;
      data_freshness: string;
    }>(queryText, queryParams);

    // Calculate distances and filter by exact radius
    const doctors: DoctorSearchResult[] = result.rows
      .map((row) => {
        const docLat = row.latitude ? parseFloat(row.latitude) : null;
        const docLon = row.longitude ? parseFloat(row.longitude) : null;

        // Calculate distance in miles (internal)
        const distanceMiles =
          docLat && docLon
            ? haversineDistance(latitude!, longitude!, docLat, docLon, 'mi')
            : 999;

        // Convert to requested unit for display
        const distance = distanceUnit === 'km'
          ? convertDistance(distanceMiles, 'mi', 'km')
          : distanceMiles;

        return {
          id: row.id,
          name: `Dr. ${row.first_name} ${row.last_name}`,
          specialty: row.specialty_primary,
          practice_name: row.practice_name,
          address: {
            line1: row.address_line1,
            line2: row.address_line2,
            city: row.city,
            region: row.region,
            state: row.state,
            postal_code: row.postal_code,
            zip: row.zip,
            country_code: row.country_code,
          },
          distance,
          distance_unit: distanceUnit,
          // Legacy field for backward compatibility
          distance_miles: distanceMiles,
          phone: formatPhoneNumber(row.phone, countryCode),
          next_available: row.next_available_slot,
          last_verified: row.last_verified,
          accepts_new_patients: row.accepts_new_patients,
          insurance_accepted: row.insurance_accepted,
          board_certified: row.board_certified,
          credential_system: row.credential_system,
          credential_id: row.credential_id,
          // Crowdsourced data freshness
          data_freshness: row.data_freshness as 'fresh' | 'recent' | 'stale' | 'unverified',
          availability_confidence: parseFloat(row.availability_confidence),
          report_count: parseInt(row.report_count),
        };
      })
      .filter((doc) => doc.distance_miles <= radiusInMiles);

    // Sort by distance if needed
    if (params.sort_by === 'distance') {
      doctors.sort((a, b) => a.distance - b.distance);
    }

    const total = parseInt(result.rows[0]?.total_count || '0', 10);

    const response: PaginatedResponse<DoctorSearchResult> = {
      results: doctors,
      total,
      page: params.page,
      pages: Math.ceil(total / params.limit),
      limit: params.limit,
    };

    // Cache the results (5-minute TTL)
    cacheService.set(cacheKey, response, CACHE_TTL.DOCTOR_SEARCH).catch((err) => {
      logger.warn({ err, cacheKey }, 'Failed to cache search results');
    });

    return response;
  }

  /**
   * Get a single doctor by ID with full details
   */
  async getDoctorById(id: string): Promise<Doctor & {
    availability: Array<{
      date: string;
      time: string;
      slot_type: string;
      is_booked: boolean;
    }>;
    insurance: string[];
  }> {
    const doctorResult = await query<Doctor>(
      `SELECT d.*, cs.system_name as credential_system_name
       FROM doctors d
       LEFT JOIN healthcare_credential_systems cs ON cs.id = d.credential_system_id
       WHERE d.id = $1`,
      [id]
    );

    if (doctorResult.rows.length === 0) {
      throw new NotFoundError('Doctor');
    }

    const doctor = doctorResult.rows[0];

    // Get availability
    const availabilityResult = await query<{
      available_date: string;
      available_time: string;
      slot_type: string;
      is_booked: boolean;
    }>(
      `SELECT available_date, available_time, slot_type, is_booked
       FROM availability_slots
       WHERE doctor_id = $1
         AND available_date >= CURRENT_DATE
       ORDER BY available_date, available_time
       LIMIT 50`,
      [id]
    );

    // Get insurance
    const insuranceResult = await query<{ name: string }>(
      `SELECT ip.name
       FROM doctor_insurance di
       JOIN insurance_providers ip ON ip.id = di.insurance_id
       WHERE di.doctor_id = $1`,
      [id]
    );

    return {
      ...doctor,
      availability: availabilityResult.rows.map((row) => ({
        date: row.available_date,
        time: row.available_time,
        slot_type: row.slot_type,
        is_booked: row.is_booked,
      })),
      insurance: insuranceResult.rows.map((row) => row.name),
    };
  }

  /**
   * Get a doctor by NPI (US only)
   */
  async getDoctorByNpi(npi: string): Promise<Doctor | null> {
    const result = await query<Doctor>(
      `SELECT * FROM doctors WHERE npi = $1`,
      [npi]
    );

    return result.rows[0] || null;
  }

  /**
   * Get a doctor by credential ID and system
   */
  async getDoctorByCredential(credentialId: string, systemCode: string): Promise<Doctor | null> {
    const result = await query<Doctor>(
      `SELECT d.*
       FROM doctors d
       JOIN healthcare_credential_systems cs ON cs.id = d.credential_system_id
       WHERE d.credential_id = $1 AND cs.system_code = $2`,
      [credentialId, systemCode]
    );

    return result.rows[0] || null;
  }

  /**
   * Create a new doctor
   */
  async createDoctor(data: CreateDoctor): Promise<Doctor> {
    // Normalize region/state and postal_code/zip
    const region = data.region || data.state;
    const postalCode = data.postal_code || data.zip;

    const result = await query<Doctor>(
      `INSERT INTO doctors (
        country_code, credential_system_id, credential_id, npi,
        first_name, last_name, specialty_primary, specialty_secondary,
        phone, phone_country_code, email, practice_name,
        address_line1, address_line2, city, region, state, postal_code, zip,
        latitude, longitude, license_number, license_region, license_state,
        license_status, license_expiry, board_certified, years_experience,
        accepts_new_patients, profile_image_url, bio, languages
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19,
        $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32
      ) RETURNING *`,
      [
        data.country_code || 'US',
        data.credential_system_id || null,
        data.credential_id || null,
        data.npi || null,
        data.first_name,
        data.last_name,
        data.specialty_primary,
        data.specialty_secondary || null,
        data.phone || null,
        data.phone_country_code || null,
        data.email || null,
        data.practice_name || null,
        data.address_line1 || null,
        data.address_line2 || null,
        data.city || null,
        region || null,
        data.state || null,
        postalCode || null,
        data.zip || null,
        data.latitude || null,
        data.longitude || null,
        data.license_number || null,
        data.license_region || null,
        data.license_state || null,
        data.license_status || 'active',
        data.license_expiry || null,
        data.board_certified ?? false,
        data.years_experience || null,
        data.accepts_new_patients ?? true,
        data.profile_image_url || null,
        data.bio || null,
        data.languages || null,
      ]
    );

    return result.rows[0];
  }

  /**
   * Update a doctor
   */
  async updateDoctor(id: string, data: Partial<CreateDoctor>): Promise<Doctor> {
    // Build dynamic update query
    const updates: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        updates.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    }

    if (updates.length === 0) {
      throw new ValidationError('No fields to update');
    }

    values.push(id);

    const result = await query<Doctor>(
      `UPDATE doctors SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Doctor');
    }

    return result.rows[0];
  }

  /**
   * Bulk import doctors (international support)
   */
  async bulkImportDoctors(doctors: BulkImportDoctor[]): Promise<{
    imported: number;
    updated: number;
    errors: Array<{ identifier: string; error: string }>;
  }> {
    const results = {
      imported: 0,
      updated: 0,
      errors: [] as Array<{ identifier: string; error: string }>,
    };

    await transaction(async (client) => {
      for (const doctor of doctors) {
        try {
          // Check if doctor exists by NPI (for US) or credential_id
          let existing = null;
          if (doctor.npi) {
            const existingResult = await client.query(
              `SELECT id FROM doctors WHERE npi = $1`,
              [doctor.npi]
            );
            existing = existingResult.rows[0];
          } else if (doctor.credential_id && doctor.credential_system_code) {
            const existingResult = await client.query(
              `SELECT d.id FROM doctors d
               JOIN healthcare_credential_systems cs ON cs.id = d.credential_system_id
               WHERE d.credential_id = $1 AND cs.system_code = $2`,
              [doctor.credential_id, doctor.credential_system_code]
            );
            existing = existingResult.rows[0];
          }

          // Normalize region/state and postal_code/zip
          const region = doctor.region || doctor.state;
          const postalCode = doctor.postal_code || doctor.zip;
          const countryCode = doctor.country_code || 'US';

          // Geocode if no coordinates provided
          let latitude = doctor.latitude;
          let longitude = doctor.longitude;
          if (!latitude || !longitude) {
            if (postalCode) {
              try {
                const coords = await getCoordinatesForPostalCode(postalCode, countryCode);
                if (coords) {
                  latitude = coords.lat;
                  longitude = coords.lon;
                } else if (countryCode === 'US') {
                  // Fallback to legacy ZIP lookup
                  const zipCoords = getCoordinatesForZip(postalCode);
                  if (zipCoords) {
                    latitude = zipCoords.lat;
                    longitude = zipCoords.lon;
                  }
                }
              } catch (geoError) {
                logger.warn({ postalCode, countryCode, err: geoError }, 'Failed to geocode postal code');
              }
            }
          }

          if (existing) {
            // Update existing doctor
            await client.query(
              `UPDATE doctors SET
                first_name = $1, last_name = $2, specialty_primary = $3,
                specialty_secondary = $4, phone = $5, email = $6,
                practice_name = $7, address_line1 = $8, address_line2 = $9,
                city = $10, region = $11, state = $12, postal_code = $13, zip = $14,
                latitude = $15, longitude = $16, license_number = $17,
                license_region = $18, license_state = $19,
                board_certified = COALESCE($20, board_certified),
                years_experience = COALESCE($21, years_experience),
                accepts_new_patients = COALESCE($22, accepts_new_patients),
                updated_at = CURRENT_TIMESTAMP
              WHERE id = $23`,
              [
                doctor.first_name,
                doctor.last_name,
                doctor.specialty_primary,
                doctor.specialty_secondary || null,
                doctor.phone || null,
                doctor.email || null,
                doctor.practice_name || null,
                doctor.address_line1 || null,
                doctor.address_line2 || null,
                doctor.city || null,
                region || null,
                doctor.state || null,
                postalCode || null,
                doctor.zip || null,
                latitude || null,
                longitude || null,
                doctor.license_number || null,
                doctor.license_region || null,
                doctor.license_state || null,
                doctor.board_certified,
                doctor.years_experience || null,
                doctor.accepts_new_patients,
                existing.id,
              ]
            );
            results.updated++;
          } else {
            // Get credential system ID if provided
            let credentialSystemId = null;
            if (doctor.credential_system_code && doctor.country_code) {
              const csResult = await client.query(
                `SELECT id FROM healthcare_credential_systems WHERE system_code = $1 AND country_code = $2`,
                [doctor.credential_system_code, doctor.country_code]
              );
              credentialSystemId = csResult.rows[0]?.id || null;
            }

            // Insert new doctor
            await client.query(
              `INSERT INTO doctors (
                country_code, credential_system_id, credential_id, npi,
                first_name, last_name, specialty_primary, specialty_secondary,
                phone, phone_country_code, email, practice_name,
                address_line1, address_line2, city, region, state, postal_code, zip,
                latitude, longitude, license_number, license_region, license_state,
                board_certified, years_experience, accepts_new_patients
              ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19,
                $20, $21, $22, $23, $24, $25, $26, $27
              )`,
              [
                countryCode,
                credentialSystemId,
                doctor.credential_id || null,
                doctor.npi || null,
                doctor.first_name,
                doctor.last_name,
                doctor.specialty_primary,
                doctor.specialty_secondary || null,
                doctor.phone || null,
                doctor.phone_country_code || null,
                doctor.email || null,
                doctor.practice_name || null,
                doctor.address_line1 || null,
                doctor.address_line2 || null,
                doctor.city || null,
                region || null,
                doctor.state || null,
                postalCode || null,
                doctor.zip || null,
                latitude || null,
                longitude || null,
                doctor.license_number || null,
                doctor.license_region || null,
                doctor.license_state || null,
                doctor.board_certified ?? false,
                doctor.years_experience || null,
                doctor.accepts_new_patients ?? true,
              ]
            );
            results.imported++;
          }
        } catch (error) {
          const identifier = doctor.npi || doctor.credential_id || `${doctor.first_name} ${doctor.last_name}`;
          logger.error({ err: error, identifier }, 'Error importing doctor');
          results.errors.push({
            identifier,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }
    });

    return results;
  }

  /**
   * Get list of specialties
   */
  async getSpecialties(): Promise<Array<{ name: string; category: string }>> {
    const result = await query<{ name: string; category: string }>(
      `SELECT name, category FROM specialties ORDER BY category, name`
    );
    return result.rows;
  }

  /**
   * Get list of insurance providers (optionally filtered by country)
   */
  async getInsuranceProviders(countryCode?: string): Promise<Array<{ id: number; name: string }>> {
    if (countryCode) {
      const result = await query<{ id: number; name: string }>(
        `SELECT id, name FROM insurance_providers WHERE country_code = $1 ORDER BY name`,
        [countryCode]
      );
      return result.rows;
    }

    const result = await query<{ id: number; name: string }>(
      `SELECT id, name FROM insurance_providers ORDER BY name`
    );
    return result.rows;
  }

  /**
   * Get doctors by country
   */
  async getDoctorsByCountry(countryCode: string, page: number = 1, limit: number = 20): Promise<PaginatedResponse<Doctor>> {
    const offset = (page - 1) * limit;

    const result = await query<Doctor & { total_count: string }>(
      `SELECT *, COUNT(*) OVER() as total_count
       FROM doctors
       WHERE country_code = $1 AND license_status = 'active'
       ORDER BY last_name, first_name
       LIMIT $2 OFFSET $3`,
      [countryCode, limit, offset]
    );

    const total = parseInt(result.rows[0]?.total_count || '0', 10);

    return {
      results: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    };
  }
}

export const doctorService = new DoctorService();
