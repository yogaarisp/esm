import { useQuery } from '@tanstack/react-query'
import { Film, ExternalLink, HardDrive, Globe, Clock, CheckCircle2 } from 'lucide-react'
import { api } from '@/lib/api'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { TableSkeleton } from '@/components/ui/LoadingState'
import { formatDate, formatDateTime } from '@/lib/utils'
import type { VideoResult } from '@/types'
import { VIDEO_PLATFORM_LABELS } from '@/types'

function PlatformIcon({ platform }: { platform: string }) {
  if (platform === 'youtube')      return <Film className="h-4 w-4 text-red-500" />
  if (platform === 'google_drive') return <HardDrive className="h-4 w-4 text-blue-500" />
  return <Globe className="h-4 w-4 text-gray-400" />
}

export function CustomerResultsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['customer-results'],
    queryFn: () => api.get('/customer/results').then(r => r.data.data),
  })

  const results: VideoResult[] = data?.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Hasil Video & Media</h1>
        <p className="text-xs text-gray-500 mt-1">Daftar video event Anda yang siap ditonton atau diunduh.</p>
      </div>

      {isLoading ? (
        <div className="card"><TableSkeleton rows={4} cols={3} /></div>
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : results.length === 0 ? (
        <div className="card py-12">
          <EmptyState
            icon={Film}
            title="Belum ada hasil video"
            description="Hasil video akan secara otomatis tampil di sini setelah proses editing selesai."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map(r => (
            <div key={r.id} className="card p-5 space-y-3 flex flex-col justify-between hover:shadow-card-hover transition-all border border-gray-100">
              <div className="space-y-3">
                {/* Thumbnail Optional Preview */}
                {r.thumbnail_url ? (
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-gray-100 border">
                    <img src={r.thumbnail_url} alt={r.title} className="w-full h-full object-cover" />
                  </div>
                ) : null}

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0 border border-emerald-100">
                      <PlatformIcon platform={r.platform} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-900 text-base truncate">{r.title}</h3>
                      <p className="text-xs text-brand-700 font-medium">{(r.booking as any)?.event_name}</p>
                    </div>
                  </div>
                </div>

                {r.description && (
                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{r.description}</p>
                )}
              </div>

              <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[11px] text-gray-400 flex-wrap">
                  <Badge variant="blue">{VIDEO_PLATFORM_LABELS[r.platform] || r.platform}</Badge>
                  {r.delivered_at && (
                    <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Tersedia: {formatDate(r.delivered_at)}
                    </span>
                  )}
                </div>

                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 text-white font-semibold text-xs rounded-xl hover:bg-emerald-700 transition-colors shadow-sm"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Buka Video / Download
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
