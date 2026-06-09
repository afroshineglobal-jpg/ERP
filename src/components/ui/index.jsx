// src/components/ui/index.jsx

export function Alert({ type = 'error', msg, onClose }) {
  if (!msg) return null
  const styles = {
    error:   'bg-red-50   border-red-300   text-red-800',
    success: 'bg-green-50 border-green-300 text-green-800',
    info:    'bg-blue-50  border-blue-300  text-blue-800',
    warning: 'bg-amber-50 border-amber-300 text-amber-800',
  }
  return (
    <div className={`flex items-start gap-2 p-3 border rounded mb-4 text-sm ${styles[type]}`}>
      <span className="flex-1">{msg}</span>
      {onClose && (
        <button onClick={onClose} className="text-current opacity-60 hover:opacity-100 font-bold">×</button>
      )}
    </div>
  )
}

export function Spinner({ size = 'md' }) {
  const sz = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' }[size]
  return (
    <div className={`${sz} border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin`} />
  )
}

export function Loading({ label = 'Loading...' }) {
  return (
    <div className="flex items-center gap-3 py-10 justify-center text-gray-500">
      <Spinner /> <span>{label}</span>
    </div>
  )
}

export function EmptyState({ label = 'No records found' }) {
  return (
    <div className="text-center py-12 text-gray-400">
      <div className="text-4xl mb-2">📭</div>
      <div>{label}</div>
    </div>
  )
}

export function StatusBadge({ status }) {
  if (!status) return null
  const map = {
    active: 'badge-green', approved: 'badge-green', posted: 'badge-green',
    matched: 'badge-green', done: 'badge-green', paid: 'badge-green',
    draft: 'badge-gray', pending: 'badge-yellow', submitted: 'badge-yellow',
    in_progress: 'badge-blue', waiting: 'badge-blue',
    rejected: 'badge-red', cancelled: 'badge-red', void: 'badge-red',
    partially_paid: 'badge-yellow', partially_received: 'badge-yellow',
    mismatch: 'badge-red', price_mismatch: 'badge-red',
  }
  const cls = map[status?.toLowerCase()] || 'badge-gray'
  return <span className={cls}>{status}</span>
}

export function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-lg shadow-xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="font-semibold text-gray-800">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
        </div>
        <div className="overflow-y-auto p-6 flex-1">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmModal({ msg, onConfirm, onCancel }) {
  return (
    <Modal title="Confirm Action" onClose={onCancel}>
      <p className="text-gray-700 mb-6">{msg}</p>
      <div className="flex gap-3 justify-end">
        <button className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn-danger" onClick={onConfirm}>Confirm</button>
      </div>
    </Modal>
  )
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold text-gray-800">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function DataTable({ columns, data, loading, empty = 'No records found' }) {
  if (loading) return <Loading />
  if (!data?.length) return <EmptyState label={empty} />
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key}>
                  {c.render ? c.render(row[c.key], row) : row[c.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function FormField({ label, required, children, hint }) {
  return (
    <div className="form-group">
      <label className="label">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && <span className="text-xs text-gray-400 mt-1">{hint}</span>}
    </div>
  )
}

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center gap-2 mt-4 justify-end text-sm">
      <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Prev</button>
      <span className="text-gray-500">Page {page} of {totalPages}</span>
      <button className="btn-ghost btn-sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next →</button>
    </div>
  )
}
