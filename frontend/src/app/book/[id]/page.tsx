'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import {
  ArrowLeft,
  CheckCircle,
  Calendar,
  User,
  Phone,
  Mail,
  FileText,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { formatPhoneNumber } from '@/lib/utils';

const bookingSchema = z.object({
  patient_name: z.string().min(2, 'Name is required'),
  patient_phone: z.string().min(10, 'Valid phone number is required'),
  patient_email: z.string().email('Valid email is required'),
  insurance_provider: z.string().optional(),
  preferred_date_1: z.string().min(1, 'At least one preferred date is required'),
  preferred_date_2: z.string().optional(),
  preferred_date_3: z.string().optional(),
  reason_for_visit: z.string().min(10, 'Please describe your reason for visit'),
});

type BookingFormData = z.infer<typeof bookingSchema>;

export default function BookingPage() {
  const { id } = useParams();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [bookingId, setBookingId] = useState<string | null>(null);

  const { data: doctor, isLoading: doctorLoading } = useQuery({
    queryKey: ['doctor', id],
    queryFn: () => api.getDoctorById(id as string),
    enabled: !!id,
  });

  const { data: insuranceProviders } = useQuery({
    queryKey: ['insurance'],
    queryFn: () => api.getInsuranceProviders(),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
  });

  const bookingMutation = useMutation({
    mutationFn: (data: BookingFormData) => {
      const preferredDates = [
        data.preferred_date_1,
        data.preferred_date_2,
        data.preferred_date_3,
      ].filter(Boolean) as string[];

      return api.createBooking({
        doctor_id: id as string,
        patient_name: data.patient_name,
        patient_phone: data.patient_phone,
        patient_email: data.patient_email,
        insurance_provider: data.insurance_provider,
        preferred_dates: preferredDates,
        reason_for_visit: data.reason_for_visit,
      });
    },
    onSuccess: (result) => {
      setBookingId(result.booking.id);
      setStep(4);
    },
  });

  const onSubmit = (data: BookingFormData) => {
    if (step === 3) {
      bookingMutation.mutate(data);
    } else {
      setStep(step + 1);
    }
  };

  const insuranceOptions = [
    { value: '', label: 'No Insurance / Self-Pay' },
    ...(insuranceProviders?.map((p) => ({ value: p.name, label: p.name })) || []),
  ];

  // Get min date (tomorrow)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  // Get max date (3 months from now)
  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() + 3);
  const maxDateStr = maxDate.toISOString().split('T')[0];

  if (doctorLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-12 w-12 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Doctor Not Found</h1>
          <Link href="/search">
            <Button>Back to Search</Button>
          </Link>
        </div>
      </div>
    );
  }

  const fullName = `Dr. ${doctor.first_name} ${doctor.last_name}`;

  // Success state
  if (step === 4 && bookingId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-lg w-full text-center">
          <CardContent className="p-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Appointment Request Submitted!
            </h1>
            <p className="text-gray-600 mb-6">
              We've received your appointment request with {fullName}. You'll
              receive a confirmation email shortly.
            </p>

            <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
              <p className="text-sm text-gray-500 mb-1">Booking Reference</p>
              <p className="font-mono text-gray-900">{bookingId}</p>
            </div>

            <div className="text-sm text-gray-600 mb-6">
              <p className="font-medium mb-2">What happens next?</p>
              <ol className="list-decimal list-inside space-y-1 text-left">
                <li>Our team will contact the doctor's office</li>
                <li>We'll verify availability for your preferred dates</li>
                <li>You'll receive confirmation within 24-48 hours</li>
              </ol>
            </div>

            <div className="space-y-3">
              <Link href="/search">
                <Button className="w-full">Search for More Doctors</Button>
              </Link>
              <Link href="/">
                <Button variant="secondary" className="w-full">
                  Return Home
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link
            href={`/doctor/${id}`}
            className="inline-flex items-center text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Profile
          </Link>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step >= s
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {step > s ? <CheckCircle className="h-5 w-5" /> : s}
                </div>
                {s < 3 && (
                  <div
                    className={`h-1 w-full mx-2 ${
                      step > s ? 'bg-primary-600' : 'bg-gray-200'
                    }`}
                    style={{ width: '100px' }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-500">
            <span>Your Info</span>
            <span>Preferences</span>
            <span>Confirm</span>
          </div>
        </div>

        {/* Doctor Summary */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-lg font-bold text-primary-600">
                  {doctor.first_name[0]}
                  {doctor.last_name[0]}
                </span>
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">{fullName}</h2>
                <p className="text-sm text-gray-600">{doctor.specialty_primary}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Step 1: Patient Information */}
          {step === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Patient Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  label="Full Name"
                  placeholder="John Doe"
                  error={errors.patient_name?.message}
                  {...register('patient_name')}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  placeholder="(555) 123-4567"
                  error={errors.patient_phone?.message}
                  {...register('patient_phone')}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="john@example.com"
                  error={errors.patient_email?.message}
                  {...register('patient_email')}
                />
                <Select
                  label="Insurance Provider"
                  options={insuranceOptions}
                  {...register('insurance_provider')}
                />
              </CardContent>
            </Card>
          )}

          {/* Step 2: Appointment Preferences */}
          {step === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Appointment Preferences
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600 mb-4">
                  Select up to 3 preferred dates for your appointment. We'll do
                  our best to accommodate your preferences.
                </p>

                <Input
                  label="Preferred Date 1 (Required)"
                  type="date"
                  min={minDate}
                  max={maxDateStr}
                  error={errors.preferred_date_1?.message}
                  {...register('preferred_date_1')}
                />
                <Input
                  label="Preferred Date 2 (Optional)"
                  type="date"
                  min={minDate}
                  max={maxDateStr}
                  {...register('preferred_date_2')}
                />
                <Input
                  label="Preferred Date 3 (Optional)"
                  type="date"
                  min={minDate}
                  max={maxDateStr}
                  {...register('preferred_date_3')}
                />

                <Textarea
                  label="Reason for Visit"
                  placeholder="Please describe your reason for visiting the doctor..."
                  rows={4}
                  error={errors.reason_for_visit?.message}
                  {...register('reason_for_visit')}
                />
              </CardContent>
            </Card>
          )}

          {/* Step 3: Confirmation */}
          {step === 3 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Confirm Your Request
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2">
                    Patient Information
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <span>{watch('patient_name')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span>{formatPhoneNumber(watch('patient_phone'))}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <span>{watch('patient_email')}</span>
                    </div>
                    {watch('insurance_provider') && (
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span>{watch('insurance_provider')}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2">
                    Preferred Dates
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <ul className="space-y-1">
                      {[
                        watch('preferred_date_1'),
                        watch('preferred_date_2'),
                        watch('preferred_date_3'),
                      ]
                        .filter(Boolean)
                        .map((date, idx) => (
                          <li key={idx} className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span>
                              {new Date(date as string).toLocaleDateString(
                                'en-US',
                                {
                                  weekday: 'long',
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                }
                              )}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-500 mb-2">
                    Reason for Visit
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-gray-900">{watch('reason_for_visit')}</p>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-800">
                    By submitting this request, you agree that we may contact
                    the doctor's office on your behalf to schedule this
                    appointment. You will receive confirmation via email within
                    24-48 hours.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Navigation Buttons */}
          <div className="mt-6 flex justify-between">
            {step > 1 ? (
              <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : (
              <div />
            )}
            <Button
              type="submit"
              isLoading={bookingMutation.isPending}
            >
              {step === 3 ? 'Submit Request' : 'Continue'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
