import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationProps {
  currentPage: number
  lastPage: number
  total?: number
  from?: number
  to?: number
  onPageChange: (page: number) => void
  className?: string
}

export function Pagination({
  currentPage,
  lastPage,
  total,
  from,
  to,
  onPageChange,
  className,
}: PaginationProps) {
  if (lastPage <= 1) return null

  // Build page numbers to show
  const getPages = (): (number | '...')[] => {
    const pages: (number | '...')[] = []
    const delta = 1 // pages around current

    const left  = Math.max(2, currentPage - delta)
    const right = Math.min(lastPage - 1, currentPage + delta)

    pages.push(1)

    if (left > 2) pages.push('...')

    for (let i = left; i <= right; i++) pages.push(i)

    if (right < lastPage - 1) pages.push('...')

    if (lastPage > 1) pages.push(lastPage)

    return pages
  }

  const pages = getPages()

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row items-center justify-between gap-3',
        'px-5 py-3.5 border-t border-gray-100 bg-gray-50/40',
        className
      )}
    >
      {/* Info */}
      {total != null && (
        <p className="text-xs text-gray-500 order-2 sm:order-1">
          Menampilkan{' '}
          <span className="font-semibold text-gray-700">{from ?? '?'}</span>
          {' – '}
          <span className="font-semibold text-gray-700">{to ?? '?'}</span>
          {' dari '}
          <span className="font-semibold text-gray-700">{total}</span>
          {' data'}
        </p>
      )}

      {/* Page buttons */}
      <div className="flex items-center gap-1 order-1 sm:order-2">
        {/* Prev */}
        <PageButton
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </PageButton>

        {/* Page numbers */}
        <div className="flex items-center gap-0.5">
          {pages.map((page, idx) =>
            page === '...' ? (
              <span
                key={`ellipsis-${idx}`}
                className="flex h-8 w-8 items-center justify-center text-gray-400"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </span>
            ) : (
              <PageButton
                key={page}
                onClick={() => onPageChange(page as number)}
                active={currentPage === page}
              >
                {page}
              </PageButton>
            )
          )}
        </div>

        {/* Next */}
        <PageButton
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === lastPage}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight className="h-4 w-4" />
        </PageButton>
      </div>
    </div>
  )
}

// ─── Page button primitive ────────────────────────────────────────────────────
interface PageButtonProps {
  onClick: () => void
  disabled?: boolean
  active?: boolean
  children: React.ReactNode
  'aria-label'?: string
}

function PageButton({ onClick, disabled, active, children, 'aria-label': ariaLabel }: PageButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'h-8 min-w-8 px-2 flex items-center justify-center text-xs font-semibold rounded-lg transition-all duration-150',
        active
          ? 'bg-brand-600 text-white shadow-xs'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
        disabled && 'opacity-30 cursor-not-allowed pointer-events-none'
      )}
    >
      {children}
    </button>
  )
}
