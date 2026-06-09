// src/pages/hrms/HRMS.jsx
import { useState, useEffect } from 'react'
import api from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField } from '../../components/ui'

const TABS = [
  { id: 'employees',  label: '👤 Employees' },
  { id: 'attendance', label: '🕐 Attendance' },
  { id: 'payroll',    label: '💵 Payroll' },
  { id: 'shifts',     label: '📅 Shifts' },
]

function Employees({ companyId }) {
  const [employees, setEmployees] = useState([])
  const [modal,     setModal]     = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', employeeCode: '', designation: '', departmentId: '', hireDate: '', employmentType: 'FULL_TIME', basicSalary: '' })

  const load = () => api.get('/employees', { params: { companyId } }).then(r => setEmployees(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])
  const sf = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    try {
      await api.post('/employees', { companyId, ...form, basicSalary: form.basicSalary ? +form.basicSalary : null })
      setMsg({ type: 'success', text: 'Employee created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
  }

  const STATUS_COLOR = { ACTIVE:'badge-green', INACTIVE:'badge-gray', TERMINATED:'badge-red', ON_LEAVE:'badge-yellow', SUSPENDED:'badge-red' }

  const cols = [
    { key: 'employeeCode', label: 'Code', render: v => <code className="badge-gray">{v}</code> },
    { key: 'firstName',    label: 'Name', render: (v, r) => `${v} ${r.lastName}` },
    { key: 'email',        label: 'Email' },
    { key: 'designation',  label: 'Designation' },
    { key: 'employmentType', label: 'Type', render: v => <span className="badge-gray">{v}</span> },
    { key: 'status',       label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-green'}>{v||'ACTIVE'}</span> },
    { key: 'basicSalary',  label: 'Basic Salary', render: v => v ? `₦${Number(v).toLocaleString()}` : '—' },
    { key: 'hireDate',     label: 'Hire Date', render: v => v ? new Date(v).toLocaleDateString() : '—' },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Add Employee</button>
      </div>
      <DataTable columns={cols} data={employees} empty="No employees. Add your first employee to get started." />
      {modal === 'create' && (
        <Modal title="Add Employee" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="First Name" required><input className="input" value={form.firstName} onChange={sf('firstName')} required /></FormField>
              <FormField label="Last Name" required><input className="input" value={form.lastName} onChange={sf('lastName')} required /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Email" required><input type="email" className="input" value={form.email} onChange={sf('email')} required /></FormField>
              <FormField label="Phone"><input className="input" value={form.phone} onChange={sf('phone')} /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Employee Code" hint="e.g. EMP-001"><input className="input font-mono" value={form.employeeCode} onChange={sf('employeeCode')} /></FormField>
              <FormField label="Employment Type">
                <select className="input" value={form.employmentType} onChange={sf('employmentType')}>
                  {['FULL_TIME','PART_TIME','CONTRACT','INTERN'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Designation"><input className="input" value={form.designation} onChange={sf('designation')} placeholder="Software Engineer" /></FormField>
              <FormField label="Hire Date"><input type="date" className="input" value={form.hireDate} onChange={sf('hireDate')} /></FormField>
            </div>
            <FormField label="Basic Monthly Salary (₦)"><input type="number" className="input" value={form.basicSalary} onChange={sf('basicSalary')} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Employee</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Attendance({ companyId }) {
  const [records, setRecords] = useState([])
  const [date,    setDate]    = useState(new Date().toISOString().slice(0,10))

  useEffect(() => {
    if (companyId) api.get('/attendance', { params: { companyId, date } }).then(r => setRecords(r.data?.data || [])).catch(() => {})
  }, [companyId, date])

  const STATUS_COLOR = { PRESENT:'badge-green', ABSENT:'badge-red', LATE:'badge-yellow', HALF_DAY:'badge-blue', ON_LEAVE:'badge-purple' }

  return (
    <div>
      <div className="flex items-center gap-4 mb-4">
        <div className="form-group">
          <label className="label">Date</label>
          <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="grid grid-cols-5 gap-3 flex-1">
          {['PRESENT','ABSENT','LATE','HALF_DAY','ON_LEAVE'].map(s => (
            <div key={s} className="card p-3 text-center">
              <div className="text-lg font-bold text-gray-800">{records.filter(r => r.status === s).length}</div>
              <div className="text-xs text-gray-500">{s.replace('_',' ')}</div>
            </div>
          ))}
        </div>
      </div>
      <DataTable columns={[
        { key: 'employeeCode', label: 'Employee Code' },
        { key: 'employeeName', label: 'Name' },
        { key: 'checkIn',      label: 'Check In', render: v => v ? new Date(v).toLocaleTimeString() : '—' },
        { key: 'checkOut',     label: 'Check Out', render: v => v ? new Date(v).toLocaleTimeString() : '—' },
        { key: 'status',       label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-gray'}>{v}</span> },
        { key: 'hoursWorked',  label: 'Hours', render: v => v ? `${v}h` : '—' },
      ]} data={records} empty={`No attendance records for ${date}`} />
    </div>
  )
}

function Payroll({ companyId }) {
  const [payrolls, setPayrolls] = useState([])
  const [modal,    setModal]    = useState(null)
  const [running,  setRunning]  = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [period, setPeriod] = useState(new Date().toISOString().slice(0,7)) // YYYY-MM

  const load = () => api.get('/payroll', { params: { companyId } }).then(r => setPayrolls(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])

  const runPayroll = async () => {
    setRunning(true)
    try {
      await api.post('/payroll/run', { companyId, period })
      setMsg({ type: 'success', text: `Payroll processed for ${period}` })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
    finally { setRunning(false) }
  }

  const STATUS_COLOR = { DRAFT:'badge-gray', PROCESSING:'badge-yellow', POSTED:'badge-green', CANCELLED:'badge-red' }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex items-end gap-4 mb-4">
        <div className="form-group">
          <label className="label">Payroll Period</label>
          <input type="month" className="input" value={period} onChange={e => setPeriod(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={runPayroll} disabled={running}>
          {running ? '⏳ Processing…' : '▶ Run Payroll'}
        </button>
      </div>
      <DataTable columns={[
        { key: 'periodLabel',   label: 'Period' },
        { key: 'employeeCount', label: 'Employees' },
        { key: 'totalGross',    label: 'Total Gross', render: v => v ? `₦${v.toLocaleString()}` : '—' },
        { key: 'totalNet',      label: 'Total Net', render: v => v ? `₦${v.toLocaleString()}` : '—' },
        { key: 'totalTax',      label: 'Total PAYE', render: v => v ? `₦${v.toLocaleString()}` : '—' },
        { key: 'status',        label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-gray'}>{v}</span> },
        { key: 'processedAt',   label: 'Processed', render: v => v ? new Date(v).toLocaleDateString() : '—' },
      ]} data={payrolls} empty="No payroll runs yet. Select a period and click Run Payroll." />
    </div>
  )
}

export default function HRMS() {
  const [tab,       setTab]       = useState('employees')
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState('')

  useEffect(() => {
    api.get('/organizations/companies').then(r => {
      const cs = r.data?.data || []
      setCompanies(cs)
      if (cs.length > 0) setCompanyId(cs[0].id)
    }).catch(() => {})
  }, [])

  return (
    <div>
      <PageHeader title="HRMS" subtitle="Employees · Attendance · Payroll · Shifts" />
      <div className="flex items-end gap-4 mb-4">
        <div className="form-group">
          <label className="label">Company</label>
          <select className="input w-52" value={companyId} onChange={e => setCompanyId(e.target.value)}>
            <option value="">— Select —</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div className="flex gap-0.5 mb-6 border-b border-gray-200 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${tab===t.id?'border-blue-600 text-blue-700 bg-blue-50':'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {!companyId ? <div className="card p-12 text-center text-gray-400"><div className="text-5xl mb-2">👤</div><p>Select a company to view HR data.</p></div> : (
        <>
          {tab === 'employees'  && <Employees  companyId={companyId} />}
          {tab === 'attendance' && <Attendance companyId={companyId} />}
          {tab === 'payroll'    && <Payroll    companyId={companyId} />}
          {tab === 'shifts'     && <div className="card p-8 text-center text-gray-400"><div className="text-3xl mb-2">📅</div><p>Shift management — coming soon. Use the API directly: POST /api/shifts</p></div>}
        </>
      )}
    </div>
  )
}
