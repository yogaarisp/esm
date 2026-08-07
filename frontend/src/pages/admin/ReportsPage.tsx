import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  TrendingUp,
  Activity,
  Calendar,
  CreditCard,
  FileText,
  Filter,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, formatTime } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { BookingStatusBadge, PaymentStatusBadge, Badge } from '@/components/ui/Badge'
import { TableSkeleton, CardSkeleton } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import type { Booking, Customer, Location, ServicePackage, Payment } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/types'
import { cn } from '@/lib/utils'

type ReportTab = 'revenue' | 'projects' | 'bookings' | 'payments'

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<ReportTab>('revenue')

  // Date filters
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo]     = useState('')

  // Booking Report Filters
  const [bookingCustomerId, setBookingCustomerId] = useState('')
  const [bookingLocationId, setBookingLocationId] = useState('')
  const [bookingPackageId, setBookingPackageId]   = useState('')
  const [bookingStatus, setBookingStatus]         = useState('')
  const [bookingPage, setBookingPage]             = useState(1)

  // Payment Report Filters
  const [paymentStatus, setPaymentStatus] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [paymentPage, setPaymentPage]     = useState(1)

  // Master Data Queries for Dropdown Filters
  const { data: customersData } = useQuery({
    queryKey: ['report-customers-list'],
    queryFn: () => api.get('/customers', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })
  const { data: locationsData } = useQuery({
    queryKey: ['report-locations-list'],
    queryFn: () => api.get('/locations', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })
  const { data: packagesData } = useQuery({
    queryKey: ['report-packages-list'],
    queryFn: () => api.get('/packages', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })

  const customers: Customer[]      = customersData ?? []
  const locations: Location[]      = locationsData ?? []
  const packages: ServicePackage[] = packagesData ?? []

  // 1. Revenue Report Query
  const revenueQuery = useQuery({
    queryKey: ['report-revenue', dateFrom, dateTo],
    queryFn: () =>
      api.get('/reports/revenue', {
        params: {
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        },
      }).then(r => r.data.data),
    enabled: activeTab === 'revenue',
  })

  // 2. Project Report Query
  const projectQuery = useQuery({
    queryKey: ['report-projects', dateFrom, dateTo],
    queryFn: () =>
      api.get('/reports/projects', {
        params: {
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        },
      }).then(r => r.data.data),
    enabled: activeTab === 'projects',
  })

  // 3. Booking Report Query
  const bookingReportQuery = useQuery({
    queryKey: [
      'report-bookings',
      bookingPage,
      dateFrom,
      dateTo,
      bookingCustomerId,
      bookingLocationId,
      bookingPackageId,
      bookingStatus,
    ],
    queryFn: () =>
      api.get('/reports/bookings', {
        params: {
          page: bookingPage,
          per_page: 15,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          customer_id: bookingCustomerId || undefined,
          location_id: bookingLocationId || undefined,
          package_id: bookingPackageId || undefined,
          booking_status: bookingStatus || undefined,
        },
      }).then(r => r.data.data),
    enabled: activeTab === 'bookings',
  })

  // 4. Payment Report Query
  const paymentReportQuery = useQuery({
    queryKey: [
      'report-payments',
      paymentPage,
      dateFrom,
      dateTo,
      paymentStatus,
      paymentMethod,
    ],
    queryFn: () =>
      api.get('/reports/payments', {
        params: {
          page: paymentPage,
          per_page: 15,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          payment_status: paymentStatus || undefined,
          payment_method: paymentMethod || undefined,
        },
      }).then(r => r.data),
    enabled: activeTab === 'payments',
  })

  const resetFilters = () => {
    setDateFrom('')
    setDateTo('')
    setBookingCustomerId('')
    setBookingLocationId('')
    setBookingPackageId('')
    setBookingStatus('')
    setPaymentStatus('')
    setPaymentMethod('')
    setBookingPage(1)
    setPaymentPage(1)
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Laporan Operasional & Keuangan</h1>
          <p className="text-xs text-gray-500 mt-0.5">Analisis kinerja booking, pembayaran, revenue, dan proyek</p>
        </div>

        {/* Global Date Filter */}
        <div className="card p-2 flex items-center gap-2 text-xs flex-wrap self-start sm:self-auto">
          <Calendar className="h-4 w-4 text-brand-600 ml-1" />
          <input
            type="date"
            className="input py-1 text-xs"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
          />
          <span className="text-gray-400">s/d</span>
          <input
            type="date"
            className="input py-1 text-xs"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
          />
          {(dateFrom || dateTo) && (
            <Button size="sm" variant="ghost" onClick={resetFilters} className="text-xs py-1">
              Reset Tgl
            </Button>
          )}
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('revenue')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 font-semibold text-sm border-b-2 transition-all whitespace-nowrap',
            activeTab === 'revenue'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          )}
        >
          <TrendingUp className="h-4 w-4" /> Laporan Revenue
        </button>

        <button
          onClick={() => setActiveTab('projects')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 font-semibold text-sm border-b-2 transition-all whitespace-nowrap',
            activeTab === 'projects'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          )}
        >
          <Activity className="h-4 w-4" /> Laporan Project
        </button>

        <button
          onClick={() => setActiveTab('bookings')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 font-semibold text-sm border-b-2 transition-all whitespace-nowrap',
            activeTab === 'bookings'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          )}
        >
          <Calendar className="h-4 w-4" /> Laporan Booking
        </button>

        <button
          onClick={() => setActiveTab('payments')}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 font-semibold text-sm border-b-2 transition-all whitespace-nowrap',
            activeTab === 'payments'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-gray-500 hover:text-gray-900'
          )}
        >
          <CreditCard className="h-4 w-4" /> Laporan Pembayaran
        </button>
      </div>

      {/* ─── TAB 1: REVENUE REPORT ─────────────────────────────────────── */}
      {activeTab === 'revenue' && (
        <div className="space-y-6">
          {revenueQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <CardSkeleton /><CardSkeleton /><CardSkeleton />
            </div>
          ) : revenueQuery.error ? (
            <ErrorState onRetry={revenueQuery.refetch} />
          ) : (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="card p-5 border-l-4 border-l-brand-600 space-y-2">
                  <div className="flex items-center justify-between text-gray-500 text-xs font-medium uppercase tracking-wide">
                    <span>Total Revenue</span>
                    <DollarSign className="h-4 w-4 text-brand-600" />
                  </div>
                  <p className="text-2xl font-extrabold text-gray-900">
                    {formatCurrency(revenueQuery.data?.total_revenue ?? 0)}
                  </p>
                  <p className="text-xs text-gray-500">Nilai total seluruh tagihan invoice</p>
                </div>

                <div className="card p-5 border-l-4 border-l-emerald-500 space-y-2">
                  <div className="flex items-center justify-between text-gray-500 text-xs font-medium uppercase tracking-wide">
                    <span>Total Paid (Terbayar)</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-extrabold text-emerald-600">
                    {formatCurrency(revenueQuery.data?.total_paid ?? 0)}
                  </p>
                  <p className="text-xs text-gray-500">Total akumulasi uang masuk yang sudah diterima</p>
                </div>

                <div className="card p-5 border-l-4 border-l-red-500 space-y-2">
                  <div className="flex items-center justify-between text-gray-500 text-xs font-medium uppercase tracking-wide">
                    <span>Outstanding (Piutang)</span>
                    <CreditCard className="h-4 w-4 text-red-500" />
                  </div>
                  <p className="text-2xl font-extrabold text-red-600">
                    {formatCurrency(revenueQuery.data?.total_outstanding ?? 0)}
                  </p>
                  <p className="text-xs text-gray-500">Sisa tagihan berjalan yang belum dilunasi</p>
                </div>
              </div>

              {/* Status Breakdown Table */}
              <div className="card space-y-3">
                <h3 className="font-bold text-gray-900 text-sm">Rincian Revenue Berdasarkan Status Invoice</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="th">Status Invoice</th>
                        <th className="th">Jumlah Invoice</th>
                        <th className="th text-right">Total Tagihan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(revenueQuery.data?.by_status ?? []).map((st: any) => (
                        <tr key={st.status} className="hover:bg-gray-50">
                          <td className="td font-medium capitalize">
                            <Badge
                              variant={
                                st.status === 'lunas' ? 'green' : st.status === 'dp' ? 'yellow' : 'red'
                              }
                            >
                              {st.status === 'lunas' ? 'LUNAS' : st.status === 'dp' ? 'DP' : 'BELUM BAYAR'}
                            </Badge>
                          </td>
                          <td className="td font-semibold">{st.count} invoice</td>
                          <td className="td text-right font-bold text-gray-900">{formatCurrency(st.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── TAB 2: PROJECT REPORT ─────────────────────────────────────── */}
      {activeTab === 'projects' && (
        <div className="space-y-6">
          {projectQuery.isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <CardSkeleton /><CardSkeleton /><CardSkeleton /><CardSkeleton />
            </div>
          ) : projectQuery.error ? (
            <ErrorState onRetry={projectQuery.refetch} />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="card p-5 space-y-2 border-t-4 border-t-brand-600">
                <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Total Project</p>
                <p className="text-3xl font-extrabold text-gray-900">{projectQuery.data?.total ?? 0}</p>
                <p className="text-xs text-gray-500">Jumlah seluruh proyek aktif</p>
              </div>

              <div className="card p-5 space-y-2 border-t-4 border-t-blue-500">
                <p className="text-xs text-blue-600 font-semibold uppercase tracking-wider">In Progress</p>
                <p className="text-3xl font-extrabold text-blue-700">{projectQuery.data?.in_progress ?? 0}</p>
                <p className="text-xs text-gray-500">Proyek sedang berjalan</p>
              </div>

              <div className="card p-5 space-y-2 border-t-4 border-t-emerald-500">
                <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wider">Completed</p>
                <p className="text-3xl font-extrabold text-emerald-700">{projectQuery.data?.completed ?? 0}</p>
                <p className="text-xs text-gray-500">Proyek selesai dikerjakan</p>
              </div>

              <div className="card p-5 space-y-2 border-t-4 border-t-red-500">
                <p className="text-xs text-red-500 font-semibold uppercase tracking-wider">Cancelled</p>
                <p className="text-3xl font-extrabold text-red-600">{projectQuery.data?.cancelled ?? 0}</p>
                <p className="text-xs text-gray-500">Proyek dibatalkan</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 3: BOOKING REPORT ─────────────────────────────────────── */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {/* Booking Report Filter Bar */}
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-brand-600" /> Filter Laporan Booking
              </span>
              <Button size="sm" variant="ghost" onClick={resetFilters} className="text-xs">
                Reset Filter
              </Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="label text-[11px]">Customer</label>
                <select
                  className="input py-1.5 text-xs"
                  value={bookingCustomerId}
                  onChange={e => { setBookingCustomerId(e.target.value); setBookingPage(1) }}
                >
                  <option value="">Semua Customer</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id.toString()}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label text-[11px]">Lokasi</label>
                <select
                  className="input py-1.5 text-xs"
                  value={bookingLocationId}
                  onChange={e => { setBookingLocationId(e.target.value); setBookingPage(1) }}
                >
                  <option value="">Semua Lokasi</option>
                  {locations.map(l => (
                    <option key={l.id} value={l.id.toString()}>{l.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label text-[11px]">Paket Layanan</label>
                <select
                  className="input py-1.5 text-xs"
                  value={bookingPackageId}
                  onChange={e => { setBookingPackageId(e.target.value); setBookingPage(1) }}
                >
                  <option value="">Semua Paket</option>
                  {packages.map(p => (
                    <option key={p.id} value={p.id.toString()}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label text-[11px]">Status Booking</label>
                <select
                  className="input py-1.5 text-xs"
                  value={bookingStatus}
                  onChange={e => { setBookingStatus(e.target.value); setBookingPage(1) }}
                >
                  <option value="">Semua Status</option>
                  <option value="draft">Draft</option>
                  <option value="menunggu_konfirmasi">Menunggu Konfirmasi</option>
                  <option value="dikonfirmasi">Dikonfirmasi</option>
                  <option value="berlangsung">Berlangsung</option>
                  <option value="selesai">Selesai</option>
                  <option value="dibatalkan">Dibatalkan</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bookings Table */}
          <div className="table-container">
            {bookingReportQuery.isLoading ? (
              <TableSkeleton rows={8} cols={6} />
            ) : bookingReportQuery.error ? (
              <ErrorState onRetry={bookingReportQuery.refetch} />
            ) : (bookingReportQuery.data?.data ?? []).length === 0 ? (
              <EmptyState icon={Calendar} title="Tidak ada data booking" description="Cobalah mengubah kriteria filter Anda." />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="th">No. Booking</th>
                        <th className="th">Tanggal & Waktu</th>
                        <th className="th">Event</th>
                        <th className="th">Customer</th>
                        <th className="th">Lokasi & Lapangan</th>
                        <th className="th">Paket</th>
                        <th className="th text-right">Total</th>
                        <th className="th">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(bookingReportQuery.data?.data ?? []).map((b: Booking) => (
                        <tr key={b.id} className="hover:bg-gray-50">
                          <td className="td font-mono text-xs text-gray-500 font-semibold">{b.booking_number}</td>
                          <td className="td whitespace-nowrap text-xs">
                            {formatDate(b.booking_date)}
                            <span className="block text-gray-400">{formatTime(b.start_time)} – {formatTime(b.end_time)}</span>
                          </td>
                          <td className="td font-semibold text-gray-900">{b.event_name}</td>
                          <td className="td text-gray-900">{b.customer?.name}</td>
                          <td className="td text-xs text-gray-600">{b.field?.name} ({b.location?.name})</td>
                          <td className="td text-xs text-gray-600">{b.package?.name}</td>
                          <td className="td text-right font-bold text-gray-900">{formatCurrency(b.total)}</td>
                          <td className="td"><BookingStatusBadge status={b.booking_status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {bookingReportQuery.data && (
                  <Pagination
                    currentPage={bookingReportQuery.data.current_page}
                    lastPage={bookingReportQuery.data.last_page}
                    total={bookingReportQuery.data.total}
                    from={bookingReportQuery.data.from}
                    to={bookingReportQuery.data.to}
                    onPageChange={setBookingPage}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 4: PAYMENT REPORT ─────────────────────────────────────── */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          {/* Payment Report Filter Bar */}
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-brand-600" /> Filter Laporan Pembayaran
              </span>
              <Button size="sm" variant="ghost" onClick={resetFilters} className="text-xs">
                Reset Filter
              </Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="label text-[11px]">Status Pembayaran Invoice</label>
                <select
                  className="input py-1.5 text-xs"
                  value={paymentStatus}
                  onChange={e => { setPaymentStatus(e.target.value); setPaymentPage(1) }}
                >
                  <option value="">Semua Status</option>
                  <option value="belum_bayar">Belum Bayar</option>
                  <option value="dp">DP / Cicilan</option>
                  <option value="lunas">Lunas</option>
                </select>
              </div>

              <div>
                <label className="label text-[11px]">Metode Pembayaran</label>
                <select
                  className="input py-1.5 text-xs"
                  value={paymentMethod}
                  onChange={e => { setPaymentMethod(e.target.value); setPaymentPage(1) }}
                >
                  <option value="">Semua Metode</option>
                  <option value="cash">Cash</option>
                  <option value="transfer">Transfer Bank</option>
                  <option value="e_wallet">E-Wallet</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>

              <div className="flex items-end">
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 w-full flex items-center justify-between">
                  <span className="text-xs text-emerald-700 font-medium">Total Pembayaran:</span>
                  <span className="text-base font-extrabold text-emerald-800">
                    {formatCurrency(paymentReportQuery.data?.meta?.total_payments ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payments Table */}
          <div className="table-container">
            {paymentReportQuery.isLoading ? (
              <TableSkeleton rows={8} cols={6} />
            ) : paymentReportQuery.error ? (
              <ErrorState onRetry={paymentReportQuery.refetch} />
            ) : (paymentReportQuery.data?.data?.data ?? []).length === 0 ? (
              <EmptyState icon={CreditCard} title="Tidak ada data pembayaran" description="Cobalah mengubah kriteria filter Anda." />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="th">Tanggal</th>
                        <th className="th">No. Invoice</th>
                        <th className="th">Customer</th>
                        <th className="th">Metode</th>
                        <th className="th">Referensi</th>
                        <th className="th text-right">Jumlah</th>
                        <th className="th">Dicatat Oleh</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(paymentReportQuery.data?.data?.data ?? []).map((p: Payment) => (
                        <tr key={p.id} className="hover:bg-gray-50">
                          <td className="td">{formatDate(p.payment_date)}</td>
                          <td className="td font-mono text-xs font-semibold">{(p.invoice as any)?.invoice_number ?? '—'}</td>
                          <td className="td font-medium text-gray-900">{(p.invoice as any)?.customer?.name ?? '—'}</td>
                          <td className="td">
                            <Badge variant="blue">{PAYMENT_METHOD_LABELS[p.payment_method]}</Badge>
                          </td>
                          <td className="td font-mono text-xs text-gray-500">{p.reference_number || '—'}</td>
                          <td className="td text-right font-extrabold text-emerald-700">{formatCurrency(p.amount)}</td>
                          <td className="td text-xs text-gray-500">{(p as any).recorded_by_user?.name ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {paymentReportQuery.data?.data && (
                  <Pagination
                    currentPage={paymentReportQuery.data.data.current_page}
                    lastPage={paymentReportQuery.data.data.last_page}
                    total={paymentReportQuery.data.data.total}
                    from={paymentReportQuery.data.data.from}
                    to={paymentReportQuery.data.data.to}
                    onPageChange={setPaymentPage}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
