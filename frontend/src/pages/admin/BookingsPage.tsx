import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, BookOpen } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { Pagination } from '@/components/ui/Pagination'
import { formatDate, formatTime, formatCurrency } from '@/lib/utils'
import type { Booking } from '@/types'

const STATUS_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'draft', label: 'Draft' },
  { value: 'menunggu_konfirmasi', label: 'Menunggu Konfirmasi' },
  { value: 'dikonfirmasi', label: 'Dikonfirmasi' },
  { value: 'berlangsung', label: 'Berlangsung' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'dibatalkan', label: 'Dibatalkan' },
]

export function BookingsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['bookings', page, search, statusFilter],
    queryFn: () =>
      api.get('/bookings', {
        params: { page, search, booking_status: statusFilter || undefined, per_page: 15 },
      }).then(r => r.data.data),
  })

  const bookings: Booking[] = data?.data ?? []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Booking</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola semua booking</p>
        </div>
        <Button onClick={() => navigate('/bookings/create')}>
          <Plus className="h-4 w-4" /> Buat Booking
        </Button>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <form
            className="flex gap-2 flex-1"
            onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1) }}
          >
            <input
              className="input flex-1"
              placeholder="Cari nomor booking, event, customer..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="secondary">
              <Search className="h-4 w-4" />
            </Button>
          </form>
          <div className="sm:w-52">
            <select
              className="input"
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            >
              {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        {isLoading ? (
          <TableSkeleton rows={10} cols={6} />
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Belum ada booking"
            description="Buat booking pertama untuk memulai"
            action={{ label: '+ Buat Booking', onClick: () => navigate('/bookings/create') }}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">No. Booking</th>
                    <th className="th">Customer</th>
                    <th className="th">Event</th>
                    <th className="th">Tanggal</th>
                    <th className="th">Lokasi</th>
                    <th className="th">Total</th>
                    <th className="th">Status Booking</th>
                    <th className="th">Pembayaran</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map(b => (
                    <tr
                      key={b.id}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/bookings/${b.id}`)}
                    >
                      <td className="td font-mono text-xs text-gray-500">{b.booking_number}</td>
                      <td className="td font-medium text-gray-900">{b.customer?.name}</td>
                      <td className="td text-gray-700">{b.event_name}</td>
                      <td className="td whitespace-nowrap">
                        <p className="text-sm">{formatDate(b.booking_date)}</p>
                        <p className="text-xs text-gray-400">{formatTime(b.start_time)} – {formatTime(b.end_time)}</p>
                      </td>
                      <td className="td text-xs text-gray-500">
                        {b.field?.name}<br />{b.location?.name}
                      </td>
                      <td className="td font-medium text-gray-900">{formatCurrency(b.total)}</td>
                      <td className="td"><BookingStatusBadge status={b.booking_status} /></td>
                      <td className="td"><PaymentStatusBadge status={b.payment_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && (
              <Pagination
                currentPage={data.current_page}
                lastPage={data.last_page}
                total={data.total}
                from={data.from}
                to={data.to}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}
