import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  FileText,
  CreditCard,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Banknote,
  Hash,
  Calendar,
  User,
  BookOpen,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { LoadingSpinner } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { Invoice, Payment } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/types'
import toast from 'react-hot-toast'

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUS_VARIANT = {
  belum_bayar: 'red',
  dp: 'yellow',
  lunas: 'green',
} as const

const STATUS_LABEL = {
  belum_bayar: 'Belum Bayar',
  dp: 'DP / Cicilan',
  lunas: 'LUNAS ✓',
}

const METHOD_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'transfer', label: 'Transfer Bank' },
  { value: 'e_wallet', label: 'E-Wallet (GoPay, OVO, dll)' },
  { value: 'other', label: 'Lainnya' },
]

// ─── Payment Progress Bar ────────────────────────────────────────────────────
function PaymentProgressBar({ paid, total }: { paid: number; total: number }) {
  const pct = total > 0 ? Math.min(100, (paid / total) * 100) : 0
  const color =
    pct === 0 ? 'bg-gray-300' :
    pct >= 100 ? 'bg-green-500' :
    'bg-yellow-400'

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-gray-500">
        <span>Progress Pembayaran</span>
        <span className="font-semibold">{pct.toFixed(0)}%</span>
      </div>
      <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ─── Add Payment Form ─────────────────────────────────────────────────────────
function AddPaymentForm({ invoice, onSuccess }: { invoice: Invoice; onSuccess: () => void }) {
  const remaining = Number(invoice.remaining_amount)

  const [amount, setAmount]           = useState<number>(remaining)
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [method, setMethod]           = useState<string>('transfer')
  const [reference, setReference]     = useState('')
  const [notes, setNotes]             = useState('')

  const mutation = useMutation({
    mutationFn: (payload: any) => api.post('/payments', payload),
    onSuccess: () => {
      toast.success('Pembayaran berhasil dicatat!')
      onSuccess()
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mencatat pembayaran.')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (amount <= 0) return toast.error('Jumlah pembayaran harus lebih dari 0.')
    if (amount > remaining) return toast.error(`Jumlah melebihi sisa tagihan (${formatCurrency(remaining)}).`)

    mutation.mutate({
      invoice_id: invoice.id,
      amount,
      payment_date: paymentDate,
      payment_method: method,
      reference_number: reference || undefined,
      notes: notes || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Summary Banner */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-2">
        <p className="text-xs text-blue-600 font-medium uppercase tracking-wide">Sisa Tagihan Saat Ini</p>
        <p className="text-2xl font-bold text-blue-800">{formatCurrency(remaining)}</p>
        <p className="text-xs text-blue-500">
          Terbayar {formatCurrency(Number(invoice.paid_amount))} dari {formatCurrency(Number(invoice.total))} total
        </p>
        <PaymentProgressBar paid={Number(invoice.paid_amount)} total={Number(invoice.total)} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Jumlah Pembayaran (Rp)"
          type="number"
          required
          value={amount}
          onChange={e => setAmount(Number(e.target.value))}
        />
        <Input
          label="Tanggal Bayar"
          type="date"
          required
          value={paymentDate}
          onChange={e => setPaymentDate(e.target.value)}
        />
      </div>

      <Select
        label="Metode Pembayaran"
        required
        value={method}
        onChange={e => setMethod(e.target.value)}
        options={METHOD_OPTIONS}
      />

      <Input
        label="Nomor Referensi / Bukti Transfer (Opsional)"
        placeholder="Contoh: TRF-20260807-001"
        value={reference}
        onChange={e => setReference(e.target.value)}
      />

      <Textarea
        label="Catatan (Opsional)"
        rows={2}
        value={notes}
        onChange={e => setNotes(e.target.value)}
      />

      {/* Quick fill buttons */}
      <div className="flex gap-2 flex-wrap">
        <span className="text-xs text-gray-500 self-center">Isi cepat:</span>
        <button
          type="button"
          onClick={() => setAmount(remaining)}
          className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 hover:bg-green-200 font-medium transition"
        >
          Lunas ({formatCurrency(remaining)})
        </button>
        <button
          type="button"
          onClick={() => setAmount(Math.floor(Number(invoice.total) / 2))}
          className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-700 hover:bg-yellow-200 font-medium transition"
        >
          50% DP ({formatCurrency(Number(invoice.total) / 2)})
        </button>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onSuccess}>Batal</Button>
        <Button type="submit" loading={mutation.isPending}>
          <Banknote className="h-4 w-4" /> Catat Pembayaran
        </Button>
      </div>
    </form>
  )
}

// ─── Main Invoice Detail Page ─────────────────────────────────────────────────
export function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [paymentModalOpen, setPaymentModalOpen] = useState(false)

  const { data: invoice, isLoading, error, refetch } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => api.get<{ success: boolean; data: Invoice }>(`/invoices/${id}`).then(r => r.data.data),
    enabled: !!id,
  })

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error || !invoice) {
    return <ErrorState message="Invoice tidak ditemukan atau gagal dimuat." onRetry={refetch} />
  }

  const payments: Payment[] = invoice.payments ?? []
  const totalPaid    = payments.reduce((s, p) => s + Number(p.amount), 0)
  const remaining    = Number(invoice.total) - totalPaid
  const isLunas      = invoice.status === 'lunas'
  const progressPct  = Number(invoice.total) > 0
    ? Math.min(100, (totalPaid / Number(invoice.total)) * 100)
    : 0

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">

      {/* ─── Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/invoices')}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold font-mono text-gray-900">
                {invoice.invoice_number}
              </h1>
              <Badge variant={STATUS_VARIANT[invoice.status]}>
                {STATUS_LABEL[invoice.status]}
              </Badge>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              {invoice.customer?.name} · {formatDate(invoice.invoice_date)}
            </p>
          </div>
        </div>

        {!isLunas && (
          <Button onClick={() => setPaymentModalOpen(true)}>
            <Plus className="h-4 w-4" /> Catat Pembayaran
          </Button>
        )}
        {isLunas && (
          <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2 text-sm font-medium">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Invoice Sudah Lunas
          </div>
        )}
      </div>

      {/* ─── 3-column summary ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

        {/* Invoice Info */}
        <div className="card space-y-3">
          <div className="flex items-center gap-2 text-brand-600 font-semibold text-sm border-b pb-2">
            <FileText className="h-4 w-4" /> Detail Invoice
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2">
              <Hash className="h-4 w-4 text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-400">No. Invoice</p>
                <p className="font-mono font-semibold">{invoice.invoice_number}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar className="h-4 w-4 text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-400">Tgl Invoice / Jatuh Tempo</p>
                <p className="font-medium">{formatDate(invoice.invoice_date)}</p>
                {invoice.due_date && (
                  <p className={`text-xs ${new Date(invoice.due_date) < new Date() && !isLunas ? 'text-red-500 font-semibold' : 'text-gray-500'}`}>
                    Jatuh tempo: {formatDate(invoice.due_date)}
                    {new Date(invoice.due_date) < new Date() && !isLunas && ' ⚠️ OVERDUE'}
                  </p>
                )}
              </div>
            </div>
            {invoice.booking && (
              <div className="flex items-start gap-2">
                <BookOpen className="h-4 w-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-400">No. Booking</p>
                  <button
                    onClick={() => navigate(`/bookings/${invoice.booking_id}`)}
                    className="text-brand-600 font-mono text-sm hover:underline font-semibold"
                  >
                    {invoice.booking?.booking_number}
                  </button>
                  <p className="text-xs text-gray-500">{invoice.booking?.event_name}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-2">
              <User className="h-4 w-4 text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-400">Customer</p>
                <p className="font-medium text-gray-900">{invoice.customer?.name}</p>
                <p className="text-xs text-gray-500">{invoice.customer?.phone ?? '-'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Price Breakdown */}
        <div className="card space-y-3">
          <div className="flex items-center gap-2 text-brand-600 font-semibold text-sm border-b pb-2">
            <CreditCard className="h-4 w-4" /> Rincian Tagihan
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-medium">{formatCurrency(Number(invoice.subtotal))}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Diskon</span>
              <span className="font-medium text-red-500">- {formatCurrency(Number(invoice.discount))}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-gray-900 border-t pt-2">
              <span>Total Invoice</span>
              <span>{formatCurrency(Number(invoice.total))}</span>
            </div>
            <div className="flex justify-between text-green-600 font-medium">
              <span>Terbayar</span>
              <span>{formatCurrency(totalPaid)}</span>
            </div>
            <div className={`flex justify-between font-bold text-base border-t pt-2 ${remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>
              <span>Sisa Tagihan</span>
              <span>{formatCurrency(Math.max(0, remaining))}</span>
            </div>
          </div>
        </div>

        {/* Payment Status */}
        <div className="card space-y-3">
          <div className="flex items-center gap-2 text-brand-600 font-semibold text-sm border-b pb-2">
            <CheckCircle2 className="h-4 w-4" /> Status Pembayaran
          </div>
          <div className="space-y-4">
            <div className="text-center py-2">
              <Badge variant={STATUS_VARIANT[invoice.status]} className="text-sm px-4 py-2">
                {STATUS_LABEL[invoice.status]}
              </Badge>
            </div>

            <PaymentProgressBar paid={totalPaid} total={Number(invoice.total)} />

            <div className="grid grid-cols-3 text-center gap-2 pt-1">
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-xs text-gray-400">Total</p>
                <p className="text-xs font-bold text-gray-800">{formatCurrency(Number(invoice.total))}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-2">
                <p className="text-xs text-green-500">Dibayar</p>
                <p className="text-xs font-bold text-green-700">{formatCurrency(totalPaid)}</p>
              </div>
              <div className="bg-red-50 rounded-lg p-2">
                <p className="text-xs text-red-400">Sisa</p>
                <p className="text-xs font-bold text-red-700">{formatCurrency(Math.max(0, remaining))}</p>
              </div>
            </div>

            {!isLunas && (
              <Button
                className="w-full"
                onClick={() => setPaymentModalOpen(true)}
              >
                <Plus className="h-4 w-4" /> Catat Pembayaran
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ─── Payment History ─────────────────────────────────────────── */}
      <div className="card">
        <div className="flex items-center justify-between border-b pb-3 mb-4">
          <div className="flex items-center gap-2 text-brand-600 font-semibold">
            <Clock className="h-5 w-5" />
            <span>Riwayat Pembayaran ({payments.length} transaksi)</span>
          </div>
          {!isLunas && (
            <Button size="sm" variant="outline" onClick={() => setPaymentModalOpen(true)}>
              <Plus className="h-4 w-4" /> Tambah Bayar
            </Button>
          )}
        </div>

        {payments.length === 0 ? (
          <div className="py-10 text-center">
            <AlertTriangle className="h-10 w-10 text-yellow-400 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Belum ada pembayaran yang dicatat.</p>
            <p className="text-xs text-gray-400 mt-1">Klik "Catat Pembayaran" untuk menambahkan transaksi pertama.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">#</th>
                  <th className="th">Tanggal</th>
                  <th className="th">Metode</th>
                  <th className="th">Referensi</th>
                  <th className="th">Catatan</th>
                  <th className="th">Dicatat Oleh</th>
                  <th className="th text-right">Jumlah</th>
                  <th className="th text-right">Sisa Setelah</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p, index) => {
                  const runningTotal = payments
                    .slice(0, index + 1)
                    .reduce((s, x) => s + Number(x.amount), 0)
                  const runningRemaining = Math.max(0, Number(invoice.total) - runningTotal)

                  return (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="td text-gray-400 text-xs">{index + 1}</td>
                      <td className="td">{formatDate(p.payment_date)}</td>
                      <td className="td">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          p.payment_method === 'cash' ? 'bg-green-100 text-green-700' :
                          p.payment_method === 'transfer' ? 'bg-blue-100 text-blue-700' :
                          p.payment_method === 'e_wallet' ? 'bg-purple-100 text-purple-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {PAYMENT_METHOD_LABELS[p.payment_method]}
                        </span>
                      </td>
                      <td className="td font-mono text-xs text-gray-500">{p.reference_number || '—'}</td>
                      <td className="td text-xs text-gray-500 max-w-xs truncate">{p.notes || '—'}</td>
                      <td className="td text-xs text-gray-500">
                        {(p as any).recorded_by_user?.name || (p as any).recordedBy?.name || '—'}
                      </td>
                      <td className="td text-right font-bold text-green-700">
                        + {formatCurrency(Number(p.amount))}
                      </td>
                      <td className="td text-right">
                        <span className={`text-sm font-semibold ${runningRemaining === 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(runningRemaining)}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 font-bold">
                  <td colSpan={6} className="td text-gray-700">Total Diterima</td>
                  <td className="td text-right text-green-700">
                    {formatCurrency(totalPaid)}
                  </td>
                  <td className="td text-right">
                    <span className={`${remaining <= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(Math.max(0, remaining))}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* ─── Notes ───────────────────────────────────────────────────── */}
      {invoice.notes && (
        <div className="card">
          <p className="text-xs text-gray-400 mb-1 font-medium">Catatan Invoice</p>
          <p className="text-sm text-gray-700 whitespace-pre-line">{invoice.notes}</p>
        </div>
      )}

      {/* ─── Add Payment Modal ───────────────────────────────────────── */}
      <Modal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Catat Pembayaran Baru"
        size="md"
      >
        <AddPaymentForm
          invoice={invoice}
          onSuccess={() => {
            setPaymentModalOpen(false)
            queryClient.invalidateQueries({ queryKey: ['invoice', id] })
            queryClient.invalidateQueries({ queryKey: ['invoices'] })
            refetch()
          }}
        />
      </Modal>
    </div>
  )
}
