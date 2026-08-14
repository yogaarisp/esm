// ─── Entities ───────────────────────────────────────────────────────────────

export interface Customer {
  id: number
  customer_code: string
  name: string
  email: string | null
  phone: string | null
  whatsapp: string | null
  address: string | null
  notes: string | null
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export interface Location {
  id: number
  name: string
  address: string | null
  description: string | null
  status: 'active' | 'inactive'
  active_fields?: Field[]
  fields?: Field[]
}

export interface Field {
  id: number
  location_id: number
  name: string
  description: string | null
  status: 'active' | 'inactive'
  location?: Location
}

export interface ServiceType {
  id: number
  name: string
  description: string | null
  status: 'active' | 'inactive'
  sort_order: number
  created_at: string
}

export interface ServicePackage {
  id: number
  name: string
  service_type: string
  description: string | null
  duration: number | null
  price: string | number
  status: 'active' | 'inactive'
}

export type BookingStatus =
  | 'draft'
  | 'menunggu_konfirmasi'
  | 'dikonfirmasi'
  | 'berlangsung'
  | 'selesai'
  | 'dibatalkan'

export type PaymentStatus = 'belum_bayar' | 'dp' | 'lunas'

export interface Booking {
  id: number
  booking_number: string
  customer_id: number
  location_id: number
  field_id: number
  package_id: number
  event_name: string
  booking_date: string
  start_time: string
  end_time: string
  subtotal: string | number
  discount: string | number
  total: string | number
  booking_status: BookingStatus
  payment_status: PaymentStatus
  notes: string | null
  created_at: string
  updated_at: string
  // Relations
  customer?: Customer
  location?: Location
  field?: Field
  package?: ServicePackage
  invoice?: Invoice
  project_trackings?: ProjectTracking[]
  video_results?: VideoResult[]
  latest_tracking?: ProjectTracking
}

export interface Invoice {
  id: number
  invoice_number: string
  booking_id: number
  customer_id: number
  invoice_date: string
  due_date: string | null
  subtotal: string | number
  discount: string | number
  total: string | number
  paid_amount: string | number
  remaining_amount: string | number
  status: 'belum_bayar' | 'dp' | 'lunas'
  notes: string | null
  created_at: string
  // Relations
  booking?: Booking
  customer?: Customer
  payments?: Payment[]
}

export interface Payment {
  id: number
  invoice_id: number
  amount: string | number
  payment_date: string
  payment_method: 'cash' | 'transfer' | 'e_wallet' | 'other'
  reference_number: string | null
  notes: string | null
  recorded_by: number | null
  created_at: string
  // Relations
  invoice?: Invoice
  recorded_by_user?: { id: number; name: string }
}

export type TrackingStatus =
  | 'booking_dikonfirmasi'
  | 'shooting_berlangsung'
  | 'shooting_selesai'
  | 'proses_editing'
  | 'review_internal'
  | 'upload_hasil'
  | 'selesai'

export interface ProjectTracking {
  id: number
  booking_id: number
  status: TrackingStatus
  title: string
  notes: string | null
  tracked_at: string
  created_by: number | null
  created_at: string
  created_by_user?: { id: number; name: string }
}

export interface TimelineItem {
  status: TrackingStatus
  title: string
  state: 'completed' | 'active' | 'pending'
  tracked_at: string | null
  notes: string | null
  created_by: string | null
  record_id: number | null
}

export type VideoPlatform = 'google_drive' | 'youtube' | 'other'
export type VideoStatus = 'draft' | 'ready' | 'delivered'

export interface VideoResult {
  id: number
  booking_id: number
  title: string
  description: string | null
  platform: VideoPlatform
  url: string
  thumbnail_url: string | null
  status: VideoStatus
  uploaded_at: string | null
  delivered_at: string | null
  notes: string | null
  booking?: Booking
}

// ─── Dashboard ──────────────────────────────────────────────────────────────

export interface DashboardData {
  summary: {
    booking_today: number
    booking_month: number
    revenue_month: number
    outstanding: number
    project_running: number
    project_done: number
  }
  today_schedule: Booking[]
  upcoming_schedule: Booking[]
  running_projects: Booking[]
}

// ─── Helpers ────────────────────────────────────────────────────────────────

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  draft: 'Draft',
  menunggu_konfirmasi: 'Menunggu Konfirmasi',
  dikonfirmasi: 'Dikonfirmasi',
  berlangsung: 'Berlangsung',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  belum_bayar: 'Belum Bayar',
  dp: 'DP',
  lunas: 'Lunas',
}

export const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  transfer: 'Transfer',
  e_wallet: 'E-Wallet',
  other: 'Lainnya',
}

export const VIDEO_PLATFORM_LABELS: Record<VideoPlatform, string> = {
  google_drive: 'Google Drive',
  youtube: 'YouTube',
  other: 'Lainnya',
}
