import { Menu, Bell, LogOut, User, ChevronDown, Search } from 'lucide-react'
import { useState } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { api } from '@/lib/api'
import { useNavigate, useLocation } from 'react-router-dom'
import { cn, getInitials } from '@/lib/utils'
import toast from 'react-hot-toast'

interface TopbarProps {
  onMenuClick: () => void
  sidebarCollapsed: boolean
}

// Map route → readable title
const PAGE_TITLES: Record<string, string> = {
  '/dashboard':  'Dashboard',
  '/bookings':   'Booking',
  '/calendar':   'Kalender',
  '/projects':   'Projects',
  '/invoices':   'Invoice',
  '/payments':   'Pembayaran',
  '/reports':    'Laporan',
  '/customers':  'Customer',
  '/packages':   'Paket Layanan',
  '/locations':  'Lokasi & Lapangan',
  '/settings':   'Pengaturan',
}

export function Topbar({ onMenuClick, sidebarCollapsed }: TopbarProps) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const handleLogout = async () => {
    try { await api.post('/auth/logout') } catch { /* ignore */ }
    logout()
    navigate('/login')
    toast.success('Logout berhasil.')
  }

  // Resolve current page title
  const currentTitle = Object.entries(PAGE_TITLES).find(([path]) =>
    location.pathname === path || location.pathname.startsWith(path + '/')
  )?.[1] ?? 'Halaman'

  return (
    <header
      className={cn(
        'fixed top-0 right-0 z-20 h-16 bg-white/90 backdrop-blur-md',
        'border-b border-gray-200/60 flex items-center px-4 sm:px-6 gap-3',
        'transition-all duration-300 ease-smooth',
        sidebarCollapsed ? 'lg:left-16' : 'lg:left-60',
        'left-0'
      )}
    >
      {/* Mobile hamburger */}
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
        aria-label="Buka menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Page title */}
      <div className="flex-1 min-w-0">
        <h2 className="text-sm font-semibold text-gray-900 truncate hidden sm:block">
          {currentTitle}
        </h2>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1 sm:gap-2">

        {/* Notification bell */}
        <button
          className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
          aria-label="Notifikasi"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full ring-2 ring-white" />
        </button>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-gray-100 transition-colors focus:outline-none"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            <div className="w-7 h-7 bg-gradient-to-br from-brand-500 to-brand-700 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-xs">
              {getInitials(user?.name ?? 'A')}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-gray-900 leading-tight">{user?.name}</p>
              <p className="text-[10px] text-gray-400 capitalize">{user?.role}</p>
            </div>
            <ChevronDown className={cn('h-3.5 w-3.5 text-gray-400 transition-transform duration-150', dropdownOpen && 'rotate-180')} />
          </button>

          {/* Dropdown */}
          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-elevated border border-gray-100 z-20 overflow-hidden animate-fade-in">
                {/* User info header */}
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                  <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email || 'Administrator'}</p>
                </div>

                <div className="p-1">
                  <button
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-xl transition-colors"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center">
                      <User className="h-3.5 w-3.5 text-gray-500" />
                    </div>
                    Profil Saya
                  </button>
                </div>

                <div className="border-t border-gray-100 p-1">
                  <button
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    onClick={handleLogout}
                  >
                    <div className="w-7 h-7 bg-red-50 rounded-lg flex items-center justify-center">
                      <LogOut className="h-3.5 w-3.5 text-red-500" />
                    </div>
                    Keluar
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
