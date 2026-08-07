import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Video, Eye, EyeOff, ArrowRight, Lock, Mail } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import toast from 'react-hot-toast'

const schema = z.object({
  email:    z.string().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})

type FormData = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const { setAdminAuth } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    try {
      const res = await api.post('/auth/login', data)
      const { token, user } = res.data.data
      setAdminAuth(token, user)
      navigate('/dashboard', { replace: true })
      toast.success(`Selamat datang, ${user.name}!`)
    } catch (err: any) {
      const errs = err.response?.data?.errors
      if (errs?.email) {
        setError('email', { message: errs.email[0] })
      } else {
        toast.error(err.response?.data?.message || 'Login gagal.')
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative gradient blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-brand-800/30 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />
      </div>

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        {/* Brand mark */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-brand-500 to-brand-700 rounded-2xl shadow-elevated mb-5 ring-4 ring-brand-500/20">
            <Video className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Enway Sport</h1>
          <p className="text-gray-500 mt-1.5 text-sm">Management System — Admin Portal</p>
        </div>

        {/* Login card */}
        <div className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-modal">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white">Masuk ke Dashboard</h2>
            <p className="text-sm text-gray-400 mt-1">Gunakan akun admin Anda untuk melanjutkan</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email field */}
            <div className="form-group">
              <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="email"
                  placeholder="admin@enwaysport.com"
                  className={`block w-full bg-white/10 border rounded-xl pl-10 pr-4 py-2.5 text-sm text-white
                    placeholder-gray-500 transition-all outline-none
                    focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500
                    ${errors.email ? 'border-red-500/60' : 'border-white/10 hover:border-white/20'}`}
                  {...register('email')}
                />
              </div>
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email.message}</p>}
            </div>

            {/* Password field */}
            <div className="form-group">
              <label className="block text-xs font-semibold text-gray-300 mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`block w-full bg-white/10 border rounded-xl pl-10 pr-10 py-2.5 text-sm text-white
                    placeholder-gray-500 transition-all outline-none
                    focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500
                    ${errors.password ? 'border-red-500/60' : 'border-white/10 hover:border-white/20'}`}
                  {...register('password')}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>}
            </div>

            <Button
              type="submit"
              loading={isSubmitting}
              className="w-full mt-2"
              size="lg"
            >
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              Masuk ke Dashboard
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/10 text-center">
            <p className="text-xs text-gray-500">
              Akses portal pelanggan?{' '}
              <a href="/customer/login" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
                Login Customer →
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
