import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { FileText, Search } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { Pagination } from '@/components/ui/Pagination'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { Invoice } from '@/types'

const PAYMENT_VARIANT = { belum_bayar: 'red', dp: 'yellow', lunas: 'green' } as const
const PAYMENT_LABEL   = { belum_bayar: 'Belum Bayar', dp: 'DP', lunas: 'Lunas' }

export function InvoicesPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['invoices', page, search, statusFilter],
    queryFn: () =>
      api.get('/invoices', { params: { page, search, status: statusFilter || undefined, per_page: 15 } }).then(r => r.data.data),
  })

  const invoices: Invoice[] = data?.data ?? []

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Invoice</h1>
      </div>

      <div className="card mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <form className="flex gap-2 flex-1" onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1) }}>
            <input className="input flex-1" placeholder="Cari nomor invoice atau customer..." value={searchInput} onChange={e => setSearchInput(e.target.value)} />
            <Button type="submit" variant="secondary"><Search className="h-4 w-4" /></Button>
          </form>
          <select className="input sm:w-48" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">Semua Status</option>
            <option value="belum_bayar">Belum Bayar</option>
            <option value="dp">DP</option>
            <option value="lunas">Lunas</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        {isLoading ? (
          <TableSkeleton rows={10} cols={6} />
        ) : error ? (
          <ErrorState onRetry={refetch} />
        ) : invoices.length === 0 ? (
          <EmptyState icon={FileText} title="Belum ada invoice" description="Invoice dibuat otomatis saat booking dikonfirmasi" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">No. Invoice</th>
                    <th className="th">Customer</th>
                    <th className="th">Tanggal</th>
                    <th className="th">Total</th>
                    <th className="th">Terbayar</th>
                    <th className="th">Sisa</th>
                    <th className="th">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/invoices/${inv.id}`)}>
                      <td className="td font-mono text-xs text-gray-500">{inv.invoice_number}</td>
                      <td className="td font-medium text-gray-900">{inv.customer?.name}</td>
                      <td className="td">{formatDate(inv.invoice_date)}</td>
                      <td className="td font-medium">{formatCurrency(inv.total)}</td>
                      <td className="td text-green-600">{formatCurrency(inv.paid_amount)}</td>
                      <td className="td text-red-600">{formatCurrency(inv.remaining_amount)}</td>
                      <td className="td">
                        <Badge variant={PAYMENT_VARIANT[inv.status]}>
                          {PAYMENT_LABEL[inv.status]}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && <Pagination currentPage={data.current_page} lastPage={data.last_page} total={data.total} from={data.from} to={data.to} onPageChange={setPage} />}
          </>
        )}
      </div>
    </div>
  )
}
