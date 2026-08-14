import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

// Layouts
import { AdminLayout }    from '@/components/layout/AdminLayout'
import { CustomerLayout } from '@/components/layout/CustomerLayout'

// Guards
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'

// Auth
import { LoginPage }         from '@/pages/auth/LoginPage'
import { CustomerLoginPage } from '@/pages/auth/CustomerLoginPage'

// Admin pages
import { DashboardPage }     from '@/pages/admin/DashboardPage'
import { CustomersPage }     from '@/pages/admin/CustomersPage'
import { LocationsPage }     from '@/pages/admin/LocationsPage'
import { PackagesPage }      from '@/pages/admin/PackagesPage'
import { BookingsPage }      from '@/pages/admin/BookingsPage'
import { CreateBookingPage } from '@/pages/admin/CreateBookingPage'
import { BookingDetailPage } from '@/pages/admin/BookingDetailPage'
import { CalendarPage }      from '@/pages/admin/CalendarPage'
import { InvoicesPage }      from '@/pages/admin/InvoicesPage'
import { InvoiceDetailPage } from '@/pages/admin/InvoiceDetailPage'
import { PaymentsPage }      from '@/pages/admin/PaymentsPage'
import { ProjectsPage }      from '@/pages/admin/ProjectsPage'
import { ProjectDetailPage } from '@/pages/admin/ProjectDetailPage'
import { ReportsPage }       from '@/pages/admin/ReportsPage'
import { SettingsPage }      from '@/pages/admin/SettingsPage'
import { ServiceTypesPage }  from '@/pages/admin/ServiceTypesPage'

// Customer portal
import { CustomerDashboardPage }     from '@/pages/customer/CustomerDashboardPage'
import { CustomerBookingsPage }      from '@/pages/customer/CustomerBookingsPage'
import { CustomerBookingDetailPage } from '@/pages/customer/CustomerBookingDetailPage'
import { CustomerInvoicesPage }      from '@/pages/customer/CustomerInvoicesPage'
import { CustomerInvoiceDetailPage } from '@/pages/customer/CustomerInvoiceDetailPage'
import { CustomerResultsPage }       from '@/pages/customer/CustomerResultsPage'

// 404
import { NotFoundPage } from '@/pages/NotFoundPage'

function App() {
  const { isAuthenticated, isAdmin, isCustomer } = useAuthStore()

  return (
    <Routes>
      {/* ── Public auth ─────────────────────────────────────────────── */}
      <Route path="/login" element={
        isAuthenticated() && isAdmin()
          ? <Navigate to="/dashboard" replace />
          : <LoginPage />
      } />
      <Route path="/customer/login" element={
        isAuthenticated() && isCustomer()
          ? <Navigate to="/customer/dashboard" replace />
          : <CustomerLoginPage />
      } />

      {/* ── Admin routes ─────────────────────────────────────────────── */}
      <Route element={
        <ProtectedRoute requireAdmin>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route path="/dashboard"              element={<DashboardPage />} />
        <Route path="/customers"              element={<CustomersPage />} />
        <Route path="/bookings"               element={<BookingsPage />} />
        <Route path="/bookings/create"        element={<CreateBookingPage />} />
        <Route path="/bookings/:id"           element={<BookingDetailPage />} />
        <Route path="/calendar"              element={<CalendarPage />} />
        <Route path="/packages"              element={<PackagesPage />} />
        <Route path="/locations"             element={<LocationsPage />} />
        <Route path="/invoices"              element={<InvoicesPage />} />
        <Route path="/invoices/:id"          element={<InvoiceDetailPage />} />
        <Route path="/payments"             element={<PaymentsPage />} />
        <Route path="/projects"             element={<ProjectsPage />} />
        <Route path="/projects/:id"         element={<ProjectDetailPage />} />
        {/* /bookings/:id also shows project from booking perspective */}
        <Route path="/reports"              element={<ReportsPage />} />
        <Route path="/settings"             element={<SettingsPage />} />
        <Route path="/settings/service-types" element={<ServiceTypesPage />} />
      </Route>

      {/* ── Customer portal ──────────────────────────────────────────── */}
      <Route element={
        <ProtectedRoute requireCustomer>
          <CustomerLayout />
        </ProtectedRoute>
      }>
        <Route path="/customer/dashboard"          element={<CustomerDashboardPage />} />
        <Route path="/customer/bookings"           element={<CustomerBookingsPage />} />
        <Route path="/customer/bookings/:id"       element={<CustomerBookingDetailPage />} />
        <Route path="/customer/invoices"           element={<CustomerInvoicesPage />} />
        <Route path="/customer/invoices/:id"       element={<CustomerInvoiceDetailPage />} />
        <Route path="/customer/results"            element={<CustomerResultsPage />} />
      </Route>

      {/* ── Default redirect ─────────────────────────────────────────── */}
      <Route path="/" element={
        isAuthenticated()
          ? isAdmin()
            ? <Navigate to="/dashboard" replace />
            : <Navigate to="/customer/dashboard" replace />
          : <Navigate to="/login" replace />
      } />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
