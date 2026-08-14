import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Package, Pencil, Trash2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { Pagination } from '@/components/ui/Pagination'
import { formatCurrency } from '@/lib/utils'
import type { ServicePackage, ServiceType } from '@/types'
import toast from 'react-hot-toast'

// ─── Form Schema ──────────────────────────────────────────────────────────────
const schema = z.object({
  name:         z.string().min(1, 'Nama wajib diisi'),
  service_type: z.string().min(1, 'Jenis layanan wajib dipilih'),
  description:  z.string().optional(),
  duration:     z.coerce.number().positive('Durasi harus lebih dari 0').optional().or(z.literal('')),
  price:        z.coerce.number().min(0, 'Harga tidak boleh negatif'),
  status:       z.enum(['active', 'inactive']),
})
type FormData = z.infer<typeof schema>

// ─── PackageForm ──────────────────────────────────────────────────────────────
function PackageForm({ pkg, onSuccess }: { pkg?: ServicePackage | null; onSuccess: () => void }) {
  const isEdit = !!pkg

  // Load jenis layanan dari API (bukan hardcoded)
  const { data: serviceTypesData } = useQuery({
    queryKey: ['service-types-active'],
    queryFn: () => api.get('/service-types/active').then(r => r.data.data as ServiceType[]),
    staleTime: 60_000,
  })

  const serviceTypeOptions = (serviceTypesData ?? []).map(st => ({
    value: st.name,
    label: st.name,
  }))

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: pkg
      ? {
          name:         pkg.name,
          service_type: pkg.service_type,
          description:  pkg.description ?? '',
          duration:     pkg.duration ?? '',
          price:        Number(pkg.price),
          status:       pkg.status,
        }
      : { status: 'active' as const, price: 0 },
  })

  const onSubmit = async (data: FormData) => {
    const payload = { ...data, duration: data.duration || null }
    try {
      if (isEdit) {
        await api.put(`/packages/${pkg!.id}`, payload)
        toast.success('Paket berhasil diperbarui.')
      } else {
        await api.post('/packages', payload)
        toast.success('Paket berhasil ditambahkan.')
      }
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Terjadi kesalahan.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Nama Paket"
        required
        error={errors.name?.message}
        {...register('name')}
      />
      <Select
        label="Jenis Layanan"
        required
        options={serviceTypeOptions}
        placeholder={serviceTypeOptions.length === 0 ? 'Memuat jenis layanan...' : 'Pilih jenis layanan...'}
        error={errors.service_type?.message}
        {...register('service_type')}
      />
      <Textarea
        label="Deskripsi"
        rows={2}
        error={errors.description?.message}
        {...register('description')}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Durasi (menit)"
          type="number"
          placeholder="120"
          error={errors.duration?.message}
          {...register('duration')}
        />
        <Input
          label="Harga (Rp)"
          type="number"
          required
          error={errors.price?.message}
          {...register('price')}
        />
      </div>
      <Select
        label="Status"
        options={[
          { value: 'active',   label: 'Aktif' },
          { value: 'inactive', label: 'Nonaktif' },
        ]}
        {...register('status')}
      />
      <div className="flex justify-end pt-2">
        <Button type="submit" loading={isSubmitting}>
          {isEdit ? 'Simpan Perubahan' : 'Tambah Paket'}
        </Button>
      </div>
    </form>
  )
}

// ─── PackagesPage ─────────────────────────────────────────────────────────────
export function PackagesPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [modal, setModal] = useState<{ open: boolean; pkg?: ServicePackage | null }>({ open: false })

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['packages', page, search],
    queryFn: () => api.get('/packages', { params: { page, search, per_page: 15 } }).then(r => r.data.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/packages/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packages'] })
      toast.success('Paket berhasil dihapus.')
    },
    onError: () => toast.error('Gagal menghapus paket.'),
  })

  const packages: ServicePackage[] = data?.data ?? []

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Paket Layanan</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola paket video dan streaming</p>
        </div>
        <Button onClick={() => setModal({ open: true })}>
          <Plus className="h-4 w-4" /> Tambah Paket
        </Button>
      </div>

      {/* Search */}
      <div className="card mb-4">
        <form
          onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1) }}
          className="flex gap-3"
        >
          <input
            className="input flex-1"
            placeholder="Cari nama paket..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            <Search className="h-4 w-4" /> Cari
          </Button>
        </form>
      </div>

      {/* Table */}
      <div className="table-container">
        {isLoading ? (
          <TableSkeleton rows={8} cols={5} />
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : packages.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Belum ada paket"
            action={{ label: '+ Tambah Paket', onClick: () => setModal({ open: true }) }}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Nama</th>
                    <th className="th">Jenis Layanan</th>
                    <th className="th">Durasi</th>
                    <th className="th">Harga</th>
                    <th className="th">Status</th>
                    <th className="th text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {packages.map(pkg => (
                    <tr key={pkg.id} className="hover:bg-gray-50 transition-colors">
                      <td className="td">
                        <p className="font-medium text-gray-900">{pkg.name}</p>
                        {pkg.description && (
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{pkg.description}</p>
                        )}
                      </td>
                      <td className="td">
                        <Badge variant="blue">{pkg.service_type}</Badge>
                      </td>
                      <td className="td text-gray-500">
                        {pkg.duration ? `${pkg.duration} menit` : '—'}
                      </td>
                      <td className="td font-medium text-gray-900">
                        {formatCurrency(pkg.price)}
                      </td>
                      <td className="td">
                        <Badge variant={pkg.status === 'active' ? 'green' : 'gray'}>
                          {pkg.status === 'active' ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="td">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setModal({ open: true, pkg })}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Hapus paket "${pkg.name}"?`)) {
                                deleteMutation.mutate(pkg.id)
                              }
                            }}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                            title="Hapus"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && (
              <Pagination
                currentPage={data.current_page}
                lastPage={data.last_page}
                total={data.total}
                from={data.from}
                to={data.to}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </div>

      {/* Modal */}
      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false })}
        title={modal.pkg ? 'Edit Paket' : 'Tambah Paket'}
        size="md"
      >
        <PackageForm
          pkg={modal.pkg}
          onSuccess={() => {
            setModal({ open: false })
            queryClient.invalidateQueries({ queryKey: ['packages'] })
          }}
        />
      </Modal>
    </div>
  )
}
