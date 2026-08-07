import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Activity, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { formatDate } from '@/lib/utils'
import type { Booking } from '@/types'

export function ProjectsPage() {
  const navigate = useNavigate()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['projects-list'],
    queryFn: () =>
      api.get('/bookings', {
        params: {
          booking_status: 'dikonfirmasi,berlangsung',
          per_page: 50,
        },
      }).then(r => r.data.data),
  })

  const bookings: Booking[] = data?.data ?? []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Project Tracking</h1>
          <p className="text-sm text-gray-500 mt-1">Pantau progres semua project</p>
        </div>
      </div>

      <div className="table-container">
        {isLoading ? (
          <TableSkeleton rows={8} cols={5} />
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="Tidak ada project aktif"
            description="Project muncul ketika booking sudah dikonfirmasi"
          />
        ) : (
          <div className="divide-y divide-gray-50">
            {bookings.map(b => (
              <div
                key={b.id}
                className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => navigate(`/projects/${b.id}`)}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{b.event_name}</p>
                  <p className="text-sm text-gray-500">{b.customer?.name} · {formatDate(b.booking_date)}</p>
                  {b.latest_tracking && (
                    <p className="text-xs text-brand-600 mt-1">▶ {b.latest_tracking.title}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <PaymentStatusBadge status={b.payment_status} />
                  <BookingStatusBadge status={b.booking_status} />
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
