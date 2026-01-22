import { query } from '../config/database.js';
import {
  AvailabilitySlot,
  CreateAvailabilitySlot,
  AvailabilityCheck,
} from '../types/index.js';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export class AvailabilityService {
  /**
   * Get availability for a doctor
   */
  async getAvailability(
    doctorId: string,
    options: {
      startDate?: string;
      endDate?: string;
      slotType?: string;
      includeBooked?: boolean;
    } = {}
  ): Promise<AvailabilitySlot[]> {
    let queryText = `
      SELECT * FROM availability_slots
      WHERE doctor_id = $1
        AND available_date >= COALESCE($2::date, CURRENT_DATE)
    `;
    const params: unknown[] = [doctorId, options.startDate || null];

    let paramIndex = 3;

    if (options.endDate) {
      queryText += ` AND available_date <= $${paramIndex}`;
      params.push(options.endDate);
      paramIndex++;
    }

    if (options.slotType) {
      queryText += ` AND slot_type = $${paramIndex}`;
      params.push(options.slotType);
      paramIndex++;
    }

    if (!options.includeBooked) {
      queryText += ` AND is_booked = FALSE`;
    }

    queryText += ` ORDER BY available_date, available_time LIMIT 100`;

    const result = await query<AvailabilitySlot>(queryText, params);
    return result.rows;
  }

  /**
   * Create a new availability slot
   */
  async createSlot(data: CreateAvailabilitySlot): Promise<AvailabilitySlot> {
    const result = await query<AvailabilitySlot>(
      `INSERT INTO availability_slots (
        doctor_id, available_date, available_time, slot_type,
        is_booked, last_verified, verification_method
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (doctor_id, available_date, available_time)
      DO UPDATE SET
        slot_type = EXCLUDED.slot_type,
        is_booked = EXCLUDED.is_booked,
        last_verified = EXCLUDED.last_verified,
        verification_method = EXCLUDED.verification_method,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *`,
      [
        data.doctor_id,
        data.available_date,
        data.available_time,
        data.slot_type || 'new_patient',
        data.is_booked ?? false,
        data.last_verified || new Date().toISOString(),
        data.verification_method || 'manual',
      ]
    );

    return result.rows[0];
  }

  /**
   * Create multiple availability slots at once
   */
  async createSlots(slots: CreateAvailabilitySlot[]): Promise<{
    created: number;
    errors: Array<{ slot: CreateAvailabilitySlot; error: string }>;
  }> {
    const results = {
      created: 0,
      errors: [] as Array<{ slot: CreateAvailabilitySlot; error: string }>,
    };

    for (const slot of slots) {
      try {
        await this.createSlot(slot);
        results.created++;
      } catch (error) {
        logger.error({ err: error, slot }, 'Error creating availability slot');
        results.errors.push({
          slot,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * Update a slot
   */
  async updateSlot(
    id: string,
    data: Partial<CreateAvailabilitySlot>
  ): Promise<AvailabilitySlot> {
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
      throw new Error('No fields to update');
    }

    values.push(id);

    const result = await query<AvailabilitySlot>(
      `UPDATE availability_slots
       SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramIndex}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Availability slot');
    }

    return result.rows[0];
  }

  /**
   * Mark a slot as booked
   */
  async markSlotBooked(id: string): Promise<AvailabilitySlot> {
    return this.updateSlot(id, { is_booked: true });
  }

  /**
   * Delete a slot
   */
  async deleteSlot(id: string): Promise<void> {
    const result = await query(
      `DELETE FROM availability_slots WHERE id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      throw new NotFoundError('Availability slot');
    }
  }

  /**
   * Record an availability check
   */
  async recordCheck(data: AvailabilityCheck): Promise<{
    check_id: string;
    slots_created: number;
  }> {
    // Insert the check record
    const checkResult = await query<{ id: string }>(
      `INSERT INTO availability_checks (
        doctor_id, next_available, response_received, notes, checked_by
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING id`,
      [
        data.doctor_id,
        data.next_available || null,
        data.next_available !== null,
        data.notes || null,
        data.method || 'manual',
      ]
    );

    let slotsCreated = 0;

    // If next_available is provided, create or update the slot
    if (data.next_available) {
      try {
        // Parse the date and time
        const nextAvailable = new Date(data.next_available);
        const date = nextAvailable.toISOString().split('T')[0];
        const time = nextAvailable.toTimeString().split(' ')[0];

        await this.createSlot({
          doctor_id: data.doctor_id,
          available_date: date,
          available_time: time,
          slot_type: 'new_patient',
          is_booked: false,
          last_verified: new Date().toISOString(),
          verification_method: data.method || 'manual',
        });
        slotsCreated = 1;
      } catch (error) {
        logger.error({ err: error, data }, 'Error creating slot from check');
      }
    }

    return {
      check_id: checkResult.rows[0].id,
      slots_created: slotsCreated,
    };
  }

  /**
   * Get doctors that need availability updates
   * Priority: never checked > oldest checked > recently checked
   */
  async getDoctorsNeedingUpdate(limit: number = 50): Promise<
    Array<{
      id: string;
      name: string;
      phone: string | null;
      specialty: string;
      last_checked: string | null;
      days_since_check: number | null;
    }>
  > {
    const result = await query<{
      id: string;
      first_name: string;
      last_name: string;
      phone: string | null;
      specialty_primary: string;
      last_checked: string | null;
      days_since_check: number | null;
    }>(
      `SELECT
        d.id,
        d.first_name,
        d.last_name,
        d.phone,
        d.specialty_primary,
        MAX(ac.check_date) as last_checked,
        EXTRACT(DAY FROM CURRENT_TIMESTAMP - MAX(ac.check_date))::integer as days_since_check
      FROM doctors d
      LEFT JOIN availability_checks ac ON ac.doctor_id = d.id
      WHERE d.license_status = 'active'
        AND d.accepts_new_patients = TRUE
        AND d.phone IS NOT NULL
      GROUP BY d.id
      ORDER BY
        MAX(ac.check_date) IS NULL DESC,
        MAX(ac.check_date) ASC
      LIMIT $1`,
      [limit]
    );

    return result.rows.map((row) => ({
      id: row.id,
      name: `Dr. ${row.first_name} ${row.last_name}`,
      phone: row.phone,
      specialty: row.specialty_primary,
      last_checked: row.last_checked,
      days_since_check: row.days_since_check,
    }));
  }

  /**
   * Get check history for a doctor
   */
  async getCheckHistory(
    doctorId: string,
    limit: number = 20
  ): Promise<
    Array<{
      id: string;
      check_date: string;
      next_available: string | null;
      response_received: boolean;
      notes: string | null;
      checked_by: string;
    }>
  > {
    const result = await query<{
      id: string;
      check_date: string;
      next_available: string | null;
      response_received: boolean;
      notes: string | null;
      checked_by: string;
    }>(
      `SELECT id, check_date, next_available, response_received, notes, checked_by
       FROM availability_checks
       WHERE doctor_id = $1
       ORDER BY check_date DESC
       LIMIT $2`,
      [doctorId, limit]
    );

    return result.rows;
  }
}

export const availabilityService = new AvailabilityService();
