import { cn } from '@/lib/utils'

// ─── Skeleton ─────────────────────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-lg shimmer',
        className
      )}
      style={{
        background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.8s infinite linear',
      }}
    />
  )
}

// ─── Table Skeleton ───────────────────────────────────────────────────────────
export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="p-4 space-y-0">
      {/* Header */}
      <div className="flex gap-4 px-4 py-3 border-b border-gray-100 bg-gray-50/60 rounded-t-xl">
        {Array.from({ length: cols }).map((_, j) => (
          <Skeleton key={j} className={cn('h-3', j === 0 ? 'w-20' : 'flex-1')} />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'flex gap-4 px-4 py-3.5 border-b border-gray-50',
            i % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
          )}
        >
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton
              key={j}
              className={cn('h-3.5', j === 0 ? 'w-24' : j === cols - 1 ? 'w-16' : 'flex-1')}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

// ─── Card Skeleton ────────────────────────────────────────────────────────────
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('card space-y-3', className)}>
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="space-y-1.5 flex-1">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-3 w-24" />
    </div>
  )
}

// ─── Loading Spinner ──────────────────────────────────────────────────────────
export function LoadingSpinner({ size = 'md', className }: { size?: 'xs' | 'sm' | 'md' | 'lg'; className?: string }) {
  const sizes = { xs: 'h-3 w-3', sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-8 w-8' }
  return (
    <svg
      className={cn('animate-spin text-brand-600', sizes[size], className)}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

// ─── Page Loader ──────────────────────────────────────────────────────────────
export function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        {/* Animated ring */}
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-3 border-brand-100" />
          <div className="absolute inset-0 rounded-full border-3 border-transparent border-t-brand-600 animate-spin" style={{ borderWidth: '3px' }} />
          <div className="absolute inset-2 rounded-full bg-brand-50 flex items-center justify-center">
            <div className="w-2 h-2 bg-brand-600 rounded-full animate-pulse" />
          </div>
        </div>
        <p className="text-sm text-gray-400 font-medium">Memuat data...</p>
      </div>
    </div>
  )
}

// ─── Inline Loader ────────────────────────────────────────────────────────────
export function InlineLoader({ label = 'Memuat...' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2.5 py-3 px-4">
      <LoadingSpinner size="sm" />
      <span className="text-sm text-gray-500">{label}</span>
    </div>
  )
}
