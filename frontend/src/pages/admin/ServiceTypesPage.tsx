import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Layers, GripVertical } from 'lucide-react'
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
import type { ServiceType } from '@/types'
import toast from 'react-hot-toast'

// ─── Form Schema ──────────────────────────────────────────────────────────────
const schema = z.object({
  name:        z.string().min(1, 'Nama wajib diisi').max(100),
  description: z.string().optional(),
  status:      z.enum(['active', 'inactive']),
  sort_order:  z.coerce.number().min(0),
})
type FormData = z.infer<typeof schema>

// ─── Form Component ───────────────────────────────────────────────────────────
function ServiceTypeForm({
  serviceType,
  onSuccess,
}: {
  serviceType?: ServiceType | null
  onSuccess: () => void
}) {
  const isEdit = !!serviceType

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: serviceType
      ? {
          name:        serviceType.name,
          description: serviceType.description ?? '',
          status:      serviceType.status,
          sort_order:  serviceType.sort_order,
        }
      : { status: 'active' as const, sort_order: 0 },
  })

  const onSubmit = async (data: FormData) => {
    try {
      if (isEdit) {
        await api.put(`/service-types/${serviceType!.id}`, data)
        toast.success('Jenis layanan berhasil diperbarui.')
      } else {
        await api.post('/service-types', data)
        toast.success('Jenis layanan berhasil ditambahkan.')
      }
      onSuccess()
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Terjadi kesalahan.'
      toast.error(msg)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Input
        label="Nama Jenis Layanan"
        required
        placeholder="Contoh: Drone Videography"
        error={errors.name?.message}
        {...register('name')}
      />
      <Textarea
        label="Deskripsi (Opsional)"
        rows={2}
        placeholder="Deskripsi singkat tentang jenis layanan ini..."
        error={errors.description?.message}
        {...register('description')}
      />
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Status"
          options={[
            { value: 'active',   label: 'Aktif' },
            { value: 'inactive', label: 'Nonaktif' },
          ]}
          error={errors.status?.message}
          {...register('status')}
        />
        <Input
          label="Urutan Tampilan"
          type="number"
          min={0}
          hint="Angka kecil tampil lebih awal"
          error={errors.sort_order?.message}
          {...register('sort_order')}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onSuccess}>Batal</Button>
        <Button type="submit" loading={isSubmitting}>
          {isEdit ? 'Simpan Perubahan' : 'Tambah Jenis Layanan'}
        </Button>
      </div>
    </form>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function ServiceTypesPage() {
  const queryClient = useQueryClient()
  const [modal, setModal] = useState<{ open: boolean; item?: ServiceType | null }>({ open: false })

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['service-types'],
    queryFn: () => api.get('/service-types?per_page=50').then(r => r.data.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/service-types/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-types'] })
      queryClient.invalidateQueries({ queryKey: ['service-types-active'] })
      toast.success('Jenis layanan berhasil dihapus.')
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menghapus.')
    },
  })

  const serviceTypes: ServiceType[] = data?.data ?? []

  const handleDelete = (item: ServiceType) => {
    if (confirm(`Hapus jenis layanan "${item.name}"?\n\nJika masih digunakan oleh paket aktif, penghapusan akan ditolak.`)) {
      deleteMutation.mutate(item.id)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Jenis Layanan</h1>
          <p className="text-sm text-gray-500 mt-1">
            Kelola kategori jenis layanan yang tersedia untuk paket
          </p>
        </div>
        <Button onClick={() => setModal({ open: true })}>
          <Plus className="h-4 w-4" /> Tambah Jenis Layanan
        </Button>
      </div>

      {/* Info banner */}
      <div className="card mb-4 bg-blue-50 border-blue-100 p-4 flex items-start gap-3">
        <Layers className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold text-blue-800">Tentang Jenis Layanan</p>
          <p className="text-blue-600 mt-0.5">
            Jenis layanan digunakan sebagai kategori saat membuat paket layanan.
            Jenis yang sudah digunakan oleh paket aktif tidak dapat dihapus.
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : serviceTypes.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="Belum ada jenis layanan"
            description="Tambahkan jenis layanan untuk digunakan pada paket"
            action={{ label: '+ Tambah Jenis Layanan', onClick: () => setModal({ open: true }) }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th w-8"></th>
                  <th className="th">Nama Jenis Layanan</th>
                  <th className="th">Deskripsi</th>
                  <th className="th">Urutan</th>
                  <th className="th">Status</th>
                  <th className="th">Digunakan Paket</th>
                  <th className="th text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {serviceTypes.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="td">
                      <GripVertical className="h-4 w-4 text-gray-300" />
                    </td>
                    <td className="td">
                      <p className="font-semibold text-gray-900">{item.name}</p>
                    </td>
                    <td className="td text-gray-500 text-sm max-w-xs">
                      {item.description
                        ? <span className="line-clamp-1">{item.description}</span>
                        : <span className="text-gray-300 italic">—</span>
                      }
                    </td>
                    <td className="td text-center text-gray-500 font-mono text-sm">
                      {item.sort_order}
                    </td>
                    <td className="td">
                      <Badge variant={item.status === 'active' ? 'green' : 'gray'} dot>
                        {item.status === 'active' ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </td>
                    <td className="td">
                      <PackageCount serviceTypeName={item.name} />
                    </td>
                    <td className="td">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setModal({ open: true, item })}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Hapus"
                          disabled={deleteMutation.isPending}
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
        )}
      </div>

      {/* Modal */}
      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false })}
        title={modal.item ? 'Edit Jenis Layanan' : 'Tambah Jenis Layanan'}
        size="md"
      >
        <ServiceTypeForm
          serviceType={modal.item}
          onSuccess={() => {
            setModal({ open: false })
            queryClient.invalidateQueries({ queryKey: ['service-types'] })
            queryClient.invalidateQueries({ queryKey: ['service-types-active'] })
          }}
        />
      </Modal>
    </div>
  )
}

// ─── Sub-component: tampilkan jumlah paket yang pakai service type ini ────────
function PackageCount({ serviceTypeName }: { serviceTypeName: string }) {
  const { data } = useQuery({
    queryKey: ['packages-by-type', serviceTypeName],
    queryFn: () =>
      api.get('/packages', { params: { service_type: serviceTypeName, per_page: 1 } })
        .then(r => r.data.data.total ?? 0),
    staleTime: 60_000,
  })

  if (data === undefined) return <span className="text-gray-300 text-xs">—</span>
  if (data === 0) return <span className="text-gray-400 text-xs">Belum dipakai</span>

  return (
    <Badge variant="blue">{data} paket</Badge>
  )
}
