import { z } from 'zod';

// Enums
export const LicenseStatus = z.enum(['active', 'inactive', 'suspended']);
export type LicenseStatus = z.infer<typeof LicenseStatus>;

export const SlotType = z.enum(['new_patient', 'follow_up', 'urgent']);
export type SlotType = z.infer<typeof SlotType>;

export const VerificationMethod = z.enum(['manual', 'voice_ai', 'api']);
export type VerificationMethod = z.infer<typeof VerificationMethod>;

export const BookingStatus = z.enum(['pending', 'confirmed', 'cancelled', 'completed']);
export type BookingStatus = z.infer<typeof BookingStatus>;

// Distance unit enum
export const DistanceUnit = z.enum(['mi', 'km']);
export type DistanceUnit = z.infer<typeof DistanceUnit>;

// Country schema
export const CountrySchema = z.object({
  code: z.string().length(2),
  name: z.string().min(1).max(100),
  phone_code: z.string().max(10).nullable().optional(),
  distance_unit: DistanceUnit.default('km'),
  locale: z.string().max(10).default('en'),
});

export type Country = z.infer<typeof CountrySchema>;

// Healthcare credential system schema
export const CredentialSystemSchema = z.object({
  id: z.number().int().positive(),
  country_code: z.string().length(2),
  system_name: z.string().min(1).max(100),
  system_code: z.string().min(1).max(20),
  id_format: z.string().max(100).nullable().optional(),
  description: z.string().nullable().optional(),
});

export type CredentialSystem = z.infer<typeof CredentialSystemSchema>;

// Doctor schemas (internationalized)
export const DoctorSchema = z.object({
  id: z.string().uuid(),
  // International fields
  country_code: z.string().length(2).default('US'),
  credential_system_id: z.number().int().positive().nullable().optional(),
  credential_id: z.string().max(50).nullable().optional(),
  // Legacy NPI field (now optional, for US backward compatibility)
  npi: z.string().max(20).nullable().optional(),
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  specialty_primary: z.string().min(1).max(100),
  specialty_secondary: z.string().max(100).nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
  phone_country_code: z.string().max(10).nullable().optional(),
  email: z.string().email().max(255).nullable().optional(),
  practice_name: z.string().max(255).nullable().optional(),
  address_line1: z.string().max(255).nullable().optional(),
  address_line2: z.string().max(255).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  // International region field (expanded from 2-char state)
  region: z.string().max(100).nullable().optional(),
  // Legacy state field for US backward compatibility
  state: z.string().max(100).nullable().optional(),
  // International postal code
  postal_code: z.string().max(20).nullable().optional(),
  // Legacy zip field for US backward compatibility
  zip: z.string().max(20).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  license_number: z.string().max(50).nullable().optional(),
  license_region: z.string().max(100).nullable().optional(),
  license_state: z.string().max(100).nullable().optional(),
  license_status: LicenseStatus.default('active'),
  license_expiry: z.string().nullable().optional(),
  board_certified: z.boolean().default(false),
  years_experience: z.number().int().positive().nullable().optional(),
  accepts_new_patients: z.boolean().default(true),
  profile_image_url: z.string().url().max(500).nullable().optional(),
  bio: z.string().nullable().optional(),
  languages: z.array(z.string()).nullable().optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});

export type Doctor = z.infer<typeof DoctorSchema>;

export const CreateDoctorSchema = DoctorSchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export type CreateDoctor = z.infer<typeof CreateDoctorSchema>;

