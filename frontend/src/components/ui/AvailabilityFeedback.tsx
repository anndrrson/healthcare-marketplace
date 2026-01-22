'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ReportType } from '@/types';
import { Button } from './Button';
import { Badge } from './Badge';
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  ThumbsUp,
  MessageSquare,
  X,
  Calendar,
  Award,
} from 'lucide-react';

interface AvailabilityFeedbackProps {
  doctorId: string;
  doctorName: string;
  onClose?: () => void;
}

export function AvailabilityFeedback({
  doctorId,
  doctorName,
  onClose,
}: AvailabilityFeedbackProps) {
  const [step, setStep] = useState<'initial' | 'details' | 'success'>('initial');
  const [reportType, setReportType] = useState<ReportType | null>(null);
  const [waitDays, setWaitDays] = useState<string>('');
  const [appointmentDate, setAppointmentDate] = useState<string>('');

  const mutation = useMutation({
    mutationFn: (data: {
      doctorId: string;
      reportType: ReportType;
      waitDays?: number;
      appointmentDate?: string;
    }) => api.submitAvailabilityReport(data),
    onSuccess: () => {
      setStep('success');
    },
  });

  const handleReportTypeSelect = (type: ReportType) => {
    setReportType(type);
    if (type === 'got_appointment') {
      setStep('details');
    } else {
      // Submit directly for non-appointment reports
      mutation.mutate({ doctorId, reportType: type });
    }
  };

  const handleSubmitDetails = () => {
    if (reportType) {
      mutation.mutate({
        doctorId,
        reportType,
        waitDays: waitDays ? parseInt(waitDays) : undefined,
        appointmentDate: appointmentDate || undefined,
      });
    }
  };

  if (step === 'success') {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Award className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Thanks for your feedback!
          </h3>
          <p className="text-gray-600 mb-4">
            You earned <span className="font-bold text-primary-600">{mutation.data?.pointsEarned || 50} points</span>
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Your report helps others find available doctors faster.
          </p>
          <Button onClick={onClose} className="w-full">
            Done
          </Button>
        </div>
      </div>
    );
  }

  if (step === 'details') {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Appointment Details
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-gray-600 mb-4">
          Help others by sharing when you got your appointment.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              How many days until your appointment?
            </label>
            <select
              value={waitDays}
              onChange={(e) => setWaitDays(e.target.value)}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            >
              <option value="">Select...</option>
              <option value="0">Same day</option>
              <option value="1">Tomorrow</option>
              <option value="2">2 days</option>
              <option value="3">3 days</option>
              <option value="7">About a week</option>
              <option value="14">About 2 weeks</option>
              <option value="30">About a month</option>
              <option value="60">More than a month</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Appointment date (optional)
            </label>
            <input
              type="date"
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <Button
            variant="secondary"
            onClick={() => setStep('initial')}
            className="flex-1"
          >
            Back
          </Button>
          <Button
            onClick={handleSubmitDetails}
            disabled={mutation.isPending}
            className="flex-1"
          >
            {mutation.isPending ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Did you reach {doctorName}?
        </h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <p className="text-sm text-gray-600 mb-6">
        Help others find available doctors by sharing your experience.
      </p>

      <div className="space-y-3">
        <button
          onClick={() => handleReportTypeSelect('got_appointment')}
          disabled={mutation.isPending}
          className="w-full flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-green-500 hover:bg-green-50 transition-colors text-left"
        >
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">I got an appointment</p>
            <p className="text-sm text-gray-500">+50 points</p>
          </div>
        </button>

        <button
          onClick={() => handleReportTypeSelect('no_availability')}
          disabled={mutation.isPending}
          className="w-full flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-orange-500 hover:bg-orange-50 transition-colors text-left"
        >
          <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">No availability soon</p>
            <p className="text-sm text-gray-500">+30 points</p>
          </div>
        </button>

        <button
          onClick={() => handleReportTypeSelect('wrong_info')}
          disabled={mutation.isPending}
          className="w-full flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-yellow-500 hover:bg-yellow-50 transition-colors text-left"
        >
          <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">Wrong info listed</p>
            <p className="text-sm text-gray-500">+40 points</p>
          </div>
        </button>

        <button
          onClick={() => handleReportTypeSelect('closed')}
          disabled={mutation.isPending}
          className="w-full flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-red-500 hover:bg-red-50 transition-colors text-left"
        >
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
            <XCircle className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">Office is closed</p>
            <p className="text-sm text-gray-500">+20 points</p>
          </div>
        </button>
      </div>

      {mutation.isError && (
        <p className="mt-4 text-sm text-red-600">
          {mutation.error instanceof Error ? mutation.error.message : 'Failed to submit report'}
        </p>
      )}
    </div>
  );
}

// Freshness badge component
interface FreshnessBadgeProps {
  freshness: 'fresh' | 'recent' | 'stale' | 'unverified';
  reportCount?: number;
  showCount?: boolean;
}

export function FreshnessBadge({ freshness, reportCount = 0, showCount = true }: FreshnessBadgeProps) {
  const config = {
    fresh: {
      variant: 'success' as const,
      icon: CheckCircle,
      label: 'Verified',
      description: 'Recently confirmed by users',
    },
    recent: {
      variant: 'primary' as const,
      icon: Clock,
      label: 'Recent',
      description: 'Reported within last week',
    },
    stale: {
      variant: 'warning' as const,
      icon: AlertTriangle,
      label: 'May be outdated',
      description: 'Last report over a week ago',
    },
    unverified: {
      variant: 'gray' as const,
      icon: MessageSquare,
      label: 'Unverified',
      description: 'No user reports yet',
    },
  };

  const { variant, icon: Icon, label } = config[freshness];

  return (
    <Badge variant={variant} size="sm" className="gap-1">
      <Icon className="w-3 h-3" />
      {label}
      {showCount && reportCount > 0 && (
        <span className="ml-1 opacity-75">({reportCount})</span>
      )}
    </Badge>
  );
}

// Inline feedback prompt (shown after clicking call/view)
interface InlineFeedbackPromptProps {
  doctorId: string;
  doctorName: string;
  onFeedbackClick: () => void;
}

export function InlineFeedbackPrompt({
  doctorId,
  doctorName,
  onFeedbackClick,
}: InlineFeedbackPromptProps) {
  return (
    <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
      <div className="flex items-start gap-3">
        <ThumbsUp className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-blue-900">
            Called this doctor? Help others by sharing if you got an appointment.
          </p>
          <button
            onClick={onFeedbackClick}
            className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            Share your experience →
          </button>
        </div>
      </div>
    </div>
  );
}
