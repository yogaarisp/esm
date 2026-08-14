import { CheckCircle2, Circle, Clock4, ChevronRight } from 'lucide-react'
import { cn, formatDateTime } from '@/lib/utils'
import type { TimelineItem, TrackingStatus } from '@/types'

interface VerticalTimelineProps {
  timeline: TimelineItem[]
  readOnly?: boolean
  canUpdate?: boolean
  onUpdateStatus?: (status: TrackingStatus) => void
}

export function VerticalTimeline({
  timeline,
  readOnly = false,
  canUpdate = false,
  onUpdateStatus,
}: VerticalTimelineProps) {
  if (!timeline || timeline.length === 0) {
    return (
      <p className="text-sm text-gray-400 text-center py-6">
        Belum ada tracking timeline tersedia.
      </p>
    )
  }

  return (
    <div className="space-y-0">
      {timeline.map((item, idx) => {
        const isLast = idx === timeline.length - 1

        return (
          <div key={item.status} className="flex gap-4">
            {/* Icon + connector */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center border-2 z-10 transition-all',
                  item.state === 'completed'
                    ? 'bg-green-500 border-green-500 text-white'
                    : item.state === 'active'
                    ? 'bg-brand-600 border-brand-600 text-white ring-4 ring-brand-100'
                    : 'bg-white border-gray-200 text-gray-300'
                )}
              >
                {item.state === 'completed' ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : item.state === 'active' ? (
                  <Clock4 className="h-5 w-5 animate-pulse" />
                ) : (
                  <Circle className="h-5 w-5" />
                )}
              </div>
              {!isLast && (
                <div
                  className={cn(
                    'w-0.5 flex-1 mt-1 mb-1 min-h-[28px] transition-colors',
                    item.state === 'completed' ? 'bg-green-300' : 'bg-gray-200'
                  )}
                />
              )}
            </div>

            {/* Content */}
            <div className={cn('pb-6 min-w-0 flex-1', isLast && 'pb-0')}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className={cn(
                      'text-sm font-semibold leading-tight',
                      item.state === 'completed'
                        ? 'text-green-700'
                        : item.state === 'active'
                        ? 'text-brand-700'
                        : 'text-gray-400'
                    )}
                  >
                    {item.title}
                  </p>

                  {item.tracked_at && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      {formatDateTime(item.tracked_at)}
                    </p>
                  )}

                  {item.created_by && (
                    <p className="text-xs text-gray-400">oleh {item.created_by}</p>
                  )}

                  {item.notes && (
                    <p className="text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-lg px-3 py-1.5 mt-1.5 whitespace-pre-line">
                      {item.notes}
                    </p>
                  )}

                  {item.state === 'active' && !item.tracked_at && (
                    <span className="inline-block text-xs text-brand-600 font-medium bg-brand-50 px-2 py-0.5 rounded mt-1">
                      Sedang berlangsung…
                    </span>
                  )}

                  {item.state === 'pending' && (
                    <span className="inline-block text-xs text-gray-400 italic mt-0.5">
                      Menunggu…
                    </span>
                  )}
                </div>

                {/* Update button for admin */}
                {canUpdate && !readOnly && item.state !== 'completed' && onUpdateStatus && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(item.status as TrackingStatus)}
                    className={cn(
                      'flex-shrink-0 flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors',
                      item.state === 'active'
                        ? 'text-brand-700 border-brand-200 bg-brand-50 hover:bg-brand-100'
                        : 'text-gray-500 border-gray-200 bg-gray-50 hover:bg-gray-100'
                    )}
                  >
                    Update <ChevronRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