// Search schemas (internationalized)
export const DoctorSearchSchema = z.object({
  specialty: z.string().min(1).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  // International postal code field
  postal_code: z.string().max(20).optional(),
  // Legacy zip field for backward compatibility (maps to postal_code)
  zip: z.string().max(20).optional(),
  // Country code (default: US)
  country_code: z.string().length(2).default('US'),
  // Expanded radius for international (km can be larger)
  radius: z.coerce.number().min(1).max(500).default(25),
  // Distance unit preference
  distance_unit: DistanceUnit.optional(),
  insurance: z.string().optional(),
  accepts_new_patients: z.coerce.boolean().optional(),
  sort_by: z.enum(['distance', 'next_available', 'name']).default('distance'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type DoctorSearch = z.infer<typeof DoctorSearchSchema>;

// Search result type (internationalized)
export interface DoctorSearchResult {
  id: string;
  name: string;
  specialty: string;
  practice_name: string | null;
  address: {
    line1: string | null;
    line2: string | null;
    city: string | null;
    // International region (was state)
    region: string | null;
    // Legacy state for backward compat
    state: string | null;
    // International postal code
    postal_code: string | null;
    // Legacy zip for backward compat
    zip: string | null;
    // Country code
    country_code: string;
  };
  // Distance in the requested unit
  distance: number;
  distance_unit: DistanceUnit;
  // Legacy distance_miles for backward compat
  distance_miles: number;
  phone: string | null;
  next_available: string | null;
  last_verified: string | null;
  accepts_new_patients: boolean;
  insurance_accepted: string[];
  board_certified: boolean;
  // Credential information
  credential_system?: string | null;
  credential_id?: string | null;
}

export interface PaginatedResponse<T> {
  results: T[];
  total: number;
  page: number;
  pages: number;
  limit: number;
}

// Availability schemas
export const AvailabilitySlotSchema = z.object({
  id: z.string().uuid(),
  doctor_id: z.string().uuid(),
  available_date: z.string(),
  available_time: z.string(),
  slot_type: SlotType.default('new_patient'),
  is_booked: z.boolean().default(false),
  last_verified: z.string().datetime().optional(),
  verification_method: VerificationMethod.default('manual'),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});

export type AvailabilitySlot = z.infer<typeof AvailabilitySlotSchema>;

export const CreateAvailabilitySlotSchema = AvailabilitySlotSchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export type CreateAvailabilitySlot = z.infer<typeof CreateAvailabilitySlotSchema>;

export const AvailabilityCheckSchema = z.object({
  doctor_id: z.string().uuid(),
  next_available: z.string().optional().nullable(),
  notes: z.string().optional(),
  method: VerificationMethod.default('manual'),
});

export type AvailabilityCheck = z.infer<typeof AvailabilityCheckSchema>;

// Booking schemas (internationalized)
export const BookingRequestSchema = z.object({
  id: z.string().uuid(),
  doctor_id: z.string().uuid(),
  patient_name: z.string().min(1).max(255),
  patient_phone: z.string().min(5).max(30),
  patient_email: z.string().email().max(255),
  insurance_provider: z.string().max(255).nullable().optional(),
  preferred_dates: z.array(z.string()).min(1),
  reason_for_visit: z.string().max(1000),
  status: BookingStatus.default('pending'),
  confirmation_method: z.string().max(50).nullable().optional(),
  booked_slot_time: z.string().datetime().nullable().optional(),
  admin_notes: z.string().nullable().optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});

export type BookingRequest = z.infer<typeof BookingRequestSchema>;

export const CreateBookingSchema = z.object({
  doctor_id: z.string().uuid(),
  patient_name: z.string().min(1).max(255),
  patient_phone: z.string().min(5).max(30),
  patient_email: z.string().email().max(255),
  insurance_provider: z.string().max(255).optional(),
  preferred_dates: z.array(z.string()).min(1).max(5),
  reason_for_visit: z.string().min(1).max(1000),
});

export type CreateBooking = z.infer<typeof CreateBookingSchema>;

export const UpdateBookingSchema = z.object({
  status: BookingStatus.optional(),
  confirmation_method: z.string().max(50).optional(),
  booked_slot_time: z.string().datetime().optional(),
  admin_notes: z.string().optional(),
});

export type UpdateBooking = z.infer<typeof UpdateBookingSchema>;

// Insurance schemas (internationalized)
export const InsuranceProviderSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(255),
  country_code: z.string().length(2).default('US'),
  common_names: z.array(z.string()).nullable().optional(),
  is_public_health: z.boolean().default(false),
});

export type InsuranceProvider = z.infer<typeof InsuranceProviderSchema>;

// Specialty schemas
export const SpecialtySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1).max(100),
  category: z.string().min(1).max(50),
  description: z.string().nullable().optional(),
});

