// src/pages/audit/AuditLogs.jsx
import { useState, useEffect } from 'react'
import { auditApi } from '../../services/api'
import { Alert, PageHeader, DataTable, StatusBadge, Loading, Pagination } from '../../components/ui'

const MODULES = ['auth', 'users', 'roles', 'org', 'workflow', 'finance', 'inventory', 'procurement', 'audit']
const ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'APPROVE', 'REJECT', 'TRIGGER']

export default function AuditLogs() {
  const [logs,    setLogs]    = useState([])
  const [loading, setLoading] = useState(true)
  const [total,   setTotal]   = useState(0)
  const [page,    setPage]    = useState(1)
  const [detail,  setDetail]  = useState(null)
  const [msg, setMsg]         = useState('')
  const [filters, setFilters] = useState({
    module: '', action: '', userId: '', dateFrom: '', dateTo: '', entityId: '',
  })

  const load = async (p = page) => {
    setLoading(true)
    try {
      const params = { page: p, limit: 50, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) }
      const res = await auditApi.list(params)
      setLogs(res.data || [])
      setTotal(res.meta?.pagination?.total || 0)
    } catch (e) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load(1) }, [])

  const handleFilter = () => { setPage(1); load(1) }
  const clearFilters = () => { setFilters({ module: '', action: '', userId: '', dateFrom: '', dateTo: '', entityId: '' }); setPage(1); load(1) }

  const sf = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))

  const ACTION_COLORS = {
    CREATE: 'badge-green', UPDATE: 'badge-blue', DELETE: 'badge-red',
    LOGIN: 'badge-green', LOGOUT: 'badge-gray', APPROVE: 'badge-green',
    REJECT: 'badge-red', TRIGGER: 'badge-blue',
  }

  const cols = [
    { key: 'createdAt', label: 'Time',   render: (v) => new Date(v).toLocaleString() },
    { key: 'action',    label: 'Action', render: (v) => <span className={ACTION_COLORS[v] || 'badge-gray'}>{v}</span> },
    { key: 'userEmail', label: 'User' },
    { key: 'module',    label: 'Module', render: (v) => <span className="badge-blue">{v}</span> },
    { key: 'entityName',label: 'Entity' },
    { key: 'entityId',  label: 'Entity ID', render: (v) => v ? v.slice(0, 8) + '…' : '—' },
    { key: 'ipAddress', label: 'IP' },
    { key: 'id',        label: 'Detail', render: (_, row) => (
      <button className="btn-ghost btn-sm" onClick={() => setDetail(row)}>View</button>
    )},
  ]

  return (
    <div>
      <Alert type="error" msg={msg} onClose={() => setMsg('')} />
      <PageHeader title="Audit Logs" subtitle={`${total} total records`} />

      {/* Filters */}
      <div className="card p-4 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-3">
          <div className="form-group">
            <label className="label">Module</label>
            <select className="input" value={filters.module} onChange={sf('module')}>
              <option value="">All</option>
              {MODULES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Action</label>
            <select className="input" value={filters.action} onChange={sf('action')}>
              <option value="">All</option>
              {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">User ID</label>
            <input className="input" placeholder="UUID…" value={filters.userId} onChange={sf('userId')} />
          </div>
          <div className="form-group">
            <label className="label">Entity ID</label>
            <input className="input" placeholder="UUID…" value={filters.entityId} onChange={sf('entityId')} />
          </div>
          <div className="form-group">
            <label className="label">From</label>
            <input type="date" className="input" value={filters.dateFrom} onChange={sf('dateFrom')} />
          </div>
          <div className="form-group">
            <label className="label">To</label>
            <input type="date" className="input" value={filters.dateTo} onChange={sf('dateTo')} />
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-primary btn-sm" onClick={handleFilter}>🔍 Filter</button>
          <button className="btn-ghost btn-sm" onClick={clearFilters}>Clear</button>
        </div>
      </div>

      <DataTable columns={cols} data={logs} loading={loading} />
      <Pagination page={page} totalPages={Math.ceil(total / 50)} onChange={(p) => { setPage(p); load(p) }} />

      {/* Detail Modal */}
      {detail && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Audit Log Detail</h3>
              <button onClick={() => setDetail(null)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm mb-4">
              {[
                ['Action',      detail.action],
                ['Module',      detail.module],
                ['Entity',      detail.entityName],
                ['Entity ID',   detail.entityId],
                ['User Email',  detail.userEmail],
                ['IP Address',  detail.ipAddress],
                ['Time',        new Date(detail.createdAt).toLocaleString()],
              ].map(([k, v]) => (
                <div key={k}><span className="label">{k}</span><span>{v || '—'}</span></div>
              ))}
            </div>
            {detail.oldValue && (
              <div className="mb-3">
                <div className="label">Before Change</div>
                <pre className="bg-red-50 text-red-800 p-3 rounded text-xs overflow-x-auto">{JSON.stringify(detail.oldValue, null, 2)}</pre>
              </div>
            )}
            {detail.newValue && (
              <div className="mb-3">
                <div className="label">After Change</div>
                <pre className="bg-green-50 text-green-800 p-3 rounded text-xs overflow-x-auto">{JSON.stringify(detail.newValue, null, 2)}</pre>
              </div>
            )}
            {detail.metadata && (
              <div>
                <div className="label">Metadata</div>
                <pre className="bg-gray-50 p-3 rounded text-xs overflow-x-auto">{JSON.stringify(detail.metadata, null, 2)}</pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
