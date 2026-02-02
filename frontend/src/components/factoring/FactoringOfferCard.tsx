'use client';

import { useState } from 'react';
import { useFactoring } from '@/hooks/useFactoring';
import { Invoice, CreditTier } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Zap, TrendingUp, AlertCircle, Loader2 } from 'lucide-react';

interface FactoringOfferCardProps {
  invoice: Invoice;
  orniScore: number;
  onGetPaidNow: () => void;
}

const TIER_COLORS: Record<CreditTier, string> = {
  Excellent: 'bg-green-100 text-green-800',
  Great: 'bg-emerald-100 text-emerald-800',
  Good: 'bg-blue-100 text-blue-800',
  Fair: 'bg-yellow-100 text-yellow-800',
  Building: 'bg-orange-100 text-orange-800',
  Starting: 'bg-red-100 text-red-800',
  New: 'bg-gray-100 text-gray-800',
};

function formatCurrency(amount: number): string {
  // Amount is in smallest unit (6 decimals for USDC)
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 1000000);
}

export function FactoringOfferCard({
  invoice,
  orniScore,
  onGetPaidNow,
}: FactoringOfferCardProps) {
  const { eligibility, isEligible, terms, ineligibilityReason } = useFactoring({
    invoiceId: invoice.id,
    orniScore,
    enabled: !invoice.is_factored && ['sent', 'viewed'].includes(invoice.status),
  });

  // Don't show if invoice is not eligible for factoring
  if (invoice.is_factored || !['sent', 'viewed'].includes(invoice.status)) {
    return null;
  }

  if (eligibility.isLoading) {
    return (
      <Card className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
          <span className="text-sm text-purple-700">Checking eligibility...</span>
        </div>
      </Card>
    );
  }

  if (!isEligible || !terms) {
    return (
      <Card className="p-4 bg-gray-50 border-gray-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-gray-400" />
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-700">Get Paid Now Unavailable</p>
            <p className="text-xs text-gray-500">{ineligibilityReason}</p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <Zap className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-purple-900">Get Paid Now</h3>
              <Badge className={TIER_COLORS[terms.creditTier]}>
                {terms.creditTier}
              </Badge>
            </div>
            <p className="text-sm text-purple-700 mt-1">
              Get <span className="font-bold">{formatCurrency(terms.advanceAmount)}</span> instantly
            </p>
            <div className="flex items-center gap-4 mt-2 text-xs text-purple-600">
              <span>
                {(terms.advanceRate * 100).toFixed(0)}% advance rate
              </span>
              <span>
                {terms.feePercentage}% fee ({formatCurrency(terms.feeAmount)})
              </span>
            </div>
          </div>
        </div>
        <Button
          onClick={onGetPaidNow}
          className="bg-purple-600 hover:bg-purple-700 text-white"
        >
          Get Paid Now
        </Button>
      </div>
    </Card>
  );
}

interface FactoringStatusCardProps {
  invoice: Invoice;
  factoring: {
    advance_amount: number;
    fee_amount: number;
    status: string;
    remaining_balance?: number | null;
    settled_at?: string | null;
  };
}

export function FactoringStatusCard({ invoice, factoring }: FactoringStatusCardProps) {
  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    disbursed: 'bg-blue-100 text-blue-800',
    settled: 'bg-green-100 text-green-800',
    defaulted: 'bg-red-100 text-red-800',
  };

  const statusLabels: Record<string, string> = {
    pending: 'Processing',
    disbursed: 'Advanced',
    settled: 'Settled',
    defaulted: 'Defaulted',
  };

  return (
    <Card className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-200">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-indigo-100 rounded-lg">
          <TrendingUp className="h-5 w-5 text-indigo-600" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-indigo-900">Invoice Factored</h3>
            <Badge className={statusColors[factoring.status] || 'bg-gray-100 text-gray-800'}>
              {statusLabels[factoring.status] || factoring.status}
            </Badge>
          </div>

          {factoring.status === 'disbursed' && (
            <p className="text-sm text-indigo-700 mt-1">
              Advanced: <span className="font-bold">{formatCurrency(factoring.advance_amount)}</span>
              {' '}&bull;{' '}
              Repays when client pays invoice
            </p>
          )}

          {factoring.status === 'settled' && (
            <p className="text-sm text-green-700 mt-1">
              Settled on {new Date(factoring.settled_at!).toLocaleDateString()}
              {' '}&bull;{' '}
              You received {formatCurrency(factoring.advance_amount)}
            </p>
          )}

          {factoring.status === 'pending' && (
            <p className="text-sm text-yellow-700 mt-1">
              Processing your advance...
            </p>
          )}

          {factoring.status === 'defaulted' && (
            <p className="text-sm text-red-700 mt-1">
              Invoice defaulted. Please contact support.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

export default FactoringOfferCard;
