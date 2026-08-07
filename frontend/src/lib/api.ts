import axios from 'axios'
import toast from 'react-hot-toast'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
})

// Attach token from storage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Global error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth and redirect to login
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('userType')
      
      const path = window.location.pathname
      if (path.startsWith('/customer')) {
        window.location.href = '/customer/login'
      } else {
        window.location.href = '/login'
      }
    }

    if (error.response?.status === 403) {
      toast.error('Akses ditolak.')
    }

    return Promise.reject(error)
  }
)

export type ApiResponse<T> = {
  success: boolean
  message?: string
  data: T
  errors?: Record<string, string[]>
}

export type PaginatedResponse<T> = {
  current_page: number
  data: T[]
  last_page: number
  per_page: number
  total: number
  from: number
  to: number
}
