// src/pages/cmms/CMMS.jsx
import { useState, useEffect } from 'react'
import api from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField } from '../../components/ui'

const TABS = [
  { id: 'assets',    label: '🏗️ Assets' },
  { id: 'workorders', label: '🔧 Work Orders' },
  { id: 'schedules', label: '📅 Preventive Maintenance' },
  { id: 'spareparts', label: '⚙️ Spare Parts' },
]

function Assets({ companyId }) {
  const [items,  setItems]  = useState([])
  const [modal,  setModal]  = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name: '', assetCode: '', assetType: 'EQUIPMENT', location: '', purchaseCost: '', purchaseDate: '', manufacturer: '', model: '', serialNumber: '' })

  const load = () => api.get('/assets', { params: { companyId } }).then(r => setItems(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])
  const sf = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    try {
      await api.post('/assets', { companyId, ...form, purchaseCost: form.purchaseCost ? +form.purchaseCost : null })
      setMsg({ type: 'success', text: 'Asset registered.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
  }

  const TYPE_COLOR = { EQUIPMENT:'badge-blue', VEHICLE:'badge-yellow', BUILDING:'badge-purple', IT:'badge-gray', FURNITURE:'badge-gray' }
  const STATUS_COLOR = { ACTIVE:'badge-green', UNDER_MAINTENANCE:'badge-yellow', INACTIVE:'badge-gray', DISPOSED:'badge-red' }

  const cols = [
    { key: 'name',       label: 'Asset Name' },
    { key: 'assetCode',  label: 'Code', render: v => <code className="badge-gray">{v}</code> },
    { key: 'assetType',  label: 'Type', render: v => <span className={TYPE_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'location',   label: 'Location' },
    { key: 'status',     label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-green'}>{v||'ACTIVE'}</span> },
    { key: 'purchaseCost', label: 'Value', render: v => v ? `₦${v.toLocaleString()}` : '—' },
    { key: 'mtbf',       label: 'MTBF (hrs)', render: v => v || '—' },
    { key: 'mttr',       label: 'MTTR (hrs)', render: v => v || '—' },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Register Asset</button>
      </div>
      <DataTable columns={cols} data={items} empty="No assets registered" />
      {modal === 'create' && (
        <Modal title="Register Asset" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Asset Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
              <FormField label="Asset Code" required><input className="input font-mono" value={form.assetCode} onChange={sf('assetCode')} required placeholder="AST-001" /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Asset Type">
                <select className="input" value={form.assetType} onChange={sf('assetType')}>
                  {['EQUIPMENT','VEHICLE','BUILDING','IT','FURNITURE','OTHER'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField label="Location"><input className="input" value={form.location} onChange={sf('location')} placeholder="Factory Floor A" /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Manufacturer"><input className="input" value={form.manufacturer} onChange={sf('manufacturer')} /></FormField>
              <FormField label="Model / Serial No."><input className="input" value={form.model} onChange={sf('model')} /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Purchase Cost (₦)"><input type="number" className="input" value={form.purchaseCost} onChange={sf('purchaseCost')} /></FormField>
              <FormField label="Purchase Date"><input type="date" className="input" value={form.purchaseDate} onChange={sf('purchaseDate')} /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Register</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function WorkOrders({ companyId }) {
  const [items,  setItems]  = useState([])
  const [modal,  setModal]  = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ title: '', assetId: '', workOrderType: 'CORRECTIVE', priority: 'NORMAL', scheduledDate: '', description: '' })

  const load = () => api.get('/maintenance-work-orders', { params: { companyId } }).then(r => setItems(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])
  const sf = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    try {
      await api.post('/maintenance-work-orders', { companyId, ...form })
      setMsg({ type: 'success', text: 'Work order created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
  }

  const STATUS_COLOR = { OPEN:'badge-yellow', IN_PROGRESS:'badge-blue', COMPLETED:'badge-green', CANCELLED:'badge-red', ON_HOLD:'badge-gray' }
  const PRIORITY_COLOR = { LOW:'badge-gray', NORMAL:'badge-blue', HIGH:'badge-yellow', CRITICAL:'badge-red' }
  const TYPE_COLOR = { CORRECTIVE:'badge-red', PREVENTIVE:'badge-green', PREDICTIVE:'badge-blue', EMERGENCY:'badge-red' }

  const cols = [
    { key: 'woNumber',       label: 'WO #', render: v => <code className="text-xs">{v}</code> },
    { key: 'title',          label: 'Title' },
    { key: 'workOrderType',  label: 'Type', render: v => <span className={TYPE_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'priority',       label: 'Priority', render: v => <span className={PRIORITY_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'status',         label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-yellow'}>{v}</span> },
    { key: 'scheduledDate',  label: 'Scheduled', render: v => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'id', label: '', render: (id, row) => row.status === 'OPEN' && (
      <button className="btn-primary btn-sm" onClick={async () => { await api.patch(`/maintenance-work-orders/${id}/start`).catch(()=>{}); load() }}>Start</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Create Work Order</button>
      </div>
      <DataTable columns={cols} data={items} empty="No maintenance work orders" />
      {modal === 'create' && (
        <Modal title="Create Maintenance Work Order" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Title" required><input className="input" value={form.title} onChange={sf('title')} required /></FormField>
            <div className="form-grid">
              <FormField label="Work Order Type">
                <select className="input" value={form.workOrderType} onChange={sf('workOrderType')}>
                  {['CORRECTIVE','PREVENTIVE','PREDICTIVE','EMERGENCY','INSPECTION'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField label="Priority">
                <select className="input" value={form.priority} onChange={sf('priority')}>
                  {['LOW','NORMAL','HIGH','CRITICAL'].map(p => <option key={p}>{p}</option>)}
                </select>
              </FormField>
            </div>
            <FormField label="Scheduled Date"><input type="date" className="input" value={form.scheduledDate} onChange={sf('scheduledDate')} /></FormField>
            <FormField label="Description"><textarea className="input h-20" value={form.description} onChange={sf('description')} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function PMSchedules({ companyId }) {
  const [items,  setItems]  = useState([])
  const [modal,  setModal]  = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name: '', frequencyType: 'MONTHLY', frequencyValue: 1, description: '' })

  const load = () => api.get('/maintenance-schedules', { params: { companyId } }).then(r => setItems(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])
  const sf = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    try {
      await api.post('/maintenance-schedules', { companyId, ...form, frequencyValue: +form.frequencyValue })
      setMsg({ type: 'success', text: 'PM schedule created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
  }

  const cols = [
    { key: 'name',          label: 'Schedule Name' },
    { key: 'frequencyType', label: 'Frequency', render: (v, r) => `Every ${r.frequencyValue} ${v}` },
    { key: 'isActive',      label: 'Active', render: v => v ? '✅' : '—' },
    { key: 'nextDueDate',   label: 'Next Due', render: v => v ? new Date(v).toLocaleDateString() : '—' },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Add PM Schedule</button>
      </div>
      <DataTable columns={cols} data={items} empty="No preventive maintenance schedules" />
      {modal === 'create' && (
        <Modal title="Add PM Schedule" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Schedule Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
            <div className="form-grid">
              <FormField label="Frequency Type">
                <select className="input" value={form.frequencyType} onChange={sf('frequencyType')}>
                  {['DAILY','WEEKLY','MONTHLY','QUARTERLY','ANNUALLY','HOURLY'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField label="Every (n)"><input type="number" className="input" value={form.frequencyValue} onChange={sf('frequencyValue')} min="1" /></FormField>
            </div>
            <FormField label="Description"><textarea className="input h-16" value={form.description} onChange={sf('description')} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default function CMMS() {
  const [tab,       setTab]       = useState('assets')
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
      <PageHeader title="CMMS — Maintenance Management" subtitle="Assets · Work Orders · Preventive Maintenance · Spare Parts" />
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
      {!companyId ? <div className="card p-12 text-center text-gray-400"><div className="text-5xl mb-2">🔧</div><p>Select a company to view maintenance data.</p></div> : (
        <>
          {tab === 'assets'     && <Assets      companyId={companyId} />}
          {tab === 'workorders' && <WorkOrders  companyId={companyId} />}
          {tab === 'schedules'  && <PMSchedules companyId={companyId} />}
          {tab === 'spareparts' && <div className="card p-8 text-center text-gray-400"><div className="text-3xl mb-2">⚙️</div><p>Spare parts are tracked in the Inventory module under Products & Stock.</p></div>}
        </>
      )}
    </div>
  )
}
