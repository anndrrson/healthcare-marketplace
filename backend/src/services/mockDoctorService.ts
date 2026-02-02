/**
 * Mock Doctor Service for Testing
 * Uses in-memory data instead of PostgreSQL
 */

import { mockDb } from '../config/mockDatabase.js';
import {
  DoctorSearch,
  DoctorSearchResult,
  PaginatedResponse,
} from '../types/index.js';
import { haversineDistance, getCoordinatesForZip, formatPhoneNumber } from '../utils/geo.js';
import { NotFoundError } from '../utils/errors.js';

export class MockDoctorService {
  async searchDoctors(params: DoctorSearch): Promise<PaginatedResponse<DoctorSearchResult>> {
    let latitude = params.latitude;
    let longitude = params.longitude;

    // If ZIP is provided but no coordinates, try to get coordinates from ZIP
    if (!latitude || !longitude) {
      if (params.zip) {
        const coords = getCoordinatesForZip(params.zip);
        if (coords) {
          latitude = coords.lat;
          longitude = coords.lon;
        } else {
          // Default to NYC for testing
          latitude = 40.7484;
          longitude = -73.9967;
        }
      } else {
        // Default to NYC for testing
        latitude = 40.7484;
        longitude = -73.9967;
      }
    }

    const allDoctors = mockDb.getDoctors();

    // Filter doctors
    let filtered = allDoctors.filter((doc) => {
      // Filter by specialty
      if (params.specialty && !doc.specialty_primary.toLowerCase().includes(params.specialty.toLowerCase())) {
        return false;
      }

      // Filter by accepts_new_patients
      if (params.accepts_new_patients !== undefined && doc.accepts_new_patients !== params.accepts_new_patients) {
        return false;
      }

      // Filter by insurance
      if (params.insurance) {
        const hasInsurance = doc.insurance?.some((ins: string) =>
          ins.toLowerCase().includes(params.insurance!.toLowerCase())
        );
        if (!hasInsurance) return false;
      }

      return true;
    });

    // Calculate distances and filter by radius
    const withDistance = filtered
      .map((doc) => {
        const distance = doc.latitude && doc.longitude
          ? haversineDistance(latitude!, longitude!, doc.latitude, doc.longitude)
          : 999;
        return { ...doc, distance };
      })
      .filter((doc) => doc.distance <= params.radius);

    // Sort
    switch (params.sort_by) {
      case 'name':
        withDistance.sort((a, b) => a.last_name.localeCompare(b.last_name));
        break;
      case 'next_available':
        // For mock, just sort by name
        withDistance.sort((a, b) => a.last_name.localeCompare(b.last_name));
        break;
      case 'distance':
      default:
        withDistance.sort((a, b) => a.distance - b.distance);
    }

    // Paginate
    const total = withDistance.length;
    const start = (params.page - 1) * params.limit;
    const paginated = withDistance.slice(start, start + params.limit);

    // Get distance unit - default to 'mi' for US, 'km' for others
    const distanceUnit = params.distance_unit || (params.country_code === 'US' ? 'mi' : 'km');

    // Get availability for next_available
    const results: DoctorSearchResult[] = paginated.map((doc) => {
      const availability = mockDb.getAvailability(doc.id);
      const nextSlot = availability.find((s: any) => !s.is_booked);

      // Convert distance if needed (stored as miles)
      const distanceInUnit = distanceUnit === 'km' ? doc.distance * 1.60934 : doc.distance;

      return {
        id: doc.id,
        name: `Dr. ${doc.first_name} ${doc.last_name}`,
        specialty: doc.specialty_primary,
        practice_name: doc.practice_name,
        address: {
          line1: doc.address_line1,
          line2: doc.address_line2 || null,
          city: doc.city,
          state: doc.state || doc.region || null,
          region: doc.region || doc.state || null,
          zip: doc.zip || doc.postal_code || null,
          postal_code: doc.postal_code || doc.zip || null,
          country_code: doc.country_code || 'US',
        },
        distance: Math.round(distanceInUnit * 10) / 10,
        distance_miles: Math.round(doc.distance * 10) / 10,
        distance_unit: distanceUnit,
        phone: formatPhoneNumber(doc.phone),
        next_available: nextSlot ? `${nextSlot.available_date}T${nextSlot.available_time}` : null,
        last_verified: nextSlot?.last_verified || null,
        accepts_new_patients: doc.accepts_new_patients,
        insurance_accepted: doc.insurance || [],
        board_certified: doc.board_certified,
      };
    });

    return {
      results,
      total,
      page: params.page,
      pages: Math.ceil(total / params.limit),
      limit: params.limit,
    };
  }

  async getDoctorById(id: string) {
    const doctor = mockDb.getDoctor(id);
    if (!doctor) {
      throw new NotFoundError('Doctor');
    }

    const availability = mockDb.getAvailability(id);

    return {
      ...doctor,
      availability: availability.map((s: any) => ({
        date: s.available_date,
        time: s.available_time,
        slot_type: s.slot_type,
        is_booked: s.is_booked,
      })),
      insurance: doctor.insurance || [],
    };
  }

  async getSpecialties() {
    return mockDb.getSpecialties();
  }

  async getInsuranceProviders() {
    return mockDb.getInsurance();
  }
}

export const mockDoctorService = new MockDoctorService();
