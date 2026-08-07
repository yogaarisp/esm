import { useParams, useNavigate } from 'react'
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
  Download,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { BookingStatusBadge, PaymentStatusBadge, Badge } from '@/components/ui/Badge'
import { LoadingSpinner } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { VerticalTimeline } from '@/components/tracking/VerticalTimeline'
import { formatDate, formatTime, formatCurrency } from '@/lib/utils'
import type { Booking, TimelineItem } from '@/types'

export function CustomerBookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  // Fetch customer booking detail
  const { data: booking, isLoading: isBookingLoading, error: bookingError, refetch: refetchBooking } = useQuery({
    queryKey: ['customer-booking-detail', id],
    queryFn: () =>
      api.get<{ success: boolean; data: Booking }>(`/customer/bookings/${id}`).then(r => r.data.data),
    enabled: !!id,
  })

  // Fetch project tracking timeline
  const {
    data: trackingData,
    isLoading: isTrackingLoading,
    error: trackingError,
    refetch: refetchTracking,
  } = useQuery({
    queryKey: ['customer-project-tracking', id],
    queryFn: () =>
      api.get(`/customer/projects/${id}/tracking`).then(r => r.data.data),
    enabled: !!id,
  })

  if (isBookingLoading || isTrackingLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (bookingError || trackingError || !booking) {
    return (
      <ErrorState
        message="Booking tidak ditemukan atau Anda tidak memiliki akses."
        onRetry={() => {
          refetchBooking()
          refetchTracking()
        }}
      />
    )
  }

  const timeline: TimelineItem[] = trackingData?.timeline ?? []
  const videoResults = booking.video_results ?? []

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Back & Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/customer/bookings')}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-gray-900 font-mono">{booking.booking_number}</h1>
              <BookingStatusBadge status={booking.booking_status} />
              <PaymentStatusBadge status={booking.payment_status} />
            </div>
            <p className="text-sm text-gray-600 font-medium mt-0.5">{booking.event_name}</p>
          </div>
        </div>

        {booking.invoice && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/customer/invoices`)}
          >
            <CreditCard className="h-4 w-4" /> Lihat Invoice
          </Button>
        )}
      </div>

      {/* Info Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            <Calendar className="h-4 w-4 text-brand-600" /> Jadwal Event
          </div>
          <p className="text-sm font-bold text-gray-900">{formatDate(booking.booking_date)}</p>
          <p className="text-xs text-brand-700 font-medium">
            {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
          </p>
        </div>

        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            <MapPin className="h-4 w-4 text-brand-600" /> Lokasi & Lapangan
          </div>
          <p className="text-sm font-bold text-gray-900">{booking.field?.name}</p>
          <p className="text-xs text-gray-500">{booking.location?.name}</p>
        </div>

        <div className="card p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            <PackageIcon className="h-4 w-4 text-brand-600" /> Paket Layanan
          </div>
          <p className="text-sm font-bold text-gray-900">{booking.package?.name}</p>
          <p className="text-xs font-semibold text-emerald-700">{formatCurrency(booking.total)}</p>
        </div>
      </div>

      {/* ─── Visual Vertical Timeline ──────────────────────────────────── */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 border-b pb-3 text-brand-600 font-bold text-base">
          <Activity className="h-5 w-5" />
          <span>Tracking Timeline Pengerjaan Video</span>
        </div>

        <VerticalTimeline timeline={timeline} readOnly={true} />
      </div>

      {/* ─── Video Results Section ─────────────────────────────────────── */}
      {videoResults.length > 0 && (
        <div className="card space-y-4">
          <div className="flex items-center gap-2 border-b pb-3 text-emerald-600 font-bold text-base">
            <Video className="h-5 w-5" />
            <span>Hasil Video Dokumen ({videoResults.length})</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {videoResults.map((v: any) => (
              <div key={v.id} className="border border-gray-200 rounded-xl p-4 space-y-2 hover:border-emerald-300 transition-colors">
                <div className="flex justify-between items-start">
                  <h4 className="font-semibold text-gray-900 text-sm">{v.title}</h4>
                  <Badge variant="green">Siap Tonton</Badge>
                </div>
                {v.description && <p className="text-xs text-gray-500">{v.description}</p>}
                <a
                  href={v.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors mt-2"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Buka Video / Download
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
