'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  Clock,
  Users,
  CheckCircle,
  ArrowRight,
  Zap,
  Shield,
  DollarSign,
  Building2,
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function getStats() {
  const response = await fetch(`${API_URL}/api/urgent/stats`);
  if (!response.ok) throw new Error('Failed to fetch stats');
  return response.json();
}

export default function UrgentPage() {
  const { data: stats } = useQuery({
    queryKey: ['urgent-stats'],
    queryFn: getStats,
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-6xl mx-auto px-4 py-16 sm:py-24">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-6">
              Need a Procedure <span className="text-primary-200">This Week?</span>
            </h1>
            <p className="text-xl text-primary-100 max-w-2xl mx-auto mb-8">
              Instantly find doctors from our network of 11,000+ providers. See crowdsourced wait times,
              call directly, and report results to help others.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/urgent/request">
                <Button size="lg" className="bg-white text-primary-700 hover:bg-primary-50 w-full sm:w-auto">
                  <Zap className="w-5 h-5 mr-2" />
                  I Need an Appointment
                </Button>
              </Link>
              <Link href="/urgent/provider/register">
                <Button size="lg" variant="secondary" className="border-white text-white hover:bg-primary-700 w-full sm:w-auto">
                  <Building2 className="w-5 h-5 mr-2" />
                  I'm a Provider
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="max-w-4xl mx-auto px-4 -mt-8">
          <div className="grid grid-cols-3 gap-4">
            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-primary-600">{stats.open_requests}</div>
              <div className="text-sm text-gray-600">Active Requests</div>
            </Card>
            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-primary-600">{stats.providers}</div>
              <div className="text-sm text-gray-600">Providers</div>
            </Card>
            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.successful_bookings}</div>
              <div className="text-sm text-gray-600">Appointments Made</div>
            </Card>
          </div>
        </div>
      )}

      {/* How it Works */}
      <div className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-12">
          How It Works
        </h2>

        <div className="grid md:grid-cols-2 gap-12">
          {/* For Patients */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary-600" />
              For Patients
            </h3>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-semibold flex-shrink-0">
                  1
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Enter Your Need</h4>
                  <p className="text-gray-600 text-sm">
                    "MRI within 5 days" + your ZIP code
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-semibold flex-shrink-0">
                  2
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">See Matching Doctors Instantly</h4>
                  <p className="text-gray-600 text-sm">
                    View doctors near you with crowdsourced wait time data
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center font-semibold flex-shrink-0">
                  3
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Call & Report Back</h4>
                  <p className="text-gray-600 text-sm">
                    Call to book, then report your result to help others
                  </p>
                </div>
              </div>
            </div>
            <Link href="/urgent/request" className="inline-block mt-6">
              <Button>
                Post Your Request
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>

          {/* For Providers */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary-600" />
              For Providers
            </h3>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-semibold flex-shrink-0">
                  1
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">List Your Services</h4>
                  <p className="text-gray-600 text-sm">
                    Tell us what procedures you offer and your typical availability
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-semibold flex-shrink-0">
                  2
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">See Matching Requests</h4>
                  <p className="text-gray-600 text-sm">
                    Get notified when patients need what you offer
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-semibold flex-shrink-0">
                  3
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Fill Your Schedule</h4>
                  <p className="text-gray-600 text-sm">
                    Respond with your availability and fill open slots
                  </p>
                </div>
              </div>
            </div>
            <Link href="/urgent/provider/register" className="inline-block mt-6">
              <Button variant="secondary">
                Register as Provider
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Benefits */}
      <div className="bg-white border-y border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="text-2xl font-bold text-center text-gray-900 mb-12">
            Why This Works
          </h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 text-primary-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Instant Results</h3>
              <p className="text-sm text-gray-600">
                See matching doctors immediately. No waiting for responses.
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Crowdsourced Data</h3>
              <p className="text-sm text-gray-600">
                Real wait times reported by patients like you. Like Waze for healthcare.
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">11,000+ Doctors</h3>
              <p className="text-sm text-gray-600">
                Large database of providers across all specialties, ready to search.
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Help Others</h3>
              <p className="text-sm text-gray-600">
                Report your results to help the next patient find care faster.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Example Procedures */}
      <div className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-4">
          What Can You Request?
        </h2>
        <p className="text-center text-gray-600 mb-8">
          Any medical procedure or specialist appointment
        </p>

        <div className="flex flex-wrap justify-center gap-3">
          {[
            'MRI',
            'CT Scan',
            'Colonoscopy',
            'Endoscopy',
            'Ultrasound',
            'Echocardiogram',
            'Dermatology Visit',
            'Orthopedic Consult',
            'Cardiology Consult',
            'Physical Therapy',
            'Mental Health',
            'Lab Work',
          ].map((procedure) => (
            <span
              key={procedure}
              className="px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-700"
            >
              {procedure}
            </span>
          ))}
        </div>

        <div className="text-center mt-8">
          <Link href="/urgent/request">
            <Button size="lg">
              Post Your Request Now
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
