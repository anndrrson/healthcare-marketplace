import { Request, Response } from 'express';
import { doctorService } from '../services/doctorService.js';
import { analyticsService } from '../services/analyticsService.js';
import { DoctorSearchSchema, CreateDoctorSchema, BulkImportSchema } from '../types/index.js';

export class DoctorController {
  /**
   * Search for doctors
   * GET /api/doctors/search
   */
  async searchDoctors(req: Request, res: Response): Promise<void> {
    const params = DoctorSearchSchema.parse(req.query);

    const results = await doctorService.searchDoctors(params);

    // Record the search for analytics (async, don't wait)
    analyticsService.recordSearch({
      specialty: params.specialty,
      zip: params.zip,
      latitude: params.latitude,
      longitude: params.longitude,
      radius: params.radius,
      results_count: results.total,
      user_agent: req.headers['user-agent'],
      ip_address: req.ip || req.socket.remoteAddress,
    }).catch(() => {
      // Silently fail - analytics shouldn't block the response
    });

    res.json(results);
  }

  /**
   * Get doctor by ID
   * GET /api/doctors/:id
   */
  async getDoctorById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const doctor = await doctorService.getDoctorById(id);
    res.json(doctor);
  }

  /**
   * Get list of specialties
   * GET /api/doctors/specialties
   */
  async getSpecialties(_req: Request, res: Response): Promise<void> {
    const specialties = await doctorService.getSpecialties();
    res.json(specialties);
  }

  /**
   * Get list of insurance providers
   * GET /api/doctors/insurance
   */
  async getInsuranceProviders(_req: Request, res: Response): Promise<void> {
    const providers = await doctorService.getInsuranceProviders();
    res.json(providers);
  }

  /**
   * Create a new doctor (admin only)
   * POST /api/doctors
   */
  async createDoctor(req: Request, res: Response): Promise<void> {
    const data = CreateDoctorSchema.parse(req.body);
    const doctor = await doctorService.createDoctor(data);
    res.status(201).json(doctor);
  }

  /**
   * Update a doctor (admin only)
   * PATCH /api/doctors/:id
   */
  async updateDoctor(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const data = CreateDoctorSchema.partial().parse(req.body);
    const doctor = await doctorService.updateDoctor(id, data);
    res.json(doctor);
  }

  /**
   * Bulk import doctors (admin only)
   * POST /api/doctors/bulk-import
   */
  async bulkImportDoctors(req: Request, res: Response): Promise<void> {
    const { doctors } = BulkImportSchema.parse(req.body);
    const result = await doctorService.bulkImportDoctors(doctors);
    res.status(201).json({
      message: 'Bulk import completed',
      ...result,
    });
  }
}

export const doctorController = new DoctorController();
