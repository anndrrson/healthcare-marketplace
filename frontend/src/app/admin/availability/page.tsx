'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import {
  Clock,
  Phone,
  User,
  Loader2,
  Check,
  X,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { formatPhoneNumber, formatRelativeTime } from '@/lib/utils';

interface DoctorNeedingUpdate {
  id: string;
  name: string;
  phone: string | null;
  specialty: string;
  last_checked: string | null;
  days_since_check: number | null;
}

export default function AdminAvailabilityPage() {
  const queryClient = useQueryClient();
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorNeedingUpdate | null>(
    null
  );
  const [nextAvailable, setNextAvailable] = useState('');
  const [notes, setNotes] = useState('');
  const [method, setMethod] = useState('manual');

  const { data, isLoading } = useQuery({
    queryKey: ['doctors-needing-update'],
    queryFn: () => api.getDoctorsNeedingUpdate(50),
  });

  const checkMutation = useMutation({
    mutationFn: (data: {
      doctor_id: string;
      next_available?: string;
      notes?: string;
      method?: 'manual' | 'voice_ai' | 'api';
    }) => api.recordAvailabilityCheck(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doctors-needing-update'] });
      setSelectedDoctor(null);
      setNextAvailable('');
      setNotes('');
    },
  });

  const handleRecordCheck = () => {
    if (!selectedDoctor) return;

    checkMutation.mutate({
      doctor_id: selectedDoctor.id,
      next_available: nextAvailable || undefined,
      notes: notes || undefined,
      method: method as 'manual' | 'voice_ai' | 'api',
    });
  };

  const methodOptions = [
    { value: 'manual', label: 'Manual Phone Call' },
    { value: 'voice_ai', label: 'Voice AI' },
    { value: 'api', label: 'API Integration' },
  ];

  // Get min date (today)
  const today = new Date().toISOString().split('T')[0];

  // Get max date (3 months from now)
  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() + 3);
  const maxDateStr = maxDate.toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Availability Updates
          </h1>
          <p className="text-gray-600">
            Doctors that need their availability checked
          </p>
        </div>

        {/* Instructions Card */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">How to update availability:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Click on a doctor to open the update form</li>
                  <li>Call the office using the phone number shown</li>
                  <li>Ask when their next available appointment is</li>
                  <li>Enter the date and any notes, then save</li>
                </ol>
              </div>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="text-center py-20">
            <Loader2 className="h-12 w-12 text-primary-600 mx-auto animate-spin" />
          </div>
        ) : data?.doctors.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <Check className="h-12 w-12 text-green-400 mx-auto mb-4" />
              <p className="text-gray-500">
                All doctors have been recently checked!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data?.doctors.map((doctor) => (
              <Card
                key={doctor.id}
                className={`cursor-pointer transition-shadow ${
                  selectedDoctor?.id === doctor.id
                    ? 'ring-2 ring-primary-500 shadow-lg'
                    : 'hover:shadow-card-hover'
                }`}
                onClick={() => setSelectedDoctor(doctor)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {doctor.name}
                      </h3>
                      <p className="text-sm text-gray-600">{doctor.specialty}</p>
                    </div>
                    {doctor.days_since_check !== null && (
                      <Badge
                        variant={
                          doctor.days_since_check > 14
                            ? 'danger'
                            : doctor.days_since_check > 7
                            ? 'warning'
                            : 'gray'
                        }
                      >
                        {doctor.days_since_check}d
                      </Badge>
                    )}
                    {doctor.last_checked === null && (
                      <Badge variant="danger">Never</Badge>
                    )}
                  </div>

                  <div className="mt-3 space-y-1">
                    {doctor.phone ? (
                      <a
                        href={`tel:${doctor.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2 text-sm text-primary-600 hover:underline"
                      >
                        <Phone className="h-4 w-4" />
                        {formatPhoneNumber(doctor.phone)}
                      </a>
                    ) : (
                      <span className="flex items-center gap-2 text-sm text-gray-400">
                        <Phone className="h-4 w-4" />
                        No phone number
                      </span>
                    )}

                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Clock className="h-3 w-3" />
                      {doctor.last_checked
                        ? `Last checked ${formatRelativeTime(doctor.last_checked)}`
                        : 'Never checked'}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Update Modal */}
        {selectedDoctor && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="max-w-lg w-full">
              <CardHeader className="flex flex-row items-center justify-between border-b">
                <CardTitle>Record Availability Check</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDoctor(null)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Doctor Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {selectedDoctor.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {selectedDoctor.specialty}
                      </p>
                    </div>
                  </div>
                  {selectedDoctor.phone && (
                    <a
                      href={`tel:${selectedDoctor.phone}`}
                      className="mt-3 flex items-center gap-2 text-primary-600 hover:underline"
                    >
                      <Phone className="h-4 w-4" />
                      {formatPhoneNumber(selectedDoctor.phone)}
                    </a>
                  )}
                </div>

                {/* Form */}
                <div className="space-y-4">
                  <Select
                    label="Verification Method"
                    options={methodOptions}
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                  />

                  <Input
                    label="Next Available Date"
                    type="date"
                    min={today}
                    max={maxDateStr}
                    value={nextAvailable}
                    onChange={(e) => setNextAvailable(e.target.value)}
                    helperText="Leave empty if no availability was confirmed"
                  />

                  <Textarea
                    label="Notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Spoke with receptionist, next available for new patients is..."
                  />
                </div>

                {/* Quick Response Buttons */}
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Quick Responses:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setNotes('No answer - left voicemail')}
                    >
                      Left Voicemail
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setNotes('Office closed')}
                    >
                      Office Closed
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setNotes('Not accepting new patients')}
                    >
                      Not Accepting
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setNotes('Wrong number / disconnected')}
                    >
                      Bad Number
                    </Button>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    variant="secondary"
                    onClick={() => setSelectedDoctor(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleRecordCheck}
                    isLoading={checkMutation.isPending}
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    Save Check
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
