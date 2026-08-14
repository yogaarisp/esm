import { useNavigate } from 'react-router-dom'
import { Layers, ChevronRight, Settings } from 'lucide-react'

const settingMenus = [
  {
    icon: Layers,
    label: 'Jenis Layanan',
    description: 'Kelola kategori jenis layanan untuk paket (Video Documentation, Live Streaming, dll)',
    to: '/settings/service-types',
    color: 'bg-blue-50 text-blue-600',
  },
]

export function SettingsPage() {
  const navigate = useNavigate()

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Pengaturan Sistem</h1>
          <p className="text-sm text-gray-500 mt-1">Konfigurasi master data dan pengaturan aplikasi</p>
        </div>
      </div>

      {/* Menu cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {settingMenus.map((menu) => (
          <button
            key={menu.to}
            onClick={() => navigate(menu.to)}
            className="card text-left hover:shadow-card-hover transition-all duration-150 hover:-translate-y-0.5 group"
          >
            <div className="flex items-start gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${menu.color}`}>
                <menu.icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 group-hover:text-brand-700 transition-colors">
                  {menu.label}
                </p>
                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                  {menu.description}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-brand-500 flex-shrink-0 mt-0.5 transition-colors" />
            </div>
          </button>
        ))}

        {/* Placeholder untuk settings lain (future) */}
        <div className="card border-dashed border-2 border-gray-200 flex items-center justify-center py-8 opacity-50">
          <div className="text-center">
            <Settings className="h-8 w-8 text-gray-300 mx-auto mb-2" />
            <p className="text-xs text-gray-400 font-medium">Pengaturan lain</p>
            <p className="text-xs text-gray-300">Segera hadir</p>
          </div>
        </div>
      </div>
    </div>
  )
}
