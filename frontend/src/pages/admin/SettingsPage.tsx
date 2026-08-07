import { Sparkles, Clock, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

export function SettingsPage() {
  const navigate = useNavigate()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Pengaturan</h1>
          <p className="text-xs text-gray-500 mt-0.5">Konfigurasi sistem Enway Sport</p>
        </div>
      </div>

      {/* Centered Coming Soon Card */}
      <div className="card py-16 px-6 text-center max-w-xl mx-auto space-y-4 shadow-card">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-50 border border-brand-100 text-brand-600 shadow-xs mb-2">
          <Sparkles className="h-8 w-8 animate-pulse" />
        </div>

        <div className="space-y-1.5">
          <Badge variant="indigo" dot pulse className="mb-2">
            Coming Soon
          </Badge>
          <h2 className="text-xl font-bold text-gray-900">Halaman Segera Hadir</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
            Fitur pengaturan sistem sedang dalam tahap pengembangan dan akan tersedia pada pembaruan mendatang.
          </p>
        </div>

        <div className="pt-4 flex items-center justify-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
          <Button size="sm" onClick={() => navigate('/dashboard')}>
            Ke Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}
