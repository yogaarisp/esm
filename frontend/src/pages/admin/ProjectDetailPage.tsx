import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Activity,
  Plus,
  Calendar,
  MapPin,
  User,
  Video,
  ExternalLink,
  CheckCircle2,
  Copy,
  Trash2,
  Pencil,
  HardDrive,
  Film,
  Globe,
  Clock,
} from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { BookingStatusBadge, PaymentStatusBadge, Badge } from '@/components/ui/Badge'
import { LoadingSpinner } from '@/components/ui/LoadingState'
import { ErrorState } from '@/components/ui/ErrorState'
import { VerticalTimeline } from '@/components/tracking/VerticalTimeline'
import { formatDate, formatTime, formatDateTime } from '@/lib/utils'
import type { Booking, TimelineItem, TrackingStatus, VideoResult } from '@/types'
import { VIDEO_PLATFORM_LABELS } from '@/types'
import toast from 'react-hot-toast'

const TRACKING_STATUS_OPTIONS = [
  { value: 'booking_dikonfirmasi', label: '1. Booking Dikonfirmasi' },
  { value: 'shooting_berlangsung', label: '2. Shooting Berlangsung' },
  { value: 'shooting_selesai',     label: '3. Shooting Selesai' },
  { value: 'proses_editing',       label: '4. Proses Editing' },
  { value: 'review_internal',      label: '5. Review Internal' },
  { value: 'upload_hasil',         label: '6. Upload Hasil Video' },
  { value: 'selesai',              label: '7. Selesai / Terkirim' },
]

const STATUS_TITLES: Record<string, string> = {
  booking_dikonfirmasi: 'Booking Dikonfirmasi',
  shooting_berlangsung: 'Shooting Berlangsung',
  shooting_selesai:     'Shooting Selesai',
  proses_editing:       'Proses Editing',
  review_internal:      'Review Internal',
  upload_hasil:         'Upload Hasil Video',
  selesai:              'Selesai / Terkirim',
}

const PLATFORM_OPTIONS = [
  { value: 'google_drive', label: 'Google Drive' },
  { value: 'youtube',      label: 'YouTube' },
  { value: 'other',        label: 'Lainnya' },
]

const VIDEO_STATUS_OPTIONS = [
  { value: 'draft',     label: 'Draft (Internal)' },
  { value: 'ready',     label: 'Ready (Siap Dilihat Customer)' },
  { value: 'delivered', label: 'Delivered (Sudah Dikirikan)' },
]

