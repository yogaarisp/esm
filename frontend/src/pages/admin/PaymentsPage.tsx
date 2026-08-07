import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CreditCard } from 'lucide-react'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { Pagination } from '@/components/ui/Pagination'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { Payment } from '@/types'
import { PAYMENT_METHOD_LABELS } from '@/types'

export function PaymentsPage() {
  const [page, setPage] = useState(1)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo]     = useState('')
  const [method, setMethod]     = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['payments', page, dateFrom, dateTo, method],
    queryFn: () =>
      api.get('/payments', {
        params: {
          page,
          per_page: 20,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          payment_method: method || undefined,
        },
      }).then(r => r.data.data),
  })

  const payments: Payment[] = data?.data ?? []

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Riwayat Pembayaran</h1>
      </div>

      <div className="card mb-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div className="form-group">
            <label className="label">Dari</label>
            <input type="date" className="input" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} />
          </div>
          <div className="form-group">
            <label className="label">Sampai</label>
            <input type="date" className="input" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} />
          </div>
          <div className="form-group">
            <label className="label">Metode</label>
            <select className="input" value={method} onChange={e => { setMethod(e.target.value); setPage(1) }}>
              <option value="">Semua</option>
              <option value="cash">Cash</option>
              <option value="transfer">Transfer</option>
              <option value="e_wallet">E-Wallet</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
          <Button variant="ghost" onClick={() => { setDateFrom(''); setDateTo(''); setMethod('') }}>Reset</Button>
        </div>
      </div>

      <div className="table-container">
        {isLoading ? <TableSkeleton rows={10} cols={5} />
          : error ? <ErrorState onRetry={refetch} />
          : payments.length === 0 ? (
            <EmptyState icon={CreditCard} title="Belum ada pembayaran" />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">Tanggal</th>
                      <th className="th">Invoice</th>
                      <th className="th">Customer</th>
                      <th className="th">Metode</th>
                      <th className="th">Referensi</th>
                      <th className="th text-right">Jumlah</th>
                      <th className="th">Dicatat oleh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map(p => (
                      <tr key={p.id} className="hover:bg-gray-50">
                        <td className="td">{formatDate(p.payment_date)}</td>
                        <td className="td font-mono text-xs">{(p.invoice as any)?.invoice_number ?? '—'}</td>
                        <td className="td">{(p.invoice as any)?.customer?.name ?? '—'}</td>
                        <td className="td">
                          <Badge variant="blue">{PAYMENT_METHOD_LABELS[p.payment_method]}</Badge>
                        </td>
                        <td className="td text-gray-500 text-xs">{p.reference_number || '—'}</td>
                        <td className="td text-right font-semibold text-green-700">{formatCurrency(p.amount)}</td>
                        <td className="td text-gray-500 text-xs">{(p as any).recorded_by_user?.name ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data && <Pagination currentPage={data.current_page} lastPage={data.last_page} total={data.total} from={data.from} to={data.to} onPageChange={setPage} />}
            </>
          )
        }
      </div>
    </div>
  )
}
