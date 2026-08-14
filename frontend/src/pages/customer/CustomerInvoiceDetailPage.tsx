import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  FileText,
  CreditCard,
  Clock,
  Calendar,
  BookOpen,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { PageLoader } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { Invoice, Payment } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/types'

const STATUS_VARIANT = { belum_bayar: 'red', dp: 'yellow', lunas: 'green' } as const
const STATUS_LABEL   = { belum_bayar: 'Belum Bayar', dp: 'DP / Cicilan', lunas: 'Lunas' }

export function CustomerInvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: invoice, isLoading, error, refetch } = useQuery({
    queryKey: ['customer-invoice-detail', id],
    queryFn: () =>
      api.get<{ success: boolean; data: Invoice }>(`/customer/invoices/${id}`).then(r => r.data.data),
    enabled: !!id,
  })

  if (isLoading) return <PageLoader />
  if (error || !invoice) return <ErrorState message="Invoice tidak ditemukan." onRetry={refetch} />

  const payments: Payment[] = invoice.payments ?? []
  const totalPaid  = payments.reduce((s, p) => s + Number(p.amount), 0)
  const remaining  = Number(invoice.total) - totalPaid

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/customer/invoices')}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-lg font-bold font-mono text-gray-900">{invoice.invoice_number}</h1>
              <Badge variant={STATUS_VARIANT[invoice.status]}>
                {STATUS_LABEL[invoice.status]}
              </Badge>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">{formatDate(invoice.invoice_date)}</p>
          </div>
        </div>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Info Card */}
        <div className="card space-y-3">
          <div className="flex items-center gap-2 text-brand-600 font-semibold text-sm border-b border-gray-100 pb-2">
            <FileText className="h-4 w-4" /> Detail Tagihan
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-400">Tanggal Tagihan</p>
                <p className="font-medium">{formatDate(invoice.invoice_date)}</p>
                {invoice.due_date && (
                  <p className="text-xs text-gray-500">Jatuh Tempo: {formatDate(invoice.due_date)}</p>
                )}
              </div>
            </div>
            {(invoice as any).booking && (
              <div className="flex items-start gap-2">
                <BookOpen className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-gray-400">Event</p>
                  <button
                    onClick={() => navigate(`/customer/bookings/${invoice.booking_id}`)}
                    className="text-brand-600 font-mono text-sm hover:underline font-semibold"
                  >
                    {(invoice as any).booking?.booking_number}
                  </button>
                  <p className="text-xs text-gray-500">{(invoice as any).booking?.event_name}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pricing Card */}
        <div className="card space-y-3">
          <div className="flex items-center gap-2 text-brand-600 font-semibold text-sm border-b border-gray-100 pb-2">
            <CreditCard className="h-4 w-4" /> Rincian Biaya
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>{formatCurrency(Number(invoice.subtotal))}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Diskon</span>
              <span className="text-red-500">- {formatCurrency(Number(invoice.discount))}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-gray-900 border-t border-gray-100 pt-2">
              <span>Total Tagihan</span>
              <span>{formatCurrency(Number(invoice.total))}</span>
            </div>
            <div className="flex justify-between text-green-600 font-medium">
              <span>Total Terbayar</span>
              <span>{formatCurrency(totalPaid)}</span>
            </div>
            <div className={`flex justify-between font-bold text-base border-t border-gray-100 pt-2
              ${remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>
              <span>Sisa Tagihan</span>
              <span>{formatCurrency(Math.max(0, remaining))}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment History */}
      <div className="card">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3 mb-4 text-brand-600 font-semibold">
          <Clock className="h-5 w-5" />
          <span>Riwayat Pembayaran</span>
        </div>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">
            Belum ada catatan pembayaran.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">#</th>
                  <th className="th">Tanggal</th>
                  <th className="th">Metode</th>
                  <th className="th">Referensi</th>
                  <th className="th text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="td text-gray-400 text-xs">{idx + 1}</td>
                    <td className="td">{formatDate(p.payment_date)}</td>
                    <td className="td">
                      <Badge variant="blue">
                        {PAYMENT_METHOD_LABELS[p.payment_method]}
                      </Badge>
                    </td>
                    <td className="td font-mono text-xs text-gray-500">
                      {p.reference_number || '—'}
                    </td>
                    <td className="td text-right font-bold text-green-700">
                      + {formatCurrency(Number(p.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