function PlatformIcon({ platform }: { platform: string }) {
  if (platform === 'youtube')      return <Film className="h-4 w-4 text-red-500" />
  if (platform === 'google_drive') return <HardDrive className="h-4 w-4 text-blue-500" />
  return <Globe className="h-4 w-4 text-gray-400" />
}

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [selectedStatus, setSelectedStatus] = useState<TrackingStatus>('shooting_berlangsung')

  const [videoModalOpen, setVideoModalOpen] = useState(false)
  const [editingVideo, setEditingVideo]     = useState<VideoResult | null>(null)

  // Fetch Booking detail
  const { data: booking, isLoading: isBookingLoading, error: bookingError } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => api.get<{ success: boolean; data: Booking }>(`/bookings/${id}`).then(r => r.data.data),
    enabled: !!id,
  })

  // Fetch Tracking Timeline
  const {
    data: trackingData,
    isLoading: isTrackingLoading,
    error: trackingError,
    refetch: refetchTracking,
  } = useQuery({
    queryKey: ['project-tracking', id],
    queryFn: () => api.get(`/projects/${id}/tracking`).then(r => r.data.data),
    enabled: !!id,
  })

  // Fetch Video Results
  const {
    data: videoResultsData,
    refetch: refetchVideos,
  } = useQuery({
    queryKey: ['video-results', id],
    queryFn: () => api.get(`/projects/${id}/results`).then(r => r.data.data),
    enabled: !!id,
  })

  const videoResults: VideoResult[] = videoResultsData ?? []

  // Delete Video Mutation
  const deleteVideoMutation = useMutation({
    mutationFn: (videoId: number) => api.delete(`/projects/${id}/results/${videoId}`),
    onSuccess: () => {
      toast.success('Hasil video berhasil dihapus.')
      refetchVideos()
      queryClient.invalidateQueries({ queryKey: ['booking', id] })
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menghapus video.'),
  })

  // Copy Message Handler
  const handleCopyMessage = async () => {
    try {
      const res = await api.get(`/projects/${id}/copy-message`)
      const msg = res.data?.data?.message
      if (msg) {
        await navigator.clipboard.writeText(msg)
        toast.success('Pesan customer berhasil disalin ke clipboard! 📋')
      }
    } catch {
      toast.error('Gagal membuat pesan customer.')
    }
  }

  const handleOpenAddModal = (status?: TrackingStatus) => {
    if (status) setSelectedStatus(status)
    setAddModalOpen(true)
  }

  if (isBookingLoading || isTrackingLoading) {
    return (
      <div className="py-20 flex justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (bookingError || trackingError || !booking) {
    return <ErrorState message="Project tracking tidak ditemukan." onRetry={refetchTracking} />
  }

  const timeline: TimelineItem[] = trackingData?.timeline ?? []

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold font-mono text-gray-900">
                {booking.booking_number}
              </h1>
              <BookingStatusBadge status={booking.booking_status} />
              <PaymentStatusBadge status={booking.payment_status} />
            </div>
            <p className="text-sm text-gray-600 font-medium mt-0.5">{booking.event_name}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopyMessage}>
            <Copy className="h-4 w-4" /> Copy Customer Message
          </Button>
          <Button onClick={() => handleOpenAddModal()}>
            <Plus className="h-4 w-4" /> Update Progress
          </Button>
        </div>
      </div>

      {/* Booking Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400">Customer</p>
            <p className="text-sm font-semibold text-gray-900">{booking.customer?.name}</p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400">Tanggal & Waktu</p>
            <p className="text-sm font-semibold text-gray-900">
              {formatDate(booking.booking_date)} ({formatTime(booking.start_time)})
            </p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400">Lapangan</p>
            <p className="text-sm font-semibold text-gray-900">{booking.field?.name}</p>
          </div>
        </div>
      </div>

      {/* Main Timeline Card */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2 text-brand-600 font-bold">
            <Activity className="h-5 w-5" />
            <span>Timeline Pengerjaan Project</span>
          </div>

          <Button size="sm" variant="outline" onClick={() => navigate(`/bookings/${booking.id}`)}>
            <ExternalLink className="h-3.5 w-3.5" /> Detail Booking
          </Button>
        </div>

        {/* Vertical Timeline Component */}
        <VerticalTimeline
          timeline={timeline}
          canUpdate={true}
          onUpdateStatus={handleOpenAddModal}
        />
      </div>

      {/* ─── Video Delivery Results Section ───────────────────────────── */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2 text-emerald-600 font-bold">
            <Video className="h-5 w-5" />
            <span>Hasil Video & Link Delivery ({videoResults.length})</span>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleCopyMessage}>
              <Copy className="h-3.5 w-3.5" /> Copy Message
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditingVideo(null)
                setVideoModalOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Video
            </Button>
          </div>
        </div>

        {videoResults.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <Video className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-600">Belum ada hasil video yang ditambahkan.</p>
            <p className="text-xs text-gray-400 mt-1">Klik "+ Tambah Video" untuk menambahkan link Google Drive/YouTube.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {videoResults.map(v => (
              <div key={v.id} className="border border-gray-200 rounded-xl p-4 space-y-3 hover:border-emerald-300 transition-all bg-white">
                {/* Thumbnail optional preview */}
                {v.thumbnail_url ? (
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-100 mb-2 border">
                    <img src={v.thumbnail_url} alt={v.title} className="w-full h-full object-cover" />
                  </div>
                ) : null}

                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PlatformIcon platform={v.platform} />
                    <h4 className="font-bold text-gray-900 text-sm truncate">{v.title}</h4>
                  </div>
                  <Badge variant={v.status === 'delivered' ? 'green' : v.status === 'ready' ? 'blue' : 'yellow'}>
                    {v.status === 'delivered' ? 'Delivered' : v.status === 'ready' ? 'Ready' : 'Draft'}
                  </Badge>
                </div>

                {v.description && <p className="text-xs text-gray-500 line-clamp-2">{v.description}</p>}

                <div className="flex items-center gap-2 text-[11px] text-gray-400 flex-wrap">
                  <Badge variant="gray">{VIDEO_PLATFORM_LABELS[v.platform] || v.platform}</Badge>
                  {v.uploaded_at && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Uploaded: {formatDate(v.uploaded_at)}
                    </span>
                  )}
                  {v.delivered_at && (
                    <span className="text-emerald-600 font-semibold">
                      ✓ Delivered: {formatDate(v.delivered_at)}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Buka Link
                  </a>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingVideo(v)
                        setVideoModalOpen(true)
                      }}
                      className="p-1.5 text-gray-500 hover:text-brand-600 rounded hover:bg-gray-100"
                      title="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Apakah Anda yakin ingin menghapus hasil video ini?')) {
                          deleteVideoMutation.mutate(v.id)
                        }
                      }}
                      className="p-1.5 text-gray-500 hover:text-red-600 rounded hover:bg-gray-100"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Progress Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Update Progress Status Project"
        size="md"
      >
        <AddProgressForm
          bookingId={booking.id}
          initialStatus={selectedStatus}
          onSuccess={() => {
            setAddModalOpen(false)
            refetchTracking()
            queryClient.invalidateQueries({ queryKey: ['projects-list'] })
            queryClient.invalidateQueries({ queryKey: ['booking', id] })
          }}
        />
      </Modal>

      {/* Add / Edit Video Modal */}
      <Modal
        open={videoModalOpen}
        onClose={() => {
          setVideoModalOpen(false)
          setEditingVideo(null)
        }}
        title={editingVideo ? 'Edit Hasil Video' : 'Tambah Hasil Video Baru'}
        size="md"
      >
        <VideoForm
          bookingId={booking.id}
          initialData={editingVideo}
          onSuccess={() => {
            setVideoModalOpen(false)
            setEditingVideo(null)
            refetchVideos()
            queryClient.invalidateQueries({ queryKey: ['booking', id] })
          }}
        />
      </Modal>
    </div>
  )
}

