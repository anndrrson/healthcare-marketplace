'use client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '${API_URL}';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Stethoscope,
  Plus,
  X,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import Link from 'next/link';

interface Procedure {
  procedure_name: string;
  procedure_category: string;
  typical_wait_days: number;
  can_expedite: boolean;
  cash_price: string;
}

interface FormData {
  provider_name: string;
  provider_email: string;
  provider_phone: string;
  practice_name: string;
  practice_type: string;
  address_line1: string;
  city: string;
  region: string;
  postal_code: string;
  credential_type: string;
  credential_number: string;
  procedures: Procedure[];
}

async function getCategories() {
  const response = await fetch('${API_URL}/api/urgent/categories');
  if (!response.ok) throw new Error('Failed to fetch categories');
  return response.json();
}

async function registerProvider(data: FormData) {
  const response = await fetch('${API_URL}/api/urgent/provider/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...data,
      procedures: data.procedures.map(p => ({
        ...p,
        typical_wait_days: p.typical_wait_days || undefined,
        cash_price: p.cash_price ? parseInt(p.cash_price) : undefined,
      })),
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Registration failed');
  }

  return response.json();
}

const emptyProcedure: Procedure = {
  procedure_name: '',
  procedure_category: '',
  typical_wait_days: 7,
  can_expedite: true,
  cash_price: '',
};

