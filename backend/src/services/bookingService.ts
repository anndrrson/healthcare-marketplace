import { query } from '../config/database.js';
import {
  BookingRequest,
  CreateBooking,
  UpdateBooking,
  PaginatedResponse,
} from '../types/index.js';
import { NotFoundError } from '../utils/errors.js';
import { emailService } from './emailService.js';
import { logger } from '../utils/logger.js';

export class BookingService {
  /**
   * Create a new booking request
   */
  async createBooking(data: CreateBooking): Promise<BookingRequest> {
    // First check if the doctor exists
    const doctorResult = await query<{
      id: string;
      first_name: string;
      last_name: string;
      practice_name: string;
    }>(
      `SELECT id, first_name, last_name, practice_name FROM doctors WHERE id = $1`,
      [data.doctor_id]
    );

    if (doctorResult.rows.length === 0) {
      throw new NotFoundError('Doctor');
    }

    const doctor = doctorResult.rows[0];

    // Create the booking
    const result = await query<BookingRequest>(
      `INSERT INTO booking_requests (
        doctor_id, patient_name, patient_phone, patient_email,
        insurance_provider, preferred_dates, reason_for_visit, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
      RETURNING *`,
      [
        data.doctor_id,
        data.patient_name,
        data.patient_phone,
        data.patient_email,
        data.insurance_provider || null,
        JSON.stringify(data.preferred_dates),
        data.reason_for_visit,
      ]
    );

    const booking = result.rows[0];

    // Send confirmation email
    try {
      await emailService.sendBookingConfirmation({
        to: data.patient_email,
        patientName: data.patient_name,
        doctorName: `Dr. ${doctor.first_name} ${doctor.last_name}`,
        practiceName: doctor.practice_name || 'the practice',
        preferredDates: data.preferred_dates,
        bookingId: booking.id,
      });
    } catch (error) {
      logger.error({ err: error, bookingId: booking.id }, 'Failed to send booking confirmation email');
    }

    return booking;
  }

  /**
   * Get a booking by ID
   */
  async getBookingById(id: string): Promise<
    BookingRequest & {
      doctor_name: string;
      doctor_phone: string | null;
      practice_name: string | null;
    }
  > {
    const result = await query<
      BookingRequest & {
        doctor_name: string;
        doctor_phone: string | null;
        practice_name: string | null;
      }
    >(
      `SELECT
        br.*,
        CONCAT('Dr. ', d.first_name, ' ', d.last_name) as doctor_name,
        d.phone as doctor_phone,
        d.practice_name
      FROM booking_requests br
      JOIN doctors d ON d.id = br.doctor_id
      WHERE br.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Booking request');
    }

    return result.rows[0];
  }

  /**
   * Get bookings with optional filtering and pagination
   */
  async getBookings(options: {
    status?: string;
    doctorId?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<
    PaginatedResponse<
      BookingRequest & {
        doctor_name: string;
        practice_name: string | null;
      }
    >
  > {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const offset = (page - 1) * limit;

    let queryText = `
      SELECT
        br.*,
        CONCAT('Dr. ', d.first_name, ' ', d.last_name) as doctor_name,
        d.practice_name,
        COUNT(*) OVER() as total_count
      FROM booking_requests br
      JOIN doctors d ON d.id = br.doctor_id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    let paramIndex = 1;

    if (options.status) {
      queryText += ` AND br.status = $${paramIndex}`;
      params.push(options.status);
      paramIndex++;
    }

    if (options.doctorId) {
      queryText += ` AND br.doctor_id = $${paramIndex}`;
      params.push(options.doctorId);
      paramIndex++;
    }

    queryText += ` ORDER BY br.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await query<
      BookingRequest & {
        doctor_name: string;
        practice_name: string | null;
        total_count: string;
      }
    >(queryText, params);

    const total = parseInt(result.rows[0]?.total_count || '0', 10);

    return {
      results: result.rows,
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    };
  }

  /**
   * Update a booking
   */
  async updateBooking(id: string, data: UpdateBooking): Promise<BookingRequest> {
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

    const result = await query<BookingRequest>(
      `UPDATE booking_requests
       SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramIndex}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Booking request');
    }

    const booking = result.rows[0];

    // If status changed to confirmed, send notification
    if (data.status === 'confirmed' && data.booked_slot_time) {
      try {
        await emailService.sendBookingStatusUpdate({
          to: booking.patient_email,
          patientName: booking.patient_name,
          status: 'confirmed',
          appointmentTime: data.booked_slot_time,
          bookingId: booking.id,
        });
      } catch (error) {
        logger.error({ err: error, bookingId: booking.id }, 'Failed to send status update email');
      }
    }

    return booking;
  }

  /**
   * Get recent bookings for dashboard
   */
  async getRecentBookings(limit: number = 10): Promise<
    Array<{
      id: string;
      patient_name: string;
      doctor_name: string;
      status: string;
      created_at: string;
    }>
  > {
    const result = await query<{
      id: string;
      patient_name: string;
      doctor_name: string;
      status: string;
      created_at: string;
    }>(
      `SELECT
        br.id,
        br.patient_name,
        CONCAT('Dr. ', d.first_name, ' ', d.last_name) as doctor_name,
        br.status,
        br.created_at
      FROM booking_requests br
      JOIN doctors d ON d.id = br.doctor_id
      ORDER BY br.created_at DESC
      LIMIT $1`,
      [limit]
    );

    return result.rows;
  }

  /**
   * Get booking conversion statistics
   */
  async getBookingStats(): Promise<{
    total: number;
    pending: number;
    confirmed: number;
    cancelled: number;
    completed: number;
    conversion_rate: number;
  }> {
    const result = await query<{
      status: string;
      count: string;
    }>(
      `SELECT status, COUNT(*) as count
       FROM booking_requests
       GROUP BY status`
    );

    const stats = {
      total: 0,
      pending: 0,
      confirmed: 0,
      cancelled: 0,
      completed: 0,
      conversion_rate: 0,
    };

    for (const row of result.rows) {
      const count = parseInt(row.count, 10);
      stats.total += count;
      switch (row.status) {
        case 'pending':
          stats.pending = count;
          break;
        case 'confirmed':
          stats.confirmed = count;
          break;
        case 'cancelled':
          stats.cancelled = count;
          break;
        case 'completed':
          stats.completed = count;
          break;
      }
    }

    // Calculate conversion rate (confirmed + completed) / total
    if (stats.total > 0) {
      stats.conversion_rate = Math.round(
        ((stats.confirmed + stats.completed) / stats.total) * 100
      );
    }

    return stats;
  }
}

export const bookingService = new BookingService();
