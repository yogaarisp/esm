import { LucideIcon } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  secondaryAction?: {
    label: string
    onClick: () => void
  }
  className?: string
  compact?: boolean
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'py-8 px-4' : 'py-14 px-6',
        className
      )}
    >
      {Icon && (
        <div className={cn(
          'relative mb-4 flex-shrink-0',
          compact ? 'mb-3' : 'mb-5'
        )}>
          {/* Outer glow ring */}
          <div className={cn(
            'rounded-2xl flex items-center justify-center',
            'bg-gradient-to-br from-gray-100 to-gray-50',
            'ring-4 ring-gray-100/60',
            compact ? 'w-12 h-12' : 'w-16 h-16'
          )}>
            <Icon className={cn(
              'text-gray-400',
              compact ? 'h-6 w-6' : 'h-8 w-8'
            )} />
          </div>
        </div>
      )}

      <h3 className={cn(
        'font-bold text-gray-700',
        compact ? 'text-sm' : 'text-base'
      )}>
        {title}
      </h3>

      {description && (
        <p className={cn(
          'text-gray-400 max-w-xs leading-relaxed',
          compact ? 'mt-1 text-xs' : 'mt-1.5 text-sm'
        )}>
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className={cn('flex items-center gap-2', compact ? 'mt-3' : 'mt-5')}>
          {secondaryAction && (
            <Button variant="secondary" size={compact ? 'sm' : 'md'} onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          )}
          {action && (
            <Button size={compact ? 'sm' : 'md'} onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
