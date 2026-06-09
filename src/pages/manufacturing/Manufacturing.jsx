// src/pages/manufacturing/Manufacturing.jsx
import { useState, useEffect } from 'react'
import api from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField, Loading } from '../../components/ui'

const TABS = [
  { id: 'bom',        label: '📋 Bill of Materials' },
  { id: 'workcenters', label: '🏭 Work Centers' },
  { id: 'production', label: '⚙️ Production Orders' },
  { id: 'quality',    label: '🔬 Quality Control' },
  { id: 'mrp',        label: '📦 MRP Planning' },
]

function BOM({ companyId }) {
  const [boms,   setBoms]  = useState([])
  const [modal,  setModal] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name: '', productCode: '', version: '1.0', description: '', components: [{ materialCode: '', description: '', quantity: 1, unit: 'PCS' }] })

  const load = () => api.get('/boms', { params: { companyId } }).then(r => setBoms(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])
  const sf = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    try {
      await api.post('/boms', { companyId, ...form })
      setMsg({ type: 'success', text: 'BOM created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
  }

  const cols = [
    { key: 'name',        label: 'BOM Name' },
    { key: 'productCode', label: 'Product Code' },
    { key: 'version',     label: 'Version' },
    { key: 'status',      label: 'Status', render: v => <span className={v==='ACTIVE'?'badge-green':v==='DRAFT'?'badge-yellow':'badge-gray'}>{v}</span> },
    { key: 'createdAt',   label: 'Created', render: v => new Date(v).toLocaleDateString() },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Create BOM</button>
      </div>
      <DataTable columns={cols} data={boms} empty="No Bills of Materials yet" />
      {modal === 'create' && (
        <Modal title="Create Bill of Materials" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="BOM Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
              <FormField label="Product Code" required><input className="input" value={form.productCode} onChange={sf('productCode')} required /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Version"><input className="input" value={form.version} onChange={sf('version')} /></FormField>
              <FormField label="Description"><input className="input" value={form.description} onChange={sf('description')} /></FormField>
            </div>
            <div className="font-semibold text-sm text-gray-700 mb-2">Components / Materials</div>
            {form.components.map((c, i) => (
              <div key={i} className="flex gap-2 items-center bg-gray-50 p-2 rounded">
                <input className="input w-28" placeholder="Code" value={c.materialCode} onChange={e => { const n=[...form.components]; n[i].materialCode=e.target.value; setForm(f=>({...f,components:n})) }} />
                <input className="input flex-1" placeholder="Description" value={c.description} onChange={e => { const n=[...form.components]; n[i].description=e.target.value; setForm(f=>({...f,components:n})) }} />
                <input type="number" className="input w-20" placeholder="Qty" value={c.quantity} min="0.01" step="0.01" onChange={e => { const n=[...form.components]; n[i].quantity=+e.target.value; setForm(f=>({...f,components:n})) }} />
                <select className="input w-20" value={c.unit} onChange={e => { const n=[...form.components]; n[i].unit=e.target.value; setForm(f=>({...f,components:n})) }}>
                  {['PCS','KG','L','M','M2','M3','HR'].map(u => <option key={u}>{u}</option>)}
                </select>
                <button type="button" className="text-red-400 font-bold" onClick={() => setForm(f => ({ ...f, components: f.components.filter((_,j)=>j!==i) }))}>×</button>
              </div>
            ))}
            <button type="button" className="btn-ghost btn-sm" onClick={() => setForm(f => ({ ...f, components: [...f.components, { materialCode:'', description:'', quantity:1, unit:'PCS' }] }))}>+ Add Component</button>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create BOM</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function WorkCenters({ companyId }) {
  const [items,  setItems]  = useState([])
  const [modal,  setModal]  = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name: '', code: '', costPerHour: '', capacity: 1, unit: 'HOURS' })

  const load = () => api.get('/work-centers', { params: { companyId } }).then(r => setItems(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])
  const sf = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    try {
      await api.post('/work-centers', { companyId, ...form, costPerHour: +form.costPerHour, capacity: +form.capacity })
      setMsg({ type: 'success', text: 'Work center created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
  }

  const cols = [
    { key: 'name',         label: 'Work Center' },
    { key: 'code',         label: 'Code', render: v => <code className="badge-gray">{v}</code> },
    { key: 'capacity',     label: 'Capacity', render: (v, r) => `${v} ${r.unit || 'hrs'}/day` },
    { key: 'costPerHour',  label: 'Cost/Hr', render: v => v ? `₦${v.toLocaleString()}` : '—' },
    { key: 'status',       label: 'Status', render: v => <span className={v==='ACTIVE'?'badge-green':'badge-gray'}>{v||'ACTIVE'}</span> },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Add Work Center</button>
      </div>
      <DataTable columns={cols} data={items} empty="No work centers defined" />
      {modal === 'create' && (
        <Modal title="Add Work Center" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
              <FormField label="Code" required><input className="input font-mono" value={form.code} onChange={sf('code')} required placeholder="WC-001" /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Capacity / Day"><input type="number" className="input" value={form.capacity} onChange={sf('capacity')} /></FormField>
              <FormField label="Cost per Hour (₦)"><input type="number" className="input" value={form.costPerHour} onChange={sf('costPerHour')} /></FormField>
            </div>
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

function ProductionOrders({ companyId }) {
  const [orders, setOrders] = useState([])
  const [modal,  setModal]  = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ productCode: '', bomId: '', quantity: 1, scheduledStart: '', scheduledEnd: '', priority: 'NORMAL' })

  const load = () => api.get('/production-orders', { params: { companyId } }).then(r => setOrders(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])
  const sf = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    try {
      await api.post('/production-orders', { companyId, ...form, quantity: +form.quantity })
      setMsg({ type: 'success', text: 'Production order created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
  }

  const STATUS_COLOR = { DRAFT:'badge-gray', PLANNED:'badge-yellow', IN_PROGRESS:'badge-blue', COMPLETED:'badge-green', CANCELLED:'badge-red' }
  const PRIORITY_COLOR = { LOW:'badge-gray', NORMAL:'badge-blue', HIGH:'badge-yellow', URGENT:'badge-red' }

  const cols = [
    { key: 'orderNumber',    label: 'Order #', render: v => <code className="text-xs">{v}</code> },
    { key: 'productCode',    label: 'Product' },
    { key: 'quantity',       label: 'Qty' },
    { key: 'priority',       label: 'Priority', render: v => <span className={PRIORITY_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'status',         label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'scheduledStart', label: 'Start', render: v => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'scheduledEnd',   label: 'End',   render: v => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'id', label: '', render: (id, row) => row.status === 'PLANNED' && (
      <button className="btn-primary btn-sm" onClick={async () => { await api.post(`/production-orders/${id}/start`).catch(()=>{}); load() }}>Start</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Create Production Order</button>
      </div>
      <DataTable columns={cols} data={orders} empty="No production orders" />
      {modal === 'create' && (
        <Modal title="Create Production Order" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Product Code" required><input className="input" value={form.productCode} onChange={sf('productCode')} required /></FormField>
              <FormField label="Quantity" required><input type="number" className="input" value={form.quantity} onChange={sf('quantity')} min="1" required /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Scheduled Start"><input type="date" className="input" value={form.scheduledStart} onChange={sf('scheduledStart')} /></FormField>
              <FormField label="Scheduled End"><input type="date" className="input" value={form.scheduledEnd} onChange={sf('scheduledEnd')} /></FormField>
            </div>
            <FormField label="Priority">
              <select className="input" value={form.priority} onChange={sf('priority')}>
                {['LOW','NORMAL','HIGH','URGENT'].map(p => <option key={p}>{p}</option>)}
              </select>
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Order</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function QualityControl({ companyId }) {
  const [checks, setChecks] = useState([])
  useEffect(() => {
    if (companyId) api.get('/quality-checks', { params: { companyId } }).then(r => setChecks(r.data?.data || [])).catch(() => {})
  }, [companyId])

  const RESULT_COLOR = { PASS:'badge-green', FAIL:'badge-red', PENDING:'badge-yellow', PARTIAL:'badge-blue' }
  const cols = [
    { key: 'checkNumber',   label: 'Check #', render: v => <code className="text-xs">{v}</code> },
    { key: 'productionOrderId', label: 'Production Order', render: v => v?.slice(0,8)+'…' },
    { key: 'checkType',    label: 'Type', render: v => <span className="badge-gray">{v}</span> },
    { key: 'result',       label: 'Result', render: v => v ? <span className={RESULT_COLOR[v]||'badge-gray'}>{v}</span> : '—' },
    { key: 'checkedAt',    label: 'Date', render: v => v ? new Date(v).toLocaleDateString() : 'Pending' },
  ]

  return (
    <div>
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
        Quality checks are created automatically when production orders are completed. They can also be initiated from production orders.
      </div>
      <DataTable columns={cols} data={checks} empty="No quality checks yet" />
    </div>
  )
}

function MRPPlanning({ companyId }) {
  const [plans,   setPlans]   = useState([])
  const [running, setRunning] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const load = () => api.get('/production-plans', { params: { companyId } }).then(r => setPlans(r.data?.data || [])).catch(() => {})
  useEffect(() => { if (companyId) load() }, [companyId])

  const runMRP = async () => {
    setRunning(true)
    try {
      await api.post('/production-plans/run-mrp', { companyId })
      setMsg({ type: 'success', text: 'MRP run complete. Production plans generated.' })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error || err.message }) }
    finally { setRunning(false) }
  }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-600">MRP analyses demand, BOM, and inventory to generate production plans automatically.</div>
        <button className="btn-primary" onClick={runMRP} disabled={running}>
          {running ? '⏳ Running MRP…' : '▶ Run MRP'}
        </button>
      </div>
      <DataTable columns={[
        { key: 'planNumber',   label: 'Plan #', render: v => <code className="text-xs">{v}</code> },
        { key: 'productCode',  label: 'Product' },
        { key: 'requiredQty',  label: 'Required Qty' },
        { key: 'status',       label: 'Status', render: v => <span className={v==='APPROVED'?'badge-green':v==='DRAFT'?'badge-yellow':'badge-gray'}>{v}</span> },
        { key: 'planDate',     label: 'Plan Date', render: v => v ? new Date(v).toLocaleDateString() : '—' },
      ]} data={plans} empty="No MRP plans. Click 'Run MRP' to generate." />
    </div>
  )
}

export default function Manufacturing() {
  const [tab,       setTab]       = useState('bom')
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
      <PageHeader title="Manufacturing" subtitle="BOM · Work Centers · Production · Quality · MRP" />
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
      {!companyId ? <div className="card p-12 text-center text-gray-400"><div className="text-5xl mb-2">🏭</div><p>Select a company to view manufacturing data.</p></div> : (
        <>
          {tab === 'bom'         && <BOM          companyId={companyId} />}
          {tab === 'workcenters' && <WorkCenters  companyId={companyId} />}
          {tab === 'production'  && <ProductionOrders companyId={companyId} />}
          {tab === 'quality'     && <QualityControl   companyId={companyId} />}
          {tab === 'mrp'         && <MRPPlanning       companyId={companyId} />}
        </>
      )}
    </div>
  )
}
