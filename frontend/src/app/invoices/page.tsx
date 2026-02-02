'use client';

import { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { useInvoices, useFactoring } from '@/hooks/useFactoring';
import { Invoice, InvoiceStatus } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatCardSkeleton, InvoiceCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { StaggerContainer, StaggerItem, FadeIn } from '@/components/ui/PageTransition';
import { FactoringOfferCard } from '@/components/factoring/FactoringOfferCard';
import { FactoringModal } from '@/components/factoring/FactoringModal';
import {
  Plus,
  FileText,
  Send,
  Eye,
  CheckCircle,
  XCircle,
  Zap,
  Clock,
  DollarSign,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';

// Mock Orni Score - in real app, this would come from wallet/on-chain data
const MOCK_ORNI_SCORE = 650;

const STATUS_CONFIG: Record<InvoiceStatus, { label: string; color: string; icon: React.ElementType }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700', icon: FileText },
  sent: { label: 'Sent', color: 'bg-blue-100 text-blue-700', icon: Send },
  viewed: { label: 'Viewed', color: 'bg-purple-100 text-purple-700', icon: Eye },
  paid: { label: 'Paid', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700', icon: XCircle },
  factored: { label: 'Factored', color: 'bg-indigo-100 text-indigo-700', icon: Zap },
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 1000000);
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function StatCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}

function InvoiceListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <InvoiceCardSkeleton key={i} />
      ))}
    </div>
  );
}

function InvoicesPageContent() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showFactoringModal, setShowFactoringModal] = useState(false);

  const { invoices, stats } = useInvoices();

  const filteredInvoices = invoices.data?.results?.filter(
    (invoice) => statusFilter === 'all' || invoice.status === statusFilter
  ) || [];

  const handleGetPaidNow = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setShowFactoringModal(true);
  };

  const handleFactoringSuccess = () => {
    setShowFactoringModal(false);
    setSelectedInvoice(null);
    invoices.refetch();
  };

  if (invoices.isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="skeleton h-8 w-32 mb-2" />
                <div className="skeleton h-4 w-64" />
              </div>
              <div className="skeleton h-10 w-36 rounded-lg" />
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <StatCardsSkeleton />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <InvoiceListSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <FadeIn>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
                <p className="text-gray-600 mt-1">
                  Manage your invoices and get paid faster
                </p>
              </div>
              <Link href="/invoices/new">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Invoice
                </Button>
              </Link>
            </div>
          </FadeIn>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StaggerItem>
            <Card hoverable className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Invoices</p>
                  <p className="text-2xl font-bold">{stats.data?.total || 0}</p>
                </div>
              </div>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card hoverable className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Outstanding</p>
                  <p className="text-2xl font-bold">
                    {formatCurrency(stats.data?.outstandingAmount || 0)}
                  </p>
                </div>
              </div>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card hoverable className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <DollarSign className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Paid</p>
                  <p className="text-2xl font-bold">
                    {formatCurrency(stats.data?.paidAmount || 0)}
                  </p>
                </div>
              </div>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card hoverable className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Zap className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Factored</p>
                  <p className="text-2xl font-bold">{stats.data?.factored || 0}</p>
                </div>
              </div>
            </Card>
          </StaggerItem>
        </StaggerContainer>
      </div>

      {/* Filter Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn delay={0.2}>
          <div className="flex items-center gap-2 overflow-x-auto pb-4">
            <Button
              variant={statusFilter === 'all' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setStatusFilter('all')}
            >
              All
            </Button>
            {(['draft', 'sent', 'viewed', 'factored', 'paid', 'cancelled'] as InvoiceStatus[]).map(
              (status) => {
                const config = STATUS_CONFIG[status];
                return (
                  <Button
                    key={status}
                    variant={statusFilter === status ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setStatusFilter(status)}
                  >
                    {config.label}
                  </Button>
                );
              }
            )}
          </div>
        </FadeIn>
      </div>

      {/* Invoice List */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {filteredInvoices.length === 0 ? (
          <EmptyState
            illustration="documents"
            title="No invoices found"
            description={
              statusFilter === 'all'
                ? 'Create your first invoice to get started.'
                : `No ${STATUS_CONFIG[statusFilter as InvoiceStatus].label.toLowerCase()} invoices.`
            }
            primaryAction={{
              label: 'Create Invoice',
              onClick: () => router.push('/invoices/new'),
            }}
          />
        ) : (
          <StaggerContainer className="space-y-4" delayChildren={0.3}>
            {filteredInvoices.map((invoice) => {
              const statusConfig = STATUS_CONFIG[invoice.status];
              const StatusIcon = statusConfig.icon;
              const canFactor = ['sent', 'viewed'].includes(invoice.status) && !invoice.is_factored;

              return (
                <StaggerItem key={invoice.id}>
                  <Card hoverable className="overflow-hidden">
                    <Link href={`/invoices/${invoice.id}`}>
                      <div className="p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${statusConfig.color.split(' ')[0]}`}>
                              <StatusIcon className={`h-5 w-5 ${statusConfig.color.split(' ')[1]}`} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold text-gray-900">
                                  #{invoice.invoice_number}
                                </h3>
                                <Badge className={statusConfig.color}>
                                  {statusConfig.label}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-600">{invoice.client_name}</p>
                              {invoice.title && (
                                <p className="text-xs text-gray-500">{invoice.title}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right flex items-center gap-4">
                            <div>
                              <p className="font-bold text-gray-900">
                                {formatCurrency(invoice.amount)}
                              </p>
                              <p className="text-xs text-gray-500">
                                Due {formatDate(invoice.due_date)}
                              </p>
                            </div>
                            <ChevronRight className="h-5 w-5 text-gray-400" />
                          </div>
                        </div>
                      </div>
                    </Link>

                    {/* Factoring Offer */}
                    {canFactor && (
                      <div className="border-t px-4 py-3">
                        <FactoringOfferCard
                          invoice={invoice}
                          orniScore={MOCK_ORNI_SCORE}
                          onGetPaidNow={() => handleGetPaidNow(invoice)}
                        />
                      </div>
                    )}
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </div>

      {/* Factoring Modal */}
      {showFactoringModal && selectedInvoice && (
        <FactoringModal
          invoice={selectedInvoice}
          orniScore={MOCK_ORNI_SCORE}
          onClose={() => {
            setShowFactoringModal(false);
            setSelectedInvoice(null);
          }}
          onSuccess={handleFactoringSuccess}
        />
      )}
    </div>
  );
}

export default function InvoicesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50">
          <div className="bg-white border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="skeleton h-8 w-32 mb-2" />
              <div className="skeleton h-4 w-64" />
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <StatCardsSkeleton />
          </div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
            <InvoiceListSkeleton />
          </div>
        </div>
      }
    >
      <InvoicesPageContent />
    </Suspense>
  );
}