export type Specialty = z.infer<typeof SpecialtySchema>;

// Analytics types (internationalized)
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
  recent_bookings: BookingRequest[];
  // International stats
  doctors_by_country?: Array<{ country_code: string; count: number }>;
}

// Bulk import schema (internationalized)
export const BulkImportDoctorSchema = z.object({
  // International fields
  country_code: z.string().length(2).default('US'),
  credential_system_code: z.string().max(20).optional(),
  credential_id: z.string().max(50).optional(),
  // Legacy NPI (optional, for US)
  npi: z.string().max(20).optional(),
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  specialty_primary: z.string().min(1).max(100),
  specialty_secondary: z.string().max(100).nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
  phone_country_code: z.string().max(10).nullable().optional(),
  email: z.string().email().max(255).nullable().optional(),
  practice_name: z.string().max(255).nullable().optional(),
  address_line1: z.string().max(255).nullable().optional(),
  address_line2: z.string().max(255).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  region: z.string().max(100).nullable().optional(),
  state: z.string().max(100).nullable().optional(),
  postal_code: z.string().max(20).nullable().optional(),
  zip: z.string().max(20).nullable().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  license_number: z.string().max(50).nullable().optional(),
  license_region: z.string().max(100).nullable().optional(),
  license_state: z.string().max(100).nullable().optional(),
  board_certified: z.boolean().optional(),
  years_experience: z.number().int().positive().nullable().optional(),
  accepts_new_patients: z.boolean().optional(),
});

export const BulkImportSchema = z.object({
  doctors: z.array(BulkImportDoctorSchema).min(1).max(1000),
});

export type BulkImportDoctor = z.infer<typeof BulkImportDoctorSchema>;

// API Error type
export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}

// Locale types for i18n
export type SupportedLocale = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'pt';

export const SUPPORTED_LOCALES: SupportedLocale[] = ['en', 'es', 'fr', 'de', 'ja', 'pt'];

// Country preferences response
export interface CountryPreferences {
  code: string;
  name: string;
  distance_unit: DistanceUnit;
  locale: string;
  phone_code: string;
  credential_systems: CredentialSystem[];
  insurance_providers: InsuranceProvider[];
}

// Invoice types
export const InvoiceStatus = z.enum(['draft', 'sent', 'viewed', 'paid', 'cancelled', 'factored']);
export type InvoiceStatus = z.infer<typeof InvoiceStatus>;

export const LineItemSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().positive(),
  unit_price: z.number().positive(),  // In smallest unit
  amount: z.number().positive(),      // quantity * unit_price
});
export type LineItem = z.infer<typeof LineItemSchema>;