// ─── Add / Edit Video Form ───────────────────────────────────────────────────
function VideoForm({
  bookingId,
  initialData,
  onSuccess,
}: {
  bookingId: number
  initialData: VideoResult | null
  onSuccess: () => void
}) {
  const [platform, setPlatform]         = useState<string>(initialData?.platform ?? 'google_drive')
  const [title, setTitle]                           = useState<string>(initialData?.title ?? '')
  const [description, setDescription] = useState<string>(initialData?.description ?? '')
  const [url, setUrl]                 = useState<string>(initialData?.url ?? '')
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(initialData?.thumbnail_url ?? '')
  const [status, setStatus]             = useState<string>(initialData?.status ?? 'ready')
  const [notes, setNotes]               = useState<string>(initialData?.notes ?? '')

  const mutation = useMutation({
    mutationFn: (payload: any) =>
      initialData
        ? api.patch(`/projects/${bookingId}/results/${initialData.id}`, payload)
        : api.post(`/projects/${bookingId}/results`, payload),
    onSuccess: () => {
      toast.success(initialData ? 'Hasil video diperbarui.' : 'Hasil video ditambahkan!')
      onSuccess()
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan hasil video.'),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({
      platform,
      title,
      description: description || undefined,
      url,
      thumbnail_url: thumbnailUrl || undefined,
      status,
      notes: notes || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Select
        label="Platform Video"
        required
        value={platform}
        onChange={e => setPlatform(e.target.value)}
        options={PLATFORM_OPTIONS}
      />

      <Input
        label="Judul Video"
        required
        placeholder="Contoh: Highlight Full Match - Babak 1"
        value={title}
        onChange={e => setTitle(e.target.value)}
      />

      <Input
        label="URL / Link Video"
        type="url"
        required
        placeholder="https://drive.google.com/... atau https://youtube.com/..."
        value={url}
        onChange={e => setUrl(e.target.value)}
      />

      <Input
        label="Thumbnail URL (Opsional)"
        type="url"
        placeholder="https://images.unsplash.com/... atau link gambar"
        value={thumbnailUrl}
        onChange={e => setThumbnailUrl(e.target.value)}
      />

      <Select
        label="Status Delivery"
        required
        value={status}
        onChange={e => setStatus(e.target.value)}
        options={VIDEO_STATUS_OPTIONS}
      />

      <Textarea
        label="Deskripsi (Opsional)"
        rows={2}
        placeholder="Keterangan singkat video..."
        value={description}
        onChange={e => setDescription(e.target.value)}
      />

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onSuccess}>
          Batal
        </Button>
        <Button type="submit" loading={mutation.isPending}>
          Simpan Video
        </Button>
      </div>
    </form>
  )
}

// ─── Add Progress Form ───────────────────────────────────────────────────────
function AddProgressForm({
  bookingId,
  initialStatus,
  onSuccess,
}: {
  bookingId: number
  initialStatus: TrackingStatus
  onSuccess: () => void
}) {
  const [status, setStatus]       = useState<string>(initialStatus)
  const [title, setTitle]         = useState<string>(STATUS_TITLES[initialStatus] || '')
  const [notes, setNotes]         = useState<string>('')
  const [trackedAt, setTrackedAt] = useState<string>(
    new Date().toISOString().slice(0, 16)
  )

  const mutation = useMutation({
    mutationFn: (payload: any) => api.post(`/projects/${bookingId}/tracking`, payload),
    onSuccess: () => {
      toast.success('Status progress berhasil diperbarui!')
      onSuccess()
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status progress.')
    },
  })

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus)
    setTitle(STATUS_TITLES[newStatus] || '')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({
      status,
      title: title || STATUS_TITLES[status],
      notes: notes || undefined,
      tracked_at: trackedAt ? new Date(trackedAt).toISOString() : undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Select
        label="Tahap Status Project"
        required
        value={status}
        onChange={e => handleStatusChange(e.target.value)}
        options={TRACKING_STATUS_OPTIONS}
      />

      <Input
        label="Judul Log Status"
        required
        value={title}
        onChange={e => setTitle(e.target.value)}
      />

      <Input
        label="Waktu Perubahan (Timestamp)"
        type="datetime-local"
        required
        value={trackedAt}
        onChange={e => setTrackedAt(e.target.value)}
      />

      <Textarea
        label="Catatan Progress (Opsional)"
        rows={3}
        placeholder="Contoh: Shooters tim A sudah meluncur ke lokasi GOR..."
        value={notes}
        onChange={e => setNotes(e.target.value)}
      />

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onSuccess}>
          Batal
        </Button>
        <Button type="submit" loading={mutation.isPending}>
          <CheckCircle2 className="h-4 w-4" /> Simpan Status
        </Button>
      </div>
    </form>
  )
}
