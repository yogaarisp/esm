import { AlertTriangle, RefreshCw, WifiOff } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/lib/utils'

interface ErrorStateProps {
  message?: string
  onRetry?: () => void
  type?: 'default' | 'network' | 'notfound'
  compact?: boolean
}

const typeConfig = {
  default: {
    icon: AlertTriangle,
    title: 'Terjadi Kesalahan',
    bg: 'bg-red-50',
    ring: 'ring-red-100',
    iconColor: 'text-red-500',
  },
  network: {
    icon: WifiOff,
    title: 'Koneksi Bermasalah',
    bg: 'bg-amber-50',
    ring: 'ring-amber-100',
    iconColor: 'text-amber-500',
  },
  notfound: {
    icon: AlertTriangle,
    title: 'Data Tidak Ditemukan',
    bg: 'bg-gray-50',
    ring: 'ring-gray-100',
    iconColor: 'text-gray-400',
  },
}

export function ErrorState({
  message = 'Gagal memuat data. Pastikan koneksi internet Anda dan coba lagi.',
  onRetry,
  type = 'default',
  compact = false,
}: ErrorStateProps) {
  const cfg = typeConfig[type]
  const Icon = cfg.icon

  return (
    <div className={cn(
      'flex flex-col items-center justify-center text-center',
      compact ? 'py-8 px-4' : 'py-14 px-6'
    )}>
      {/* Icon ring */}
      <div className={cn(
        'rounded-2xl flex items-center justify-center mb-4',
        'ring-4',
        cfg.bg, cfg.ring,
        compact ? 'w-12 h-12 mb-3' : 'w-16 h-16 mb-5'
      )}>
        <Icon className={cn(cfg.iconColor, compact ? 'h-5 w-5' : 'h-7 w-7')} />
      </div>

      <h3 className={cn('font-bold text-gray-800', compact ? 'text-sm' : 'text-base')}>
        {cfg.title}
      </h3>
      <p className={cn('text-gray-400 max-w-xs leading-relaxed', compact ? 'mt-1 text-xs' : 'mt-1.5 text-sm')}>
        {message}
      </p>

      {onRetry && (
        <Button
          variant="secondary"
          size={compact ? 'sm' : 'md'}
          className="mt-4"
          onClick={onRetry}
          icon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Coba Lagi
        </Button>
      )}
    </div>
  )
}
