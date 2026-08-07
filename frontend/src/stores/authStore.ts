import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type AdminUser = {
  id: number
  name: string
  email: string
  role: string
}

export type CustomerUser = {
  id: number
  customer_code: string
  name: string
  email: string
  phone: string
}

type AuthState = {
  token: string | null
  user: AdminUser | null
  customer: CustomerUser | null
  userType: 'admin' | 'customer' | null

  setAdminAuth: (token: string, user: AdminUser) => void
  setCustomerAuth: (token: string, customer: CustomerUser) => void
  logout: () => void
  isAuthenticated: () => boolean
  isAdmin: () => boolean
  isCustomer: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      customer: null,
      userType: null,

      setAdminAuth: (token, user) => {
        localStorage.setItem('token', token)
        set({ token, user, customer: null, userType: 'admin' })
      },

      setCustomerAuth: (token, customer) => {
        localStorage.setItem('token', token)
        set({ token, customer, user: null, userType: 'customer' })
      },

      logout: () => {
        localStorage.removeItem('token')
        set({ token: null, user: null, customer: null, userType: null })
      },

      isAuthenticated: () => !!get().token,
      isAdmin: () => get().userType === 'admin',
      isCustomer: () => get().userType === 'customer',
    }),
    {
      name: 'enway-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        customer: state.customer,
        userType: state.userType,
      }),
    }
  )
)
