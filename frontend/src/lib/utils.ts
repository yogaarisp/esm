import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO } from 'date-fns'
import { id } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

export function formatDate(date: string | Date | null | undefined, fmt = 'dd MMM yyyy'): string {
  if (!date) return '-'
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return format(d, fmt, { locale: id })
  } catch {
    return String(date)
  }
}

export function formatTime(time: string | null | undefined): string {
  if (!time) return '-'
  // time might be "HH:mm:ss" or "HH:mm"
  return time.slice(0, 5)
}

export function formatDateTime(dt: string | Date | null | undefined): string {
  if (!dt) return '-'
  try {
    const d = typeof dt === 'string' ? parseISO(dt) : dt
    return format(d, 'dd MMM yyyy, HH:mm', { locale: id })
  } catch {
    return String(dt)
  }
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

export function truncate(text: string, length = 50): string {
  return text.length > length ? text.slice(0, length) + '…' : text
}
