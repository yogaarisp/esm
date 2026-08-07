import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

interface ProtectedRouteProps {
  children: React.ReactNode
  requireAdmin?: boolean
  requireCustomer?: boolean
}

/**
 * Guards a route based on auth state and user type.
 * - requireAdmin: redirect to /login if not admin
 * - requireCustomer: redirect to /customer/login if not customer
 */
export function ProtectedRoute({ children, requireAdmin, requireCustomer }: ProtectedRouteProps) {
  const { isAuthenticated, isAdmin, isCustomer } = useAuthStore()
  const location = useLocation()

  if (!isAuthenticated()) {
    if (requireCustomer) {
      return <Navigate to="/customer/login" state={{ from: location }} replace />
    }
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requireAdmin && !isAdmin()) {
    return <Navigate to="/login" replace />
  }

  if (requireCustomer && !isCustomer()) {
    return <Navigate to="/customer/login" replace />
  }

  return <>{children}</>
}
