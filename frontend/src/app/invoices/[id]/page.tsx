'use client';

import { useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useInvoice, useInvoices, useFactoring } from '@/hooks/useFactoring';
import { Invoice, InvoiceStatus } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { FactoringOfferCard, FactoringStatusCard } from '@/components/factoring/FactoringOfferCard';
import { FactoringModal } from '@/components/factoring/FactoringModal';
import {
  ArrowLeft,
  Send,
  Edit,
  Trash2,
  XCircle,
  Copy,
  ExternalLink,
  CheckCircle,
  Clock,
  FileText,
  Eye,
  Zap,
  Loader2,
  Mail,
  User,
  Calendar,
  DollarSign,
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
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function InvoiceDetailContent() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;

  const [showFactoringModal, setShowFactoringModal] = useState(false);

  const { invoice, isLoading, error, refetch } = useInvoice(invoiceId);
  const { sendInvoice, cancelInvoice, deleteInvoice } = useInvoices();
  const { factoringByInvoice } = useFactoring({
    invoiceId,
    orniScore: MOCK_ORNI_SCORE,
    enabled: !!invoice?.is_factored,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading invoice...</p>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Invoice not found</h3>
          <Link href="/invoices">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Invoices
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[invoice.status];
  const StatusIcon = statusConfig.icon;
  const canFactor = ['sent', 'viewed'].includes(invoice.status) && !invoice.is_factored;
  const canEdit = invoice.status === 'draft' && !invoice.is_factored;
  const canSend = invoice.status === 'draft';
  const canCancel = ['draft', 'sent', 'viewed'].includes(invoice.status) && !invoice.is_factored;
  const canDelete = invoice.status === 'draft' && !invoice.is_factored;

  const handleSend = async () => {
    await sendInvoice.mutateAsync(invoice.id);
    refetch();
  };

  const handleCancel = async () => {
    if (confirm('Are you sure you want to cancel this invoice?')) {
      await cancelInvoice.mutateAsync(invoice.id);
      refetch();
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this invoice? This cannot be undone.')) {
      await deleteInvoice.mutateAsync(invoice.id);
      router.push('/invoices');
    }
  };

  const handleFactoringSuccess = () => {
    setShowFactoringModal(false);
    refetch();
  };

  const copyPaymentLink = () => {
    const link = `${window.location.origin}/pay/${invoice.id}`;
    navigator.clipboard.writeText(link);
    alert('Payment link copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/invoices">
                <Button variant="secondary" size="sm">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-gray-900">
                    Invoice #{invoice.invoice_number}
                  </h1>
                  <Badge className={statusConfig.color}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {statusConfig.label}
                  </Badge>
                </div>
                {invoice.title && (
                  <p className="text-gray-600 mt-1">{invoice.title}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {canEdit && (
                <Link href={`/invoices/${invoice.id}/edit`}>
                  <Button variant="secondary" size="sm">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </Link>
              )}
              {canSend && (
                <Button
                  onClick={handleSend}
                  disabled={sendInvoice.isPending}
                  size="sm"
                >
                  {sendInvoice.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Send Invoice
                </Button>
              )}
              {['sent', 'viewed', 'factored'].includes(invoice.status) && (
                <Button variant="secondary" size="sm" onClick={copyPaymentLink}>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Link
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Factoring Section */}
            {canFactor && (
              <FactoringOfferCard
                invoice={invoice}
                orniScore={MOCK_ORNI_SCORE}
                onGetPaidNow={() => setShowFactoringModal(true)}
              />
            )}

            {invoice.is_factored && factoringByInvoice.data && (
              <FactoringStatusCard
                invoice={invoice}
                factoring={factoringByInvoice.data}
              />
            )}

            {/* Invoice Details Card */}
            <Card className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Invoice Details</h2>

              {/* Amount */}
              <div className="text-center py-6 bg-gray-50 rounded-xl mb-6">
                <p className="text-sm text-gray-600 mb-1">Amount Due</p>
                <p className="text-4xl font-bold text-gray-900">
                  {formatCurrency(invoice.amount)}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Due {formatDate(invoice.due_date)}
                </p>
              </div>

              {/* Description */}
              {invoice.description && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
                  <p className="text-gray-600">{invoice.description}</p>
                </div>
              )}

              {/* Line Items */}
              {invoice.line_items && invoice.line_items.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Line Items</h3>
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left p-3 font-medium">Description</th>
                          <th className="text-right p-3 font-medium">Qty</th>
                          <th className="text-right p-3 font-medium">Price</th>
                          <th className="text-right p-3 font-medium">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoice.line_items.map((item, index) => (
                          <tr key={index} className="border-t">
                            <td className="p-3">{item.description}</td>
                            <td className="p-3 text-right">{item.quantity}</td>
                            <td className="p-3 text-right">
                              {formatCurrency(item.unit_price)}
                            </td>
                            <td className="p-3 text-right font-medium">
                              {formatCurrency(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-gray-50">
                        <tr className="border-t">
                          <td colSpan={3} className="p-3 text-right font-medium">
                            Total
                          </td>
                          <td className="p-3 text-right font-bold">
                            {formatCurrency(invoice.amount)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Notes & Terms */}
              {(invoice.notes || invoice.terms) && (
                <div className="grid grid-cols-2 gap-4">
                  {invoice.notes && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-700 mb-2">Notes</h3>
                      <p className="text-sm text-gray-600">{invoice.notes}</p>
                    </div>
                  )}
                  {invoice.terms && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-700 mb-2">Terms</h3>
                      <p className="text-sm text-gray-600">{invoice.terms}</p>
                    </div>
                  )}
                </div>
              )}
            </Card>

            {/* Actions */}
            {(canCancel || canDelete) && (
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    {canDelete ? 'Delete this draft invoice' : 'Cancel this invoice'}
                  </span>
                  <div className="flex gap-2">
                    {canCancel && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleCancel}
                        disabled={cancelInvoice.isPending}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Cancel Invoice
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={handleDelete}
                        disabled={deleteInvoice.isPending}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Client Info */}
            <Card className="p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-4">Client</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    <User className="h-4 w-4 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{invoice.client_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    <Mail className="h-4 w-4 text-gray-600" />
                  </div>
                  <div>
                    <a
                      href={`mailto:${invoice.client_email}`}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {invoice.client_email}
                    </a>
                  </div>
                </div>
              </div>
            </Card>

            {/* Timeline */}
            <Card className="p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-4">Timeline</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-gray-100 rounded-full">
                    <Calendar className="h-3 w-3 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-900">Created</p>
                    <p className="text-xs text-gray-500">
                      {formatDate(invoice.created_at || invoice.issue_date)}
                    </p>
                  </div>
                </div>
                {invoice.sent_at && (
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-blue-100 rounded-full">
                      <Send className="h-3 w-3 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-900">Sent</p>
                      <p className="text-xs text-gray-500">{formatDate(invoice.sent_at)}</p>
                    </div>
                  </div>
                )}
                {invoice.viewed_at && (
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-purple-100 rounded-full">
                      <Eye className="h-3 w-3 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-900">Viewed</p>
                      <p className="text-xs text-gray-500">{formatDate(invoice.viewed_at)}</p>
                    </div>
                  </div>
                )}
                {invoice.paid_at && (
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-green-100 rounded-full">
                      <CheckCircle className="h-3 w-3 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-900">Paid</p>
                      <p className="text-xs text-gray-500">{formatDate(invoice.paid_at)}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <div className="p-1.5 bg-yellow-100 rounded-full">
                    <Clock className="h-3 w-3 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-900">Due Date</p>
                    <p className="text-xs text-gray-500">{formatDate(invoice.due_date)}</p>
                  </div>
                </div>
              </div>
            </Card>

            {/* Payment Info */}
            {invoice.payment_signature && (
              <Card className="p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-4">Payment</h3>
                <div className="space-y-2">
                  <p className="text-xs text-gray-500">Transaction Signature</p>
                  <div className="flex items-center gap-2">
                    <code className="text-xs bg-gray-100 p-2 rounded flex-1 overflow-hidden text-ellipsis">
                      {invoice.payment_signature}
                    </code>
                    <a
                      href={`https://solscan.io/tx/${invoice.payment_signature}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-gray-100 rounded"
                    >
                      <ExternalLink className="h-4 w-4 text-gray-500" />
                    </a>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Factoring Modal */}
      {showFactoringModal && (
        <FactoringModal
          invoice={invoice}
          orniScore={MOCK_ORNI_SCORE}
          onClose={() => setShowFactoringModal(false)}
          onSuccess={handleFactoringSuccess}
        />
      )}
    </div>
  );
}

export default function InvoiceDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      }
    >
      <InvoiceDetailContent />
    </Suspense>
  );
}
