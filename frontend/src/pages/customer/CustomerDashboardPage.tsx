import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { BookOpen, CreditCard, Film, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/ui/Badge'
import { PageLoader } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDate, formatCurrency } from '@/lib/utils'

export function CustomerDashboardPage() {
  const { customer } = useAuthStore()
  const navigate = useNavigate()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['customer-dashboard'],
    queryFn: () => api.get('/customer/dashboard').then(r => r.data.data),
  })

  if (isLoading) return <PageLoader />
  if (error) return <ErrorState onRetry={refetch} />

  const { active_bookings, pending_payments, recent_results } = data

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="card bg-gradient-to-r from-brand-600 to-brand-700 text-white border-0">
        <h2 className="text-lg font-semibold">Halo, {customer?.name}! 👋</h2>
        <p className="text-brand-100 text-sm mt-1">Selamat datang di portal pelanggan Enway Sport.</p>
      </div>

      {/* Active bookings */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand-500" /> Booking Aktif
          </h3>
          <button onClick={() => navigate('/customer/bookings')} className="text-xs text-brand-600 hover:underline">
            Lihat semua
          </button>
        </div>

        {active_bookings?.length === 0 ? (
          <div className="card text-center py-8 text-sm text-gray-400">Tidak ada booking aktif.</div>
        ) : (
          <div className="space-y-2">
            {active_bookings?.map((b: any) => (
              <div key={b.id} className="card cursor-pointer hover:shadow-card-hover transition-shadow p-4"
                onClick={() => navigate(`/customer/bookings/${b.id}`)}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{b.event_name}</p>
                    <p className="text-sm text-gray-500 mt-0.5">{formatDate(b.booking_date)} · {b.location?.name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <BookingStatusBadge status={b.booking_status} />
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending payments */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-orange-500" /> Tagihan Belum Lunas
          </h3>
          <button onClick={() => navigate('/customer/invoices')} className="text-xs text-brand-600 hover:underline">
            Lihat semua
          </button>
        </div>

        {pending_payments?.length === 0 ? (
          <div className="card text-center py-8 text-sm text-gray-400">Semua tagihan sudah lunas. 🎉</div>
        ) : (
          <div className="space-y-2">
            {pending_payments?.map((inv: any) => (
              <div key={inv.id} className="card cursor-pointer hover:shadow-card-hover transition-shadow p-4"
                onClick={() => navigate(`/customer/invoices/${inv.id}`)}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{inv.invoice_number}</p>
                    <p className="text-xs text-gray-500">{inv.booking?.event_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-red-600">{formatCurrency(inv.remaining_amount)}</p>
                    <PaymentStatusBadge status={inv.status} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent video results */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Film className="h-4 w-4 text-purple-500" /> Hasil Video Terbaru
          </h3>
          <button onClick={() => navigate('/customer/results')} className="text-xs text-brand-600 hover:underline">
            Lihat semua
          </button>
        </div>

        {recent_results?.length === 0 ? (
          <div className="card text-center py-8 text-sm text-gray-400">Belum ada hasil video.</div>
        ) : (
          <div className="space-y-2">
            {recent_results?.map((b: any) => (
              <div key={b.id} className="card p-4 cursor-pointer hover:shadow-card-hover"
                onClick={() => navigate(`/customer/bookings/${b.id}`)}>
                <p className="font-medium text-gray-900">{b.event_name}</p>
                <p className="text-xs text-gray-500 mt-1">{b.video_results?.length} video tersedia</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
