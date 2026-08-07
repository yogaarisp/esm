import { useState, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Clock,
  MapPin,
  Package as PackageIcon,
  User,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { formatCurrency } from '@/lib/utils'
import type { Customer, Location, Field, ServicePackage } from '@/types'
import toast from 'react-hot-toast'

interface ConflictResult {
  has_conflict: boolean
  conflicting_bookings: Array<{
    id: number
    booking_number: string
    event_name: string
    booking_date: string
    start_time: string
    end_time: string
    customer: string
  }>
}

export function CreateBookingPage() {
  const navigate = useNavigate()

  // Form State
  const [customerId, setCustomerId] = useState<string>('')
  const [eventName, setEventName] = useState<string>('')
  const [locationId, setLocationId] = useState<string>('')
  const [fieldId, setFieldId] = useState<string>('')
  const [bookingDate, setBookingDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [startTime, setStartTime] = useState<string>('10:00')
  const [endTime, setEndTime] = useState<string>('12:00')
  const [packageId, setPackageId] = useState<string>('')
  const [subtotal, setSubtotal] = useState<number>(0)
  const [discount, setDiscount] = useState<number>(0)
  const [notes, setNotes] = useState<string>('')

  // Conflict State
  const [conflictData, setConflictData] = useState<ConflictResult | null>(null)
  const [isCheckingConflict, setIsCheckingConflict] = useState<boolean>(false)

  // 1. Fetch Customers
  const { data: customersData } = useQuery({
    queryKey: ['customers-list'],
    queryFn: () => api.get('/customers', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })

  // 2. Fetch Locations
  const { data: locationsData } = useQuery({
    queryKey: ['locations-list'],
    queryFn: () => api.get('/locations', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })

  // 3. Fetch Fields when locationId changes
  const { data: fieldsData } = useQuery({
    queryKey: ['fields-list', locationId],
    queryFn: () => api.get('/fields', { params: { location_id: locationId, per_page: 100 } }).then(r => r.data.data.data ?? []),
    enabled: !!locationId,
  })

  // 4. Fetch Service Packages
  const { data: packagesData } = useQuery({
    queryKey: ['packages-list'],
    queryFn: () => api.get('/packages', { params: { per_page: 100 } }).then(r => r.data.data.data ?? []),
  })

  const customers: Customer[] = customersData ?? []
  const locations: Location[] = locationsData ?? []
  const fields: Field[]       = fieldsData ?? []
  const packages: ServicePackage[] = packagesData ?? []

  // Auto set subtotal when package is selected
  useEffect(() => {
    if (packageId) {
      const selectedPkg = packages.find(p => p.id.toString() === packageId)
      if (selectedPkg) {
        setSubtotal(Number(selectedPkg.price))
      }
    }
  }, [packageId, packages])

  // Check schedule conflict in realtime
  useEffect(() => {
    if (fieldId && bookingDate && startTime && endTime && startTime < endTime) {
      setIsCheckingConflict(true)
      const timer = setTimeout(() => {
        api.get('/bookings/check-conflict', {
          params: {
            field_id: fieldId,
            booking_date: bookingDate,
            start_time: startTime,
            end_time: endTime,
          }
        })
        .then(r => {
          setConflictData(r.data.data)
        })
        .catch(() => {
          setConflictData(null)
        })
        .finally(() => {
          setIsCheckingConflict(false)
        })
      }, 300)
      return () => clearTimeout(timer)
    } else {
      setConflictData(null)
    }
  }, [fieldId, bookingDate, startTime, endTime])

  const total = Math.max(0, subtotal - discount)

  // Submit Mutation
  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post('/bookings', payload),
    onSuccess: (res) => {
      toast.success('Booking berhasil dibuat!')
      navigate(`/bookings/${res.data.data.id}`)
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Gagal membuat booking.'
      toast.error(msg)
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!customerId) return toast.error('Silakan pilih customer.')
    if (!eventName.trim()) return toast.error('Silakan isi nama event.')
    if (!locationId) return toast.error('Silakan pilih lokasi.')
    if (!fieldId) return toast.error('Silakan pilih lapangan.')
    if (!bookingDate) return toast.error('Silakan pilih tanggal booking.')
    if (!startTime || !endTime) return toast.error('Silakan isi jam mulai dan selesai.')
    if (startTime >= endTime) return toast.error('Jam selesai harus setelah jam mulai.')
    if (!packageId) return toast.error('Silakan pilih paket layanan.')
    if (conflictData?.has_conflict) {
      return toast.error('Jadwal bentrok dengan booking yang sudah ada! Silakan ubah jam atau lapangan.')
    }

    createMutation.mutate({
      customer_id: Number(customerId),
      location_id: Number(locationId),
      field_id: Number(fieldId),
      package_id: Number(packageId),
      event_name: eventName,
      booking_date: bookingDate,
      start_time: startTime,
      end_time: endTime,
      subtotal: subtotal,
      discount: discount,
      notes: notes,
      booking_status: 'menunggu_konfirmasi',
    })
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => navigate('/bookings')}>
          <ArrowLeft className="h-4 w-4" /> Kembali
        </Button>
        <div>
          <h1 className="page-title">Buat Booking Baru</h1>
          <p className="text-sm text-gray-500">Lengkapi formulir di bawah ini untuk membuat reservasi baru</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Customer & Event */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 text-brand-600 font-semibold border-b pb-3">
            <User className="h-5 w-5" />
            <span>1. Data Customer & Event</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Pilih Customer"
              required
              value={customerId}
              onChange={e => setCustomerId(e.target.value)}
              options={customers.map(c => ({
                value: c.id.toString(),
                label: `${c.name} (${c.customer_code}) ${c.phone ? `- ${c.phone}` : ''}`,
              }))}
              placeholder="-- Pilih Customer --"
            />

            <Input
              label="Nama Event / Kegiatan"
              required
              placeholder="Contoh: Sparring Futsal FC vs United"
              value={eventName}
              onChange={e => setEventName(e.target.value)}
            />
          </div>
        </div>

        {/* Step 2: Location & Schedule */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 text-brand-600 font-semibold border-b pb-3">
            <MapPin className="h-5 w-5" />
            <span>2. Lokasi, Lapangan & Jadwal Waktu</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Lokasi"
              required
              value={locationId}
              onChange={e => {
                setLocationId(e.target.value)
                setFieldId('')
              }}
              options={locations.map(l => ({
                value: l.id.toString(),
                label: l.name,
              }))}
              placeholder="-- Pilih Lokasi --"
            />

            <Select
              label="Lapangan"
              required
              disabled={!locationId}
              value={fieldId}
              onChange={e => setFieldId(e.target.value)}
              options={fields.map(f => ({
                value: f.id.toString(),
                label: f.name,
              }))}
              placeholder={locationId ? '-- Pilih Lapangan --' : 'Pilih Lokasi terlebih dahulu'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <Input
              label="Tanggal Booking"
              type="date"
              required
              value={bookingDate}
              onChange={e => setBookingDate(e.target.value)}
            />
            <Input
              label="Jam Mulai"
              type="time"
              required
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
            />
            <Input
              label="Jam Selesai"
              type="time"
              required
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
            />
          </div>

          {/* Real-time Conflict Warning Banner */}
          {fieldId && startTime && endTime && (
            <div className="pt-2">
              {isCheckingConflict ? (
                <div className="text-xs text-gray-500 flex items-center gap-2">
                  <Clock className="h-4 w-4 animate-spin text-brand-600" /> Checking ketersediaan jadwal...
                </div>
              ) : conflictData?.has_conflict ? (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <span>JADWAL BENTROK! (Schedule Conflict)</span>
                  </div>
                  <p className="text-xs text-red-600">
                    Waktu {startTime} - {endTime} pada tanggal ini sudah terisi oleh booking lain:
                  </p>
                  <ul className="list-disc list-inside text-xs text-red-700 space-y-1">
                    {conflictData.conflicting_bookings.map(b => (
                      <li key={b.id}>
                        <span className="font-semibold">{b.booking_number}</span> ({b.event_name}) oleh{' '}
                        <span className="font-medium">{b.customer}</span> ({b.start_time} - {b.end_time})
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2 text-green-700 text-xs font-medium">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span>Jadwal tersedia! Tidak ada bentrok slot pada waktu yang dipilih.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 3: Service Package & Pricing */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 text-brand-600 font-semibold border-b pb-3">
            <PackageIcon className="h-5 w-5" />
            <span>3. Paket Layanan & Perhitungan Harga</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label="Pilih Paket Layanan"
              required
              value={packageId}
              onChange={e => setPackageId(e.target.value)}
              options={packages.map(p => ({
                value: p.id.toString(),
                label: `${p.name} - ${p.service_type} (${formatCurrency(p.price)})`,
              }))}
              placeholder="-- Pilih Paket --"
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Subtotal (Rp)"
                type="number"
                required
                value={subtotal}
                onChange={e => setSubtotal(Number(e.target.value))}
              />
              <Input
                label="Diskon (Rp)"
                type="number"
                value={discount}
                onChange={e => setDiscount(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Pricing Summary Card */}
          <div className="bg-gray-50 p-4 rounded-xl border space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Harga Paket Subtotal:</span>
              <span className="font-semibold text-gray-900">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-600">
              <span>Potongan / Diskon:</span>
              <span className="font-semibold text-red-600">- {formatCurrency(discount)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between text-base font-bold text-gray-900">
              <span>Total Akhir (Net):</span>
              <span className="text-brand-600 text-lg">{formatCurrency(total)}</span>
            </div>
          </div>

          <Textarea
            label="Catatan Tambahan (Opsional)"
            rows={2}
            placeholder="Catatan khusus dari pelanggan atau instruksi lapangan..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
          />
        </div>

        {/* Submit Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => navigate('/bookings')}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={conflictData?.has_conflict || createMutation.isPending}
            loading={createMutation.isPending}
          >
            Buat & Simpan Booking
          </Button>
        </div>
      </form>
    </div>
  )
}
