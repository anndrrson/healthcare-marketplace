'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PageTransition, StaggerContainer, StaggerItem, Floating } from '@/components/ui/PageTransition';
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
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white overflow-hidden">
        {/* Gradient orbs */}
        <div className="gradient-orb gradient-orb-primary w-96 h-96 -top-48 -left-48" />
        <div className="gradient-orb gradient-orb-secondary w-80 h-80 top-1/2 -right-40" />
        <div className="gradient-orb gradient-orb-primary w-64 h-64 -bottom-32 left-1/4" />

        {/* Pattern overlay */}
        <div className="absolute inset-0 bg-hero-pattern opacity-50 pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <PageTransition>
            <div className="text-center max-w-3xl mx-auto">
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6"
              >
                Find Available Doctors{' '}
                <span className="text-primary-200">Near You</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-lg md:text-xl text-primary-100 mb-10"
              >
                Search by specialty and location. We verify appointment
                availability so you can book with confidence.
              </motion.p>

              {/* Search Form */}
              <motion.form
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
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
              </motion.form>
            </div>
          </PageTransition>
        </div>
      </section>

      {/* Popular Specialties */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-2xl md:text-3xl font-bold text-gray-900 text-center mb-10"
          >
            Popular Specialties
          </motion.h2>
          <StaggerContainer className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {popularSpecialties.map((specialty, index) => (
              <StaggerItem key={specialty.name}>
                <Floating amplitude={5} duration={3 + index * 0.5}>
                  <button
                    onClick={() => handleQuickSearch(specialty.name)}
                    className="bg-white rounded-xl p-6 text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-300 border border-gray-200 w-full group"
                  >
                    <div
                      className={`${specialty.color} w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-300`}
                    >
                      <specialty.icon className="h-7 w-7" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {specialty.name}
                    </span>
                  </button>
                </Floating>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Finding and booking an appointment with a doctor has never been
              easier. Follow these simple steps.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-4 gap-8">
            {howItWorks.map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center relative"
              >
                <div className="bg-gradient-to-br from-primary-500 to-primary-600 text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold shadow-lg shadow-primary-500/25">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-gray-600 text-sm">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <StaggerContainer className="grid md:grid-cols-3 gap-8">
            <StaggerItem>
              <div className="bg-white rounded-xl p-8 border border-gray-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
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
            </StaggerItem>
            <StaggerItem>
              <div className="bg-white rounded-xl p-8 border border-gray-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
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
            </StaggerItem>
            <StaggerItem>
              <div className="bg-white rounded-xl p-8 border border-gray-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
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
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-br from-primary-600 to-primary-700 relative overflow-hidden">
        {/* Gradient orbs */}
        <div className="gradient-orb gradient-orb-secondary w-64 h-64 -top-32 -right-32 opacity-20" />
        <div className="gradient-orb gradient-orb-primary w-48 h-48 -bottom-24 -left-24 opacity-20" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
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
          </motion.div>
        </div>
      </section>
    </div>
  );
}
