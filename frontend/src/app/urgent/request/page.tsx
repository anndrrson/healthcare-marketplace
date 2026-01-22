'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  MapPin,
  Shield,
  Loader2,
  CheckCircle,
  Phone,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Minus,
  X,
} from 'lucide-react';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '${API_URL}';

interface FormData {
  patient_name: string;
  patient_email: string;
  patient_phone: string;
  procedure_needed: string;
  procedure_category: string;
  description: string;
  postal_code: string;
  max_distance_miles: number;
  needed_within_days: number;
  insurance_provider: string;
  willing_to_pay_cash: boolean;
  max_cash_price: string;
}

interface MatchedDoctor {
  id: string;
  name: string;
  specialty: string;
  practice_name: string | null;
  phone: string | null;
  distance_miles: number;
  address: {
    line1: string | null;
    city: string | null;
    region: string | null;
    state: string | null;
    postal_code: string | null;
    country_code: string;
  };
  avg_wait_days: number | null;
  report_count: number;
  data_freshness: 'fresh' | 'recent' | 'stale' | 'unverified';
  availability_confidence: number;
  availability_trend: 'improving' | 'declining' | 'stable' | 'unknown';
  likely_available: boolean;
  accepts_new_patients: boolean;
}

interface MatchResult {
  procedure: string;
  matched_specialties: string[];
  doctors: MatchedDoctor[];
  total: number;
}

async function getCategories() {
  const response = await fetch('${API_URL}/api/urgent/categories');
  if (!response.ok) throw new Error('Failed to fetch categories');
  return response.json();
}

async function fetchMatchedDoctors(procedure: string, postalCode: string, radius: number, neededWithinDays: number) {
  const params = new URLSearchParams({
    procedure,
    postal_code: postalCode,
    radius: radius.toString(),
    needed_within_days: neededWithinDays.toString(),
    limit: '50',
  });
  const response = await fetch(`${API_URL}/api/urgent/match?${params}`);
  if (!response.ok) throw new Error('Failed to fetch matched doctors');
  return response.json();
}

async function submitRequest(data: FormData) {
  const response = await fetch('${API_URL}/api/urgent/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...data,
      max_cash_price: data.max_cash_price ? parseInt(data.max_cash_price) : undefined,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to submit request');
  }

  return response.json();
}

async function submitReport(doctorId: string, reportType: string, waitDays?: number) {
  const response = await fetch('${API_URL}/api/crowdsource/report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      doctorId,
      reportType,
      waitDays,
    }),
  });

  if (!response.ok) throw new Error('Failed to submit report');
  return response.json();
}

