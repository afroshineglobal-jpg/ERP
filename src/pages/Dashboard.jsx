// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { workflowApi, auditApi } from '../services/api'
import { Loading, StatusBadge } from '../components/ui'

function StatCard({ icon, label, value, to, color = 'blue' }) {
  const colors = {
    blue:   'bg-blue-50  border-blue-200  text-blue-700',
    green:  'bg-green-50 border-green-200 text-green-700',
    amber:  'bg-amber-50 border-amber-200 text-amber-700',
    purple: 'bg-purple-50 border-purple-200 text-purple-700',
  }
  return (
    <Link to={to} className={`card p-5 flex items-center gap-4 hover:shadow-md transition-shadow ${colors[color]} border`}>
      <span className="text-3xl">{icon}</span>
      <div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm font-medium opacity-80">{label}</div>
      </div>
    </Link>
  )
}

function QuickLink({ to, label, icon }) {
  return (
    <Link to={to} className="flex items-center gap-2 p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors text-sm">
      <span>{icon}</span><span className="font-medium text-gray-700">{label}</span>
    </Link>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [pending, setPending] = useState([])
  const [recentLogs, setRecentLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([
      workflowApi.myPending(),
      auditApi.list({ limit: 5 }),
    ]).then(([pendingRes, logsRes]) => {
      if (pendingRes.status === 'fulfilled') setPending(pendingRes.value?.data || [])
      if (logsRes.status === 'fulfilled')   setRecentLogs(logsRes.value?.data || [])
    }).finally(() => setLoading(false))
  }, [])

  return (
    <div>
      {/* Welcome */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Good day, {user?.firstName || 'Admin'} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">ERP Developer Testing Dashboard — All modules accessible from sidebar.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon="✅" label="Pending Approvals" value={pending.length}  to="/approvals" color="amber" />
        <StatCard icon="📦" label="Products"          value="→"              to="/products"  color="blue" />
        <StatCard icon="🛒" label="Purchase Orders"   value="→"              to="/purchase-orders" color="green" />
        <StatCard icon="🔍" label="Audit Logs"        value="→"              to="/audit"     color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Pending Approvals */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            ✅ My Pending Approvals
            {pending.length > 0 && (
              <span className="badge bg-amber-100 text-amber-700">{pending.length}</span>
            )}
          </h2>
          {loading ? <Loading /> : pending.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No pending approvals 🎉</p>
          ) : (
            <div className="space-y-2">
              {pending.slice(0, 5).map((item) => (
                <Link
                  key={item.stepId}
                  to={`/approvals?instanceId=${item.instance?.id}`}
                  className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors"
                >
                  <div>
                    <div className="font-medium text-sm text-gray-800">{item.stepName}</div>
                    <div className="text-xs text-gray-500">{item.instance?.workflow?.name} — {item.instance?.entityType}</div>
                  </div>
                  <span className="badge-yellow">Waiting</span>
                </Link>
              ))}
              {pending.length > 5 && (
                <Link to="/approvals" className="text-xs text-blue-600 hover:underline block text-center pt-1">
                  View all {pending.length} pending →
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-700 mb-4">📋 Recent Activity</h2>
          {loading ? <Loading /> : recentLogs.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No recent activity</p>
          ) : (
            <div className="space-y-2">
              {recentLogs.map((log) => (
                <div key={log.id} className="flex items-center gap-3 text-sm py-2 border-b border-gray-100 last:border-0">
                  <span className="w-16 flex-shrink-0">
                    <StatusBadge status={log.action?.toLowerCase()} />
                  </span>
                  <span className="text-gray-600 flex-1 truncate">{log.entityName} — {log.module}</span>
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Links */}
      <div className="card p-5 mt-6">
        <h2 className="font-semibold text-gray-700 mb-4">⚡ Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <QuickLink to="/users"          label="Create User"    icon="👤" />
          <QuickLink to="/accounts"       label="Add Account"    icon="📒" />
          <QuickLink to="/products"       label="Add Product"    icon="📦" />
          <QuickLink to="/requisitions"   label="New PR"         icon="📋" />
          <QuickLink to="/workflows"      label="New Workflow"   icon="⚙️" />
          <QuickLink to="/audit"          label="View Audit"     icon="🔍" />
          <QuickLink to="/stock-moves"    label="Stock Move"     icon="🔄" />
          <QuickLink to="/invoices"       label="New Invoice"    icon="🧾" />
          <QuickLink to="/purchase-orders" label="New PO"        icon="🛒" />
          <QuickLink to="/approvals"      label="Approvals"      icon="✅" />
          <QuickLink to="/fin-reports"    label="Reports"        icon="📊" />
          <QuickLink to="/journals"       label="New Journal"    icon="📔" />
        </div>
      </div>
    </div>
  )
}
