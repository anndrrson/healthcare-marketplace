'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Booking } from '@/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  Calendar,
  User,
  Phone,
  Mail,
  FileText,
  Loader2,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
} from 'lucide-react';
import { formatDateTime, getStatusColor, formatPhoneNumber } from '@/lib/utils';

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [updateStatus, setUpdateStatus] = useState('');
  const [bookedTime, setBookedTime] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const { data: bookings, isLoading } = useQuery({
    queryKey: ['admin-bookings', statusFilter, page],
    queryFn: () =>
      api.getBookings({
        status: statusFilter || undefined,
        page,
        limit: 10,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: {
        status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';
        booked_slot_time?: string;
        admin_notes?: string;
      };
    }) => api.updateBooking(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      setSelectedBooking(null);
      setUpdateStatus('');
      setBookedTime('');
      setAdminNotes('');
    },
  });

  const handleUpdateBooking = () => {
    if (!selectedBooking) return;

    const data: {
      status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';
      booked_slot_time?: string;
      admin_notes?: string;
    } = {};

    if (updateStatus) {
      data.status = updateStatus as 'pending' | 'confirmed' | 'cancelled' | 'completed';
    }
    if (bookedTime) {
      data.booked_slot_time = bookedTime;
    }
    if (adminNotes) {
      data.admin_notes = adminNotes;
    }

    updateMutation.mutate({ id: selectedBooking.id, data });
  };

  const statusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'completed', label: 'Completed' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage Bookings</h1>
            <p className="text-gray-600">
              Review and update booking requests
            </p>
          </div>
          <div className="w-48">
            <Select
              options={statusOptions}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-20">
            <Loader2 className="h-12 w-12 text-primary-600 mx-auto animate-spin" />
          </div>
        ) : bookings?.results.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No bookings found</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="space-y-4">
              {bookings?.results.map((booking) => (
                <Card
                  key={booking.id}
                  className="cursor-pointer hover:shadow-card-hover transition-shadow"
                  onClick={() => {
                    setSelectedBooking(booking);
                    setUpdateStatus(booking.status);
                    setAdminNotes(booking.admin_notes || '');
                  }}
                >
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900">
                            {booking.patient_name}
                          </h3>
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
                        </div>
                        <p className="text-gray-600">
                          {booking.doctor_name} at {booking.practice_name}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Phone className="h-4 w-4" />
                            {formatPhoneNumber(booking.patient_phone)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Mail className="h-4 w-4" />
                            {booking.patient_email}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500">
                          {formatDateTime(booking.created_at)}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          ID: {booking.id.slice(0, 8)}...
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Pagination */}
            {bookings && bookings.pages > 1 && (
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
                  Page {page} of {bookings.pages}
                </span>
                <Button
                  variant="secondary"
                  disabled={page === bookings.pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            )}
          </>
        )}

        {/* Booking Detail Modal */}
        {selectedBooking && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <CardHeader className="flex flex-row items-center justify-between sticky top-0 bg-white border-b">
                <CardTitle>Booking Details</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedBooking(null)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Patient Info */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Patient Information</h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <span>{selectedBooking.patient_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <a
                        href={`tel:${selectedBooking.patient_phone}`}
                        className="text-primary-600 hover:underline"
                      >
                        {formatPhoneNumber(selectedBooking.patient_phone)}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <a
                        href={`mailto:${selectedBooking.patient_email}`}
                        className="text-primary-600 hover:underline"
                      >
                        {selectedBooking.patient_email}
                      </a>
                    </div>
                    {selectedBooking.insurance_provider && (
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span>{selectedBooking.insurance_provider}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Doctor Info */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Doctor</h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="font-medium">{selectedBooking.doctor_name}</p>
                    <p className="text-gray-600">{selectedBooking.practice_name}</p>
                  </div>
                </div>

                {/* Preferred Dates */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Preferred Dates</h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <ul className="space-y-1">
                      {selectedBooking.preferred_dates.map((date, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span>
                            {new Date(date).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Reason for Visit */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Reason for Visit</h4>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-gray-900">{selectedBooking.reason_for_visit}</p>
                  </div>
                </div>

                {/* Update Form */}
                <div className="border-t pt-6">
                  <h4 className="font-medium text-gray-900 mb-3">Update Booking</h4>
                  <div className="space-y-4">
                    <Select
                      label="Status"
                      options={statusOptions.slice(1)}
                      value={updateStatus}
                      onChange={(e) => setUpdateStatus(e.target.value)}
                    />
                    {updateStatus === 'confirmed' && (
                      <Input
                        label="Confirmed Appointment Time"
                        type="datetime-local"
                        value={bookedTime}
                        onChange={(e) => setBookedTime(e.target.value)}
                      />
                    )}
                    <Textarea
                      label="Admin Notes"
                      rows={3}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Internal notes about this booking..."
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    variant="secondary"
                    onClick={() => setSelectedBooking(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUpdateBooking}
                    isLoading={updateMutation.isPending}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
