'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Invoice,
  InvoiceFactoring,
  FactoringEligibility,
  FactoringConfig,
  FactoringTier,
  FactoringStats,
  FactoringStatus,
} from '@/types';

interface UseFactoringOptions {
  invoiceId?: string;
  orniScore?: number;
  enabled?: boolean;
}

export function useFactoring(options: UseFactoringOptions = {}) {
  const { invoiceId, orniScore, enabled = true } = options;
  const queryClient = useQueryClient();

  // Check eligibility for a specific invoice
  const eligibility = useQuery({
    queryKey: ['factoring', 'eligibility', invoiceId, orniScore],
    queryFn: () => {
      if (!invoiceId || orniScore === undefined) {
        throw new Error('Invoice ID and Orni Score required');
      }
      return api.checkFactoringEligibility(invoiceId, orniScore);
    },
    enabled: enabled && !!invoiceId && orniScore !== undefined,
    staleTime: 1000 * 60, // 1 minute
  });

  // Get factoring configuration
  const config = useQuery({
    queryKey: ['factoring', 'config'],
    queryFn: () => api.getFactoringConfig(),
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  // Get factoring tiers
  const tiers = useQuery({
    queryKey: ['factoring', 'tiers'],
    queryFn: () => api.getFactoringTiers(),
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  // Get user's factoring statistics
  const stats = useQuery({
    queryKey: ['factoring', 'stats'],
    queryFn: () => api.getFactoringStats(),
    enabled,
  });

  // Get user's factoring records
  const factorings = useQuery({
    queryKey: ['factoring', 'list'],
    queryFn: () => api.getUserFactorings(),
    enabled,
  });

  // Get factoring for a specific invoice
  const factoringByInvoice = useQuery({
    queryKey: ['factoring', 'invoice', invoiceId],
    queryFn: () => {
      if (!invoiceId) throw new Error('Invoice ID required');
      return api.getFactoringByInvoice(invoiceId);
    },
    enabled: enabled && !!invoiceId,
    retry: false, // Don't retry on 404
  });

  // Request factoring mutation
  const requestFactoring = useMutation({
    mutationFn: async ({ invoiceId, orniScore }: { invoiceId: string; orniScore: number }) => {
      return api.requestFactoring(invoiceId, orniScore);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factoring'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  // Build borrow transaction mutation
  const buildTransaction = useMutation({
    mutationFn: async (factoringId: string) => {
      return api.buildBorrowTransaction(factoringId);
    },
  });

  // Confirm disbursement mutation
  const confirmDisbursement = useMutation({
    mutationFn: async ({
      factoringId,
      loanStatePda,
      disbursementSignature,
    }: {
      factoringId: string;
      loanStatePda: string;
      disbursementSignature: string;
    }) => {
      return api.confirmFactoringDisbursement(factoringId, loanStatePda, disbursementSignature);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['factoring'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  return {
    // Queries
    eligibility: {
      data: eligibility.data,
      isLoading: eligibility.isLoading,
      error: eligibility.error,
      refetch: eligibility.refetch,
    },
    config: {
      data: config.data,
      isLoading: config.isLoading,
    },
    tiers: {
      data: tiers.data,
      isLoading: tiers.isLoading,
    },
    stats: {
      data: stats.data,
      isLoading: stats.isLoading,
    },
    factorings: {
      data: factorings.data,
      isLoading: factorings.isLoading,
    },
    factoringByInvoice: {
      data: factoringByInvoice.data,
      isLoading: factoringByInvoice.isLoading,
      error: factoringByInvoice.error,
    },

    // Mutations
    requestFactoring: {
      mutate: requestFactoring.mutate,
      mutateAsync: requestFactoring.mutateAsync,
      isPending: requestFactoring.isPending,
      error: requestFactoring.error,
    },
    buildTransaction: {
      mutate: buildTransaction.mutate,
      mutateAsync: buildTransaction.mutateAsync,
      isPending: buildTransaction.isPending,
      error: buildTransaction.error,
    },
    confirmDisbursement: {
      mutate: confirmDisbursement.mutate,
      mutateAsync: confirmDisbursement.mutateAsync,
      isPending: confirmDisbursement.isPending,
      error: confirmDisbursement.error,
    },

    // Helper functions
    isEligible: eligibility.data?.eligible ?? false,
    terms: eligibility.data?.terms,
    ineligibilityReason: eligibility.data?.reason,
  };
}

export function useInvoices() {
  const queryClient = useQueryClient();

  // Get user's invoices
  const invoices = useQuery({
    queryKey: ['invoices'],
    queryFn: () => api.getInvoices(),
  });

  // Get invoice statistics
  const stats = useQuery({
    queryKey: ['invoices', 'stats'],
    queryFn: () => api.getInvoiceStats(),
  });

  // Create invoice mutation
  const createInvoice = useMutation({
    mutationFn: api.createInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  // Update invoice mutation
  const updateInvoice = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof api.updateInvoice>[1] }) => {
      return api.updateInvoice(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  // Send invoice mutation
  const sendInvoice = useMutation({
    mutationFn: api.sendInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  // Cancel invoice mutation
  const cancelInvoice = useMutation({
    mutationFn: api.cancelInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  // Delete invoice mutation
  const deleteInvoice = useMutation({
    mutationFn: api.deleteInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  return {
    invoices: {
      data: invoices.data,
      isLoading: invoices.isLoading,
      error: invoices.error,
      refetch: invoices.refetch,
    },
    stats: {
      data: stats.data,
      isLoading: stats.isLoading,
    },
    createInvoice: {
      mutate: createInvoice.mutate,
      mutateAsync: createInvoice.mutateAsync,
      isPending: createInvoice.isPending,
      error: createInvoice.error,
    },
    updateInvoice: {
      mutate: updateInvoice.mutate,
      mutateAsync: updateInvoice.mutateAsync,
      isPending: updateInvoice.isPending,
      error: updateInvoice.error,
    },
    sendInvoice: {
      mutate: sendInvoice.mutate,
      mutateAsync: sendInvoice.mutateAsync,
      isPending: sendInvoice.isPending,
      error: sendInvoice.error,
    },
    cancelInvoice: {
      mutate: cancelInvoice.mutate,
      mutateAsync: cancelInvoice.mutateAsync,
      isPending: cancelInvoice.isPending,
      error: cancelInvoice.error,
    },
    deleteInvoice: {
      mutate: deleteInvoice.mutate,
      mutateAsync: deleteInvoice.mutateAsync,
      isPending: deleteInvoice.isPending,
      error: deleteInvoice.error,
    },
  };
}

export function useInvoice(id: string) {
  const queryClient = useQueryClient();

  const invoice = useQuery({
    queryKey: ['invoices', id],
    queryFn: () => api.getInvoice(id),
    enabled: !!id,
  });

  return {
    invoice: invoice.data,
    isLoading: invoice.isLoading,
    error: invoice.error,
    refetch: invoice.refetch,
  };
}

export default useFactoring;
