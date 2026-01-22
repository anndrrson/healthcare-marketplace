'use client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '${API_URL}';

import { useState } from 'react';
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
  User,
  Send,
  Loader2,
  AlertCircle,
  RefreshCw,
  MessageSquare,
  Shield,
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
  status: string;
  created_at: string;
}

interface Provider {
  id: string;
  provider_name: string;
  practice_name?: string;
  status: string;
  response_count: number;
  booking_count: number;
}

async function getProviderData(token: string) {
  const response = await fetch(`${API_URL}/api/urgent/provider/${token}`);
  if (!response.ok) throw new Error('Provider not found');
  return response.json();
}

async function getMatchingRequests(token: string) {
  const response = await fetch(`${API_URL}/api/urgent/provider/${token}/requests`);
  if (!response.ok) throw new Error('Failed to fetch requests');
  return response.json();
}

async function submitResponse(token: string, data: {
  request_id: string;
  available_date?: string;
  available_time?: string;
  available_within_days?: number;
  message?: string;
  accepts_patient_insurance?: boolean;
  cash_price_offered?: number;
}) {
  const response = await fetch(`${API_URL}/api/urgent/provider/${token}/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to respond');
  }
  return response.json();
}

export default function ProviderDashboardPage() {
  const params = useParams();
  const token = params.token as string;
  const queryClient = useQueryClient();

  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [responseForm, setResponseForm] = useState({
    available_date: '',
    available_time: '',
    available_within_days: 3,
    message: '',
    accepts_patient_insurance: true,
    cash_price_offered: '',
  });

  const { data: providerData, isLoading: providerLoading, error: providerError } = useQuery({
    queryKey: ['provider', token],
    queryFn: () => getProviderData(token),
  });

  const { data: requestsData, isLoading: requestsLoading, refetch } = useQuery({
    queryKey: ['provider-requests', token],
    queryFn: () => getMatchingRequests(token),
    enabled: !!providerData,
    refetchInterval: 60000,
  });

  const respondMutation = useMutation({
    mutationFn: (requestId: string) => submitResponse(token, {
      request_id: requestId,
      available_date: responseForm.available_date || undefined,
      available_time: responseForm.available_time || undefined,
      available_within_days: responseForm.available_within_days,
      message: responseForm.message || undefined,
      accepts_patient_insurance: responseForm.accepts_patient_insurance,
      cash_price_offered: responseForm.cash_price_offered ? parseInt(responseForm.cash_price_offered) : undefined,
    }),
    onSuccess: () => {
      setRespondingTo(null);
      setResponseForm({
        available_date: '',
        available_time: '',
        available_within_days: 3,
        message: '',
        accepts_patient_insurance: true,
        cash_price_offered: '',
      });
      queryClient.invalidateQueries({ queryKey: ['provider-requests', token] });
    },
  });

  if (providerLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (providerError || !providerData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="p-8 text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold text-gray-900 mb-2">Provider Not Found</h1>
          <p className="text-gray-600">This link may be invalid or expired.</p>
        </Card>
      </div>
    );
  }

  const provider: Provider = providerData.provider;
  const requests: UrgentRequest[] = requestsData?.requests || [];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Provider Dashboard</h1>
              <p className="text-gray-600">{provider.provider_name}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-primary-600">{requests.length}</div>
              <div className="text-sm text-gray-600">Matching Requests</div>
            </Card>
            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{provider.response_count}</div>
              <div className="text-sm text-gray-600">Responses Sent</div>
            </Card>
            <Card className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{provider.booking_count}</div>
              <div className="text-sm text-gray-600">Bookings Won</div>
            </Card>
          </div>

          {provider.status === 'pending' && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
              <Shield className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-800">Verification Pending</p>
                <p className="text-sm text-yellow-700">
                  Your account is being verified. You can still respond to requests.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Matching Requests */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Patient Requests Matching Your Services
          </h2>

          {requestsLoading && (
            <Card className="p-8 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto" />
            </Card>
          )}

          {!requestsLoading && requests.length === 0 && (
            <Card className="p-8 text-center">
              <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No matching requests right now.</p>
              <p className="text-sm text-gray-500 mt-2">
                New requests matching your services will appear here.
              </p>
            </Card>
          )}

          <div className="space-y-4">
            {requests.map((request) => (
              <Card key={request.id} className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="w-5 h-5 text-gray-400" />
                      <h3 className="font-semibold text-gray-900">{request.procedure_needed}</h3>
                      <Badge variant="warning">
                        Within {request.needed_within_days} days
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-600 mt-2">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {request.postal_code}, up to {request.max_distance_miles} mi
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(request.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    {request.insurance_provider && (
                      <p className="text-sm text-gray-600 mt-2">
                        Insurance: {request.insurance_provider}
                      </p>
                    )}

                    {request.willing_to_pay_cash && (
                      <div className="flex items-center gap-1 text-sm text-green-600 mt-2">
                        <DollarSign className="w-4 h-4" />
                        Open to cash pay
                        {request.max_cash_price && ` (up to $${request.max_cash_price})`}
                      </div>
                    )}

                    {request.description && (
                      <p className="text-sm text-gray-500 mt-3 italic">"{request.description}"</p>
                    )}
                  </div>

                  {respondingTo !== request.id && (
                    <Button onClick={() => setRespondingTo(request.id)}>
                      <Send className="w-4 h-4 mr-2" />
                      Respond
                    </Button>
                  )}
                </div>

                {/* Response Form */}
                {respondingTo === request.id && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="font-medium text-gray-900 mb-4">Your Response</h4>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Available Date
                          </label>
                          <input
                            type="date"
                            value={responseForm.available_date}
                            onChange={(e) => setResponseForm(prev => ({ ...prev, available_date: e.target.value }))}
                            min={new Date().toISOString().split('T')[0]}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Available Time
                          </label>
                          <input
                            type="time"
                            value={responseForm.available_time}
                            onChange={(e) => setResponseForm(prev => ({ ...prev, available_time: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Or: Can see within
                        </label>
                        <select
                          value={responseForm.available_within_days}
                          onChange={(e) => setResponseForm(prev => ({ ...prev, available_within_days: parseInt(e.target.value) }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        >
                          <option value={1}>1 day</option>
                          <option value={2}>2 days</option>
                          <option value={3}>3 days</option>
                          <option value={5}>5 days</option>
                          <option value={7}>1 week</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={responseForm.accepts_patient_insurance}
                            onChange={(e) => setResponseForm(prev => ({ ...prev, accepts_patient_insurance: e.target.checked }))}
                            className="w-4 h-4 text-primary-600 rounded"
                          />
                          <span className="text-sm text-gray-700">Accept their insurance</span>
                        </label>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Cash Price (optional)
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                            <input
                              type="number"
                              value={responseForm.cash_price_offered}
                              onChange={(e) => setResponseForm(prev => ({ ...prev, cash_price_offered: e.target.value }))}
                              placeholder="e.g., 350"
                              className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Message to Patient
                        </label>
                        <textarea
                          value={responseForm.message}
                          onChange={(e) => setResponseForm(prev => ({ ...prev, message: e.target.value }))}
                          placeholder="Optional: Add any details about your availability or practice..."
                          rows={2}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none"
                        />
                      </div>

                      {respondMutation.isError && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                          {respondMutation.error instanceof Error ? respondMutation.error.message : 'Failed to send response'}
                        </div>
                      )}

                      <div className="flex gap-3">
                        <Button
                          variant="secondary"
                          onClick={() => setRespondingTo(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => respondMutation.mutate(request.id)}
                          disabled={respondMutation.isPending}
                        >
                          {respondMutation.isPending ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>
                          ) : (
                            <><CheckCircle className="w-4 h-4 mr-2" /> Send Response</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="mt-8 p-4 bg-blue-50 rounded-lg text-sm text-blue-800">
          <p className="font-medium mb-1">Bookmark this page</p>
          <p>This is your private dashboard. Save it to check for new requests.</p>
        </div>
      </div>
    </div>
  );
}
