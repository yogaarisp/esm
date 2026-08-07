import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  User,
  Package as PackageIcon,
  Filter,
  Eye,
} from 'lucide-react'
import {
  format,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays,
  subDays,
  addWeeks,
  subWeeks,
  addMonths,
  subMonths,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  isToday,
} from 'date-fns'
import { id as localeID } from 'date-fns/locale'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { BookingStatusBadge, PaymentStatusBadge, Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/LoadingState'
import { formatTime, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Booking, Location, Field } from '@/types'

type ViewMode = 'daily' | 'weekly' | 'monthly'

const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
const TIME_SLOTS = Array.from({ length: 17 }, (_, i) => i + 6) // 06:00 to 22:00

export function CalendarPage() {
  const navigate = useNavigate()
  const [viewMode, setViewMode]         = useState<ViewMode>('monthly')
  const [currentDate, setCurrentDate]   = useState<Date>(new Date())
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [selectedLocationId, setSelectedLocationId] = useState<string>('')

  // Calculate date range based on active view mode
  let dateFromStr = ''
  let dateToStr   = ''

  if (viewMode === 'daily') {
    dateFromStr = format(startOfDay(currentDate), 'yyyy-MM-dd')
    dateToStr   = format(endOfDay(currentDate), 'yyyy-MM-dd')
  } else if (viewMode === 'weekly') {
    dateFromStr = format(startOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    dateToStr   = format(endOfWeek(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd')
  } else {
    const monthStart = startOfMonth(currentDate)
    const monthEnd   = endOfMonth(currentDate)
    const calStart   = startOfWeek(monthStart, { weekStartsOn: 1 })
    const calEnd     = endOfWeek(monthEnd, { weekStartsOn: 1 })
    dateFromStr      = format(calStart, 'yyyy-MM-dd')
    dateToStr        = format(calEnd, 'yyyy-MM-dd')
  }

  // Fetch locations for filter
  const { data: locationsData } = useQuery({
    queryKey: ['locations-calendar-filter'],
    queryFn: () => api.get('/locations', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })
  const locations: Location[] = locationsData ?? []

  // Fetch Calendar Bookings
  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ['calendar-bookings', dateFromStr, dateToStr],
    queryFn: () =>
      api.get('/bookings/calendar', {
        params: { date_from: dateFromStr, date_to: dateToStr },
      }).then(r => r.data.data as Booking[]),
  })

  let rawBookings: Booking[] = bookingsData ?? []
  if (selectedLocationId) {
    rawBookings = rawBookings.filter(b => b.location_id.toString() === selectedLocationId)
  }

  // Navigation handlers
  const handlePrev = () => {
    if (viewMode === 'daily')   setCurrentDate(d => subDays(d, 1))
    if (viewMode === 'weekly')  setCurrentDate(d => subWeeks(d, 1))
    if (viewMode === 'monthly') setCurrentDate(d => subMonths(d, 1))
  }

  const handleNext = () => {
    if (viewMode === 'daily')   setCurrentDate(d => addDays(d, 1))
    if (viewMode === 'weekly')  setCurrentDate(d => addWeeks(d, 1))
    if (viewMode === 'monthly') setCurrentDate(d => addMonths(d, 1))
  }

  const handleToday = () => setCurrentDate(new Date())

  // Date Range Label
  const getDateLabel = () => {
    if (viewMode === 'daily') {
      return format(currentDate, 'EEEE, dd MMMM yyyy', { locale: localeID })
    }
    if (viewMode === 'weekly') {
      const wStart = startOfWeek(currentDate, { weekStartsOn: 1 })
      const wEnd   = endOfWeek(currentDate, { weekStartsOn: 1 })
      return `${format(wStart, 'dd MMM', { locale: localeID })} – ${format(wEnd, 'dd MMM yyyy', { locale: localeID })}`
    }
    return format(currentDate, 'MMMM yyyy', { locale: localeID })
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ─── Header & Controls ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Kalender Jadwal Operasional</h1>
          <p className="text-xs text-gray-500 mt-0.5">Visualisasi jadwal booking harian, mingguan, dan bulanan</p>
        </div>

        {/* View Mode Tabs */}
        <div className="bg-gray-100 p-1 rounded-xl flex items-center gap-1 self-start sm:self-auto border border-gray-200">
          <button
            onClick={() => setViewMode('daily')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              viewMode === 'daily'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            Daily (Harian)
          </button>
          <button
            onClick={() => setViewMode('weekly')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              viewMode === 'weekly'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            Weekly (Mingguan)
          </button>
          <button
            onClick={() => setViewMode('monthly')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              viewMode === 'monthly'
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            Monthly (Bulanan)
          </button>
        </div>
      </div>

      {/* ─── Navigation Toolbar & Location Filter ─────────────────────── */}
      <div className="card p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-700 border border-gray-200"
            title="Sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <Button size="sm" variant="secondary" onClick={handleToday}>
            Hari Ini
          </Button>
          <button
            onClick={handleNext}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-700 border border-gray-200"
            title="Berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <h2 className="text-base sm:text-lg font-bold text-gray-900 capitalize ml-2">
            {getDateLabel()}
          </h2>
        </div>

        {/* Location Filter */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            className="input text-xs py-1.5 sm:w-48"
            value={selectedLocationId}
            onChange={e => setSelectedLocationId(e.target.value)}
          >
            <option value="">Semua Lokasi</option>
            {locations.map(l => (
              <option key={l.id} value={l.id.toString()}>{l.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── Calendar Views Body ──────────────────────────────────────── */}
      {isLoading ? (
        <div className="card py-16 flex justify-center">
          <PageLoader />
        </div>
      ) : (
        <>
          {viewMode === 'daily' && (
            <DailyView
              date={currentDate}
              bookings={rawBookings}
              onSelectBooking={setSelectedBooking}
            />
          )}

          {viewMode === 'weekly' && (
            <WeeklyView
              currentDate={currentDate}
              bookings={rawBookings}
              onSelectBooking={setSelectedBooking}
            />
          )}

          {viewMode === 'monthly' && (
            <MonthlyView
              currentDate={currentDate}
              bookings={rawBookings}
              onSelectBooking={setSelectedBooking}
            />
          )}
        </>
      )}

      {/* ─── Quick Booking Detail Modal ───────────────────────────────── */}
      <Modal
        open={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        title={`Detail Booking (${selectedBooking?.booking_number ?? ''})`}
        size="md"
      >
        {selectedBooking && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-gray-900">{selectedBooking.event_name}</h3>
                <p className="text-xs text-gray-500">{formatDate(selectedBooking.booking_date)}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <BookingStatusBadge status={selectedBooking.booking_status} />
                <PaymentStatusBadge status={selectedBooking.payment_status} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                <User className="h-4 w-4 text-brand-600 mt-0.5" />
                <div>
                  <p className="text-gray-400">Customer</p>
                  <p className="font-semibold text-gray-900">{selectedBooking.customer?.name}</p>
                  <p className="text-gray-500">{selectedBooking.customer?.phone || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                <Clock className="h-4 w-4 text-brand-600 mt-0.5" />
                <div>
                  <p className="text-gray-400">Waktu (Start - End)</p>
                  <p className="font-bold text-brand-700">
                    {formatTime(selectedBooking.start_time)} – {formatTime(selectedBooking.end_time)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                <MapPin className="h-4 w-4 text-brand-600 mt-0.5" />
                <div>
                  <p className="text-gray-400">Lokasi & Lapangan</p>
                  <p className="font-semibold text-gray-900">{selectedBooking.field?.name}</p>
                  <p className="text-gray-500">{selectedBooking.location?.name}</p>
                </div>
              </div>

              <div className="flex items-start gap-2 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                <PackageIcon className="h-4 w-4 text-brand-600 mt-0.5" />
                <div>
                  <p className="text-gray-400">Paket Layanan</p>
                  <p className="font-semibold text-gray-900">{selectedBooking.package?.name}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="secondary" onClick={() => setSelectedBooking(null)}>
                Tutup
              </Button>
              <Button
                onClick={() => {
                  const bId = selectedBooking.id
                  setSelectedBooking(null)
                  navigate(`/bookings/${bId}`)
                }}
              >
                <Eye className="h-4 w-4" /> Buka Detail Lengkap
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ─── 1. Daily View Component ──────────────────────────────────────────────────
function DailyView({
  date,
  bookings,
  onSelectBooking,
}: {
  date: Date
  bookings: Booking[]
  onSelectBooking: (b: Booking) => void
}) {
  const dayBookings = bookings.filter(b => isSameDay(new Date(b.booking_date), date))

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between border-b pb-3">
        <h3 className="font-bold text-gray-900 text-sm">
          Jadwal Harian ({dayBookings.length} event)
        </h3>
        <span className="text-xs text-gray-500">
          {format(date, 'EEEE, dd MMMM yyyy', { locale: localeID })}
        </span>
      </div>

      {dayBookings.length === 0 ? (
        <div className="py-16 text-center text-sm text-gray-400">
          Tidak ada jadwal booking untuk hari ini.
        </div>
      ) : (
        <div className="space-y-3">
          {dayBookings.map(b => (
            <div
              key={b.id}
              onClick={() => onSelectBooking(b)}
              className="p-4 rounded-xl border border-gray-200 bg-white hover:border-brand-300 hover:shadow-md transition-all cursor-pointer space-y-2"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 bg-brand-50 text-brand-700 font-mono font-bold text-xs rounded-lg border border-brand-100">
                    {formatTime(b.start_time)} – {formatTime(b.end_time)}
                  </span>
                  <h4 className="font-bold text-gray-900 text-base">{b.event_name}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <BookingStatusBadge status={b.booking_status} />
                  <PaymentStatusBadge status={b.payment_status} />
                </div>
              </div>

              {/* Required Details List */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-2 border-t border-gray-100 text-gray-600">
                <div className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-gray-400" />
                  <span>Customer: <strong className="text-gray-800">{b.customer?.name}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" />
                  <span>Lokasi: <strong className="text-gray-800">{b.location?.name}</strong> ({b.field?.name})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <PackageIcon className="h-3.5 w-3.5 text-gray-400" />
                  <span>Paket: <strong className="text-gray-800">{b.package?.name}</strong></span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── 2. Weekly View Component ─────────────────────────────────────────────────
function WeeklyView({
  currentDate,
  bookings,
  onSelectBooking,
}: {
  currentDate: Date
  bookings: Booking[]
  onSelectBooking: (b: Booking) => void
}) {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 })
  const weekEnd   = endOfWeek(currentDate, { weekStartsOn: 1 })
  const weekDays  = eachDayOfInterval({ start: weekStart, end: weekEnd })

  return (
    <div className="card p-0 overflow-hidden">
      {/* Responsive Weekly Grid Header */}
      <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-gray-200">
        {weekDays.map((day, idx) => {
          const dayBookings = bookings.filter(b => isSameDay(new Date(b.booking_date), day))
          const isCurrentToday = isToday(day)

          return (
            <div key={day.toISOString()} className="min-h-[220px] bg-white flex flex-col">
              {/* Day Header */}
              <div
                className={cn(
                  'p-2.5 text-center border-b border-gray-100 font-medium text-xs',
                  isCurrentToday ? 'bg-brand-50 font-bold text-brand-900' : 'bg-gray-50/70 text-gray-700'
                )}
              >
                <p className="text-[11px] text-gray-400 uppercase">{DAY_NAMES[idx]}</p>
                <p className={cn('text-sm font-bold mt-0.5', isCurrentToday && 'text-brand-600')}>
                  {format(day, 'dd MMM', { locale: localeID })}
                </p>
                {dayBookings.length > 0 && (
                  <span className="inline-block mt-1 text-[10px] bg-brand-100 text-brand-700 px-1.5 py-0.2 rounded font-semibold">
                    {dayBookings.length} booking
                  </span>
                )}
              </div>

              {/* Day Events List */}
              <div className="p-2 space-y-2 flex-1 overflow-y-auto max-h-[400px]">
                {dayBookings.length === 0 ? (
                  <p className="text-[11px] text-gray-300 text-center py-4">—</p>
                ) : (
                  dayBookings.map(b => (
                    <div
                      key={b.id}
                      onClick={() => onSelectBooking(b)}
                      className="p-2 rounded-lg border border-gray-200 bg-white hover:border-brand-300 hover:shadow-sm transition-all cursor-pointer space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold text-brand-700">
                          {formatTime(b.start_time)} – {formatTime(b.end_time)}
                        </span>
                        <BookingStatusBadge status={b.booking_status} />
                      </div>

                      <p className="font-bold text-gray-900 truncate" title={b.event_name}>{b.event_name}</p>
                      <p className="text-[11px] text-gray-600 truncate">👤 {b.customer?.name}</p>
                      <p className="text-[10px] text-gray-400 truncate">📍 {b.location?.name} ({b.field?.name})</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── 3. Monthly View Component ────────────────────────────────────────────────
function MonthlyView({
  currentDate,
  bookings,
  onSelectBooking,
}: {
  currentDate: Date
  bookings: Booking[]
  onSelectBooking: (b: Booking) => void
}) {
  const monthStart = startOfMonth(currentDate)
  const monthEnd   = endOfMonth(currentDate)
  const calStart   = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd     = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const days       = eachDayOfInterval({ start: calStart, end: calEnd })

  return (
    <div className="card p-4 space-y-3">
      {/* Day Headers */}
      <div className="grid grid-cols-7 gap-px">
        {DAY_NAMES.map(d => (
          <div key={d} className="text-center text-xs font-bold text-gray-500 py-1.5 uppercase tracking-wider">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-px bg-gray-200 border border-gray-200 rounded-xl overflow-hidden">
        {days.map(day => {
          const dayBookings    = bookings.filter(b => isSameDay(new Date(b.booking_date), day))
          const isCurrentMonth = isSameMonth(day, currentDate)
          const isCurrentToday = isToday(day)

          return (
            <div
              key={day.toISOString()}
              className={cn(
                'bg-white min-h-[95px] sm:min-h-[110px] p-1.5 flex flex-col justify-between transition-colors',
                !isCurrentMonth && 'bg-gray-50/60 opacity-50',
                isCurrentToday && 'bg-blue-50/60 ring-1 ring-inset ring-brand-300'
              )}
            >
              {/* Date Number Badge */}
              <div className="flex items-center justify-between mb-1">
                <span
                  className={cn(
                    'text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full',
                    isCurrentToday
                      ? 'bg-brand-600 text-white shadow-sm'
                      : isCurrentMonth
                      ? 'text-gray-800'
                      : 'text-gray-400'
                  )}
                >
                  {format(day, 'd')}
                </span>
                {dayBookings.length > 0 && (
                  <span className="text-[10px] font-bold text-brand-700 bg-brand-50 px-1.5 py-0.2 rounded">
                    {dayBookings.length} event
                  </span>
                )}
              </div>

              {/* Bookings Stack */}
              <div className="space-y-1 flex-1 overflow-hidden">
                {dayBookings.slice(0, 2).map(b => (
                  <div
                    key={b.id}
                    onClick={() => onSelectBooking(b)}
                    className="p-1 rounded bg-brand-50 hover:bg-brand-100 text-brand-900 border border-brand-100 cursor-pointer text-[10px] transition-colors truncate space-y-0.5"
                    title={`${formatTime(b.start_time)}-${formatTime(b.end_time)} | ${b.event_name} | Customer: ${b.customer?.name} | ${b.location?.name} (${b.field?.name})`}
                  >
                    <div className="font-bold truncate flex items-center justify-between gap-1">
                      <span className="truncate">{b.event_name}</span>
                      <span className="font-mono text-[9px] text-brand-700 flex-shrink-0">
                        {formatTime(b.start_time)}
                      </span>
                    </div>
                    <div className="text-[9px] text-gray-500 truncate">
                      {b.customer?.name} · {b.field?.name}
                    </div>
                  </div>
                ))}
                {dayBookings.length > 2 && (
                  <div className="text-[10px] font-semibold text-brand-600 text-center pt-0.5">
                    +{dayBookings.length - 2} event lainnya
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
