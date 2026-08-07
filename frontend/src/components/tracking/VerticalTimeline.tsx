import {
  CalendarCheck,
  Camera,
  Film,
  Sliders,
  FileSearch,
  CloudUpload,
  CheckCheck,
  Clock,
  User,
  MessageSquare,
  Sparkles,
  ChevronRight,
  Plus
} from 'lucide-react'
import { formatDate } from '@/lib/utils'
import type { TimelineItem, TrackingStatus } from '@/types'
import { Button } from '@/components/ui/Button'

// ─── Status Config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<
  TrackingStatus,
  {
    label: string
    description: string
    icon: React.ElementType
    color: string
    badgeBg: string
  }
> = {
  booking_dikonfirmasi: {
    label: 'Booking Dikonfirmasi',
    description: 'Jadwal & rincian pesanan telah diverifikasi oleh tim Enway Sport.',
    icon: CalendarCheck,
    color: 'text-blue-600',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  shooting_berlangsung: {
    label: 'Shooting Berlangsung',
    description: 'Tim videografer sedang bertugas meliput event di lapangan.',
    icon: Camera,
    color: 'text-amber-600',
    badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  shooting_selesai: {
    label: 'Shooting Selesai',
    description: 'Pengambilan gambar selesai, mentahan video siap diproses.',
    icon: Film,
    color: 'text-indigo-600',
    badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  proses_editing: {
    label: 'Proses Editing',
    description: 'Editor sedang melakukan cut, color grading, dan pengolahan video.',
    icon: Sliders,
    color: 'text-purple-600',
    badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  review_internal: {
    label: 'Review Internal',
    description: 'Video sedang ditinjau ulang untuk memastikan kualitas terbaik.',
    icon: FileSearch,
    color: 'text-cyan-600',
    badgeBg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  upload_hasil: {
    label: 'Upload Hasil Video',
    description: 'Video final sedang diunggah ke cloud (Google Drive / YouTube).',
    icon: CloudUpload,
    color: 'text-orange-600',
    badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  selesai: {
    label: 'Selesai / Terkirim',
    description: 'Seluruh proses selesai dan hasil video siap diakses customer.',
    icon: CheckCheck,
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
}

interface VerticalTimelineProps {
  timeline: TimelineItem[]
  canUpdate?: boolean
  onUpdateStatus?: (status: TrackingStatus) => void
  readOnly?: boolean
}

export function VerticalTimeline({
  timeline,
  canUpdate = false,
  onUpdateStatus,
}: VerticalTimelineProps) {
  // Calculate completion percentage
  const completedCount = timeline.filter(t => t.state === 'completed' || t.state === 'active').length
  const totalCount     = timeline.length
  const progressPct    = Math.round((completedCount / totalCount) * 100)

  const activeIndex = timeline.findIndex(t => t.state === 'active')
  const currentStep = activeIndex >= 0 ? timeline[activeIndex] : timeline[timeline.length - 1]

  return (
    <div className="space-y-6">
      {/* ─── Header Progress Banner ──────────────────────────────────── */}
      <div className="bg-gradient-to-r from-brand-900 via-brand-800 to-brand-950 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden">
        {/* Subtle background glow effect */}
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-brand-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-brand-300 text-xs font-semibold uppercase tracking-wider mb-1">
              <Sparkles className="h-4 w-4 text-amber-400" /> Progres Proyek
            </div>
            <h3 className="text-xl font-bold">
              {currentStep ? STATUS_CONFIG[currentStep.status]?.label : 'Tracking Status'}
            </h3>
            <p className="text-xs text-brand-200 mt-1 max-w-md">
              {currentStep ? STATUS_CONFIG[currentStep.status]?.description : ''}
            </p>
          </div>

          <div className="sm:text-right bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15 min-w-[160px]">
            <p className="text-xs text-brand-200">Tahap Pengerjaan</p>
            <p className="text-2xl font-extrabold text-white">
              {completedCount} <span className="text-sm font-normal text-brand-300">/ {totalCount}</span>
            </p>
            <p className="text-xs text-amber-300 font-semibold mt-0.5">{progressPct}% Selesai</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 relative z-10">
          <div className="h-2 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-700 shadow-sm"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* ─── Timeline List ───────────────────────────────────────────── */}
      <div className="relative pl-3 sm:pl-6 py-2">
        {/* Continuous Vertical Line */}
        <div className="absolute left-[27px] sm:left-[39px] top-6 bottom-6 w-0.5 bg-gray-200" />

        <div className="space-y-6">
          {timeline.map((item, index) => {
            const config   = STATUS_CONFIG[item.status] || {
              label: item.title,
              description: '',
              icon: Clock,
              color: 'text-gray-500',
              badgeBg: 'bg-gray-100 text-gray-700 border-gray-200',
            }
            const Icon     = config.icon
            const isCompleted = item.state === 'completed'
            const isActive    = item.state === 'active'
            const isPending   = item.state === 'pending'

            return (
              <div key={item.status} className="relative flex items-start gap-4 sm:gap-6 group">

                {/* ── Node Circle Indicator ── */}
                <div
                  className={`relative z-10 flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full transition-all duration-300 flex-shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200 ring-4 ring-emerald-50'
                      : isActive
                      ? 'bg-brand-600 text-white shadow-lg shadow-brand-200 ring-4 ring-brand-100 animate-pulse'
                      : 'bg-gray-100 text-gray-400 border-2 border-gray-300'
                  }`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>

                {/* ── Card Content ── */}
                <div
                  className={`flex-1 rounded-2xl p-4 sm:p-5 border transition-all duration-300 ${
                    isActive
                      ? 'bg-white border-brand-300 shadow-md ring-1 ring-brand-200'
                      : isCompleted
                      ? 'bg-white border-gray-200 shadow-sm hover:border-emerald-200'
                      : 'bg-gray-50/70 border-gray-100 opacity-60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4
                        className={`font-bold text-base ${
                          isActive
                            ? 'text-brand-900'
                            : isCompleted
                            ? 'text-gray-900'
                            : 'text-gray-500'
                        }`}
                      >
                        {config.label}
                      </h4>

                      {/* Status Badges */}
                      {isActive && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-700 animate-pulse">
                          ● Sedang Berlangsung
                        </span>
                      )}
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          ✓ Selesai
                        </span>
                      )}
                    </div>

                    {/* Admin Action Button for Pending Steps */}
                    {canUpdate && isPending && onUpdateStatus && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="text-xs self-start sm:self-auto"
                        onClick={() => onUpdateStatus(item.status)}
                      >
                        <Plus className="h-3.5 w-3.5" /> Tandai Status Ini
                      </Button>
                    )}
                  </div>

                  <p className="text-xs text-gray-500 mt-1">{config.description}</p>

                  {/* ── Metadata details (Timestamp, Admin, Notes) ── */}
                  {(item.tracked_at || item.created_by || item.notes) && (
                    <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {/* Timestamp */}
                      {item.tracked_at && (
                        <div className="flex items-center gap-1.5 text-gray-600 font-medium">
                          <Clock className="h-3.5 w-3.5 text-brand-500 flex-shrink-0" />
                          <span>
                            {formatDate(item.tracked_at)}
                            <span className="text-gray-400 ml-1">
                              ({new Date(item.tracked_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })})
                            </span>
                          </span>
                        </div>
                      )}

                      {/* Admin who updated */}
                      {item.created_by && (
                        <div className="flex items-center gap-1.5 text-gray-600">
                          <User className="h-3.5 w-3.5 text-brand-500 flex-shrink-0" />
                          <span>
                            Oleh: <strong className="text-gray-800">{item.created_by}</strong>
                          </span>
                        </div>
                      )}

                      {/* Notes / Catatan */}
                      {item.notes && (
                        <div className="sm:col-span-2 flex items-start gap-1.5 bg-amber-50/80 border border-amber-100 text-amber-900 rounded-lg p-2.5 mt-1">
                          <MessageSquare className="h-3.5 w-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                          <div className="text-xs leading-relaxed">
                            <span className="font-semibold text-amber-800">Catatan: </span>
                            {item.notes}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
