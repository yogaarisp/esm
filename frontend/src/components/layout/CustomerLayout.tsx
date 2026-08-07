import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { Video, LayoutDashboard, BookOpen, FileText, Film, LogOut, Menu, X, ChevronDown } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { api } from '@/lib/api'
import { cn, getInitials } from '@/lib/utils'
import toast from 'react-hot-toast'

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard',    to: '/customer/dashboard' },
  { icon: BookOpen,        label: 'Booking Saya', to: '/customer/bookings' },
  { icon: FileText,        label: 'Invoice',      to: '/customer/invoices' },
  { icon: Film,            label: 'Hasil Video',  to: '/customer/results' },
]

export function CustomerLayout() {
  const { customer, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen]   = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  // Close mobile nav on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const handleLogout = async () => {
    try { await api.post('/customer/logout') } catch { /* ignore */ }
    logout()
    navigate('/customer/login')
    toast.success('Logout berhasil.')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── Top Navbar ──────────────────────────────────────────────── */}
      <header className="fixed top-0 inset-x-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-gray-200/60 flex items-center px-4 sm:px-6 gap-3">
        {/* Logo */}
        <NavLink to="/customer/dashboard" className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-xl flex items-center justify-center shadow-xs">
            <Video className="h-4 w-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-bold text-gray-900 leading-tight">Enway Sport</p>
            <p className="text-[11px] text-gray-400">Portal Pelanggan</p>
          </div>
        </NavLink>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 ml-6 flex-1">
          {navItems.map(({ icon: Icon, label, to }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => cn(
                'flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all',
                isActive
                  ? 'bg-brand-50 text-brand-700 border border-brand-100'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
              )}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex-1 md:hidden" />

        {/* User dropdown */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-gray-100 transition-colors"
          >
            <div className="w-7 h-7 bg-gradient-to-br from-brand-500 to-brand-700 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {getInitials(customer?.name ?? 'C')}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-gray-900 leading-tight">{customer?.name}</p>
              <p className="text-[10px] text-gray-400">{customer?.customer_code}</p>
            </div>
            <ChevronDown className={cn('h-3.5 w-3.5 text-gray-400 transition-transform duration-150', dropdownOpen && 'rotate-180')} />
          </button>

          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-elevated border border-gray-100 z-20 overflow-hidden animate-fade-in">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                  <p className="text-sm font-semibold text-gray-900">{customer?.name}</p>
                  <p className="text-xs text-gray-400">{customer?.customer_code}</p>
                </div>
                <div className="p-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl transition-colors"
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

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Buka menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* ── Mobile nav drawer ───────────────────────────────────────── */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-20 bg-gray-900/40 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed top-16 left-0 right-0 z-20 bg-white border-b border-gray-100 md:hidden shadow-elevated animate-fade-in">
            <nav className="px-4 py-3 space-y-1">
              {navItems.map(({ icon: Icon, label, to }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all',
                    isActive
                      ? 'bg-brand-50 text-brand-700 border border-brand-100'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </>
      )}

      {/* ── Page Content ────────────────────────────────────────────── */}
      <main className="pt-16 min-h-screen overflow-x-hidden">
        <div className="max-w-3xl mx-auto p-4 sm:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
