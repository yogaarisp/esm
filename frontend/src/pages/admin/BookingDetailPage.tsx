import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  MapPin,
  Package as PackageIcon,
  User,
  CheckCircle2,
  XCircle,
  Pencil,
  CreditCard,
  Video,
  AlertTriangle
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { BookingStatusBadge, PaymentStatusBadge } from '@/components/ui/Badge'
import { LoadingSpinner } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { formatDate, formatTime, formatCurrency } from '@/lib/utils'
import type { Booking, Location, Field, ServicePackage, BookingStatus } from '@/types'
import toast from 'react-hot-toast'

export function BookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [editModalOpen, setEditModalOpen] = useState(false)

  // Fetch Booking Detail
  const { data: booking, isLoading, error, refetch } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => api.get<{ success: boolean; data: Booking }>(`/bookings/${id}`).then(r => r.data.data),
    enabled: !!id,
  })

  // Status Change Mutation
  const updateStatusMutation = useMutation({
    mutationFn: (newStatus: string) => api.put(`/bookings/${id}`, { booking_status: newStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', id] })
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      toast.success('Status booking berhasil diperbarui.')
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal mengubah status.'),
  })

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (error || !booking) {
    return <ErrorState message="Booking tidak ditemukan atau gagal dimuat." onRetry={refetch} />
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/bookings')}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold font-mono text-gray-900">{booking.booking_number}</h1>
              <BookingStatusBadge status={booking.booking_status} />
              <PaymentStatusBadge status={booking.payment_status} />
            </div>
            <p className="text-sm text-gray-500 mt-1">{booking.event_name}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditModalOpen(true)}>
            <Pencil className="h-4 w-4" /> Edit Booking
          </Button>

          {booking.booking_status === 'menunggu_konfirmasi' && (
            <Button
              variant="primary"
              size="sm"
              loading={updateStatusMutation.isPending}
              onClick={() => updateStatusMutation.mutate('dikonfirmasi')}
            >
              <CheckCircle2 className="h-4 w-4" /> Konfirmasi Booking
            </Button>
          )}

          {booking.booking_status !== 'dibatalkan' && booking.booking_status !== 'selesai' && (
            <Button
              variant="danger"
              size="sm"
              loading={updateStatusMutation.isPending}
              onClick={() => {
                if (confirm('Apakah Anda yakin ingin membatalkan booking ini?')) {
                  updateStatusMutation.mutate('dibatalkan')
                }
              }}
            >
              <XCircle className="h-4 w-4" /> Batalkan
            </Button>
          )}
        </div>
      </div>

      {/* Grid Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Customer & Event Info */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 text-brand-600 font-semibold border-b pb-2 text-sm">
            <User className="h-4 w-4" /> Customer & Event
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-gray-400">Nama Customer</p>
              <p className="font-semibold text-gray-900">{booking.customer?.name}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Kode / Telepon</p>
              <p className="text-gray-700">{booking.customer?.customer_code} • {booking.customer?.phone || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Nama Event</p>
              <p className="text-gray-900 font-medium">{booking.event_name}</p>
            </div>
            {booking.notes && (
              <div>
                <p className="text-xs text-gray-400">Catatan</p>
                <p className="text-xs text-gray-600 bg-gray-50 p-2 rounded border">{booking.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Schedule & Location Info */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 text-brand-600 font-semibold border-b pb-2 text-sm">
            <MapPin className="h-4 w-4" /> Jadwal & Lokasi
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-gray-400">Tanggal Booking</p>
              <p className="font-semibold text-gray-900">{formatDate(booking.booking_date)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Waktu WAP</p>
              <p className="text-brand-700 font-medium">
                {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Lokasi & Lapangan</p>
              <p className="text-gray-900 font-medium">{booking.field?.name}</p>
              <p className="text-xs text-gray-500">{booking.location?.name}</p>
            </div>
          </div>
        </div>

        {/* Package & Pricing Info */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 text-brand-600 font-semibold border-b pb-2 text-sm">
            <PackageIcon className="h-4 w-4" /> Paket & Pembayaran
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-gray-400">Paket Layanan</p>
              <p className="font-semibold text-gray-900">{booking.package?.name}</p>
              <p className="text-xs text-gray-500">{booking.package?.service_type}</p>
            </div>
            <div className="pt-2 border-t space-y-1">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Subtotal:</span>
                <span>{formatCurrency(booking.subtotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Diskon:</span>
                <span className="text-red-500">- {formatCurrency(booking.discount)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-gray-900 pt-1 border-t">
                <span>Total:</span>
                <span className="text-brand-600">{formatCurrency(booking.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Invoice & Tracking Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card space-y-3">
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center gap-2 text-brand-600 font-semibold text-sm">
              <CreditCard className="h-4 w-4" /> Status Tagihan (Invoice)
            </div>
            {booking.invoice && (
              <Button size="sm" variant="outline" onClick={() => navigate(`/invoices`)}>
                Lihat Tagihan
              </Button>
            )}
          </div>
          {booking.invoice ? (
            <div className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">No. Invoice:</span>
                <span className="font-mono font-medium">{booking.invoice.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Terbayar:</span>
                <span className="font-medium text-green-600">{formatCurrency(booking.invoice.paid_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Sisa Tagihan:</span>
                <span className="font-medium text-red-600">{formatCurrency(booking.invoice.remaining_amount)}</span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-500 py-2">Invoice akan diterbitkan otomatis saat booking dikonfirmasi.</p>
          )}
        </div>

        <div className="card space-y-3">
          <div className="flex items-center justify-between border-b pb-2">
            <div className="flex items-center gap-2 text-brand-600 font-semibold text-sm">
              <Video className="h-4 w-4" /> Tracking & Hasil Video
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate(`/projects`)}>
              Kelola Proyek
            </Button>
          </div>
          <p className="text-xs text-gray-500 py-2">
            Status pengerjaan video & tautan hasil dapat dikelola pada menu **Project Tracking**.
          </p>
        </div>
      </div>

      {/* Edit Booking Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={`Edit Booking (${booking.booking_number})`}
        size="lg"
      >
        <EditBookingForm
          booking={booking}
          onSuccess={() => {
            setEditModalOpen(false)
            refetch()
          }}
        />
      </Modal>
    </div>
  )
}

// ─── Edit Form Component ───────────────────────────────────────────────────
function EditBookingForm({ booking, onSuccess }: { booking: Booking; onSuccess: () => void }) {
  const queryClient = useQueryClient()

  const [eventName, setEventName]       = useState(booking.event_name)
  const [locationId, setLocationId]     = useState(booking.location_id.toString())
  const [fieldId, setFieldId]           = useState(booking.field_id.toString())
  const [bookingDate, setBookingDate]   = useState(
    typeof booking.booking_date === 'string'
      ? booking.booking_date.split('T')[0]
      : new Date(booking.booking_date).toISOString().split('T')[0]
  )
  const [startTime, setStartTime]       = useState(booking.start_time.substring(0, 5))
  const [endTime, setEndTime]           = useState(booking.end_time.substring(0, 5))
  const [packageId, setPackageId]       = useState(booking.package_id.toString())
  const [subtotal, setSubtotal]         = useState(Number(booking.subtotal))
  const [discount, setDiscount]         = useState(Number(booking.discount))
  const [notes, setNotes]               = useState(booking.notes ?? '')
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>(booking.booking_status)

  const [conflictData, setConflictData] = useState<any>(null)

  const { data: locationsData } = useQuery({
    queryKey: ['locations-list'],
    queryFn: () => api.get('/locations', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })
  const { data: fieldsData } = useQuery({
    queryKey: ['fields-list', locationId],
    queryFn: () => api.get('/fields', { params: { location_id: locationId, per_page: 100 } }).then(r => r.data.data.data ?? []),
    enabled: !!locationId,
  })
  const { data: packagesData } = useQuery({
    queryKey: ['packages-list'],
    queryFn: () => api.get('/packages', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })

  const locations: Location[]       = locationsData ?? []
  const fields: Field[]             = fieldsData ?? []
  const packages: ServicePackage[]  = packagesData ?? []

  // Conflict check for edit
  useEffect(() => {
    if (fieldId && bookingDate && startTime && endTime && startTime < endTime) {
      api.get('/bookings/check-conflict', {
        params: {
          field_id: fieldId,
          booking_date: bookingDate,
          start_time: startTime,
          end_time: endTime,
          exclude_booking_id: booking.id,
        }
      }).then(r => setConflictData(r.data.data)).catch(() => setConflictData(null))
    }
  }, [fieldId, bookingDate, startTime, endTime, booking.id])

  const editMutation = useMutation({
    mutationFn: (payload: any) => api.put(`/bookings/${booking.id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking', booking.id.toString()] })
      queryClient.invalidateQueries({ queryKey: ['bookings'] })
      toast.success('Booking berhasil diperbarui!')
      onSuccess()
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal memperbarui booking.'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (conflictData?.has_conflict) {
      return toast.error('Jadwal bentrok dengan booking lain.')
    }
    editMutation.mutate({
      event_name: eventName,
      location_id: Number(locationId),
      field_id: Number(fieldId),
      package_id: Number(packageId),
      booking_date: bookingDate,
      start_time: startTime,
      end_time: endTime,
      subtotal,
      discount,
      notes,
      booking_status: bookingStatus,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input label="Nama Event" required value={eventName} onChange={e => setEventName(e.target.value)} />

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Lokasi"
          value={locationId}
          onChange={e => { setLocationId(e.target.value); setFieldId('') }}
          options={locations.map(l => ({ value: l.id.toString(), label: l.name }))}
        />
        <Select
          label="Lapangan"
          value={fieldId}
          onChange={e => setFieldId(e.target.value)}
          options={fields.map(f => ({ value: f.id.toString(), label: f.name }))}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Input label="Tanggal" type="date" value={bookingDate} onChange={e => setBookingDate(e.target.value)} />
        <Input label="Jam Mulai" type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
        <Input label="Jam Selesai" type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
      </div>

      {conflictData?.has_conflict && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4 text-red-600" />
          <span>Jadwal bentrok dengan booking lain pada slot ini!</span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Select
          label="Paket"
          value={packageId}
          onChange={e => setPackageId(e.target.value)}
          options={packages.map(p => ({ value: p.id.toString(), label: p.name }))}
        />
        <Input label="Subtotal" type="number" value={subtotal} onChange={e => setSubtotal(Number(e.target.value))} />
        <Input label="Diskon" type="number" value={discount} onChange={e => setDiscount(Number(e.target.value))} />
      </div>

      <Select
        label="Status Booking"
        value={bookingStatus}
        onChange={e => setBookingStatus(e.target.value as BookingStatus)}
        options={[
          { value: 'draft', label: 'Draft' },
          { value: 'menunggu_konfirmasi', label: 'Menunggu Konfirmasi' },
          { value: 'dikonfirmasi', label: 'Dikonfirmasi' },
          { value: 'berlangsung', label: 'Berlangsung' },
          { value: 'selesai', label: 'Selesai' },
          { value: 'dibatalkan', label: 'Dibatalkan' },
        ]}
      />

      <Textarea label="Catatan" rows={2} value={notes} onChange={e => setNotes(e.target.value)} />

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onSuccess}>Batal</Button>
        <Button type="submit" disabled={conflictData?.has_conflict} loading={editMutation.isPending}>
          Simpan Perubahan
        </Button>
      </div>
    </form>
  )
}
