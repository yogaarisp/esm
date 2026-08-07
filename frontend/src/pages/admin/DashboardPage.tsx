import { useQuery } from '@tanstack/react-query'
import {
  Calendar,
  CreditCard,
  TrendingUp,
  PlayCircle,
  CheckCircle2,
  Clock,
  MapPin,
  Package as PackageIcon,
  Activity,
  ChevronRight,
  User,
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, formatTime } from '@/lib/utils'
import { BookingStatusBadge, PaymentStatusBadge, Badge } from '@/components/ui/Badge'
import { CardSkeleton } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import type { DashboardData } from '@/types'
import { useNavigate } from 'react-router-dom'

export function DashboardPage() {
  const navigate = useNavigate()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<{ success: boolean; data: DashboardData }>('/dashboard').then(r => r.data.data),
    staleTime: 30_000,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="page-header">
          <h1 className="page-title">Dashboard Operasional</h1>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  if (error) {
    return <ErrorState onRetry={refetch} />
  }

  const { summary, today_schedule, upcoming_schedule, running_projects } = data!

  const summaryCards = [
    {
      label: 'Booking Hari Ini',
      value: summary.booking_today,
      icon: Calendar,
      bg: 'bg-blue-50 text-blue-600 border-blue-100',
    },
    {
      label: 'Booking Bulan Ini',
      value: summary.booking_month,
      icon: Calendar,
      bg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      label: 'Pendapatan Bulan Ini',
      value: formatCurrency(summary.revenue_month),
      icon: TrendingUp,
      bg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Piutang',
      value: formatCurrency(summary.outstanding),
      icon: CreditCard,
      bg: 'bg-red-50 text-red-600 border-red-100',
    },
    {
      label: 'Project Berjalan',
      value: summary.project_running,
      icon: PlayCircle,
      bg: 'bg-amber-50 text-amber-600 border-amber-100',
    },
    {
      label: 'Project Selesai',
      value: summary.project_done,
      icon: CheckCircle2,
      bg: 'bg-teal-50 text-teal-600 border-teal-100',
    },
  ]

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="page-title">Dashboard Operasional</h1>
          <p className="text-xs text-gray-500 mt-0.5">Sistem Manajemen Operasional Enway Sport</p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-700 bg-brand-50 px-3 py-1.5 rounded-lg border border-brand-200 self-start sm:self-auto">
          <Calendar className="h-4 w-4 text-brand-600" />
          <span>{formatDate(new Date(), 'EEEE, dd MMMM yyyy')}</span>
        </div>
      </div>

      {/* ─── 6 Operational Metric Summary Cards ─────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="card p-4 hover:shadow-card-hover transition-all">
              <div className={`inline-flex p-2.5 rounded-xl border ${card.bg} mb-3`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">{card.value}</p>
              <p className="text-xs font-medium text-gray-500 mt-1">{card.label}</p>
            </div>
          )
        })}
      </div>

      {/* ─── Main Content Grid: Today's Schedule & Project Progress ───── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── Today's Schedule (2 columns width) ────────────────────── */}
        <div className="xl:col-span-2 card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-brand-600" />
              <h2 className="font-bold text-gray-900 text-base">Today's Schedule (Jadwal Hari Ini)</h2>
            </div>
            <Badge variant="blue">{today_schedule.length} booking hari ini</Badge>
          </div>

          {today_schedule.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-400">
              Tidak ada jadwal booking untuk hari ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Jam</th>
                    <th className="th">Customer</th>
                    <th className="th">Event</th>
                    <th className="th">Lokasi & Lapangan</th>
                    <th className="th">Paket</th>
                    <th className="th">Status Booking</th>
                    <th className="th">Status Pembayaran</th>
                  </tr>
                </thead>
                <tbody>
                  {today_schedule.map((b) => (
                    <tr
                      key={b.id}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/bookings/${b.id}`)}
                    >
                      <td className="td whitespace-nowrap font-mono font-bold text-brand-700 text-xs">
                        {formatTime(b.start_time)} – {formatTime(b.end_time)}
                      </td>
                      <td className="td font-medium text-gray-900">{b.customer?.name}</td>
                      <td className="td text-gray-900 font-semibold">{b.event_name}</td>
                      <td className="td text-xs text-gray-600">
                        <span className="font-medium text-gray-900">{b.field?.name}</span>
                        <span className="text-gray-400 block">{b.location?.name}</span>
                      </td>
                      <td className="td text-xs text-gray-600">{b.package?.name}</td>
                      <td className="td"><BookingStatusBadge status={b.booking_status} /></td>
                      <td className="td"><PaymentStatusBadge status={b.payment_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Project Progress (1 column width) ────────────────────── */}
        <div className="card p-0 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-purple-600" />
                <h2 className="font-bold text-gray-900 text-base">Project Progress</h2>
              </div>
              <button
                onClick={() => navigate('/projects')}
                className="text-xs text-brand-600 font-semibold hover:underline flex items-center gap-0.5"
              >
                Lihat Semua <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {running_projects.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400">
                Tidak ada project yang sedang berjalan.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {running_projects.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 hover:bg-gray-50 cursor-pointer transition-colors space-y-2"
                    onClick={() => navigate(`/projects/${b.id}`)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-gray-900 truncate">{b.event_name}</p>
                        <p className="text-xs text-gray-500">{b.customer?.name} · {formatDate(b.booking_date)}</p>
                      </div>
                      <PaymentStatusBadge status={b.payment_status} />
                    </div>

                    {/* Latest Tracking Banner */}
                    <div className="bg-purple-50/70 border border-purple-100 rounded-lg p-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-purple-900">
                        {b.latest_tracking?.title || 'Booking Dikonfirmasi'}
                      </span>
                      <span className="text-purple-600 text-[11px]">
                        {b.latest_tracking?.tracked_at
                          ? formatDate(b.latest_tracking.tracked_at)
                          : 'Sedang Proses'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Upcoming Schedule Strip ─────────────────────────────────── */}
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-brand-600" />
            <h2 className="font-bold text-gray-900 text-base">Jadwal Terdekat (7 Hari Ke Depan)</h2>
          </div>
        </div>

        {upcoming_schedule.length === 0 ? (
          <div className="py-8 text-center text-sm text-gray-400">
            Tidak ada jadwal terdekat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Tanggal</th>
                  <th className="th">Jam</th>
                  <th className="th">Event</th>
                  <th className="th">Customer</th>
                  <th className="th">Lokasi & Lapangan</th>
                  <th className="th">Paket</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody>
                {upcoming_schedule.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => navigate(`/bookings/${b.id}`)}
                  >
                    <td className="td font-medium text-gray-900">{formatDate(b.booking_date)}</td>
                    <td className="td whitespace-nowrap font-mono text-xs text-brand-700">
                      {formatTime(b.start_time)} – {formatTime(b.end_time)}
                    </td>
                    <td className="td font-semibold text-gray-900">{b.event_name}</td>
                    <td className="td">{b.customer?.name}</td>
                    <td className="td text-xs text-gray-600">
                      {b.field?.name} ({b.location?.name})
                    </td>
                    <td className="td text-xs text-gray-600">{b.package?.name}</td>
                    <td className="td"><BookingStatusBadge status={b.booking_status} /></td>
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
