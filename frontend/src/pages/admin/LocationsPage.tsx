import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, MapPin, Pencil, ChevronRight, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import type { Location, Field } from '@/types'
import toast from 'react-hot-toast'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// ─── Location Form ─────────────────────────────────────────────────────────
const locationSchema = z.object({
  name:        z.string().min(1, 'Nama wajib diisi'),
  address:     z.string().optional(),
  description: z.string().optional(),
  status:      z.enum(['active', 'inactive']),
})
type LocationFormData = z.infer<typeof locationSchema>

function LocationForm({ location, onSuccess }: { location?: Location | null; onSuccess: () => void }) {
  const isEdit = !!location
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LocationFormData>({
    resolver: zodResolver(locationSchema),
    defaultValues: location
      ? { name: location.name, address: location.address ?? '', description: location.description ?? '', status: location.status }
      : { status: 'active' as const },
  })

  const onSubmit = async (data: LocationFormData) => {
    try {
      if (isEdit) {
        await api.put(`/locations/${location!.id}`, data)
        toast.success('Lokasi berhasil diperbarui.')
      } else {
        await api.post('/locations', data)
        toast.success('Lokasi berhasil ditambahkan.')
      }
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input label="Nama Lokasi" required error={errors.name?.message} {...register('name')} />
      <Textarea label="Alamat" error={errors.address?.message} {...register('address')} />
      <Textarea label="Deskripsi" rows={2} error={errors.description?.message} {...register('description')} />
      <Select label="Status" options={[{ value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]} {...register('status')} />
      <div className="flex justify-end pt-2">
        <Button type="submit" loading={isSubmitting}>{isEdit ? 'Simpan' : 'Tambah Lokasi'}</Button>
      </div>
    </form>
  )
}

// ─── Field Form ─────────────────────────────────────────────────────────────
const fieldSchema = z.object({
  name:        z.string().min(1, 'Nama wajib diisi'),
  description: z.string().optional(),
  status:      z.enum(['active', 'inactive']),
})
type FieldFormData = z.infer<typeof fieldSchema>

function FieldForm({ locationId, field, onSuccess }: { locationId: number; field?: Field | null; onSuccess: () => void }) {
  const isEdit = !!field
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FieldFormData>({
    resolver: zodResolver(fieldSchema),
    defaultValues: field
      ? { name: field.name, description: field.description ?? '', status: field.status }
      : { status: 'active' as const },
  })

  const onSubmit = async (data: FieldFormData) => {
    try {
      if (isEdit) {
        await api.put(`/fields/${field!.id}`, { ...data, location_id: locationId })
        toast.success('Lapangan berhasil diperbarui.')
      } else {
        await api.post('/fields', { ...data, location_id: locationId })
        toast.success('Lapangan berhasil ditambahkan.')
      }
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input label="Nama Lapangan" required error={errors.name?.message} {...register('name')} />
      <Textarea label="Deskripsi" rows={2} error={errors.description?.message} {...register('description')} />
      <Select label="Status" options={[{ value: 'active', label: 'Aktif' }, { value: 'inactive', label: 'Nonaktif' }]} {...register('status')} />
      <div className="flex justify-end pt-2">
        <Button type="submit" loading={isSubmitting}>{isEdit ? 'Simpan' : 'Tambah Lapangan'}</Button>
      </div>
    </form>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export function LocationsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [locationModal, setLocationModal] = useState<{ open: boolean; location?: Location | null }>({ open: false })
  const [fieldModal, setFieldModal] = useState<{ open: boolean; locationId?: number; field?: Field | null }>({ open: false })
  const [expandedLocation, setExpandedLocation] = useState<number | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['locations', search],
    queryFn: () => api.get('/locations', { params: { search, per_page: 50, status: '' } }).then(r => r.data.data),
  })

  const deleteLocation = useMutation({
    mutationFn: (id: number) => api.delete(`/locations/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['locations'] }); toast.success('Lokasi dihapus.') },
    onError: () => toast.error('Gagal menghapus lokasi.'),
  })

  const deleteField = useMutation({
    mutationFn: (id: number) => api.delete(`/fields/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['locations'] }); toast.success('Lapangan dihapus.') },
    onError: () => toast.error('Gagal menghapus lapangan.'),
  })

  const locations: Location[] = data?.data ?? []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lokasi & Lapangan</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola lokasi dan lapangan untuk booking</p>
        </div>
        <Button onClick={() => setLocationModal({ open: true })}>
          <Plus className="h-4 w-4" /> Tambah Lokasi
        </Button>
      </div>

      {/* Search */}
      <div className="card mb-4">
        <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput) }} className="flex gap-3">
          <input className="input flex-1" placeholder="Cari nama lokasi..." value={searchInput} onChange={e => setSearchInput(e.target.value)} />
          <Button type="submit" variant="secondary"><Search className="h-4 w-4" /> Cari</Button>
        </form>
      </div>

      {/* Locations list */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="table-container"><TableSkeleton rows={5} cols={3} /></div>
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : locations.length === 0 ? (
          <div className="table-container">
            <EmptyState icon={MapPin} title="Belum ada lokasi"
              action={{ label: '+ Tambah Lokasi', onClick: () => setLocationModal({ open: true }) }} />
          </div>
        ) : locations.map(loc => (
          <div key={loc.id} className="table-container">
            {/* Location header */}
            <div className="flex items-center justify-between px-5 py-4 cursor-pointer hover:bg-gray-50"
              onClick={() => setExpandedLocation(expandedLocation === loc.id ? null : loc.id)}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-brand-50 rounded-lg flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-brand-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{loc.name}</p>
                  <p className="text-xs text-gray-500">{loc.address || '—'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={loc.status === 'active' ? 'green' : 'gray'}>
                  {loc.status === 'active' ? 'Aktif' : 'Nonaktif'}
                </Badge>
                <span className="text-xs text-gray-400">
                  {(loc.active_fields?.length ?? loc.fields?.length ?? 0)} lapangan
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={e => { e.stopPropagation(); setLocationModal({ open: true, location: loc }) }}
                    className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={e => { e.stopPropagation(); if (confirm(`Hapus lokasi ${loc.name}?`)) deleteLocation.mutate(loc.id) }}
                    className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <ChevronRight className={`h-4 w-4 text-gray-400 transition-transform ${expandedLocation === loc.id ? 'rotate-90' : ''}`} />
                </div>
              </div>
            </div>

            {/* Fields list */}
            {expandedLocation === loc.id && (
              <div className="border-t border-gray-100 bg-gray-50/50">
                <div className="px-5 py-3 flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-600">Lapangan</p>
                  <Button size="sm" variant="secondary" onClick={() => setFieldModal({ open: true, locationId: loc.id })}>
                    <Plus className="h-3 w-3" /> Tambah Lapangan
                  </Button>
                </div>
                {(loc.fields?.length ?? 0) === 0 && (loc.active_fields?.length ?? 0) === 0 ? (
                  <p className="px-5 pb-4 text-sm text-gray-400">Belum ada lapangan.</p>
                ) : (
                  <div className="px-5 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(loc.fields ?? loc.active_fields ?? []).map((field) => (
                      <div key={field.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-100">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{field.name}</p>
                          <Badge variant={field.status === 'active' ? 'green' : 'gray'} className="mt-0.5">
                            {field.status === 'active' ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => setFieldModal({ open: true, locationId: loc.id, field })}
                            className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => { if (confirm(`Hapus lapangan ${field.name}?`)) deleteField.mutate(field.id) }}
                            className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Location Modal */}
      <Modal open={locationModal.open} onClose={() => setLocationModal({ open: false })}
        title={locationModal.location ? 'Edit Lokasi' : 'Tambah Lokasi'} size="md">
        <LocationForm location={locationModal.location} onSuccess={() => {
          setLocationModal({ open: false })
          queryClient.invalidateQueries({ queryKey: ['locations'] })
        }} />
      </Modal>

      {/* Field Modal */}
      <Modal open={fieldModal.open} onClose={() => setFieldModal({ open: false })}
        title={fieldModal.field ? 'Edit Lapangan' : 'Tambah Lapangan'} size="sm">
        {fieldModal.locationId && (
          <FieldForm locationId={fieldModal.locationId} field={fieldModal.field} onSuccess={() => {
            setFieldModal({ open: false })
            queryClient.invalidateQueries({ queryKey: ['locations'] })
          }} />
        )}
      </Modal>
    </div>
  )
}
