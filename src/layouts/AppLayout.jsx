// src/layouts/AppLayout.jsx — Complete Phase 13 Sidebar
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'

const NAV = [
  {
    group: 'SETUP',
    items: [
      { to: '/setup',            icon: '🏗️', label: 'Initial Setup Wizard' },
    ],
  },
  {
    group: 'CORE',
    items: [
      { to: '/dashboard',        icon: '🏠', label: 'Dashboard' },
      { to: '/organization',     icon: '🏢', label: 'Organization' },
      { to: '/users',            icon: '👤', label: 'Users' },
      { to: '/roles',            icon: '🔐', label: 'Roles & Permissions' },
    ],
  },
  {
    group: 'FINANCE',
    items: [
      { to: '/accounts',         icon: '📒', label: 'Chart of Accounts' },
      { to: '/journals',         icon: '📔', label: 'Journal Entries' },
      { to: '/invoices',         icon: '🧾', label: 'Invoices, Bills & Payments' },
      { to: '/finance-reports',  icon: '📊', label: 'Financial Reports' },
    ],
  },
  {
    group: 'INVENTORY',
    items: [
      { to: '/inventory',        icon: '📦', label: 'Products & Stock' },
      { to: '/warehouses',       icon: '🏭', label: 'Warehouses' },
    ],
  },
  {
    group: 'PROCUREMENT',
    items: [
      { to: '/procurement',      icon: '🛒', label: 'Purchase Orders & GRN' },
      { to: '/rfqs',             icon: '📋', label: 'RFQs & Quotations' },
    ],
  },
  {
    group: 'SALES',
    items: [
      { to: '/sales',            icon: '💰', label: 'Sales & Invoicing' },
    ],
  },
  {
    group: 'HRMS',
    items: [
      { to: '/hrms',             icon: '👤', label: 'Employees' },
      { to: '/hrms',             icon: '🕐', label: 'Attendance' },
      { to: '/hrms',             icon: '💵', label: 'Payroll' },
      { to: '/leave-types',      icon: '📅', label: 'Leave Types' },
      { to: '/leave-apply',      icon: '✈️', label: 'Leave Applications' },
      { to: '/leave-balance',    icon: '⚖️', label: 'Leave Balances' },
    ],
  },
  {
    group: 'MANUFACTURING',
    items: [
      { to: '/manufacturing',    icon: '📋', label: 'Bill of Materials (BOM)' },
      { to: '/manufacturing',    icon: '🏭', label: 'Work Centers' },
      { to: '/manufacturing',    icon: '⚙️', label: 'Production Orders' },
      { to: '/manufacturing',    icon: '🔬', label: 'Quality Control' },
      { to: '/manufacturing',    icon: '📦', label: 'MRP Planning' },
    ],
  },
  {
    group: 'MAINTENANCE (CMMS)',
    items: [
      { to: '/cmms',             icon: '🏗️', label: 'Asset Registry' },
      { to: '/cmms',             icon: '🔧', label: 'Work Orders' },
      { to: '/cmms',             icon: '📅', label: 'PM Schedules' },
    ],
  },
  {
    group: 'HRMS GOVERNANCE',
    items: [
      { to: '/hrm/governance',     icon: '🎯', label: 'Recruitment (ATS)' },
      { to: '/hrm/governance',     icon: '📊', label: 'Performance Reviews' },
      { to: '/hrm/governance',     icon: '💰', label: 'Payroll Policy Engine' },
      { to: '/hrm/governance',     icon: '🧾', label: 'Tax Rules (Dynamic)' },
      { to: '/hrm/governance',     icon: '📈', label: 'Promotions & Demotions' },
      { to: '/hrm/governance',     icon: '🎓', label: 'Training & Certs' },
      { to: '/hrm/governance',     icon: '📋', label: 'HR Policies' },
      { to: '/hrm/governance',     icon: '📁', label: 'Employee Documents' },
    ],
  },
  {
    group: 'WORKFLOW',
    items: [
      { to: '/workflows',        icon: '🔄', label: 'Workflow Definitions' },
      { to: '/approvals',        icon: '✅', label: 'My Approvals' },
    ],
  },
  {
    group: 'ANALYTICS',
    items: [
      { to: '/analytics',        icon: '📊', label: 'BI Dashboard & KPIs' },
    ],
  },
  {
    group: 'MULTI-CURRENCY',
    items: [
      { to: '/currency',         icon: '💱', label: 'Exchange Rates & FX' },
    ],
  },
  {
    group: 'INTEGRATION HUB',
    items: [
      { to: '/gateway',          icon: '🔗', label: 'API Gateway & IoT' },
    ],
  },
  {
    group: 'PLATFORM ADMIN',
    items: [
      { to: '/platform/tenants',  icon: '🏗️', label: 'Tenant Management' },
      { to: '/platform/modules',  icon: '🧩', label: 'Module Activation' },
      { to: '/platform/fields',   icon: '🏷️', label: 'Dynamic Fields' },
      { to: '/platform/branding', icon: '🎨', label: 'Branding & White-Label' },
      { to: '/platform/settings', icon: '⚙️', label: 'System Settings' },
      { to: '/platform/portals',  icon: '🌐', label: 'Portal Access' },
    ],
  },
  {
    group: 'AUDIT',
    items: [
      { to: '/audit',            icon: '🔍', label: 'Audit Logs' },
    ],
  },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate          = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/login') }

  const Sidebar = ({ mobile = false }) => (
    <div className={`flex flex-col h-full bg-slate-900 text-white ${mobile ? 'w-72' : collapsed ? 'w-16' : 'w-64'} transition-all duration-200`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold flex-shrink-0">E</div>
        {(!collapsed || mobile) && (
          <div className="overflow-hidden">
            <div className="font-bold text-sm leading-tight">Enterprise ERP</div>
            <div className="text-xs text-slate-400">v13 · All Phases</div>
          </div>
        )}
        {!mobile && (
          <button className="ml-auto text-slate-400 hover:text-white" onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? '→' : '←'}
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2">
        {NAV.map((section) => (
          <div key={section.group}>
            {(!collapsed || mobile) && (
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider px-2 pt-4 pb-1">
                {section.group}
              </div>
            )}
            {section.items.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={() => mobile && setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }>
                <span className="text-base flex-shrink-0">{item.icon}</span>
                {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-slate-700 p-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {user?.name?.charAt(0) || 'U'}
          </div>
          {(!collapsed || mobile) && (
            <div className="flex-1 overflow-hidden">
              <div className="text-sm font-medium truncate">{user?.name || 'User'}</div>
              <div className="text-xs text-slate-400 truncate">{user?.email || ''}</div>
            </div>
          )}
          <button className="text-slate-400 hover:text-red-400 text-xs flex-shrink-0" onClick={handleLogout} title="Logout">
            ⎋
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-shrink-0 h-full">
        <Sidebar />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full"><Sidebar mobile /></div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-3 px-4 md:px-6 h-14 bg-white border-b border-gray-200 flex-shrink-0">
          <button className="md:hidden text-gray-500 hover:text-gray-700" onClick={() => setMobileOpen(true)}>
            ☰
          </button>
          <div className="flex-1" />
          <button
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
            onClick={() => navigate('/setup')}>
            🏗️ Setup Wizard
          </button>
          <span className="text-xs text-gray-400 hidden md:block">{user?.email}</span>
          <button className="text-sm text-red-500 hover:text-red-700" onClick={handleLogout}>Logout</button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
