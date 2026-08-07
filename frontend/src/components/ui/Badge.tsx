import { cn } from '@/lib/utils'
import type { BookingStatus, PaymentStatus } from '@/types'

type BadgeVariant =
  | 'blue' | 'indigo' | 'green' | 'yellow' | 'red'
  | 'gray' | 'purple' | 'orange' | 'teal' | 'rose'

const variantClasses: Record<BadgeVariant, string> = {
  blue:   'bg-blue-50   text-blue-700   border border-blue-100',
  indigo: 'bg-indigo-50 text-indigo-700 border border-indigo-100',
  green:  'bg-emerald-50 text-emerald-700 border border-emerald-100',
  yellow: 'bg-amber-50  text-amber-700  border border-amber-100',
  red:    'bg-red-50    text-red-700    border border-red-100',
  gray:   'bg-gray-100  text-gray-600   border border-gray-200',
  purple: 'bg-purple-50 text-purple-700 border border-purple-100',
  orange: 'bg-orange-50 text-orange-700 border border-orange-100',
  teal:   'bg-teal-50   text-teal-700   border border-teal-100',
  rose:   'bg-rose-50   text-rose-700   border border-rose-100',
}

const dotColors: Record<BadgeVariant, string> = {
  blue:   'bg-blue-500',
  indigo: 'bg-indigo-500',
  green:  'bg-emerald-500',
  yellow: 'bg-amber-500',
  red:    'bg-red-500',
  gray:   'bg-gray-400',
  purple: 'bg-purple-500',
  orange: 'bg-orange-500',
  teal:   'bg-teal-500',
  rose:   'bg-rose-500',
}

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
  dot?: boolean
  pulse?: boolean
}

export function Badge({ variant = 'gray', children, className, dot = false, pulse = false }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        variantClasses[variant],
        className
      )}
    >
      {dot && (
        <span className={cn(
          'h-1.5 w-1.5 rounded-full flex-shrink-0',
          dotColors[variant],
          pulse && 'animate-pulse'
        )} />
      )}
      {children}
    </span>
  )
}

// ─── Booking Status Badge ─────────────────────────────────────────────────────
const bookingStatusVariant: Record<BookingStatus, BadgeVariant> = {
  draft:                'gray',
  menunggu_konfirmasi:  'yellow',
  dikonfirmasi:         'blue',
  berlangsung:          'purple',
  selesai:              'green',
  dibatalkan:           'red',
}

const bookingStatusLabel: Record<BookingStatus, string> = {
  draft:                'Draft',
  menunggu_konfirmasi:  'Menunggu',
  dikonfirmasi:         'Dikonfirmasi',
  berlangsung:          'Berlangsung',
  selesai:              'Selesai',
  dibatalkan:           'Dibatalkan',
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge
      variant={bookingStatusVariant[status]}
      dot
      pulse={status === 'berlangsung'}
    >
      {bookingStatusLabel[status]}
    </Badge>
  )
}

// ─── Payment Status Badge ─────────────────────────────────────────────────────
const paymentStatusVariant: Record<PaymentStatus, BadgeVariant> = {
  belum_bayar: 'rose',
  dp:          'orange',
  lunas:       'green',
}

const paymentStatusLabel: Record<PaymentStatus, string> = {
  belum_bayar: 'Belum Bayar',
  dp:          'DP',
  lunas:       'Lunas',
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge variant={paymentStatusVariant[status]} dot>
      {paymentStatusLabel[status]}
    </Badge>
  )
}
