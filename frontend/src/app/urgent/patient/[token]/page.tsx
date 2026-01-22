'use client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '${API_URL}';

import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  Clock,
  MapPin,
  Calendar,
  DollarSign,
  CheckCircle,
  Building2,
  MessageSquare,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface UrgentRequest {
  id: string;
  procedure_needed: string;
  procedure_category?: string;
  description?: string;
  postal_code: string;
  max_distance_miles: number;
  needed_within_days: number;
  insurance_provider?: string;
  willing_to_pay_cash: boolean;
  max_cash_price?: number;
  status: 'open' | 'responded' | 'booked' | 'expired' | 'cancelled';
  response_count: number;
  expires_at: string;
  created_at: string;
}

interface Response {
  id: string;
  provider_id: string;
  available_date?: string;
  available_time?: string;
  available_within_days?: number;
  message?: string;
  accepts_patient_insurance?: boolean;
  cash_price_offered?: number;
  is_selected: boolean;
  created_at: string;
  provider_name: string;
  practice_name?: string;
  practice_type?: string;
  provider_city?: string;
  provider_region?: string;
}

async function getRequestData(token: string) {
  const response = await fetch(`${API_URL}/api/urgent/request/${token}/responses`);
  if (!response.ok) throw new Error('Request not found');
  return response.json();
}

async function selectProvider(token: string, responseId: string) {
  const response = await fetch(`${API_URL}/api/urgent/request/${token}/select/${responseId}`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Failed to select provider');
  return response.json();
}

export default function PatientDashboardPage() {
  const params = useParams();
  const token = params.token as string;
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['patient-request', token],
    queryFn: () => getRequestData(token),
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const selectMutation = useMutation({
    mutationFn: (responseId: string) => selectProvider(token, responseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient-request', token] });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="p-8 text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-gray-900 mb-2">Request Not Found</h1>
          <p className="text-gray-600">
            This request may have expired or the link is invalid.
          </p>
        </Card>
      </div>
    );
  }

  const request: UrgentRequest = data.request;
  const responses: Response[] = data.responses || [];

  const statusConfig = {
    open: { label: 'Waiting for Responses', color: 'warning' as const },
    responded: { label: 'Responses Available', color: 'success' as const },
    booked: { label: 'Booked', color: 'success' as const },
    expired: { label: 'Expired', color: 'gray' as const },
    cancelled: { label: 'Cancelled', color: 'gray' as const },
  };

  const selectedResponse = responses.find(r => r.is_selected);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">Your Request</h1>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          <Card className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{request.procedure_needed}</h2>
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Within {request.needed_within_days} days
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {request.postal_code}, {request.max_distance_miles} mi
                  </span>
                </div>
                {request.insurance_provider && (
                  <p className="text-sm text-gray-600 mt-1">
                    Insurance: {request.insurance_provider}
                  </p>
                )}
              </div>
              <Badge variant={statusConfig[request.status].color}>
                {statusConfig[request.status].label}
              </Badge>
            </div>
          </Card>
        </div>

        {/* Booked Confirmation */}
        {request.status === 'booked' && selectedResponse && (
          <Card className="p-6 mb-8 bg-green-50 border-green-200">
            <div className="flex items-start gap-4">
              <CheckCircle className="w-8 h-8 text-green-600 flex-shrink-0" />
              <div>
                <h3 className="text-lg font-semibold text-green-900">Appointment Confirmed!</h3>
                <p className="text-green-800 mt-1">
                  You selected <strong>{selectedResponse.provider_name}</strong>
                  {selectedResponse.practice_name && ` at ${selectedResponse.practice_name}`}
                </p>
                {selectedResponse.available_date && (
                  <p className="text-green-800 mt-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    {new Date(selectedResponse.available_date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                    {selectedResponse.available_time && ` at ${selectedResponse.available_time}`}
                  </p>
                )}
                <p className="text-sm text-green-700 mt-4">
                  Contact the provider to finalize your appointment details.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Responses */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {responses.length === 0 ? 'Waiting for Responses...' : `${responses.length} Response${responses.length !== 1 ? 's' : ''}`}
          </h3>

          {responses.length === 0 && request.status === 'open' && (
            <Card className="p-8 text-center">
              <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">
                Providers are reviewing your request. You'll be notified when someone responds.
              </p>
              <p className="text-sm text-gray-500 mt-2">
                This page auto-refreshes every 30 seconds.
              </p>
            </Card>
          )}

          <div className="space-y-4">
            {responses.map((response) => (
              <Card
                key={response.id}
                className={`p-6 ${response.is_selected ? 'ring-2 ring-green-500' : ''}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-gray-400" />
                      <h4 className="font-semibold text-gray-900">{response.provider_name}</h4>
                      {response.is_selected && (
                        <Badge variant="success">Selected</Badge>
                      )}
                    </div>

                    {response.practice_name && (
                      <p className="text-sm text-gray-600 mt-1">{response.practice_name}</p>
                    )}

                    {(response.provider_city || response.provider_region) && (
                      <p className="text-sm text-gray-500 mt-1">
                        <MapPin className="w-3 h-3 inline mr-1" />
                        {[response.provider_city, response.provider_region].filter(Boolean).join(', ')}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-4 mt-4">
                      {response.available_date && (
                        <div className="flex items-center gap-1 text-sm">
                          <Calendar className="w-4 h-4 text-green-600" />
                          <span className="font-medium text-green-700">
                            {new Date(response.available_date).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                            {response.available_time && ` at ${response.available_time}`}
                          </span>
                        </div>
                      )}

                      {response.available_within_days && !response.available_date && (
                        <div className="flex items-center gap-1 text-sm">
                          <Clock className="w-4 h-4 text-blue-600" />
                          <span className="text-blue-700">
                            Within {response.available_within_days} days
                          </span>
                        </div>
                      )}

                      {response.accepts_patient_insurance && (
                        <Badge variant="gray">Accepts Your Insurance</Badge>
                      )}

                      {response.cash_price_offered && (
                        <div className="flex items-center gap-1 text-sm">
                          <DollarSign className="w-4 h-4 text-green-600" />
                          <span className="font-medium text-green-700">
                            ${response.cash_price_offered} cash
                          </span>
                        </div>
                      )}
                    </div>

                    {response.message && (
                      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600 flex items-start gap-2">
                          <MessageSquare className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          {response.message}
                        </p>
                      </div>
                    )}
                  </div>

                  {!request.status.match(/booked|cancelled|expired/) && !response.is_selected && (
                    <Button
                      onClick={() => selectMutation.mutate(response.id)}
                      disabled={selectMutation.isPending}
                    >
                      {selectMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        'Select'
                      )}
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="mt-8 p-4 bg-blue-50 rounded-lg text-sm text-blue-800">
          <p className="font-medium mb-1">Bookmark this page</p>
          <p>This is your private dashboard link. Save it to check for responses later.</p>
        </div>
      </div>
    </div>
  );
}
