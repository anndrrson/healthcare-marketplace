'use client';

import { useState } from 'react';
import { useFactoring } from '@/hooks/useFactoring';
import { Invoice, CreditTier } from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  X,
  Zap,
  CheckCircle,
  AlertTriangle,
  Loader2,
  ArrowRight,
  Shield,
  Clock,
} from 'lucide-react';

interface FactoringModalProps {
  invoice: Invoice;
  orniScore: number;
  onClose: () => void;
  onSuccess?: () => void;
}

type ModalStep = 'review' | 'signing' | 'success' | 'error';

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
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 1000000);
}

export function FactoringModal({
  invoice,
  orniScore,
  onClose,
  onSuccess,
}: FactoringModalProps) {
  const [step, setStep] = useState<ModalStep>('review');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const {
    terms,
    isEligible,
    requestFactoring,
    buildTransaction,
    confirmDisbursement,
  } = useFactoring({
    invoiceId: invoice.id,
    orniScore,
  });

  const handleGetPaidNow = async () => {
    if (!terms) return;

    try {
      setStep('signing');

      // Step 1: Create factoring request
      const { factoring } = await requestFactoring.mutateAsync({
        invoiceId: invoice.id,
        orniScore,
      });

      // Step 2: Build transaction
      const { transaction } = await buildTransaction.mutateAsync(factoring.id);

      // In a real implementation, this would:
      // 1. Connect to user's wallet
      // 2. Have them sign the transaction
      // 3. Submit to Solana
      // 4. Get the transaction signature

      // Simulated wallet signing
      const mockLoanStatePda = 'MockLoanStatePDA' + Math.random().toString(36).substring(7);
      const mockSignature = 'MockSignature' + Math.random().toString(36).substring(7);

      // For demo, simulate a delay for "signing"
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Step 3: Confirm disbursement
      await confirmDisbursement.mutateAsync({
        factoringId: factoring.id,
        loanStatePda: mockLoanStatePda.padEnd(44, '0').substring(0, 44),
        disbursementSignature: mockSignature,
      });

      setStep('success');

      // Auto-close after success
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 3000);

    } catch (error) {
      setStep('error');
      setErrorMessage(error instanceof Error ? error.message : 'An error occurred');
    }
  };

  if (!isEligible || !terms) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={step === 'review' ? onClose : undefined}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Get Paid Now</h2>
                <p className="text-purple-100 text-sm">Invoice #{invoice.invoice_number}</p>
              </div>
            </div>
            {step === 'review' && (
              <button
                onClick={onClose}
                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 'review' && (
            <>
              {/* Credit Tier Badge */}
              <div className="flex items-center justify-center mb-6">
                <Badge className={`${TIER_COLORS[terms.creditTier]} px-4 py-1.5 text-sm`}>
                  {terms.creditTier} Credit Tier
                </Badge>
              </div>

              {/* Amount Breakdown */}
              <div className="space-y-4 mb-6">
                <div className="flex justify-between items-center py-3 border-b">
                  <span className="text-gray-600">Invoice Amount</span>
                  <span className="font-semibold">{formatCurrency(terms.invoiceAmount)}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b">
                  <span className="text-gray-600">Advance Rate</span>
                  <span className="font-semibold">{(terms.advanceRate * 100).toFixed(0)}%</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b bg-green-50 -mx-2 px-2 rounded-lg">
                  <span className="text-green-700 font-medium">You Receive Now</span>
                  <span className="text-green-700 font-bold text-lg">
                    {formatCurrency(terms.advanceAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-gray-500 text-sm">
                    Fee ({terms.feePercentage}%)
                  </span>
                  <span className="text-gray-500">{formatCurrency(terms.feeAmount)}</span>
                </div>
              </div>

              {/* How it Works */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <h3 className="font-medium text-gray-900 mb-3">How it works</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-purple-100 rounded-full">
                      <Zap className="h-3 w-3 text-purple-600" />
                    </div>
                    <span className="text-gray-600">
                      You receive {formatCurrency(terms.advanceAmount)} instantly
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-blue-100 rounded-full">
                      <Clock className="h-3 w-3 text-blue-600" />
                    </div>
                    <span className="text-gray-600">
                      Client pays invoice as normal
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-green-100 rounded-full">
                      <Shield className="h-3 w-3 text-green-600" />
                    </div>
                    <span className="text-gray-600">
                      Payment auto-repays your advance
                    </span>
                  </div>
                </div>
              </div>

              {/* Terms Notice */}
              <p className="text-xs text-gray-500 text-center mb-4">
                By continuing, you agree to the Orni Factoring Terms of Service.
                Your Orni Score will be updated based on repayment.
              </p>

              {/* Action Button */}
              <Button
                onClick={handleGetPaidNow}
                className="w-full bg-purple-600 hover:bg-purple-700"
              >
                Get {formatCurrency(terms.advanceAmount)} Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </>
          )}

          {step === 'signing' && (
            <div className="py-8 text-center">
              <Loader2 className="h-12 w-12 animate-spin text-purple-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Processing Your Advance
              </h3>
              <p className="text-gray-600 text-sm">
                Please wait while we process your request...
              </p>
            </div>
          )}

          {step === 'success' && (
            <div className="py-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Success!
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                {formatCurrency(terms.advanceAmount)} has been sent to your wallet.
              </p>
              <p className="text-xs text-gray-500">
                This window will close automatically...
              </p>
            </div>
          )}

          {step === 'error' && (
            <div className="py-8 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Something went wrong
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                {errorMessage}
              </p>
              <Button
                onClick={() => setStep('review')}
                variant="secondary"
              >
                Try Again
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default FactoringModal;
