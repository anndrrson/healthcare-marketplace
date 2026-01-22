/**
 * Test Server with Mock Database
 * Run this to test the API without PostgreSQL/Redis
 */

import express from 'express';
import cors from 'cors';
import { mockDoctorService } from './services/mockDoctorService.js';
import { mockDb } from './config/mockDatabase.js';
import { DoctorSearchSchema, CreateBookingSchema } from './types/index.js';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    mode: 'mock',
    services: {
      database: 'mock (in-memory)',
      redis: 'mock (disabled)',
    },
  });
});

// Doctor search
app.get('/api/doctors/search', async (req, res) => {
  try {
    const params = DoctorSearchSchema.parse(req.query);
    const results = await mockDoctorService.searchDoctors(params);

    // Record search for analytics
    mockDb.recordSearch({
      specialty: params.specialty,
      zip: params.zip,
      results_count: results.total,
    });

    res.json(results);
  } catch (error) {
    console.error('Search error:', error);
    res.status(400).json({
      error: {
        message: error instanceof Error ? error.message : 'Invalid search parameters',
        code: 'VALIDATION_ERROR',
      },
    });
  }
});

// Get specialties (must be before :id route)
app.get('/api/doctors/specialties', async (_req, res) => {
  const specialties = await mockDoctorService.getSpecialties();
  res.json(specialties);
});

// Get insurance providers (must be before :id route)
app.get('/api/doctors/insurance', async (_req, res) => {
  const insurance = await mockDoctorService.getInsuranceProviders();
  res.json(insurance);
});

// Get doctor by ID (must be after specific routes)
app.get('/api/doctors/:id', async (req, res) => {
  try {
    const doctor = await mockDoctorService.getDoctorById(req.params.id);
    res.json(doctor);
  } catch (error) {
    res.status(404).json({
      error: {
        message: 'Doctor not found',
        code: 'NOT_FOUND',
      },
    });
  }
});

// Get availability
app.get('/api/availability/:doctorId', (req, res) => {
  const slots = mockDb.getAvailability(req.params.doctorId);
  res.json({
    doctor_id: req.params.doctorId,
    slots: slots.filter((s: any) => !s.is_booked),
  });
});

// Create booking
app.post('/api/bookings', (req, res): void => {
  try {
    const data = CreateBookingSchema.parse(req.body);

    // Verify doctor exists
    const doctor = mockDb.getDoctor(data.doctor_id);
    if (!doctor) {
      res.status(404).json({
        error: { message: 'Doctor not found', code: 'NOT_FOUND' },
      });
      return;
    }

    const booking = mockDb.addBooking({
      ...data,
      status: 'pending',
    });

    res.status(201).json({
      message: 'Booking request submitted successfully',
      booking: {
        ...booking,
        doctor_name: `Dr. ${doctor.first_name} ${doctor.last_name}`,
        practice_name: doctor.practice_name,
      },
    });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(400).json({
      error: {
        message: error instanceof Error ? error.message : 'Invalid booking data',
        code: 'VALIDATION_ERROR',
      },
    });
  }
});

// Get bookings (admin)
app.get('/api/bookings', (_req, res) => {
  const bookings = mockDb.getBookings();
  res.json({
    results: bookings,
    total: bookings.length,
    page: 1,
    pages: 1,
    limit: 20,
  });
});

// Get booking by ID
app.get('/api/bookings/:id', (req, res): void => {
  const booking = mockDb.getBooking(req.params.id);
  if (!booking) {
    res.status(404).json({
      error: { message: 'Booking not found', code: 'NOT_FOUND' },
    });
    return;
  }

  const doctor = mockDb.getDoctor(booking.doctor_id);
  res.json({
    ...booking,
    doctor_name: doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : 'Unknown',
    practice_name: doctor?.practice_name,
  });
});

// Update booking (admin)
app.patch('/api/bookings/:id', (req, res): void => {
  const updated = mockDb.updateBooking(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({
      error: { message: 'Booking not found', code: 'NOT_FOUND' },
    });
    return;
  }
  res.json({ message: 'Booking updated', booking: updated });
});

// Dashboard metrics (admin)
app.get('/api/analytics/dashboard', (_req, res) => {
  const doctors = mockDb.getDoctors();
  const bookings = mockDb.getBookings();

  res.json({
    total_doctors: doctors.length,
    searches_24h: mockDb.getSearchCount(),
    searches_7d: mockDb.getSearchCount(),
    searches_30d: mockDb.getSearchCount(),
    popular_specialties: [
      { specialty: 'Family Medicine', count: 45 },
      { specialty: 'Cardiology', count: 32 },
      { specialty: 'Dermatology', count: 28 },
    ],
    popular_locations: [
      { city: 'New York', state: 'NY', count: 120 },
    ],
    booking_conversion_rate: 45,
    doctors_needing_update: doctors.length,
    pending_bookings: bookings.filter((b: any) => b.status === 'pending').length,
    recent_bookings: bookings.slice(0, 5).map((b: any) => {
      const doctor = mockDb.getDoctor(b.doctor_id);
      return {
        ...b,
        doctor_name: doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : 'Unknown',
      };
    }),
  });
});

// Doctors needing update (admin)
app.get('/api/availability/needs-update', (_req, res) => {
  const doctors = mockDb.getDoctors().slice(0, 10);
  res.json({
    doctors: doctors.map((d: any) => ({
      id: d.id,
      name: `Dr. ${d.first_name} ${d.last_name}`,
      phone: d.phone,
      specialty: d.specialty_primary,
      last_checked: null,
      days_since_check: null,
    })),
    total: doctors.length,
  });
});

// Record availability check (admin)
app.post('/api/availability/check', (req, res) => {
  res.status(201).json({
    message: 'Availability check recorded',
    check_id: uuidv4(),
    slots_created: req.body.next_available ? 1 : 0,
  });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    error: { message: 'Route not found', code: 'NOT_FOUND' },
  });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: { message: 'Internal server error', code: 'INTERNAL_ERROR' },
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🏥 Healthcare Marketplace API (TEST MODE)              ║
║                                                          ║
║   Running at: http://localhost:${PORT}                     ║
║   Mode: Mock Database (in-memory)                        ║
║                                                          ║
║   Sample Doctors: ${mockDb.getDoctors().length}                                    ║
║   Specialties: ${mockDb.getSpecialties().length}                                       ║
║                                                          ║
║   Test endpoints:                                        ║
║   • GET  /api/health                                     ║
║   • GET  /api/doctors/search?specialty=Family Medicine   ║
║   • GET  /api/doctors/specialties                        ║
║   • POST /api/bookings                                   ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
  `);
});
