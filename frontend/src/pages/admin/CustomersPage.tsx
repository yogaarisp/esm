import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, UserCircle, Pencil, Eye, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Pagination } from '@/components/ui/Pagination'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { CustomerForm } from '@/components/forms/CustomerForm'
import type { Customer } from '@/types'
import toast from 'react-hot-toast'

export function CustomersPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['customers', page, search],
    queryFn: () =>
      api.get('/customers', { params: { page, search, per_page: 15 } }).then((r) => r.data.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/customers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      toast.success('Customer berhasil dihapus.')
    },
    onError: () => toast.error('Gagal menghapus customer.'),
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearch(searchInput)
    setPage(1)
  }

  const handleOpenCreate = () => {
    setEditCustomer(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (customer: Customer) => {
    setEditCustomer(customer)
    setModalOpen(true)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola data pelanggan</p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          Tambah Customer
        </Button>
      </div>

      {/* Search */}
      <div className="card mb-4">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1">
            <input
              className="input"
              placeholder="Cari nama, email, atau kode customer..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary">
            <Search className="h-4 w-4" />
            Cari
          </Button>
          {search && (
            <Button
              variant="ghost"
              type="button"
              onClick={() => { setSearch(''); setSearchInput(''); setPage(1) }}
            >
              Reset
            </Button>
          )}
        </form>
      </div>

      {/* Table */}
      <div className="table-container">
        {isLoading ? (
          <TableSkeleton rows={10} cols={5} />
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : data?.data?.length === 0 ? (
          <EmptyState
            icon={UserCircle}
            title="Belum ada customer"
            description="Tambahkan customer pertama Anda"
            action={{ label: '+ Tambah Customer', onClick: handleOpenCreate }}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Kode</th>
                    <th className="th">Nama</th>
                    <th className="th">Email</th>
                    <th className="th">Telepon</th>
                    <th className="th">Status</th>
                    <th className="th text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((c: Customer) => (
                    <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                      <td className="td font-mono text-xs text-gray-500">{c.customer_code}</td>
                      <td className="td font-medium text-gray-900">{c.name}</td>
                      <td className="td text-gray-500">{c.email || '-'}</td>
                      <td className="td text-gray-500">{c.phone || '-'}</td>
                      <td className="td">
                        <Badge variant={c.status === 'active' ? 'green' : 'gray'}>
                          {c.status === 'active' ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="td">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => navigate(`/customers/${c.id}`)}
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                            title="Lihat detail"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(c)}
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Hapus customer ${c.name}?`))
                                deleteMutation.mutate(c.id)
                            }}
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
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
            <Pagination
              currentPage={data.current_page}
              lastPage={data.last_page}
              total={data.total}
              from={data.from}
              to={data.to}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Create / Edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editCustomer ? 'Edit Customer' : 'Tambah Customer'}
        size="md"
      >
        <CustomerForm
          customer={editCustomer}
          onSuccess={() => {
            setModalOpen(false)
            queryClient.invalidateQueries({ queryKey: ['customers'] })
          }}
        />
      </Modal>
    </div>
  )
}
