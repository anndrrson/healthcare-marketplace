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

// Invoice types
export type InvoiceStatus = 'draft' | 'sent' | 'viewed' | 'paid' | 'cancelled' | 'factored';

export interface LineItem {
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface Invoice {
  id: string;
  creator_id: string;
  creator_wallet: string;
  creator_email?: string | null;
  client_name: string;
  client_email: string;
  client_wallet?: string | null;
  invoice_number: string;
  title?: string | null;
  description?: string | null;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  sent_at?: string | null;
  viewed_at?: string | null;
  paid_at?: string | null;
  cancelled_at?: string | null;
  payment_signature?: string | null;
  is_factored: boolean;
  line_items: LineItem[];
  notes?: string | null;
  terms?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CreateInvoiceRequest {
  creator_id: string;
  creator_wallet: string;
  creator_email?: string;
  client_name: string;
  client_email: string;
  client_wallet?: string;
  invoice_number: string;
  title?: string;
  description?: string;
  amount: number;
  currency?: string;
  due_date: string;
  line_items?: LineItem[];
  notes?: string;
  terms?: string;
}

export interface InvoiceStats {
  total: number;
  draft: number;
  sent: number;
  viewed: number;
  paid: number;
  factored: number;
  cancelled: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
}

// Factoring types
export type FactoringStatus = 'pending' | 'disbursed' | 'settled' | 'defaulted';
export type CreditTier = 'New' | 'Starting' | 'Building' | 'Fair' | 'Good' | 'Great' | 'Excellent';

export interface InvoiceFactoring {
  id: string;
  invoice_id: string;
  user_id: string;
  orni_score_snapshot: number;
  credit_tier: CreditTier;
  invoice_amount: number;
  advance_rate: number;
  advance_amount: number;
  fee_percentage: number;
  fee_amount: number;
  loan_state_pda?: string | null;
  disbursement_signature?: string | null;
  settlement_signature?: string | null;
  status: FactoringStatus;
  disbursed_at?: string | null;
  settled_at?: string | null;
  defaulted_at?: string | null;
  due_date: string;
  grace_period_ends?: string | null;
  collection_period_ends?: string | null;
  default_date?: string | null;
  days_overdue: number;
  collection_fee_applied: boolean;
  collection_fee_amount: number;
  reminder_count: number;
  last_reminder_at?: string | null;
  amount_repaid: number;
  remaining_balance?: number | null;
  created_at?: string;
  updated_at?: string;
  invoice?: Invoice;
}

export interface FactoringEligibility {
  eligible: boolean;
  reason?: string;
  terms?: {
    invoiceAmount: number;
    advanceRate: number;
    advanceAmount: number;
    feePercentage: number;
    feeAmount: number;
    creditTier: CreditTier;
    orniScore: number;
  };
}

export interface FactoringConfig {
  id: number;
  min_invoice_amount: number;
  max_invoice_amount: number;
  max_days_to_due: number;
  min_orni_score: number;
  grace_period_days: number;
  collection_period_days: number;
  default_period_days: number;
  collection_fee_percentage: number;
  is_active: boolean;
}

export interface FactoringTier {
  id: number;
  tier: CreditTier;
  min_score: number;
  max_amount: number;
  advance_rate: number;
  fee_percentage: number;
}

export interface FactoringStats {
  total: number;
  pending: number;
  disbursed: number;
  settled: number;
  defaulted: number;
  totalAdvanced: number;
  totalRepaid: number;
  totalFees: number;
}
