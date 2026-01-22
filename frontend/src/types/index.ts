// Distance unit type
export type DistanceUnit = 'mi' | 'km';

export interface Doctor {
  id: string;
  npi?: string | null;
  credential_id?: string | null;
  credential_system?: string | null;
  country_code: string;
  first_name: string;
  last_name: string;
  specialty_primary: string;
  specialty_secondary?: string | null;
  phone?: string | null;
  email?: string | null;
  practice_name?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  region?: string | null;
  state?: string | null;
  postal_code?: string | null;
  zip?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  license_number?: string | null;
  license_region?: string | null;
  license_state?: string | null;
  license_status: 'active' | 'inactive' | 'suspended';
  license_expiry?: string | null;
  board_certified: boolean;
  years_experience?: number | null;
  accepts_new_patients: boolean;
  profile_image_url?: string | null;
  bio?: string | null;
  languages?: string[] | null;
  created_at?: string;
  updated_at?: string;
}

export interface DoctorSearchResult {
  id: string;
  name: string;
  specialty: string;
  practice_name: string | null;
  address: {
    line1: string | null;
    line2: string | null;
    city: string | null;
    region: string | null;
    state: string | null;
    postal_code: string | null;
    zip: string | null;
    country_code: string;
  };
  // Distance in the requested unit
  distance: number;
  distance_unit: DistanceUnit;
  // Legacy field for backward compatibility
  distance_miles: number;
  phone: string | null;
  next_available: string | null;
  last_verified: string | null;
  accepts_new_patients: boolean;
  insurance_accepted: string[];
  board_certified: boolean;
  credential_system?: string | null;
  credential_id?: string | null;
  // Crowdsourced data freshness
  data_freshness?: 'fresh' | 'recent' | 'stale' | 'unverified';
  availability_confidence?: number;
  report_count?: number;
}

// Crowdsource report types
export type ReportType = 'got_appointment' | 'no_availability' | 'wrong_info' | 'closed';

export interface AvailabilityReport {
  doctorId: string;
  reportType: ReportType;
  appointmentDate?: string;
  appointmentTime?: string;
  waitDays?: number;
  reporterId?: string;
}

export interface ReportResult {
  success: boolean;
  reportId?: string;
  pointsEarned?: number;
  message: string;
}

export interface DoctorProfile extends Doctor {
  availability: Array<{
    date: string;
    time: string;
    slot_type: string;
    is_booked: boolean;
  }>;
  insurance: string[];
}

export interface SearchParams {
  specialty: string;
  latitude?: number;
  longitude?: number;
  postal_code?: string;
  zip?: string;
  country_code?: string;
  radius?: number;
  distance_unit?: DistanceUnit;
  insurance?: string;
  accepts_new_patients?: boolean;
  sort_by?: 'distance' | 'next_available' | 'name';
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  results: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface Specialty {
  name: string;
  category: string;
}

export interface InsuranceProvider {
  id: number;
  name: string;
  country_code?: string;
  is_public_health?: boolean;
}

export interface Country {
  code: string;
  name: string;
  phone_code?: string;
  distance_unit: DistanceUnit;
  locale: string;
}

export interface CredentialSystem {
  id: number;
  country_code: string;
  system_name: string;
  system_code: string;
  id_format?: string;
  description?: string;
}

export interface CountryPreferences {
  code: string;
  name: string;
  distance_unit: DistanceUnit;
  locale: string;
  phone_code: string;
  credential_systems: CredentialSystem[];
  insurance_providers: InsuranceProvider[];
}

export interface BookingRequest {
  doctor_id: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  insurance_provider?: string;
  preferred_dates: string[];
  reason_for_visit: string;
}

export interface Booking {
  id: string;
  doctor_id: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  insurance_provider?: string | null;
  preferred_dates: string[];
  reason_for_visit: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  confirmation_method?: string | null;
  booked_slot_time?: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
  doctor_name?: string;
  practice_name?: string | null;
}

export interface DashboardMetrics {
  total_doctors: number;
  searches_24h: number;
  searches_7d: number;
  searches_30d: number;
  popular_specialties: Array<{ specialty: string; count: number }>;
  popular_locations: Array<{ city: string; region: string; country_code: string; count: number }>;
  booking_conversion_rate: number;
  doctors_needing_update: number;
  pending_bookings: number;
  recent_bookings: Booking[];
  doctors_by_country?: Array<{ country_code: string; count: number }>;
}

export interface AvailabilityCheck {
  doctor_id: string;
  next_available?: string | null;
  notes?: string;
  method?: 'manual' | 'voice_ai' | 'api';
}

export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}

// Supported locales
export type SupportedLocale = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'pt';

export const SUPPORTED_LOCALES: SupportedLocale[] = ['en', 'es', 'fr', 'de', 'ja', 'pt'];

// Default countries list for when API is unavailable
export const DEFAULT_COUNTRIES: Country[] = [
  { code: 'US', name: 'United States', phone_code: '+1', distance_unit: 'mi', locale: 'en-US' },
  { code: 'GB', name: 'United Kingdom', phone_code: '+44', distance_unit: 'mi', locale: 'en-GB' },
  { code: 'CA', name: 'Canada', phone_code: '+1', distance_unit: 'km', locale: 'en-CA' },
  { code: 'AU', name: 'Australia', phone_code: '+61', distance_unit: 'km', locale: 'en-AU' },
  { code: 'DE', name: 'Germany', phone_code: '+49', distance_unit: 'km', locale: 'de-DE' },
  { code: 'FR', name: 'France', phone_code: '+33', distance_unit: 'km', locale: 'fr-FR' },
  { code: 'JP', name: 'Japan', phone_code: '+81', distance_unit: 'km', locale: 'ja-JP' },
  { code: 'IN', name: 'India', phone_code: '+91', distance_unit: 'km', locale: 'en-IN' },
  { code: 'BR', name: 'Brazil', phone_code: '+55', distance_unit: 'km', locale: 'pt-BR' },
  { code: 'MX', name: 'Mexico', phone_code: '+52', distance_unit: 'km', locale: 'es-MX' },
];
