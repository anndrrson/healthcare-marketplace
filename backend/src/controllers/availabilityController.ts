import { Request, Response } from 'express';
import { availabilityService } from '../services/availabilityService.js';
import { AvailabilityCheckSchema, CreateAvailabilitySlotSchema } from '../types/index.js';
import { z } from 'zod';

const GetAvailabilityQuerySchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  slot_type: z.enum(['new_patient', 'follow_up', 'urgent']).optional(),
  include_booked: z.coerce.boolean().optional(),
});

const CreateSlotsSchema = z.object({
  slots: z.array(CreateAvailabilitySlotSchema).min(1).max(100),
});

export class AvailabilityController {
  /**
   * Get availability for a doctor
   * GET /api/availability/:doctorId
   */
  async getAvailability(req: Request, res: Response): Promise<void> {
    const { doctorId } = req.params;
    const query = GetAvailabilityQuerySchema.parse(req.query);

    const availability = await availabilityService.getAvailability(doctorId, {
      startDate: query.start_date,
      endDate: query.end_date,
      slotType: query.slot_type,
      includeBooked: query.include_booked,
    });

    res.json({
      doctor_id: doctorId,
      slots: availability,
    });
  }

  /**
   * Record an availability check (admin only)
   * POST /api/availability/check
   */
  async recordCheck(req: Request, res: Response): Promise<void> {
    const data = AvailabilityCheckSchema.parse(req.body);
    const result = await availabilityService.recordCheck(data);

    res.status(201).json({
      message: 'Availability check recorded',
      ...result,
    });
  }

  /**
   * Create availability slot(s) (admin only)
   * POST /api/availability/slots
   */
  async createSlots(req: Request, res: Response): Promise<void> {
    const { slots } = CreateSlotsSchema.parse(req.body);
    const result = await availabilityService.createSlots(slots);

    res.status(201).json({
      message: 'Slots created',
      ...result,
    });
  }

  /**
   * Update a slot (admin only)
   * PATCH /api/availability/slots/:id
   */
  async updateSlot(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const data = CreateAvailabilitySlotSchema.partial().parse(req.body);
    const slot = await availabilityService.updateSlot(id, data);

    res.json(slot);
  }

  /**
   * Delete a slot (admin only)
   * DELETE /api/availability/slots/:id
   */
  async deleteSlot(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    await availabilityService.deleteSlot(id);

    res.status(204).send();
  }

  /**
   * Get doctors needing availability updates (admin only)
   * GET /api/availability/needs-update
   */
  async getDoctorsNeedingUpdate(req: Request, res: Response): Promise<void> {
    const limit = req.query.limit
      ? parseInt(req.query.limit as string, 10)
      : 50;

    const doctors = await availabilityService.getDoctorsNeedingUpdate(limit);

    res.json({
      doctors,
      total: doctors.length,
    });
  }

  /**
   * Get check history for a doctor (admin only)
   * GET /api/availability/history/:doctorId
   */
  async getCheckHistory(req: Request, res: Response): Promise<void> {
    const { doctorId } = req.params;
    const limit = req.query.limit
      ? parseInt(req.query.limit as string, 10)
      : 20;

    const history = await availabilityService.getCheckHistory(doctorId, limit);

    res.json({
      doctor_id: doctorId,
      checks: history,
    });
  }
}

export const availabilityController = new AvailabilityController();
