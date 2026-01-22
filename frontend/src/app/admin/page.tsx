'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Users,
  Search,
  Calendar,
  TrendingUp,
  Clock,
  AlertCircle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { formatRelativeTime, getStatusColor } from '@/lib/utils';

export default function AdminDashboardPage() {
  const { data: metrics, isLoading, error } = useQuery({
    queryKey: ['dashboard-metrics'],
    queryFn: () => api.getDashboardMetrics(),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-12 w-12 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Unable to Load Dashboard
          </h1>
          <p className="text-gray-600">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">
            Overview of the Healthcare Marketplace platform
          </p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Doctors</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {metrics.total_doctors.toLocaleString()}
                  </p>
                </div>
                <div className="bg-primary-100 p-3 rounded-lg">
                  <Users className="h-6 w-6 text-primary-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Searches (24h)</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {metrics.searches_24h.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {metrics.searches_7d.toLocaleString()} this week
                  </p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Search className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Pending Bookings</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {metrics.pending_bookings}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {metrics.booking_conversion_rate}% conversion
                  </p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-lg">
                  <Calendar className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Need Updates</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {metrics.doctors_needing_update}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    doctors without recent check
                  </p>
                </div>
                <div className="bg-red-100 p-3 rounded-lg">
                  <Clock className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Recent Bookings */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Bookings</CardTitle>
              <Link href="/admin/bookings">
                <Button variant="ghost" size="sm">
                  View All
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {metrics.recent_bookings.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No recent bookings</p>
              ) : (
                <div className="space-y-4">
                  {metrics.recent_bookings.slice(0, 5).map((booking) => (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                    >
                      <div>
                        <p className="font-medium text-gray-900">
                          {booking.patient_name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {booking.doctor_name}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={
                            getStatusColor(booking.status) as
                              | 'primary'
                              | 'success'
                              | 'warning'
                              | 'danger'
                              | 'gray'
                          }
                        >
                          {booking.status}
                        </Badge>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatRelativeTime(booking.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Popular Specialties */}
          <Card>
            <CardHeader>
              <CardTitle>Popular Specialties</CardTitle>
            </CardHeader>
            <CardContent>
              {metrics.popular_specialties.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No data yet</p>
              ) : (
                <div className="space-y-4">
                  {metrics.popular_specialties.map((specialty, idx) => (
                    <div
                      key={specialty.specialty}
                      className="flex items-center gap-4"
                    >
                      <span className="text-sm font-medium text-gray-500 w-4">
                        {idx + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900">
                            {specialty.specialty}
                          </span>
                          <span className="text-sm text-gray-500">
                            {specialty.count} searches
                          </span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary-500 rounded-full"
                            style={{
                              width: `${
                                (specialty.count /
                                  (metrics.popular_specialties[0]?.count || 1)) *
                                100
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Quick Actions
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            <Link href="/admin/bookings">
              <Card className="hover:shadow-card-hover transition-shadow cursor-pointer">
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-yellow-100 p-3 rounded-lg">
                    <Calendar className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Manage Bookings</h3>
                    <p className="text-sm text-gray-500">
                      {metrics.pending_bookings} pending
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/admin/availability">
              <Card className="hover:shadow-card-hover transition-shadow cursor-pointer">
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-red-100 p-3 rounded-lg">
                    <Clock className="h-6 w-6 text-red-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">
                      Update Availability
                    </h3>
                    <p className="text-sm text-gray-500">
                      {metrics.doctors_needing_update} doctors need check
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Card className="hover:shadow-card-hover transition-shadow cursor-pointer">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="bg-green-100 p-3 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">View Analytics</h3>
                  <p className="text-sm text-gray-500">
                    {metrics.searches_30d.toLocaleString()} searches (30d)
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
