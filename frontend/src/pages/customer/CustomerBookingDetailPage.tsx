import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Package as PackageIcon,
  CreditCard,
  Video,
  Activity,
  ExternalLink,
  CheckCircle2,
  Circle,
  Clock4,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { BookingStatusBadge, PaymentStatusBadge, Badge } from '@/components/ui/Badge'
import { PageLoader } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDate, formatTime, formatCurrency, formatDateTime } from '@/lib/utils'
import type { Booking, TimelineItem } from '@/types'

function VerticalTimeline({ timeline }: { timeline: TimelineItem[] }) {
  return (
    <div className="space-y-0">
      {timeline.map((item, idx) => {
        const isLast = idx === timeline.length - 1
        return (
          <div key={item.status} className="flex gap-4">
            {/* Connector */}
            <div className="flex flex-col items-center">
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border-2 z-10
                ${item.state === 'completed' ? 'bg-green-500 border-green-500 text-white'
                  : item.state === 'active'   ? 'bg-brand-600 border-brand-600 text-white animate-pulse'
                  : 'bg-white border-gray-300 text-gray-400'}`}
              >
                {item.state === 'completed' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : item.state === 'active' ? (
                  <Clock4 className="h-4 w-4" />
                ) : (
                  <Circle className="h-4 w-4" />
                )}
              </div>
              {!isLast && (
                <div className={`w-0.5 flex-1 mt-1 mb-1 min-h-[24px]
                  ${item.state === 'completed' ? 'bg-green-400' : 'bg-gray-200'}`} />
              )}
            </div>

            {/* Content */}
            <div className={`pb-5 min-w-0 flex-1 ${isLast ? '' : ''}`}>
              <p className={`text-sm font-semibold
                ${item.state === 'completed' ? 'text-green-700'
                  : item.state === 'active' ? 'text-brand-700'
                  : 'text-gray-400'}`}>
                {item.title}
              </p>
              {item.tracked_at && (
                <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(item.tracked_at)}</p>
              )}
              {item.notes && (
                <p className="text-xs text-gray-500 mt-1 bg-gray-50 rounded px-2 py-1">{item.notes}</p>
              )}
              {item.state === 'pending' && (
                <p className="text-xs text-gray-400 mt-0.5 italic">Menunggu...</p>
              )}
              {item.state === 'active' && !item.tracked_at && (
                <p className="text-xs text-brand-500 mt-0.5">Sedang berlangsung</p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function CustomerBookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: booking, isLoading: isBookingLoading, error: bookingError, refetch: refetchBooking } = useQuery({
    queryKey: ['customer-booking-detail', id],
    queryFn: () =>
      api.get<{ success: boolean; data: Booking }>(`/customer/bookings/${id}`).then(r => r.data.data),
    enabled: !!id,
  })

  const { data: trackingData, isLoading: isTrackingLoading, error: trackingError, refetch: refetchTracking } = useQuery({
    queryKey: ['customer-project-tracking', id],
    queryFn: () => api.get(`/customer/projects/${id}/tracking`).then(r => r.data.data),
    enabled: !!id,
  })

  if (isBookingLoading || isTrackingLoading) return <PageLoader />

  if (bookingError || trackingError || !booking) {
    return (
      <ErrorState
        message="Booking tidak ditemukan atau Anda tidak memiliki akses."
        onRetry={() => { refetchBooking(); refetchTracking() }}
      />
    )
  }

  const timeline: TimelineItem[] = trackingData?.timeline ?? []
  const videoResults = booking.video_results ?? []

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/customer/bookings')}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-gray-900 font-mono">{booking.booking_number}</h1>
              <BookingStatusBadge status={booking.booking_status} />
              <PaymentStatusBadge status={booking.payment_status} />
            </div>
            <p className="text-sm text-gray-600 font-medium mt-0.5">{booking.event_name}</p>
          </div>
        </div>
        {booking.invoice && (
          <Button variant="secondary" size="sm" onClick={() => navigate('/customer/invoices')}>
            <CreditCard className="h-4 w-4" /> Lihat Invoice
          </Button>
        )}
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
            <Calendar className="h-4 w-4 text-brand-600" /> Jadwal Event
          </div>
          <p className="text-sm font-bold text-gray-900">{formatDate(booking.booking_date)}</p>
          <p className="text-xs text-brand-700 font-medium">
            {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
          </p>
        </div>
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
            <MapPin className="h-4 w-4 text-brand-600" /> Lokasi
          </div>
          <p className="text-sm font-bold text-gray-900">{booking.field?.name}</p>
          <p className="text-xs text-gray-500">{booking.location?.name}</p>
        </div>
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
            <PackageIcon className="h-4 w-4 text-brand-600" /> Paket
          </div>
          <p className="text-sm font-bold text-gray-900">{booking.package?.name}</p>
          <p className="text-xs font-semibold text-emerald-700">{formatCurrency(booking.total)}</p>
        </div>
      </div>

      {/* Timeline */}
      <div className="card">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4 mb-5">
          <Activity className="h-5 w-5 text-brand-600" />
          <h2 className="font-bold text-gray-900">Progress Pengerjaan Video</h2>
        </div>
        <VerticalTimeline timeline={timeline} />
      </div>

      {/* Video Results */}
      {videoResults.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-4 mb-5">
            <Video className="h-5 w-5 text-emerald-600" />
            <h2 className="font-bold text-gray-900">Hasil Video ({videoResults.length})</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(videoResults as any[]).map((v) => (
              <div key={v.id} className="border border-gray-200 rounded-xl p-4 space-y-2 hover:border-brand-300 transition-colors">
                <div className="flex justify-between items-start">
                  <h4 className="font-semibold text-gray-900 text-sm">{v.title}</h4>
                  <Badge variant="green">Siap Tonton</Badge>
                </div>
                {v.description && <p className="text-xs text-gray-500">{v.description}</p>}
                <a
                  href={v.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800 bg-brand-50 px-3 py-1.5 rounded-lg border border-brand-200 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Buka Video
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
