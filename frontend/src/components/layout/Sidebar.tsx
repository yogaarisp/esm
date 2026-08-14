import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Calendar,
  BookOpen,
  Package,
  MapPin,
  FileText,
  CreditCard,
  Video,
  BarChart3,
  Settings,
  ChevronLeft,
  Activity,
  X,
  Layers,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onToggle: () => void
  onMobileClose: () => void
}

const navGroups = [
  {
    label: 'Operasional',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard',  to: '/dashboard' },
      { icon: BookOpen,        label: 'Booking',    to: '/bookings' },
      { icon: Calendar,        label: 'Kalender',   to: '/calendar' },
      { icon: Activity,        label: 'Projects',   to: '/projects' },
    ],
  },
  {
    label: 'Keuangan',
    items: [
      { icon: FileText,  label: 'Invoice',    to: '/invoices' },
      { icon: CreditCard,label: 'Pembayaran', to: '/payments' },
      { icon: BarChart3, label: 'Laporan',    to: '/reports' },
    ],
  },
  {
    label: 'Master Data',
    items: [
      { icon: Users,   label: 'Customer',       to: '/customers' },
      { icon: Package, label: 'Paket Layanan',   to: '/packages' },
      { icon: Layers,  label: 'Jenis Layanan',   to: '/settings/service-types' },
      { icon: MapPin,  label: 'Lokasi',          to: '/locations' },
    ],
  },
  {
    label: 'Sistem',
    items: [
      { icon: Settings, label: 'Pengaturan', to: '/settings' },
    ],
  },
]

export function Sidebar({ collapsed, mobileOpen, onToggle, onMobileClose }: SidebarProps) {
  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* ── Logo / Brand ────────────────────────────────────────── */}
      <div className={cn(
        'flex items-center h-16 px-4 border-b border-white/10 flex-shrink-0',
        collapsed ? 'justify-center' : 'gap-3'
      )}>
        <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-brand-400 to-brand-600 rounded-xl flex items-center justify-center shadow-elevated">
          <Video className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white leading-tight">Enway Sport</p>
            <p className="text-[11px] text-white/50 mt-0.5">Management System</p>
          </div>
        )}
        {/* Mobile close button */}
        <button
          onClick={onMobileClose}
          className="lg:hidden p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors ml-auto"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ── Navigation ──────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5 scrollbar-thin">
        {navGroups.map((group) => (
          <div key={group.label} className={cn('mb-1', !collapsed && 'mb-3')}>
            {/* Group label */}
            {!collapsed && (
              <p className="px-3 py-1.5 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                {group.label}
              </p>
            )}
            {collapsed && (
              <div className="border-t border-white/10 mx-2 mb-1 mt-2" />
            )}

            {/* Nav items */}
            {group.items.map(({ icon: Icon, label, to }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => cn(
                  'flex items-center rounded-xl transition-all duration-150 group relative',
                  collapsed
                    ? 'justify-center w-10 h-10 mx-auto mb-1'
                    : 'gap-3 px-3 py-2.5 mx-0 mb-0.5',
                  isActive
                    ? 'bg-brand-500/20 text-white'
                    : 'text-white/60 hover:bg-white/8 hover:text-white/90'
                )}
                title={collapsed ? label : undefined}
              >
                {({ isActive }) => (
                  <>
                    {/* Active indicator bar */}
                    {isActive && !collapsed && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-brand-400 rounded-r-full" />
                    )}
                    <Icon className={cn(
                      'flex-shrink-0 transition-all',
                      collapsed ? 'h-4 w-4' : 'h-4 w-4',
                      isActive ? 'text-brand-300' : 'text-white/50 group-hover:text-white/80'
                    )} />
                    {!collapsed && (
                      <span className={cn(
                        'text-[13px] font-medium truncate',
                        isActive ? 'text-white font-semibold' : ''
                      )}>
                        {label}
                      </span>
                    )}
                    {/* Collapsed tooltip */}
                    {collapsed && (
                      <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg border border-white/10">
                        {label}
                      </div>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* ── Collapse toggle (desktop) ────────────────────────────── */}
      <div className="hidden lg:block p-2 border-t border-white/10 flex-shrink-0">
        <button
          onClick={onToggle}
          className={cn(
            'w-full flex items-center rounded-xl px-3 py-2 text-xs font-medium text-white/50 hover:bg-white/10 hover:text-white/80 transition-all duration-150',
            collapsed ? 'justify-center' : 'gap-2'
          )}
        >
          <ChevronLeft className={cn('h-4 w-4 flex-shrink-0 transition-transform duration-300', collapsed && 'rotate-180')} />
          {!collapsed && <span>Sembunyikan</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* ── Desktop Sidebar ─────────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full z-30 hidden lg:flex flex-col',
          'bg-gray-900 transition-all duration-300 ease-smooth',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        {sidebarContent}
      </aside>

      {/* ── Mobile Sidebar Drawer ────────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full z-40 flex flex-col w-64 lg:hidden',
          'bg-gray-900 transition-transform duration-300 ease-smooth',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Force collapsed=false in mobile mode */}
        <div className="flex flex-col h-full">
          <div className="flex items-center h-16 px-4 border-b border-white/10 flex-shrink-0 gap-3">
            <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-brand-400 to-brand-600 rounded-xl flex items-center justify-center shadow-elevated">
              <Video className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white leading-tight">Enway Sport</p>
              <p className="text-[11px] text-white/50 mt-0.5">Management System</p>
            </div>
            <button
              onClick={onMobileClose}
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5 scrollbar-thin">
            {navGroups.map((group) => (
              <div key={group.label} className="mb-3">
                <p className="px-3 py-1.5 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                  {group.label}
                </p>
                {group.items.map(({ icon: Icon, label, to }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onMobileClose}
                    className={({ isActive }) => cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-xl mb-0.5 transition-all duration-150 relative',
                      isActive
                        ? 'bg-brand-500/20 text-white'
                        : 'text-white/60 hover:bg-white/8 hover:text-white/90'
                    )}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-brand-400 rounded-r-full" />
                        )}
                        <Icon className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-brand-300' : 'text-white/50')} />
                        <span className={cn('text-[13px] font-medium', isActive && 'text-white font-semibold')}>
                          {label}
                        </span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
        </div>
      </aside>
    </>
  )
}
