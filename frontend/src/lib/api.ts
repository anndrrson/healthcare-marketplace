import {
  DoctorSearchResult,
  DoctorProfile,
  SearchParams,
  PaginatedResponse,
  Specialty,
  InsuranceProvider,
  BookingRequest,
  Booking,
  DashboardMetrics,
  AvailabilityCheck,
  ApiError,
  Country,
  CountryPreferences,
  CredentialSystem,
  AvailabilityReport,
  ReportResult,
  Invoice,
  CreateInvoiceRequest,
  InvoiceStatus,
  InvoiceStats,
  InvoiceFactoring,
  FactoringEligibility,
  FactoringConfig,
  FactoringTier,
  FactoringStats,
  FactoringStatus,
} from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private baseUrl: string;
  private adminApiKey?: string;

  constructor(baseUrl: string = API_URL) {
    this.baseUrl = baseUrl;
  }

  setAdminApiKey(key: string) {
    this.adminApiKey = key;
  }

  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.adminApiKey) {
      headers['X-Admin-API-Key'] = this.adminApiKey;
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        message: 'An error occurred',
      }));
      throw new Error(error.message || `HTTP error ${response.status}`);
    }

    return response.json();
  }

  // Doctor endpoints
  async searchDoctors(
    params: SearchParams
  ): Promise<PaginatedResponse<DoctorSearchResult>> {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, String(value));
      }
    });

    return this.fetch(`/api/doctors/search?${searchParams.toString()}`);
  }

  async getDoctorById(id: string): Promise<DoctorProfile> {
    return this.fetch(`/api/doctors/${id}`);
  }

  async getSpecialties(): Promise<Specialty[]> {
    return this.fetch('/api/doctors/specialties');
  }

  async getInsuranceProviders(countryCode?: string): Promise<InsuranceProvider[]> {
    const params = countryCode ? `?country_code=${countryCode}` : '';
    return this.fetch(`/api/doctors/insurance${params}`);
  }

  // Country endpoints (international support)
  async getCountries(): Promise<Country[]> {
    return this.fetch('/api/countries');
  }

  async getCountryByCode(code: string): Promise<Country> {
    return this.fetch(`/api/countries/${code}`);
  }

  async getCountryPreferences(code: string): Promise<CountryPreferences> {
    return this.fetch(`/api/countries/${code}/preferences`);
  }

  async getCredentialSystems(countryCode: string): Promise<CredentialSystem[]> {
    return this.fetch(`/api/countries/${countryCode}/credential-systems`);
  }

  async getInsuranceProvidersByCountry(countryCode: string): Promise<InsuranceProvider[]> {
    return this.fetch(`/api/countries/${countryCode}/insurance-providers`);
  }

  // Booking endpoints
  async createBooking(
    data: BookingRequest
  ): Promise<{ message: string; booking: Booking }> {
    return this.fetch('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getBooking(id: string): Promise<Booking> {
    return this.fetch(`/api/bookings/${id}`);
  }

  // Admin endpoints
  async getBookings(params?: {
    status?: string;
    doctor_id?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Booking>> {
    const searchParams = new URLSearchParams();

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.set(key, String(value));
        }
      });
    }

    return this.fetch(`/api/bookings?${searchParams.toString()}`);
  }

  async updateBooking(
    id: string,
    data: {
      status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';
      confirmation_method?: string;
      booked_slot_time?: string;
      admin_notes?: string;
    }
  ): Promise<{ message: string; booking: Booking }> {
    return this.fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // Availability endpoints
  async getAvailability(
    doctorId: string,
    params?: {
      start_date?: string;
      end_date?: string;
      slot_type?: string;
      include_booked?: boolean;
    }
  ): Promise<{
    doctor_id: string;
    slots: Array<{
      id: string;
      available_date: string;
      available_time: string;
      slot_type: string;
      is_booked: boolean;
    }>;
  }> {
    const searchParams = new URLSearchParams();

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.set(key, String(value));
        }
      });
    }

    return this.fetch(`/api/availability/${doctorId}?${searchParams.toString()}`);
  }

  async recordAvailabilityCheck(
    data: AvailabilityCheck
  ): Promise<{ message: string; check_id: string; slots_created: number }> {
    return this.fetch('/api/availability/check', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getDoctorsNeedingUpdate(limit?: number): Promise<{
    doctors: Array<{
      id: string;
      name: string;
      phone: string | null;
      specialty: string;
      last_checked: string | null;
      days_since_check: number | null;
    }>;
    total: number;
  }> {
    const params = limit ? `?limit=${limit}` : '';
    return this.fetch(`/api/availability/needs-update${params}`);
  }

  // Analytics endpoints
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    return this.fetch('/api/analytics/dashboard');
  }

  // Health check
  async healthCheck(): Promise<{
    status: string;
    timestamp: string;
    services: {
      database: string;
      redis: string;
    };
  }> {
    return this.fetch('/api/health');
  }

  // Crowdsource endpoints
  async submitAvailabilityReport(report: AvailabilityReport): Promise<ReportResult> {
    return this.fetch('/api/crowdsource/report', {
      method: 'POST',
      body: JSON.stringify(report),
    });
  }

  async getDoctorFreshness(doctorId: string): Promise<{
    doctorId: string;
    dataFreshness: 'fresh' | 'recent' | 'stale' | 'unknown';
    confidence: number;
    reportCount: number;
    lastReport: string | null;
  }> {
    return this.fetch(`/api/crowdsource/doctor/${doctorId}/freshness`);
  }

  async getDoctorReports(doctorId: string, limit?: number): Promise<{
    reports: Array<{
      report_type: string;
      appointment_date: string | null;
      wait_days: number | null;
      created_at: string;
    }>;
    stats: {
      avgWaitDays: number | null;
      reportCount: number;
      lastReportDate: string | null;
      availabilityTrend: 'improving' | 'declining' | 'stable' | 'unknown';
    };
  }> {
    const params = limit ? `?limit=${limit}` : '';
    return this.fetch(`/api/crowdsource/doctor/${doctorId}/reports${params}`);
  }

  async getLeaderboard(limit?: number): Promise<{
    leaderboard: Array<{
      reporter_id: string;
      report_count: string;
      total_points: string;
    }>;
    updatedAt: string;
  }> {
    const params = limit ? `?limit=${limit}` : '';
    return this.fetch(`/api/crowdsource/leaderboard${params}`);
  }

  // Symptom checker endpoints
  async checkSymptoms(symptoms: string): Promise<{
    query: string;
    urgency: 'emergency' | 'urgent' | 'soon' | 'routine';
    disclaimer: string;
    recommendedSpecialties: string[];
    matches: Array<{
      id: string;
      symptoms: string[];
      primarySpecialty: string;
      secondarySpecialties: string[];
      urgency: string;
      description: string;
      redFlags: string[];
      selfCareAdvice: string | null;
      commonCauses: string[];
    }>;
    emergencyWarning: string | null;
  }> {
    return this.fetch('/api/symptoms/check', {
      method: 'POST',
      body: JSON.stringify({ symptoms }),
    });
  }

  async getSymptomCategories(): Promise<{
    categories: Array<{
      id: string;
      symptoms: string[];
      primarySpecialty: string;
      urgency: string;
    }>;
  }> {
    return this.fetch('/api/symptoms/list');
  }

  // Invoice endpoints
  async createInvoice(data: CreateInvoiceRequest): Promise<{ message: string; invoice: Invoice }> {
    return this.fetch('/api/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getInvoice(id: string): Promise<Invoice> {
    return this.fetch(`/api/invoices/${id}`);
  }

  async getInvoices(params?: {
    status?: InvoiceStatus;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Invoice>> {
    const searchParams = new URLSearchParams();

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.set(key, String(value));
        }
      });
    }

    return this.fetch(`/api/invoices?${searchParams.toString()}`);
  }

  async updateInvoice(
    id: string,
    data: Partial<CreateInvoiceRequest> & { status?: InvoiceStatus }
  ): Promise<{ message: string; invoice: Invoice }> {
    return this.fetch(`/api/invoices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async sendInvoice(id: string): Promise<{ message: string; invoice: Invoice }> {
    return this.fetch(`/api/invoices/${id}/send`, {
      method: 'POST',
    });
  }

  async cancelInvoice(id: string): Promise<{ message: string; invoice: Invoice }> {
    return this.fetch(`/api/invoices/${id}/cancel`, {
      method: 'POST',
    });
  }

  async deleteInvoice(id: string): Promise<{ message: string }> {
    return this.fetch(`/api/invoices/${id}`, {
      method: 'DELETE',
    });
  }

  async getInvoiceStats(): Promise<InvoiceStats> {
    return this.fetch('/api/invoices/stats');
  }

  async recordInvoicePayment(
    id: string,
    paymentSignature: string
  ): Promise<{ message: string; invoice: Invoice }> {
    return this.fetch(`/api/invoices/${id}/payment`, {
      method: 'POST',
      body: JSON.stringify({ paymentSignature }),
    });
  }

  async getPaymentDestination(
    id: string,
    lendingVaultAddress: string
  ): Promise<{
    destination: string;
    isFactored: boolean;
    factoringId?: string;
  }> {
    return this.fetch(
      `/api/invoices/${id}/payment-destination?lendingVaultAddress=${lendingVaultAddress}`
    );
  }

  // Factoring endpoints
  async checkFactoringEligibility(
    invoiceId: string,
    orniScore: number
  ): Promise<FactoringEligibility> {
    return this.fetch(
      `/api/factoring/eligibility?invoiceId=${invoiceId}&orniScore=${orniScore}`
    );
  }

  async requestFactoring(
    invoiceId: string,
    orniScore: number
  ): Promise<{ message: string; factoring: InvoiceFactoring }> {
    return this.fetch('/api/factoring/request', {
      method: 'POST',
      body: JSON.stringify({ invoiceId, orniScore }),
    });
  }

  async buildBorrowTransaction(factoringId: string): Promise<{
    message: string;
    transaction: {
      factoringId: string;
      advanceAmount: number;
      borrowerWallet: string;
      transactionMessage: string;
    };
  }> {
    return this.fetch(`/api/factoring/${factoringId}/build-transaction`, {
      method: 'POST',
    });
  }

  async confirmFactoringDisbursement(
    factoringId: string,
    loanStatePda: string,
    disbursementSignature: string
  ): Promise<{ message: string; factoring: InvoiceFactoring }> {
    return this.fetch('/api/factoring/confirm-disbursement', {
      method: 'POST',
      body: JSON.stringify({ factoringId, loanStatePda, disbursementSignature }),
    });
  }

  async getFactoring(id: string): Promise<InvoiceFactoring> {
    return this.fetch(`/api/factoring/${id}`);
  }

  async getFactoringByInvoice(invoiceId: string): Promise<InvoiceFactoring> {
    return this.fetch(`/api/factoring/invoice/${invoiceId}`);
  }

  async getUserFactorings(params?: {
    status?: FactoringStatus;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<InvoiceFactoring>> {
    const searchParams = new URLSearchParams();

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.set(key, String(value));
        }
      });
    }

    return this.fetch(`/api/factoring?${searchParams.toString()}`);
  }

  async getFactoringStats(): Promise<FactoringStats> {
    return this.fetch('/api/factoring/stats');
  }

  async getFactoringConfig(): Promise<FactoringConfig> {
    return this.fetch('/api/factoring/config');
  }

  async getFactoringTiers(): Promise<FactoringTier[]> {
    return this.fetch('/api/factoring/tiers');
  }
}

export const api = new ApiClient();

// Create a server-side client with admin key
export function createAdminClient(apiKey: string): ApiClient {
  const client = new ApiClient();
  client.setAdminApiKey(apiKey);
  return client;
}
