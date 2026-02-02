'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { DoctorSearchResult, Country, DistanceUnit, DEFAULT_COUNTRIES } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { DoctorCardSkeleton, SearchResultsSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { StaggerContainer, StaggerItem } from '@/components/ui/PageTransition';
import { useErrorToast } from '@/components/ui/Toast';
import {
  Search,
  MapPin,
  Phone,
  Calendar,
  CheckCircle,
  Clock,
  Filter,
  ChevronLeft,
  ChevronRight,
  Globe,
  MessageSquare,
} from 'lucide-react';
import Link from 'next/link';
import { AvailabilityFeedback, FreshnessBadge } from '@/components/ui/AvailabilityFeedback';
import {
  formatDistance,
  formatRelativeTime,
  getPostalCodePlaceholder,
  getCountryFlag,
} from '@/lib/utils';

// Loading fallback for search page
function SearchPageLoading() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="skeleton h-12 w-full rounded-lg" />
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SearchResultsSkeleton count={3} />
      </div>
    </div>
  );
}

// Main search page with Suspense boundary
export default function SearchPage() {
  return (
    <Suspense fallback={<SearchPageLoading />}>
      <SearchPageContent />
    </Suspense>
  );
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const showError = useErrorToast();

  // Search state
  const [specialty, setSpecialty] = useState(searchParams.get('specialty') || '');
  const [postalCode, setPostalCode] = useState(
    searchParams.get('postal_code') || searchParams.get('zip') || ''
  );
  const [countryCode, setCountryCode] = useState(searchParams.get('country_code') || 'US');
  const [radius, setRadius] = useState(searchParams.get('radius') || '25');
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(
    (searchParams.get('distance_unit') as DistanceUnit) || 'mi'
  );
  const [insurance, setInsurance] = useState(searchParams.get('insurance') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort_by') || 'distance');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
  const [showFilters, setShowFilters] = useState(false);

  // Fetch countries
  const { data: countries } = useQuery({
    queryKey: ['countries'],
    queryFn: () => api.getCountries(),
    staleTime: 1000 * 60 * 60, // 1 hour
    placeholderData: DEFAULT_COUNTRIES,
  });

  // Fetch specialties
  const { data: specialties } = useQuery({
    queryKey: ['specialties'],
    queryFn: () => api.getSpecialties(),
  });

  // Fetch insurance providers for selected country
  const { data: insuranceProviders } = useQuery({
    queryKey: ['insurance', countryCode],
    queryFn: () => api.getInsuranceProvidersByCountry(countryCode),
    enabled: !!countryCode,
  });

  // Update distance unit and radius when country changes
  useEffect(() => {
    const country = countries?.find((c) => c.code === countryCode);
    if (country) {
      setDistanceUnit(country.distance_unit);
      // Reset insurance when country changes
      setInsurance('');
    }
  }, [countryCode, countries]);

  // Search doctors
  const {
    data: searchResults,
    isLoading,
    error,
  } = useQuery({
    queryKey: [
      'doctors',
      specialty,
      postalCode,
      countryCode,
      radius,
      distanceUnit,
      insurance,
      sortBy,
      page,
    ],
    queryFn: () =>
      api.searchDoctors({
        specialty,
        postal_code: postalCode || undefined,
        country_code: countryCode,
        radius: parseInt(radius, 10),
        distance_unit: distanceUnit,
        insurance: insurance || undefined,
        sort_by: sortBy as 'distance' | 'next_available' | 'name',
        page,
        limit: 10,
      }),
    enabled: !!specialty,
  });

  // Show error toast on search error
  useEffect(() => {
    if (error) {
      showError(error instanceof Error ? error.message : 'Failed to search doctors');
    }
  }, [error, showError]);

  // Update URL when search params change
  useEffect(() => {
    const params = new URLSearchParams();
    if (specialty) params.set('specialty', specialty);
    if (postalCode) params.set('postal_code', postalCode);
    if (countryCode !== 'US') params.set('country_code', countryCode);
    if (radius !== '25') params.set('radius', radius);
    if (distanceUnit !== 'mi') params.set('distance_unit', distanceUnit);
    if (insurance) params.set('insurance', insurance);
    if (sortBy !== 'distance') params.set('sort_by', sortBy);
    if (page > 1) params.set('page', page.toString());

    router.replace(`/search?${params.toString()}`, { scroll: false });
  }, [specialty, postalCode, countryCode, radius, distanceUnit, insurance, sortBy, page, router]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  const specialtyOptions =
    specialties?.map((s) => ({ value: s.name, label: s.name })) || [];

  const countryOptions = useMemo(
    () =>
      (countries || DEFAULT_COUNTRIES).map((c) => ({
        value: c.code,
        label: `${getCountryFlag(c.code)} ${c.name}`,
      })),
    [countries]
  );

  const insuranceOptions = [
    { value: '', label: 'All Insurance' },
    ...(insuranceProviders?.map((p) => ({
      value: p.name,
      label: p.is_public_health ? `${p.name} (Public)` : p.name,
    })) || []),
  ];

  const radiusOptions = useMemo(() => {
    if (distanceUnit === 'km') {
      return [
        { value: '5', label: '5 km' },
        { value: '10', label: '10 km' },
        { value: '25', label: '25 km' },
        { value: '50', label: '50 km' },
        { value: '100', label: '100 km' },
      ];
    }
    return [
      { value: '5', label: '5 miles' },
      { value: '10', label: '10 miles' },
      { value: '25', label: '25 miles' },
      { value: '50', label: '50 miles' },
      { value: '100', label: '100 miles' },
    ];
  }, [distanceUnit]);

  const sortOptions = [
    { value: 'distance', label: 'Distance' },
    { value: 'next_available', label: 'Next Available' },
    { value: 'name', label: 'Name' },
  ];

  const postalCodePlaceholder = getPostalCodePlaceholder(countryCode);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Search Header */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <form onSubmit={handleSearch} className="flex flex-col gap-4">
            {/* Country selector row */}
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-gray-400" />
              <Select
                options={countryOptions}
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-48"
              />
            </div>

            {/* Main search row */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <Select
                  options={specialtyOptions}
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Select a specialty"
                />
              </div>
              <div className="md:w-48">
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <Input
                    type="text"
                    placeholder={postalCodePlaceholder}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Button type="submit">
                <Search className="h-4 w-4 mr-2" />
                Search
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowFilters(!showFilters)}
                className="md:hidden"
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
            </div>

            {/* Filter Bar */}
            <div
              className={`md:flex items-center gap-4 ${
                showFilters ? 'block' : 'hidden md:flex'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Radius:</span>
                <Select
                  options={radiusOptions}
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                  className="w-32"
                />
              </div>
              <div className="flex items-center gap-2 mt-2 md:mt-0">
                <span className="text-sm text-gray-600">Insurance:</span>
                <Select
                  options={insuranceOptions}
                  value={insurance}
                  onChange={(e) => setInsurance(e.target.value)}
                  className="w-48"
                />
              </div>
              <div className="flex items-center gap-2 mt-2 md:mt-0 md:ml-auto">
                <span className="text-sm text-gray-600">Sort by:</span>
                <Select
                  options={sortOptions}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-40"
                />
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!specialty ? (
          <EmptyState
            illustration="search"
            title="Start Your Search"
            description="Select a specialty to find available doctors near you."
          />
        ) : isLoading ? (
          <SearchResultsSkeleton count={5} />
        ) : error ? (
          <EmptyState
            illustration="error"
            title="Search Error"
            description={error instanceof Error ? error.message : 'Unable to search doctors'}
            primaryAction={{
              label: 'Try Again',
              onClick: () => window.location.reload(),
            }}
          />
        ) : searchResults?.results.length === 0 ? (
          <EmptyState
            illustration="location"
            title="No Doctors Found"
            description="Try expanding your search radius or changing your filters."
            primaryAction={{
              label: 'Expand Radius',
              onClick: () => setRadius('100'),
            }}
            secondaryAction={{
              label: 'Clear Filters',
              onClick: () => {
                setInsurance('');
                setRadius('25');
              },
            }}
          />
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <p className="text-gray-600">
                Showing {searchResults?.results.length} of {searchResults?.total}{' '}
                doctors
              </p>
            </div>

            <StaggerContainer className="space-y-4">
              {searchResults?.results.map((doctor) => (
                <StaggerItem key={doctor.id}>
                  <DoctorCard
                    doctor={doctor}
                    distanceUnit={distanceUnit}
                  />
                </StaggerItem>
              ))}
            </StaggerContainer>

            {/* Pagination */}
            {searchResults && searchResults.pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-4">
                <Button
                  variant="secondary"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <span className="text-gray-600">
                  Page {page} of {searchResults.pages}
                </span>
                <Button
                  variant="secondary"
                  disabled={page === searchResults.pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function DoctorCard({
  doctor,
  distanceUnit,
}: {
  doctor: DoctorSearchResult;
  distanceUnit: DistanceUnit;
}) {
  const [showFeedback, setShowFeedback] = useState(false);

  // Use the distance in the appropriate unit
  const displayDistance = doctor.distance_unit === distanceUnit
    ? doctor.distance
    : doctor.distance_miles;

  if (showFeedback) {
    return (
      <Card className="p-4" animate>
        <AvailabilityFeedback
          doctorId={doctor.id}
          doctorName={doctor.name}
          onClose={() => setShowFeedback(false)}
        />
      </Card>
    );
  }

  return (
    <Card hoverable>
      <div className="flex flex-col md:flex-row gap-6 p-6">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <Avatar name={doctor.name} size="lg" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Link href={`/doctor/${doctor.id}`}>
                <h3 className="text-lg font-semibold text-gray-900 hover:text-primary-600 transition-colors">
                  {doctor.name}
                </h3>
              </Link>
              <p className="text-gray-600">{doctor.specialty}</p>
              {doctor.practice_name && (
                <p className="text-sm text-gray-500">{doctor.practice_name}</p>
              )}
            </div>
            <div className="text-right flex-shrink-0">
              <span className="text-lg font-semibold text-gray-900">
                {formatDistance(displayDistance, distanceUnit)}
              </span>
              <p className="text-sm text-gray-500">away</p>
            </div>
          </div>

          {/* Address & Phone */}
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
            {doctor.address.city && (
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                <span>
                  {doctor.address.city}
                  {(doctor.address.region || doctor.address.state) &&
                    `, ${doctor.address.region || doctor.address.state}`}
                </span>
              </div>
            )}
            {doctor.phone && (
              <a
                href={`tel:${doctor.phone}`}
                className="flex items-center gap-1 hover:text-primary-600 transition-colors"
              >
                <Phone className="h-4 w-4" />
                <span>{doctor.phone}</span>
              </a>
            )}
          </div>

          {/* Badges */}
          <div className="mt-3 flex flex-wrap gap-2">
            {doctor.data_freshness && (
              <FreshnessBadge
                freshness={doctor.data_freshness}
                reportCount={doctor.report_count}
              />
            )}
            {doctor.accepts_new_patients && (
              <Badge variant="success" dot dotColor="green">
                <CheckCircle className="h-3 w-3 mr-1" />
                Accepting New Patients
              </Badge>
            )}
            {doctor.board_certified && (
              <Badge variant="primary">Board Certified</Badge>
            )}
            {doctor.next_available && (
              <Badge variant="warning">
                <Calendar className="h-3 w-3 mr-1" />
                Next: {new Date(doctor.next_available).toLocaleDateString()}
              </Badge>
            )}
          </div>

          {/* Insurance */}
          {doctor.insurance_accepted.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-gray-500 mb-1">Insurance Accepted:</p>
              <div className="flex flex-wrap gap-1">
                {doctor.insurance_accepted.slice(0, 4).map((ins) => (
                  <Badge key={ins} variant="gray" size="sm">
                    {ins}
                  </Badge>
                ))}
                {doctor.insurance_accepted.length > 4 && (
                  <Badge variant="gray" size="sm">
                    +{doctor.insurance_accepted.length - 4} more
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Last Verified */}
          {doctor.last_verified && (
            <div className="mt-3 flex items-center gap-1 text-xs text-gray-400">
              <Clock className="h-3 w-3" />
              <span>Availability verified {formatRelativeTime(doctor.last_verified)}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 md:w-40">
          <Link href={`/doctor/${doctor.id}`}>
            <Button className="w-full">View Profile</Button>
          </Link>
          <Link href={`/book/${doctor.id}`}>
            <Button variant="secondary" className="w-full">
              Request Appointment
            </Button>
          </Link>
          <button
            onClick={() => setShowFeedback(true)}
            className="flex items-center justify-center gap-1 text-sm text-gray-500 hover:text-primary-600 py-2 transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            Report availability
          </button>
        </div>
      </div>
    </Card>
  );
}