export const InvoiceSchema = z.object({
  id: z.string().uuid(),
  creator_id: z.string().min(1),
  creator_wallet: z.string().length(44),
  creator_email: z.string().email().nullable().optional(),
  client_name: z.string().min(1).max(255),
  client_email: z.string().email().max(255),
  client_wallet: z.string().length(44).nullable().optional(),
  invoice_number: z.string().min(1).max(50),
  title: z.string().max(255).nullable().optional(),
  description: z.string().nullable().optional(),
  amount: z.number().int().positive(),  // In smallest unit (6 decimals for USDC)
  currency: z.string().default('USDC'),
  issue_date: z.string(),
  due_date: z.string(),
  status: InvoiceStatus.default('draft'),
  sent_at: z.string().datetime().nullable().optional(),
  viewed_at: z.string().datetime().nullable().optional(),
  paid_at: z.string().datetime().nullable().optional(),
  cancelled_at: z.string().datetime().nullable().optional(),
  payment_signature: z.string().nullable().optional(),
  is_factored: z.boolean().default(false),
  line_items: z.array(LineItemSchema).default([]),
  notes: z.string().nullable().optional(),
  terms: z.string().nullable().optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const CreateInvoiceSchema = z.object({
  creator_id: z.string().min(1),
  creator_wallet: z.string().length(44),
  creator_email: z.string().email().optional(),
  client_name: z.string().min(1).max(255),
  client_email: z.string().email().max(255),
  client_wallet: z.string().length(44).optional(),
  invoice_number: z.string().min(1).max(50),
  title: z.string().max(255).optional(),
  description: z.string().optional(),
  amount: z.number().int().positive(),
  currency: z.string().default('USDC'),
  due_date: z.string(),
  line_items: z.array(LineItemSchema).optional(),
  notes: z.string().optional(),
  terms: z.string().optional(),
});
export type CreateInvoice = z.infer<typeof CreateInvoiceSchema>;

export const UpdateInvoiceSchema = z.object({
  client_name: z.string().min(1).max(255).optional(),
  client_email: z.string().email().max(255).optional(),
  client_wallet: z.string().length(44).optional(),
  title: z.string().max(255).optional(),
  description: z.string().optional(),
  amount: z.number().int().positive().optional(),
  due_date: z.string().optional(),
  line_items: z.array(LineItemSchema).optional(),
  notes: z.string().optional(),
  terms: z.string().optional(),
  status: InvoiceStatus.optional(),
});
export type UpdateInvoice = z.infer<typeof UpdateInvoiceSchema>;

// Factoring types
export const FactoringStatus = z.enum(['pending', 'disbursed', 'settled', 'defaulted']);
export type FactoringStatus = z.infer<typeof FactoringStatus>;

export const CreditTier = z.enum(['New', 'Starting', 'Building', 'Fair', 'Good', 'Great', 'Excellent']);
export type CreditTier = z.infer<typeof CreditTier>;

export const InvoiceFactoringSchema = z.object({
  id: z.string().uuid(),
  invoice_id: z.string().uuid(),
  user_id: z.string().min(1),
  orni_score_snapshot: z.number().int().min(0).max(1000),
  credit_tier: CreditTier,
  invoice_amount: z.number().int().positive(),
  advance_rate: z.number().min(0).max(1),
  advance_amount: z.number().int().positive(),
  fee_percentage: z.number().min(0).max(100),
  fee_amount: z.number().int().nonnegative(),
  loan_state_pda: z.string().length(44).nullable().optional(),
  disbursement_signature: z.string().nullable().optional(),
  settlement_signature: z.string().nullable().optional(),
  status: FactoringStatus.default('pending'),
  disbursed_at: z.string().datetime().nullable().optional(),
  settled_at: z.string().datetime().nullable().optional(),
  defaulted_at: z.string().datetime().nullable().optional(),
  due_date: z.string(),
  grace_period_ends: z.string().nullable().optional(),
  collection_period_ends: z.string().nullable().optional(),
  default_date: z.string().nullable().optional(),
  days_overdue: z.number().int().nonnegative().default(0),
  collection_fee_applied: z.boolean().default(false),
  collection_fee_amount: z.number().int().nonnegative().default(0),
  reminder_count: z.number().int().nonnegative().default(0),
  last_reminder_at: z.string().datetime().nullable().optional(),
  amount_repaid: z.number().int().nonnegative().default(0),
  remaining_balance: z.number().int().nonnegative().nullable().optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});
export type InvoiceFactoring = z.infer<typeof InvoiceFactoringSchema>;

export interface FactoringTerms {
  eligible: boolean;
  ineligibility_reason: string | null;
  tier: CreditTier | null;
  advance_rate: number | null;
  advance_amount: number | null;
  fee_percentage: number | null;
  fee_amount: number | null;
  max_allowed: number | null;
}

export interface FactoringEligibilityResponse {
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
