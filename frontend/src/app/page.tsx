'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  Search,
  MapPin,
  Calendar,
  CheckCircle,
  Heart,
  Brain,
  Eye,
  Bone,
  Baby,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';

const popularSpecialties = [
  { name: 'Family Medicine', icon: UserRound, color: 'bg-blue-100 text-blue-600' },
  { name: 'Cardiology', icon: Heart, color: 'bg-red-100 text-red-600' },
  { name: 'Dermatology', icon: Eye, color: 'bg-purple-100 text-purple-600' },
  { name: 'Orthopedics', icon: Bone, color: 'bg-orange-100 text-orange-600' },
  { name: 'Pediatrics', icon: Baby, color: 'bg-pink-100 text-pink-600' },
  { name: 'Neurology', icon: Brain, color: 'bg-indigo-100 text-indigo-600' },
];

const howItWorks = [
  {
    step: '1',
    title: 'Search',
    description: 'Enter your specialty and location to find available doctors near you.',
  },
  {
    step: '2',
    title: 'Compare',
    description: 'Review doctor profiles, availability, and insurance accepted.',
  },
  {
    step: '3',
    title: 'Request',
    description: 'Submit your appointment request with your preferred dates.',
  },
  {
    step: '4',
    title: 'Confirm',
    description: 'We verify availability and confirm your appointment.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [specialty, setSpecialty] = useState('');
  const [location, setLocation] = useState('');

  const { data: specialties } = useQuery({
    queryKey: ['specialties'],
    queryFn: () => api.getSpecialties(),
  });

  const specialtyOptions =
    specialties?.map((s) => ({ value: s.name, label: s.name })) || [];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();

    if (!specialty) {
      return;
    }

    const params = new URLSearchParams();
    params.set('specialty', specialty);
    if (location) {
      params.set('zip', location);
    }

    router.push(`/search?${params.toString()}`);
  };

  const handleQuickSearch = (specialtyName: string) => {
    const params = new URLSearchParams();
    params.set('specialty', specialtyName);
    router.push(`/search?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              Find Available Doctors Near You
            </h1>
            <p className="text-lg md:text-xl text-primary-100 mb-10">
              Search by specialty and location. We verify appointment
              availability so you can book with confidence.
            </p>

            {/* Search Form */}
            <form
              onSubmit={handleSearch}
              className="bg-white rounded-xl shadow-2xl p-4 md:p-6"
            >
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Select
                    options={specialtyOptions}
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="Select a specialty"
                    className="text-gray-900"
                  />
                </div>
                <div className="flex-1">
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      type="text"
                      placeholder="ZIP code or city"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="pl-10 text-gray-900"
                    />
                  </div>
                </div>
                <Button type="submit" size="lg" className="md:w-auto">
                  <Search className="h-5 w-5 mr-2" />
                  Search
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Popular Specialties */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-10">
            Popular Specialties
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {popularSpecialties.map((specialty) => (
              <button
                key={specialty.name}
                onClick={() => handleQuickSearch(specialty.name)}
                className="bg-white rounded-xl p-6 text-center hover:shadow-lg transition-shadow border border-gray-200"
              >
                <div
                  className={`${specialty.color} w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3`}
                >
                  <specialty.icon className="h-7 w-7" />
                </div>
                <span className="text-sm font-medium text-gray-900">
                  {specialty.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-4">
            How It Works
          </h2>
          <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
            Finding and booking an appointment with a doctor has never been
            easier. Follow these simple steps.
          </p>
          <div className="grid md:grid-cols-4 gap-8">
            {howItWorks.map((item, index) => (
              <div key={item.step} className="text-center">
                <div className="bg-primary-100 text-primary-600 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-gray-600 text-sm">{item.description}</p>
                {index < howItWorks.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-full w-full h-0.5 bg-primary-100 -translate-x-1/2" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-xl p-8 border border-gray-200">
              <div className="bg-green-100 text-green-600 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <CheckCircle className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Verified Availability
              </h3>
              <p className="text-gray-600 text-sm">
                We regularly verify appointment availability with doctor
                offices so you know exactly when they can see you.
              </p>
            </div>
            <div className="bg-white rounded-xl p-8 border border-gray-200">
              <div className="bg-blue-100 text-blue-600 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Calendar className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Quick Booking
              </h3>
              <p className="text-gray-600 text-sm">
                Submit your preferred dates and we handle the rest. Get
                confirmation within 24-48 hours.
              </p>
            </div>
            <div className="bg-white rounded-xl p-8 border border-gray-200">
              <div className="bg-purple-100 text-purple-600 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Location-Based Search
              </h3>
              <p className="text-gray-600 text-sm">
                Find doctors near you sorted by distance. Filter by insurance
                and specialty to find the perfect match.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-primary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
            Ready to Find Your Doctor?
          </h2>
          <p className="text-primary-100 mb-8 max-w-2xl mx-auto">
            Join thousands of patients who have found available doctors through
            our platform.
          </p>
          <Link href="/search">
            <Button
              variant="secondary"
              size="lg"
              className="bg-white text-primary-600 hover:bg-gray-100"
            >
              Start Searching
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
