import { ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'
import { LoadingSpinner } from './LoadingState'

type Variant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'success'
type Size    = 'xs' | 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: React.ReactNode
}

const variantClasses: Record<Variant, string> = {
  primary:   [
    'bg-brand-600 text-white border-transparent shadow-xs',
    'hover:bg-brand-700 hover:shadow-sm',
    'active:bg-brand-800 active:scale-[0.97]',
    'focus-visible:ring-brand-500',
  ].join(' '),
  secondary: [
    'bg-white text-gray-700 border border-gray-200 shadow-xs',
    'hover:bg-gray-50 hover:border-gray-300',
    'active:bg-gray-100 active:scale-[0.97]',
    'focus-visible:ring-brand-500',
  ].join(' '),
  outline: [
    'bg-transparent text-brand-600 border border-brand-300',
    'hover:bg-brand-50 hover:border-brand-400',
    'active:bg-brand-100 active:scale-[0.97]',
    'focus-visible:ring-brand-500',
  ].join(' '),
  danger: [
    'bg-red-600 text-white border-transparent shadow-xs',
    'hover:bg-red-700 hover:shadow-sm',
    'active:bg-red-800 active:scale-[0.97]',
    'focus-visible:ring-red-500',
  ].join(' '),
  ghost: [
    'text-gray-600 border-transparent',
    'hover:bg-gray-100 hover:text-gray-900',
    'active:bg-gray-200 active:scale-[0.97]',
    'focus-visible:ring-gray-300',
  ].join(' '),
  success: [
    'bg-emerald-600 text-white border-transparent shadow-xs',
    'hover:bg-emerald-700 hover:shadow-sm',
    'active:bg-emerald-800 active:scale-[0.97]',
    'focus-visible:ring-emerald-500',
  ].join(' '),
}

const sizeClasses: Record<Size, string> = {
  xs: 'px-2.5 py-1 text-xs rounded-lg gap-1.5',
  sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
  md: 'px-4 py-2 text-sm rounded-xl gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-xl gap-2',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, icon, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-semibold border',
          'transition-all duration-150 ease-smooth',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
          'select-none whitespace-nowrap',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading ? (
          <LoadingSpinner size="sm" />
        ) : icon ? (
          <span className="flex-shrink-0">{icon}</span>
        ) : null}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