export default function UrgentRequestPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [showMatchedDoctors, setShowMatchedDoctors] = useState(false);
  const [reportingDoctor, setReportingDoctor] = useState<MatchedDoctor | null>(null);
  const [reportWaitDays, setReportWaitDays] = useState('');
  const [formData, setFormData] = useState<FormData>({
    patient_name: '',
    patient_email: '',
    patient_phone: '',
    procedure_needed: '',
    procedure_category: '',
    description: '',
    postal_code: '',
    max_distance_miles: 50,
    needed_within_days: 7,
    insurance_provider: '',
    willing_to_pay_cash: false,
    max_cash_price: '',
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['procedure-categories'],
    queryFn: getCategories,
  });

  const { data: matchResult, isLoading: isLoadingMatch, refetch: refetchMatch } = useQuery({
    queryKey: ['matched-doctors', formData.procedure_needed, formData.postal_code, formData.max_distance_miles, formData.needed_within_days],
    queryFn: () => fetchMatchedDoctors(
      formData.procedure_needed,
      formData.postal_code,
      formData.max_distance_miles,
      formData.needed_within_days
    ),
    enabled: false, // Manual trigger
  });

  const mutation = useMutation({
    mutationFn: submitRequest,
    onSuccess: (data) => {
      router.push(`/urgent/patient/${data.token}`);
    },
  });

  const reportMutation = useMutation({
    mutationFn: ({ doctorId, reportType, waitDays }: { doctorId: string; reportType: string; waitDays?: number }) =>
      submitReport(doctorId, reportType, waitDays),
    onSuccess: () => {
      setReportingDoctor(null);
      setReportWaitDays('');
      refetchMatch();
    },
  });

  const updateForm = (updates: Partial<FormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };

  // Fetch matched doctors when moving to step 2 with valid data
  useEffect(() => {
    if (step === 2 && formData.procedure_needed && formData.postal_code) {
      refetchMatch();
      setShowMatchedDoctors(true);
    }
  }, [step, formData.procedure_needed, formData.postal_code, refetchMatch]);

  const canProceedStep1 = formData.procedure_needed && formData.needed_within_days;
  const canProceedStep2 = formData.postal_code;
  const canSubmit = formData.patient_name && formData.patient_email;

  const handleSubmit = () => {
    mutation.mutate(formData);
  };

  const handleReport = (doctor: MatchedDoctor, reportType: string) => {
    if (reportType === 'got_appointment') {
      setReportingDoctor(doctor);
    } else {
      reportMutation.mutate({ doctorId: doctor.id, reportType });
    }
  };

  const submitAppointmentReport = () => {
    if (reportingDoctor && reportWaitDays) {
      reportMutation.mutate({
        doctorId: reportingDoctor.id,
        reportType: 'got_appointment',
        waitDays: parseInt(reportWaitDays),
      });
    }
  };

  const getFreshnessColor = (freshness: string) => {
    switch (freshness) {
      case 'fresh': return 'text-green-600 bg-green-50';
      case 'recent': return 'text-blue-600 bg-blue-50';
      case 'stale': return 'text-yellow-600 bg-yellow-50';
      default: return 'text-gray-500 bg-gray-50';
    }
  };

  const getFreshnessLabel = (freshness: string) => {
    switch (freshness) {
      case 'fresh': return 'Updated today';
      case 'recent': return 'Updated this week';
      case 'stale': return 'May be outdated';
      default: return 'No reports yet';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingDown className="w-4 h-4 text-green-600" />;
      case 'declining': return <TrendingUp className="w-4 h-4 text-red-600" />;
      case 'stable': return <Minus className="w-4 h-4 text-gray-500" />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/urgent" className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Post Urgent Request</h1>
          <p className="text-gray-600 mt-1">
            Find matching doctors instantly, or post for provider responses
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step >= s
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}
              >
                {step > s ? <CheckCircle className="w-5 h-5" /> : s}
              </div>
              {s < 3 && (
                <div
                  className={`w-16 h-1 mx-2 ${
                    step > s ? 'bg-primary-600' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: What do you need */}
        {step === 1 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-600" />
              What do you need?
            </h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Procedure or Service *
                </label>
                <input
                  type="text"
                  value={formData.procedure_needed}
                  onChange={(e) => updateForm({ procedure_needed: e.target.value })}
                  placeholder="e.g., MRI, Colonoscopy, Dermatology Visit"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={formData.procedure_category}
                  onChange={(e) => updateForm({ procedure_category: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Select a category</option>
                  {categoriesData?.categories?.map((cat: { name: string; description: string }) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name.charAt(0).toUpperCase() + cat.name.slice(1)} - {cat.description}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  How soon do you need this? *
                </label>
                <div className="grid grid-cols-4 gap-3">
                  {[3, 5, 7, 14].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => updateForm({ needed_within_days: days })}
                      className={`py-3 px-4 rounded-lg border text-sm font-medium transition-colors ${
                        formData.needed_within_days === days
                          ? 'border-primary-600 bg-primary-50 text-primary-700'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      {days} days
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Details
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => updateForm({ description: e.target.value })}
                  placeholder="Any specific requirements or context..."
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <Button onClick={() => setStep(2)} disabled={!canProceedStep1}>
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </Card>
        )}

        {/* Step 2: Location & Insurance */}
        {step === 2 && (
          <>
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary-600" />
                Location & Payment
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your ZIP Code *
                  </label>
                  <input
                    type="text"
                    value={formData.postal_code}
                    onChange={(e) => updateForm({ postal_code: e.target.value })}
                    placeholder="e.g., 10001"
                    maxLength={10}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    How far are you willing to travel?
                  </label>
                  <div className="grid grid-cols-4 gap-3">
                    {[10, 25, 50, 100].map((miles) => (
                      <button
                        key={miles}
                        type="button"
                        onClick={() => updateForm({ max_distance_miles: miles })}
                        className={`py-3 px-4 rounded-lg border text-sm font-medium transition-colors ${
                          formData.max_distance_miles === miles
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        {miles} mi
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Insurance Provider
                  </label>
                  <input
                    type="text"
                    value={formData.insurance_provider}
                    onChange={(e) => updateForm({ insurance_provider: e.target.value })}
                    placeholder="e.g., Blue Cross, Aetna, Medicare"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.willing_to_pay_cash}
                      onChange={(e) => updateForm({ willing_to_pay_cash: e.target.checked })}
                      className="w-5 h-5 text-primary-600 rounded"
                    />
                    <div>
                      <span className="font-medium text-gray-900">Open to cash pay</span>
                      <p className="text-sm text-gray-500">
                        See cash prices from providers (often faster availability)
                      </p>
                    </div>
                  </label>

                  {formData.willing_to_pay_cash && (
                    <div className="mt-4 pl-8">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Maximum you'd pay (optional)
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                        <input
                          type="number"
                          value={formData.max_cash_price}
                          onChange={(e) => updateForm({ max_cash_price: e.target.value })}
                          placeholder="e.g., 500"
                          className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 flex justify-between">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
                <Button onClick={() => setStep(3)} disabled={!canProceedStep2}>
                  Continue
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </Card>

            {/* Matched Doctors Section */}
            {showMatchedDoctors && formData.postal_code && (
              <Card className="p-6 mt-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Phone className="w-5 h-5 text-primary-600" />
                    Doctors Who Can Help
                  </h2>
                  {matchResult?.matched_specialties?.length > 0 && (
                    <span className="text-sm text-gray-500">
                      Matched: {matchResult.matched_specialties.slice(0, 2).join(', ')}
                    </span>
                  )}
                </div>

                {isLoadingMatch ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
                    <span className="ml-2 text-gray-600">Finding doctors...</span>
                  </div>
                ) : matchResult?.doctors?.length > 0 ? (
                  <>
                    <p className="text-sm text-gray-600 mb-4">
                      Found {matchResult.total} doctors near you. Call to check availability.
                    </p>
                    <div className="space-y-4">
                      {matchResult.doctors.slice(0, 10).map((doctor: MatchedDoctor) => (
                        <div
                          key={doctor.id}
                          className={`border rounded-lg p-4 ${
                            doctor.likely_available
                              ? 'border-green-200 bg-green-50'
                              : 'border-gray-200'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-gray-900">{doctor.name}</h3>
                                {doctor.likely_available && (
                                  <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full">
                                    Likely available
                                  </span>
                                )}
                              </div>
                              {doctor.practice_name && (
                                <p className="text-sm text-gray-600">{doctor.practice_name}</p>
                              )}
                              <p className="text-sm text-gray-500">{doctor.specialty}</p>

                              {/* Wait time info */}
                              <div className="mt-2 flex items-center gap-3 text-sm">
                                {doctor.avg_wait_days !== null ? (
                                  <span className={`flex items-center gap-1 ${
                                    doctor.avg_wait_days <= formData.needed_within_days
                                      ? 'text-green-600'
                                      : 'text-orange-600'
                                  }`}>
                                    <Clock className="w-4 h-4" />
                                    {doctor.avg_wait_days <= formData.needed_within_days
                                      ? `~${Math.round(doctor.avg_wait_days)} day wait`
                                      : `~${Math.round(doctor.avg_wait_days)} day wait`
                                    }
                                    {getTrendIcon(doctor.availability_trend)}
                                  </span>
                                ) : (
                                  <span className="text-gray-500 flex items-center gap-1">
                                    <AlertCircle className="w-4 h-4" />
                                    No wait time data
                                  </span>
                                )}
                                <span className={`text-xs px-2 py-0.5 rounded-full ${getFreshnessColor(doctor.data_freshness)}`}>
                                  {getFreshnessLabel(doctor.data_freshness)}
                                </span>
                              </div>

                              {/* Distance */}
                              <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {doctor.distance_miles} miles away
                                {doctor.address.city && ` - ${doctor.address.city}`}
                              </p>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col gap-2 ml-4">
                              {doctor.phone && (
                                <a
                                  href={`tel:${doctor.phone.replace(/\D/g, '')}`}
                                  className="inline-flex items-center justify-center px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
                                >
                                  <Phone className="w-4 h-4 mr-2" />
                                  Call
                                </a>
                              )}
                              <button
                                onClick={() => handleReport(doctor, 'got_appointment')}
                                className="text-xs text-primary-600 hover:text-primary-700"
                              >
                                Report result
                              </button>
                            </div>
                          </div>

                          {/* Phone number display */}
                          {doctor.phone && (
                            <p className="text-sm text-gray-600 mt-2">
                              {doctor.phone}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {matchResult.total > 10 && (
                      <p className="text-sm text-gray-500 text-center mt-4">
                        Showing 10 of {matchResult.total} doctors
                      </p>
                    )}

                    <div className="mt-6 pt-4 border-t border-gray-200">
                      <p className="text-sm text-gray-600">
                        Couldn't reach anyone? Continue to step 3 to post your request and have providers contact you.
                      </p>
                    </div>
                  </>
                ) : matchResult?.matched_specialties?.length === 0 ? (
                  <div className="text-center py-8">
                    <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">
                      We couldn't match "{formData.procedure_needed}" to a specialty.
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Continue to post your request and providers will respond.
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <AlertCircle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">
                      No doctors found near {formData.postal_code}.
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Try expanding your search radius or continue to post your request.
                    </p>
                  </div>
                )}
              </Card>
            )}
          </>
        )}

        {/* Step 3: Contact Info */}
        {step === 3 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary-600" />
              Your Contact Info
            </h2>

            <p className="text-sm text-gray-600 mb-6">
              This is only shared with providers who respond to your request.
            </p>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your Name *
                </label>
                <input
                  type="text"
                  value={formData.patient_name}
                  onChange={(e) => updateForm({ patient_name: e.target.value })}
                  placeholder="Full name"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={formData.patient_email}
                  onChange={(e) => updateForm({ patient_email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  We'll notify you when providers respond
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number (optional)
                </label>
                <input
                  type="tel"
                  value={formData.patient_phone}
                  onChange={(e) => updateForm({ patient_phone: e.target.value })}
                  placeholder="(555) 123-4567"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            {/* Summary */}
            <div className="mt-8 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">Your Request</h3>
              <div className="text-sm text-gray-600 space-y-1">
                <p><span className="font-medium">Need:</span> {formData.procedure_needed}</p>
                <p><span className="font-medium">When:</span> Within {formData.needed_within_days} days</p>
                <p><span className="font-medium">Where:</span> {formData.postal_code}, up to {formData.max_distance_miles} miles</p>
                {formData.insurance_provider && (
                  <p><span className="font-medium">Insurance:</span> {formData.insurance_provider}</p>
                )}
                {formData.willing_to_pay_cash && (
                  <p><span className="font-medium">Cash pay:</span> Yes{formData.max_cash_price && ` (up to $${formData.max_cash_price})`}</p>
                )}
              </div>
            </div>

            {mutation.isError && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {mutation.error instanceof Error ? mutation.error.message : 'Failed to submit request'}
              </div>
            )}

            <div className="mt-8 flex justify-between">
              <Button variant="secondary" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <Button onClick={handleSubmit} disabled={!canSubmit || mutation.isPending}>
                {mutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit Request
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Report Modal */}
      {reportingDoctor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-semibold text-gray-900">Report Call Result</h3>
              <button onClick={() => setReportingDoctor(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              How did your call to {reportingDoctor.name} go?
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Got an appointment in how many days?
                </label>
                <input
                  type="number"
                  value={reportWaitDays}
                  onChange={(e) => setReportWaitDays(e.target.value)}
                  placeholder="e.g., 3"
                  min="0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <Button
                onClick={submitAppointmentReport}
                disabled={!reportWaitDays || reportMutation.isPending}
                className="w-full"
              >
                {reportMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle className="w-4 h-4 mr-2" />
                )}
                Got Appointment
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">or</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    reportMutation.mutate({ doctorId: reportingDoctor.id, reportType: 'no_availability' });
                  }}
                  className="py-2 px-3 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={reportMutation.isPending}
                >
                  Fully Booked
                </button>
                <button
                  onClick={() => {
                    reportMutation.mutate({ doctorId: reportingDoctor.id, reportType: 'wrong_info' });
                  }}
                  className="py-2 px-3 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={reportMutation.isPending}
                >
                  Wrong Number
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
