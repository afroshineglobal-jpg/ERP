// src/pages/leave/Leave.jsx
// Leave Management — stores locally + calls workflow API for approval chain
import { useState, useEffect } from 'react'
import { workflowApi, orgApi, usersApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField } from '../../components/ui'

// ─────────────────────────────────────────────────────────────────
// LEAVE TYPES
// ─────────────────────────────────────────────────────────────────
export function LeaveTypes() {
  const [types,  setTypes]  = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('erp_leave_types') || JSON.stringify(DEFAULT_TYPES)) } catch { return DEFAULT_TYPES }
  })
  const [modal,  setModal]  = useState(false)
  const [msg,    setMsg]    = useState({ type: '', text: '' })
  const [form,   setForm]   = useState({ name: '', code: '', daysAllowed: 14, isPaid: true, carryForward: false, requiresApproval: true, description: '' })

  const save = (updated) => { setTypes(updated); sessionStorage.setItem('erp_leave_types', JSON.stringify(updated)) }
  const sf   = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const handleCreate = (e) => {
    e.preventDefault()
    save([...types, { ...form, id: Date.now().toString(), daysAllowed: Number(form.daysAllowed) }])
    setMsg({ type: 'success', text: 'Leave type created' })
    setModal(false)
  }

  const cols = [
    { key: 'code',           label: 'Code' },
    { key: 'name',           label: 'Leave Type' },
    { key: 'daysAllowed',    label: 'Days/Year' },
    { key: 'isPaid',         label: 'Paid', render: (v) => <StatusBadge status={v ? 'paid' : 'unpaid'} /> },
    { key: 'carryForward',   label: 'Carry Forward', render: (v) => v ? '✅' : '—' },
    { key: 'requiresApproval', label: 'Needs Approval', render: (v) => v ? '✅' : '—' },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Leave Types"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Leave Type</button>}
      />
      <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-700">
        ℹ️ Leave types stored in session. Integrate with a dedicated HRMS API to persist.
      </div>
      <DataTable columns={cols} data={types} />

      {modal && (
        <Modal title="Create Leave Type" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Type Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
              <FormField label="Code" required hint="e.g. ANNUAL, SICK, MATERNITY"><input className="input" value={form.code} onChange={sf('code')} required /></FormField>
            </div>
            <FormField label="Days Allowed per Year" required>
              <input type="number" className="input" min="1" value={form.daysAllowed} onChange={sf('daysAllowed')} required />
            </FormField>
            <FormField label="Description"><input className="input" value={form.description} onChange={sf('description')} /></FormField>
            <div className="grid grid-cols-3 gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isPaid} onChange={sf('isPaid')} />
                Paid Leave
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.carryForward} onChange={sf('carryForward')} />
                Carry Forward
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.requiresApproval} onChange={sf('requiresApproval')} />
                Needs Approval
              </label>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

const DEFAULT_TYPES = [
  { id: '1', code: 'ANNUAL', name: 'Annual Leave', daysAllowed: 20, isPaid: true, carryForward: true, requiresApproval: true },
  { id: '2', code: 'SICK',   name: 'Sick Leave',   daysAllowed: 10, isPaid: true, carryForward: false, requiresApproval: false },
  { id: '3', code: 'MAT',    name: 'Maternity Leave', daysAllowed: 90, isPaid: true, carryForward: false, requiresApproval: true },
]

// ─────────────────────────────────────────────────────────────────
// LEAVE APPLICATIONS
// ─────────────────────────────────────────────────────────────────
export function LeaveApplications() {
  const [applications, setApplications] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('erp_leave_apps') || '[]') } catch { return [] }
  })
  const [leaveTypes, setLeaveTypes] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('erp_leave_types') || JSON.stringify(DEFAULT_TYPES)) } catch { return DEFAULT_TYPES }
  })
  const [companies, setCompanies] = useState([])
  const [modal,     setModal]     = useState(false)
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [form, setForm]           = useState({
    employeeName: '', employeeId: '', leaveTypeId: '',
    startDate: '', endDate: '', reason: '', companyId: '',
  })

  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
  }, [])

  const save = (updated) => { setApplications(updated); sessionStorage.setItem('erp_leave_apps', JSON.stringify(updated)) }
  const sf   = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const calcDays = (start, end) => {
    if (!start || !end) return 0
    const diff = new Date(end) - new Date(start)
    return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    const days = calcDays(form.startDate, form.endDate)
    if (days <= 0) { setMsg({ type: 'error', text: 'End date must be after start date' }); return }

    const type = leaveTypes.find((t) => t.id === form.leaveTypeId)
    const app = {
      ...form, id: Date.now().toString(),
      status: type?.requiresApproval ? 'pending' : 'approved',
      days, leaveTypeName: type?.name,
      submittedAt: new Date().toISOString(),
    }
    save([...applications, app])

    // Trigger workflow if approval needed
    if (type?.requiresApproval && form.companyId) {
      try {
        await workflowApi.trigger({
          module:      'hrms',
          triggerEvent: 'LEAVE_REQUESTED',
          entityId:    app.id,
          entityType:  'LEAVE_REQUEST',
          data:        { days, leaveType: type.code, employeeName: form.employeeName },
        })
        setMsg({ type: 'success', text: 'Leave application submitted. Workflow triggered for approval.' })
      } catch {
        setMsg({ type: 'success', text: 'Leave application submitted (workflow trigger skipped — configure HRMS workflow first).' })
      }
    } else {
      setMsg({ type: 'success', text: `Leave ${type?.requiresApproval ? 'submitted for approval' : 'auto-approved'}.` })
    }
    setModal(false)
  }

  const updateStatus = (id, status) => {
    save(applications.map((a) => a.id === id ? { ...a, status } : a))
    setMsg({ type: 'success', text: `Application ${status}` })
  }

  const STATUS_COLORS = { pending: 'badge-yellow', approved: 'badge-green', rejected: 'badge-red', cancelled: 'badge-gray' }

  const cols = [
    { key: 'employeeName', label: 'Employee' },
    { key: 'leaveTypeName', label: 'Leave Type' },
    { key: 'startDate',    label: 'From', render: (v) => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'endDate',      label: 'To',   render: (v) => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'days',         label: 'Days' },
    { key: 'status',       label: 'Status', render: (v) => <span className={STATUS_COLORS[v] || 'badge-gray'}>{v?.toUpperCase()}</span> },
    {
      key: 'id', label: 'Actions', render: (id, row) => row.status === 'pending' && (
        <div className="flex gap-2">
          <button className="btn-success btn-sm" onClick={() => updateStatus(id, 'approved')}>✓ Approve</button>
          <button className="btn-danger btn-sm"  onClick={() => updateStatus(id, 'rejected')}>✗ Reject</button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Leave Applications"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Apply for Leave</button>}
      />
      <DataTable columns={cols} data={applications} empty="No leave applications yet" />

      {modal && (
        <Modal title="Apply for Leave" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Employee Name" required><input className="input" value={form.employeeName} onChange={sf('employeeName')} required /></FormField>
              <FormField label="Employee ID" hint="UUID for workflow integration"><input className="input" value={form.employeeId} onChange={sf('employeeId')} /></FormField>
            </div>
            <FormField label="Leave Type" required>
              <select className="input" value={form.leaveTypeId} onChange={sf('leaveTypeId')} required>
                <option value="">— Select —</option>
                {leaveTypes.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.daysAllowed} days/yr)</option>)}
              </select>
            </FormField>
            <FormField label="Company (for Workflow)" hint="Select to trigger approval workflow">
              <select className="input" value={form.companyId} onChange={sf('companyId')}>
                <option value="">— No Workflow —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Start Date" required><input type="date" className="input" value={form.startDate} onChange={sf('startDate')} required /></FormField>
              <FormField label="End Date" required><input type="date" className="input" value={form.endDate} onChange={sf('endDate')} required /></FormField>
            </div>
            {form.startDate && form.endDate && (
              <div className="p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                Duration: <strong>{calcDays(form.startDate, form.endDate)} days</strong>
              </div>
            )}
            <FormField label="Reason" required>
              <textarea className="input h-20" value={form.reason} onChange={sf('reason')} required />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Submit Application</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// LEAVE BALANCE
// ─────────────────────────────────────────────────────────────────
export function LeaveBalance() {
  const applications = JSON.parse(sessionStorage.getItem('erp_leave_apps') || '[]')
  const leaveTypes   = JSON.parse(sessionStorage.getItem('erp_leave_types') || JSON.stringify(DEFAULT_TYPES))

  // Compute balances per employee per leave type
  const byEmployee = applications.reduce((acc, app) => {
    if (app.status !== 'approved') return acc
    const key = app.employeeName || 'Unknown'
    acc[key] = acc[key] || {}
    acc[key][app.leaveTypeName] = (acc[key][app.leaveTypeName] || 0) + Number(app.days)
    return acc
  }, {})

  const employees = Object.keys(byEmployee)

  return (
    <div>
      <PageHeader title="Leave Balance Summary" />
      {employees.length === 0 ? (
        <div className="card p-10 text-center text-gray-400">
          <div className="text-4xl mb-2">📅</div>
          <p>No approved leave applications yet. Approve some leaves to see balances.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {employees.map((emp) => (
            <div key={emp} className="card p-4">
              <div className="font-semibold text-gray-800 mb-3">👤 {emp}</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {leaveTypes.map((type) => {
                  const taken    = byEmployee[emp][type.name] || 0
                  const remaining = type.daysAllowed - taken
                  return (
                    <div key={type.id} className={`p-3 rounded border text-sm ${remaining < 3 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="text-xs text-gray-500 mb-1">{type.name}</div>
                      <div className="font-bold text-lg">{remaining}</div>
                      <div className="text-xs text-gray-400">of {type.daysAllowed} remaining</div>
                      {taken > 0 && <div className="text-xs text-orange-600 mt-1">Used: {taken} days</div>}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
