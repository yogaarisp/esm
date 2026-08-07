import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="text-center">
        <p className="text-8xl font-bold text-gray-200">404</p>
        <h1 className="text-2xl font-bold text-gray-900 mt-4">Halaman tidak ditemukan</h1>
        <p className="text-gray-500 mt-2">Halaman yang Anda cari tidak ada atau sudah dipindahkan.</p>
        <Button className="mt-6" onClick={() => navigate(-1)}>Kembali</Button>
      </div>
    </div>
  )
}
