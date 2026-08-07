import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { BookOpen, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { Pagination } from '@/components/ui/Pagination'
import { formatDate, formatTime, formatCurrency } from '@/lib/utils'
import type { Booking } from '@/types'

export function CustomerBookingsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['customer-bookings', page],
    queryFn: () => api.get('/customer/bookings', { params: { page, per_page: 10 } }).then(r => r.data.data),
  })

  const bookings: Booking[] = data?.data ?? []

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-6">Booking Saya</h1>

      {isLoading ? (
        <div className="card"><TableSkeleton rows={5} cols={4} /></div>
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : bookings.length === 0 ? (
        <div className="card">
          <EmptyState icon={BookOpen} title="Belum ada booking" description="Booking Anda akan muncul di sini" />
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map(b => (
            <div key={b.id} className="card cursor-pointer hover:shadow-card-hover transition-shadow p-4"
              onClick={() => navigate(`/customer/bookings/${b.id}`)}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{b.event_name}</p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {formatDate(b.booking_date)} · {formatTime(b.start_time)}–{formatTime(b.end_time)}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{b.location?.name} · {b.field?.name}</p>
                  <p className="text-sm font-medium text-gray-900 mt-2">{formatCurrency(b.total)}</p>
                </div>
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <BookingStatusBadge status={b.booking_status} />
                  <PaymentStatusBadge status={b.payment_status} />
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>
          ))}
          {data && <Pagination currentPage={data.current_page} lastPage={data.last_page} onPageChange={setPage} />}
        </div>
      )}
    </div>
  )
}
