import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { Pagination } from '@/components/ui/Pagination'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { Invoice } from '@/types'

const STATUS_VARIANT = { belum_bayar: 'red', dp: 'yellow', lunas: 'green' } as const
const STATUS_LABEL   = { belum_bayar: 'Belum Bayar', dp: 'DP', lunas: 'Lunas' }

export function CustomerInvoicesPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['customer-invoices', page],
    queryFn: () => api.get('/customer/invoices', { params: { page, per_page: 10 } }).then(r => r.data.data),
  })

  const invoices: Invoice[] = data?.data ?? []

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-6">Invoice Saya</h1>

      {isLoading ? (
        <div className="card"><TableSkeleton rows={5} cols={4} /></div>
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : invoices.length === 0 ? (
        <div className="card">
          <EmptyState icon={FileText} title="Belum ada invoice" />
        </div>
      ) : (
        <div className="space-y-3">
          {invoices.map(inv => (
            <div key={inv.id} className="card cursor-pointer hover:shadow-card-hover p-4"
              onClick={() => navigate(`/customer/invoices/${inv.id}`)}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900 font-mono text-sm">{inv.invoice_number}</p>
                  <p className="text-sm text-gray-500 mt-0.5">{(inv as any).booking?.event_name}</p>
                  <p className="text-xs text-gray-400">{formatDate(inv.invoice_date)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{formatCurrency(inv.total)}</p>
                  <p className="text-xs text-green-600 mt-0.5">Terbayar: {formatCurrency(inv.paid_amount)}</p>
                  <Badge variant={STATUS_VARIANT[inv.status]} className="mt-1">
                    {STATUS_LABEL[inv.status]}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
          {data && <Pagination currentPage={data.current_page} lastPage={data.last_page} onPageChange={setPage} />}
        </div>
      )}
    </div>
  )
}
