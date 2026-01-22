import { Request, Response } from 'express';
import { bookingService } from '../services/bookingService.js';
import { CreateBookingSchema, UpdateBookingSchema } from '../types/index.js';
import { z } from 'zod';

const GetBookingsQuerySchema = z.object({
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed']).optional(),
  doctor_id: z.string().uuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export class BookingController {
  /**
   * Create a new booking request
   * POST /api/bookings
   */
  async createBooking(req: Request, res: Response): Promise<void> {
    const data = CreateBookingSchema.parse(req.body);
    const booking = await bookingService.createBooking(data);

    res.status(201).json({
      message: 'Booking request submitted successfully',
      booking,
    });
  }

  /**
   * Get a booking by ID
   * GET /api/bookings/:id
   */
  async getBookingById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const booking = await bookingService.getBookingById(id);

    res.json(booking);
  }

  /**
   * Get bookings (admin only)
   * GET /api/bookings
   */
  async getBookings(req: Request, res: Response): Promise<void> {
    const query = GetBookingsQuerySchema.parse(req.query);

    const bookings = await bookingService.getBookings({
      status: query.status,
      doctorId: query.doctor_id,
      page: query.page,
      limit: query.limit,
    });

    res.json(bookings);
  }

  /**
   * Update a booking (admin only)
   * PATCH /api/bookings/:id
   */
  async updateBooking(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const data = UpdateBookingSchema.parse(req.body);
    const booking = await bookingService.updateBooking(id, data);

    res.json({
      message: 'Booking updated successfully',
      booking,
    });
  }

  /**
   * Get booking statistics (admin only)
   * GET /api/bookings/stats
   */
  async getBookingStats(_req: Request, res: Response): Promise<void> {
    const stats = await bookingService.getBookingStats();
    res.json(stats);
  }
}

export const bookingController = new BookingController();
