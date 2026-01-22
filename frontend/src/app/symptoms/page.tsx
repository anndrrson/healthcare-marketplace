'use client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '${API_URL}';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  Search,
  AlertTriangle,
  Phone,
  ArrowRight,
  Stethoscope,
  ShieldAlert,
  Lightbulb,
  CheckCircle,
  Clock,
  Loader2,
} from 'lucide-react';

interface SymptomMatch {
  id: string;
  symptoms: string[];
  primarySpecialty: string;
  secondarySpecialties: string[];
  urgency: 'emergency' | 'urgent' | 'soon' | 'routine';
  description: string;
  redFlags: string[];
  selfCareAdvice: string | null;
  commonCauses: string[];
}

interface SymptomCheckResult {
  query: string;
  urgency: 'emergency' | 'urgent' | 'soon' | 'routine';
  disclaimer: string;
  recommendedSpecialties: string[];
  matches: SymptomMatch[];
  emergencyWarning: string | null;
}

async function checkSymptoms(symptoms: string): Promise<SymptomCheckResult> {
  const response = await fetch('${API_URL}/api/symptoms/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symptoms }),
  });

  if (!response.ok) {
    throw new Error('Failed to check symptoms');
  }

  return response.json();
}

export default function SymptomsPage() {
  const [symptoms, setSymptoms] = useState('');

  const mutation = useMutation({
    mutationFn: checkSymptoms,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (symptoms.trim()) {
      mutation.mutate(symptoms);
    }
  };

  const urgencyConfig = {
    emergency: {
      color: 'bg-red-100 border-red-500 text-red-800',
      badge: 'danger' as const,
      icon: ShieldAlert,
      label: 'Emergency',
    },
    urgent: {
      color: 'bg-orange-100 border-orange-500 text-orange-800',
      badge: 'warning' as const,
      icon: AlertTriangle,
      label: 'Urgent',
    },
    soon: {
      color: 'bg-yellow-100 border-yellow-500 text-yellow-800',
      badge: 'warning' as const,
      icon: Clock,
      label: 'See a doctor soon',
    },
    routine: {
      color: 'bg-green-100 border-green-500 text-green-800',
      badge: 'success' as const,
      icon: CheckCircle,
      label: 'Routine',
    },
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
              <Stethoscope className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Symptom Checker
              </h1>
              <p className="text-gray-600">
                Describe your symptoms to find the right specialist
              </p>
            </div>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSubmit} className="mt-6">
            <div className="relative">
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Describe your symptoms... (e.g., &quot;I can't swallow or speak&quot;, &quot;chest pain and shortness of breath&quot;, &quot;severe headache&quot;)"
                className="w-full h-32 p-4 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
              />
              <Button
                type="submit"
                disabled={!symptoms.trim() || mutation.isPending}
                className="absolute bottom-4 right-4"
              >
                {mutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Check
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Disclaimer */}
          <p className="mt-4 text-xs text-gray-500 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            This tool is for informational purposes only and is not medical advice.
            If you&apos;re experiencing a medical emergency, call 911 immediately.
          </p>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {mutation.isError && (
          <Card className="p-6 border-red-200 bg-red-50">
            <p className="text-red-800">
              {mutation.error instanceof Error
                ? mutation.error.message
                : 'Failed to check symptoms'}
            </p>
          </Card>
        )}

        {mutation.data && (
          <div className="space-y-6">
            {/* Emergency Warning */}
            {mutation.data.emergencyWarning && (
              <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm">
                <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span className="text-red-800">{mutation.data.emergencyWarning}</span>
                <a
                  href="tel:911"
                  className="ml-auto flex items-center gap-1 px-3 py-1 bg-red-600 text-white text-xs font-medium rounded hover:bg-red-700"
                >
                  <Phone className="w-3 h-3" />
                  911
                </a>
              </div>
            )}

            {/* Urgency Banner */}
            {!mutation.data.emergencyWarning && (
              <div className={`p-4 rounded-lg border-l-4 ${urgencyConfig[mutation.data.urgency].color}`}>
                <div className="flex items-center gap-2">
                  {(() => {
                    const Icon = urgencyConfig[mutation.data.urgency].icon;
                    return <Icon className="w-5 h-5" />;
                  })()}
                  <span className="font-semibold">
                    {urgencyConfig[mutation.data.urgency].label}
                  </span>
                </div>
                <p className="mt-1 text-sm opacity-90">{mutation.data.disclaimer}</p>
              </div>
            )}

            {/* Recommended Specialties */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Recommended Specialists
              </h2>
              <div className="flex flex-wrap gap-3">
                {mutation.data.recommendedSpecialties.map((specialty) => (
                  <Link
                    key={specialty}
                    href={`/search?specialty=${encodeURIComponent(specialty)}`}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 transition-colors"
                  >
                    <Stethoscope className="w-4 h-4" />
                    {specialty}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ))}
              </div>
            </Card>

            {/* Detailed Matches */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Related Conditions
              </h2>

              {mutation.data.matches.map((match) => (
                <Card key={match.id} className="overflow-hidden">
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {match.symptoms.join(', ')}
                          </h3>
                          <Badge variant={urgencyConfig[match.urgency].badge}>
                            {match.urgency}
                          </Badge>
                        </div>
                        <p className="text-gray-600">{match.description}</p>
                      </div>
                    </div>

                    {/* Specialties */}
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">
                        See a:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="primary">{match.primarySpecialty}</Badge>
                        {match.secondarySpecialties.slice(0, 2).map((s) => (
                          <Badge key={s} variant="gray">{s}</Badge>
                        ))}
                      </div>
                    </div>

                    {/* Red Flags */}
                    {match.redFlags.length > 0 && (
                      <div className="mt-4 p-3 bg-red-50 rounded-lg">
                        <p className="text-sm font-medium text-red-800 flex items-center gap-1 mb-2">
                          <ShieldAlert className="w-4 h-4" />
                          Seek immediate care if:
                        </p>
                        <ul className="text-sm text-red-700 space-y-1">
                          {match.redFlags.slice(0, 4).map((flag, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-red-400">•</span>
                              {flag}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Self Care */}
                    {match.selfCareAdvice && (
                      <div className="mt-4 p-3 bg-green-50 rounded-lg">
                        <p className="text-sm font-medium text-green-800 flex items-center gap-1 mb-1">
                          <Lightbulb className="w-4 h-4" />
                          Self-care tips:
                        </p>
                        <p className="text-sm text-green-700">{match.selfCareAdvice}</p>
                      </div>
                    )}

                    {/* Common Causes */}
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">
                        Common causes:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {match.commonCauses.map((cause, i) => (
                          <span
                            key={i}
                            className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded"
                          >
                            {cause}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* CTA */}
                    <div className="mt-6 pt-4 border-t border-gray-100">
                      <Link
                        href={`/search?specialty=${encodeURIComponent(match.primarySpecialty)}`}
                      >
                        <Button className="w-full sm:w-auto">
                          Find {match.primarySpecialty} Doctors
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!mutation.data && !mutation.isPending && (
          <div className="text-center py-12">
            <Stethoscope className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Describe Your Symptoms
            </h2>
            <p className="text-gray-600 max-w-md mx-auto">
              Type your symptoms above and we&apos;ll recommend the right type of specialist to see.
            </p>

            {/* Example Searches */}
            <div className="mt-8">
              <p className="text-sm text-gray-500 mb-3">Try these examples:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "I can't swallow",
                  "chest pain",
                  "severe headache",
                  "skin rash",
                  "back pain",
                ].map((example) => (
                  <button
                    key={example}
                    onClick={() => {
                      setSymptoms(example);
                      mutation.mutate(example);
                    }}
                    className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-full text-gray-700 transition-colors"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
