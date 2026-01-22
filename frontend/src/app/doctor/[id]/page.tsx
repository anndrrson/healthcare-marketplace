'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  MapPin,
  Phone,
  Mail,
  Calendar,
  CheckCircle,
  Award,
  Clock,
  Shield,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatTime, formatPhoneNumber } from '@/lib/utils';

export default function DoctorProfilePage() {
  const { id } = useParams();

  const { data: doctor, isLoading, error } = useQuery({
    queryKey: ['doctor', id],
    queryFn: () => api.getDoctorById(id as string),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-12 w-12 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Doctor Not Found</h1>
          <p className="text-gray-600 mb-4">
            The doctor profile you're looking for doesn't exist.
          </p>
          <Link href="/search">
            <Button>Back to Search</Button>
          </Link>
        </div>
      </div>
    );
  }

  const fullName = `Dr. ${doctor.first_name} ${doctor.last_name}`;
  const fullAddress = [
    doctor.address_line1,
    doctor.address_line2,
    doctor.city && doctor.state
      ? `${doctor.city}, ${doctor.state} ${doctor.zip}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  // Group availability by date
  const availabilityByDate = doctor.availability.reduce(
    (acc, slot) => {
      const date = slot.date;
      if (!acc[date]) {
        acc[date] = [];
      }
      acc[date].push(slot);
      return acc;
    },
    {} as Record<string, typeof doctor.availability>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Back Link */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link
            href="/search"
            className="inline-flex items-center text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Search Results
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header Card */}
            <Card>
              <div className="flex flex-col md:flex-row gap-6 p-6">
                {/* Avatar */}
                <div className="flex-shrink-0">
                  <div className="w-32 h-32 bg-primary-100 rounded-full flex items-center justify-center">
                    <span className="text-4xl font-bold text-primary-600">
                      {doctor.first_name[0]}
                      {doctor.last_name[0]}
                    </span>
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1">
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                    {fullName}
                  </h1>
                  <p className="text-lg text-primary-600 mt-1">
                    {doctor.specialty_primary}
                  </p>
                  {doctor.specialty_secondary && (
                    <p className="text-gray-600">{doctor.specialty_secondary}</p>
                  )}
                  {doctor.practice_name && (
                    <p className="text-gray-600 mt-2">{doctor.practice_name}</p>
                  )}

                  {/* Badges */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {doctor.accepts_new_patients && (
                      <Badge variant="success">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Accepting New Patients
                      </Badge>
                    )}
                    {doctor.board_certified && (
                      <Badge variant="primary">
                        <Award className="h-3 w-3 mr-1" />
                        Board Certified
                      </Badge>
                    )}
                    {doctor.years_experience && (
                      <Badge variant="gray">
                        {doctor.years_experience}+ Years Experience
                      </Badge>
                    )}
                    <Badge
                      variant={
                        doctor.license_status === 'active' ? 'success' : 'danger'
                      }
                    >
                      <Shield className="h-3 w-3 mr-1" />
                      License: {doctor.license_status}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>

            {/* About */}
            {doctor.bio && (
              <Card>
                <CardHeader>
                  <CardTitle>About</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 whitespace-pre-line">{doctor.bio}</p>
                </CardContent>
              </Card>
            )}

            {/* Credentials */}
            <Card>
              <CardHeader>
                <CardTitle>Credentials</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 mb-1">
                      NPI Number
                    </h4>
                    <p className="text-gray-900">{doctor.npi}</p>
                  </div>
                  {doctor.license_number && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-1">
                        License Number
                      </h4>
                      <p className="text-gray-900">
                        {doctor.license_number} ({doctor.license_state})
                      </p>
                    </div>
                  )}
                  {doctor.license_expiry && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-1">
                        License Expiry
                      </h4>
                      <p className="text-gray-900">
                        {formatDate(doctor.license_expiry)}
                      </p>
                    </div>
                  )}
                  {doctor.languages && doctor.languages.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-1">
                        Languages
                      </h4>
                      <p className="text-gray-900">{doctor.languages.join(', ')}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Insurance */}
            {doctor.insurance.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Insurance Accepted</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {doctor.insurance.map((ins) => (
                      <Badge key={ins} variant="gray" size="md">
                        {ins}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Availability */}
            {Object.keys(availabilityByDate).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Upcoming Availability</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(availabilityByDate)
                      .slice(0, 7)
                      .map(([date, slots]) => (
                        <div key={date}>
                          <h4 className="font-medium text-gray-900 mb-2">
                            {formatDate(date)}
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {slots
                              .filter((s) => !s.is_booked)
                              .map((slot, idx) => (
                                <Badge key={idx} variant="primary" size="md">
                                  <Clock className="h-3 w-3 mr-1" />
                                  {formatTime(slot.time)}
                                </Badge>
                              ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Card */}
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Address */}
                  {fullAddress && (
                    <div className="flex gap-3">
                      <MapPin className="h-5 w-5 text-gray-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          Address
                        </p>
                        <p className="text-sm text-gray-600 whitespace-pre-line">
                          {fullAddress}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Phone */}
                  {doctor.phone && (
                    <div className="flex gap-3">
                      <Phone className="h-5 w-5 text-gray-400 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Phone</p>
                        <a
                          href={`tel:${doctor.phone}`}
                          className="text-sm text-primary-600 hover:underline"
                        >
                          {formatPhoneNumber(doctor.phone)}
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Email */}
                  {doctor.email && (
                    <div className="flex gap-3">
                      <Mail className="h-5 w-5 text-gray-400 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Email</p>
                        <a
                          href={`mailto:${doctor.email}`}
                          className="text-sm text-primary-600 hover:underline"
                        >
                          {doctor.email}
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6 space-y-3">
                  <Link href={`/book/${doctor.id}`}>
                    <Button className="w-full">
                      <Calendar className="h-4 w-4 mr-2" />
                      Request Appointment
                    </Button>
                  </Link>
                  {doctor.phone && (
                    <a href={`tel:${doctor.phone}`}>
                      <Button variant="secondary" className="w-full">
                        <Phone className="h-4 w-4 mr-2" />
                        Call Office
                      </Button>
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
