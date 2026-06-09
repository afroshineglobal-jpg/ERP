// src/routes/AppRouter.jsx
import { Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { useAuth } from '../hooks/useAuth'

function Spinner() {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', color:'#6b7280' }}>
      <span style={{ marginRight:'8px', fontSize:'24px' }}>⏳</span> Loading…
    </div>
  )
}

// ── Lazy pages ──────────────────────────────────────────────────
const Login          = lazy(() => import('../pages/auth/Login'))
const AppLayout      = lazy(() => import('../layouts/AppLayout'))
const Dashboard      = lazy(() => import('../pages/Dashboard'))
const SetupWizard    = lazy(() => import('../pages/setup/SetupWizard'))
const Users          = lazy(() => import('../pages/core/Users'))
const Roles          = lazy(() => import('../pages/core/Roles'))
const Organization   = lazy(() => import('../pages/core/Organization'))
const Accounts       = lazy(() => import('../pages/finance/Accounts'))
const InvoicesBills  = lazy(() => import('../pages/finance/InvoicesBillsPayments'))
const FinReports     = lazy(() => import('../pages/finance/Reports'))
const Inventory      = lazy(() => import('../pages/inventory/Inventory'))
const Warehouses     = lazy(() => import('../pages/inventory/Warehouses'))
const Procurement    = lazy(() => import('../pages/procurement/Procurement'))
const RFQs           = lazy(() => import('../pages/procurement/RFQs'))
const Sales          = lazy(() => import('../pages/sales/Sales'))
const Workflows      = lazy(() => import('../pages/workflow/Workflows'))
const Approvals      = lazy(() => import('../pages/workflow/Approvals'))
const Analytics      = lazy(() => import('../pages/analytics/Analytics'))
const AuditLogs      = lazy(() => import('../pages/audit/AuditLogs'))
const Currency       = lazy(() => import('../pages/currency/Currency'))
const Gateway        = lazy(() => import('../pages/gateway/Gateway'))
const HRMGovernance  = lazy(() => import('../pages/hrm/HRMGovernance'))
const Manufacturing  = lazy(() => import('../pages/manufacturing/Manufacturing'))
const CMMS           = lazy(() => import('../pages/cmms/CMMS'))
const HRMS           = lazy(() => import('../pages/hrms/HRMS'))

// Named exports
const LeaveTypes     = lazy(() => import('../pages/leave/Leave').then(m => ({ default: m.LeaveTypes })))
const LeaveApply     = lazy(() => import('../pages/leave/Leave').then(m => ({ default: m.LeaveApplications })))
const LeaveBalance   = lazy(() => import('../pages/leave/Leave').then(m => ({ default: m.LeaveBalance })))
const Tenants        = lazy(() => import('../pages/platform/Platform').then(m => ({ default: m.Tenants })))
const DynFields      = lazy(() => import('../pages/platform/Platform').then(m => ({ default: m.DynamicFields })))
const Branding       = lazy(() => import('../pages/platform/Platform').then(m => ({ default: m.Branding })))
const SysSettings    = lazy(() => import('../pages/platform/Platform').then(m => ({ default: m.SystemSettings })))
const Portals        = lazy(() => import('../pages/platform/Platform').then(m => ({ default: m.PortalAccess })))

// ── Wrappers ───────────────────────────────────────────────────
const P = ({ children }) => <Suspense fallback={<Spinner />}>{children}</Suspense>

// PrivateRoute: waits for auth loading before deciding
function PrivateRoute({ children }) {
  const { user, loading } = useAuth()

  // Still rehydrating from localStorage — show spinner, don't redirect yet
  if (loading) return <Spinner />

  // Auth check complete — no user means go to login
  if (!user) return <Navigate to="/login" replace />

  return children
}

// PublicRoute: if already logged in, skip login page
function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (user)   return <Navigate to="/dashboard" replace />
  return children
}

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><P><Login /></P></PublicRoute>} />

      {/* Setup wizard — auth required but no shell */}
      <Route path="/setup" element={<PrivateRoute><P><SetupWizard /></P></PrivateRoute>} />

      {/* Main shell */}
      <Route path="/" element={<PrivateRoute><P><AppLayout /></P></PrivateRoute>}>
        <Route index                   element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"        element={<P><Dashboard /></P>} />
        <Route path="users"            element={<P><Users /></P>} />
        <Route path="roles"            element={<P><Roles /></P>} />
        <Route path="organization"     element={<P><Organization /></P>} />
        <Route path="accounts"         element={<P><Accounts /></P>} />
        <Route path="journals"         element={<P><Accounts /></P>} />
        <Route path="invoices"         element={<P><InvoicesBills /></P>} />
        <Route path="finance-reports"  element={<P><FinReports /></P>} />
        <Route path="inventory"        element={<P><Inventory /></P>} />
        <Route path="warehouses"       element={<P><Warehouses /></P>} />
        <Route path="procurement"      element={<P><Procurement /></P>} />
        <Route path="rfqs"             element={<P><RFQs /></P>} />
        <Route path="sales"            element={<P><Sales /></P>} />
        <Route path="workflows"        element={<P><Workflows /></P>} />
        <Route path="approvals"        element={<P><Approvals /></P>} />
        <Route path="leave-types"      element={<P><LeaveTypes /></P>} />
        <Route path="leave-apply"      element={<P><LeaveApply /></P>} />
        <Route path="leave-balance"    element={<P><LeaveBalance /></P>} />
        <Route path="analytics"        element={<P><Analytics /></P>} />
        <Route path="currency"         element={<P><Currency /></P>} />
        <Route path="gateway"          element={<P><Gateway /></P>} />
        <Route path="hrm/governance"   element={<P><HRMGovernance /></P>} />
        <Route path="manufacturing"    element={<P><Manufacturing /></P>} />
        <Route path="cmms"             element={<P><CMMS /></P>} />
        <Route path="hrms"             element={<P><HRMS /></P>} />
        <Route path="platform/tenants"  element={<P><Tenants /></P>} />
        <Route path="platform/modules"  element={<P><Tenants /></P>} />
        <Route path="platform/fields"   element={<P><DynFields /></P>} />
        <Route path="platform/branding" element={<P><Branding /></P>} />
        <Route path="platform/settings" element={<P><SysSettings /></P>} />
        <Route path="platform/portals"  element={<P><Portals /></P>} />
        <Route path="audit"             element={<P><AuditLogs /></P>} />
        <Route path="*"                 element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}