export default function ProviderRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    provider_name: '',
    provider_email: '',
    provider_phone: '',
    practice_name: '',
    practice_type: '',
    address_line1: '',
    city: '',
    region: '',
    postal_code: '',
    credential_type: 'NPI',
    credential_number: '',
    procedures: [{ ...emptyProcedure }],
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['procedure-categories'],
    queryFn: getCategories,
  });

  const mutation = useMutation({
    mutationFn: registerProvider,
    onSuccess: (data) => {
      router.push(`/urgent/provider/${data.token}`);
    },
  });

  const updateForm = (updates: Partial<FormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  };

  const updateProcedure = (index: number, updates: Partial<Procedure>) => {
    const newProcedures = [...formData.procedures];
    newProcedures[index] = { ...newProcedures[index], ...updates };
    updateForm({ procedures: newProcedures });
  };

  const addProcedure = () => {
    updateForm({ procedures: [...formData.procedures, { ...emptyProcedure }] });
  };

  const removeProcedure = (index: number) => {
    if (formData.procedures.length > 1) {
      updateForm({ procedures: formData.procedures.filter((_, i) => i !== index) });
    }
  };

  const canProceedStep1 = formData.provider_name && formData.provider_email;
  const canProceedStep2 = formData.postal_code;
  const canSubmit = formData.procedures.some(p => p.procedure_name);

  const handleSubmit = () => {
    mutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/urgent" className="text-primary-600 hover:text-primary-700 text-sm flex items-center gap-1 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Register as Provider</h1>
          <p className="text-gray-600 mt-1">
            Join the marketplace and respond to patient requests
          </p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step >= s ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}
              >
                {step > s ? <CheckCircle className="w-5 h-5" /> : s}
              </div>
              {s < 3 && <div className={`w-16 h-1 mx-2 ${step > s ? 'bg-primary-600' : 'bg-gray-200'}`} />}
            </div>
          ))}
        </div>

        {/* Step 1: Contact Info */}
        {step === 1 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary-600" />
              Your Information
            </h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Name *</label>
                <input
                  type="text"
                  value={formData.provider_name}
                  onChange={(e) => updateForm({ provider_name: e.target.value })}
                  placeholder="Dr. Jane Smith"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                <input
                  type="email"
                  value={formData.provider_email}
                  onChange={(e) => updateForm({ provider_email: e.target.value })}
                  placeholder="doctor@practice.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                <input
                  type="tel"
                  value={formData.provider_phone}
                  onChange={(e) => updateForm({ provider_phone: e.target.value })}
                  placeholder="(555) 123-4567"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Practice Name</label>
                <input
                  type="text"
                  value={formData.practice_name}
                  onChange={(e) => updateForm({ practice_name: e.target.value })}
                  placeholder="Smith Medical Center"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Practice Type</label>
                <select
                  value={formData.practice_type}
                  onChange={(e) => updateForm({ practice_type: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">Select type</option>
                  <option value="private_practice">Private Practice</option>
                  <option value="hospital">Hospital</option>
                  <option value="imaging_center">Imaging Center</option>
                  <option value="surgery_center">Surgery Center / ASC</option>
                  <option value="clinic">Clinic</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <Button onClick={() => setStep(2)} disabled={!canProceedStep1}>
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </Card>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Location & Credentials</h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                <input
                  type="text"
                  value={formData.address_line1}
                  onChange={(e) => updateForm({ address_line1: e.target.value })}
                  placeholder="123 Medical Plaza"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => updateForm({ city: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                  <input
                    type="text"
                    value={formData.region}
                    onChange={(e) => updateForm({ region: e.target.value })}
                    placeholder="NY"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ZIP Code *</label>
                <input
                  type="text"
                  value={formData.postal_code}
                  onChange={(e) => updateForm({ postal_code: e.target.value })}
                  placeholder="10001"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Credential Type</label>
                  <select
                    value={formData.credential_type}
                    onChange={(e) => updateForm({ credential_type: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="NPI">NPI</option>
                    <option value="State License">State License</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Number</label>
                  <input
                    type="text"
                    value={formData.credential_number}
                    onChange={(e) => updateForm({ credential_number: e.target.value })}
                    placeholder="1234567890"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-between">
              <Button variant="secondary" onClick={() => setStep(1)}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              <Button onClick={() => setStep(3)} disabled={!canProceedStep2}>
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </Card>
        )}

        {/* Step 3: Procedures */}
        {step === 3 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-primary-600" />
              Services You Offer
            </h2>
            <p className="text-sm text-gray-600 mb-6">
              Add the procedures and services you want to offer through this marketplace
            </p>

            <div className="space-y-6">
              {formData.procedures.map((proc, index) => (
                <div key={index} className="p-4 border border-gray-200 rounded-lg relative">
                  {formData.procedures.length > 1 && (
                    <button
                      onClick={() => removeProcedure(index)}
                      className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Procedure *</label>
                        <input
                          type="text"
                          value={proc.procedure_name}
                          onChange={(e) => updateProcedure(index, { procedure_name: e.target.value })}
                          placeholder="e.g., MRI, Colonoscopy"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                        <select
                          value={proc.procedure_category}
                          onChange={(e) => updateProcedure(index, { procedure_category: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="">Select</option>
                          {categoriesData?.categories?.map((cat: { name: string }) => (
                            <option key={cat.name} value={cat.name}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Typical Wait</label>
                        <select
                          value={proc.typical_wait_days}
                          onChange={(e) => updateProcedure(index, { typical_wait_days: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                        >
                          <option value={1}>1 day</option>
                          <option value={3}>3 days</option>
                          <option value={7}>1 week</option>
                          <option value={14}>2 weeks</option>
                          <option value={30}>1 month</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Cash Price</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                          <input
                            type="number"
                            value={proc.cash_price}
                            onChange={(e) => updateProcedure(index, { cash_price: e.target.value })}
                            placeholder="Optional"
                            className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={proc.can_expedite}
                            onChange={(e) => updateProcedure(index, { can_expedite: e.target.checked })}
                            className="w-4 h-4 text-primary-600 rounded"
                          />
                          <span className="text-sm text-gray-700">Can expedite</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <Button variant="secondary" onClick={addProcedure} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Add Another Service
              </Button>
            </div>

            {mutation.isError && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {mutation.error instanceof Error ? mutation.error.message : 'Registration failed'}
              </div>
            )}

            <div className="mt-8 flex justify-between">
              <Button variant="secondary" onClick={() => setStep(2)}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              <Button onClick={handleSubmit} disabled={!canSubmit || mutation.isPending}>
                {mutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Registering...</>
                ) : (
                  <>Complete Registration <ArrowRight className="w-4 h-4 ml-2" /></>
                )}
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
