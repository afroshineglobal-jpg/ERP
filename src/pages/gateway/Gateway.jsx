// src/pages/gateway/Gateway.jsx
import { useState, useEffect } from 'react'
import { gatewayApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField, Loading } from '../../components/ui'

const TABS = [
  { id: 'clients',      label: '🔑 API Clients' },
  { id: 'webhooks',     label: '📡 Webhooks' },
  { id: 'notifications',label: '🔔 Notifications' },
  { id: 'payments',     label: '💳 Payments' },
  { id: 'devices',      label: '📟 IoT Devices' },
  { id: 'monitoring',   label: '📊 Monitoring' },
]

// ─────────────────────────────────────────────────────────────────
// API CLIENTS
// ─────────────────────────────────────────────────────────────────
function ApiClients({ companyId }) {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal,   setModal]   = useState(null)
  const [newKey,  setNewKey]  = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({
    clientName: '', description: '', clientType: 'WEBSITE',
    rateLimitPerMin: 60, rateLimitPerDay: 10000,
    allowedModules: ['finance', 'inventory'],
  })

  const load = () => {
    if (!companyId) return
    setLoading(true)
    gatewayApi.listClients({ companyId }).then((r) => setClients(r.data || [])).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [companyId])

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'number' ? +e.target.value : e.target.value }))

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      const res = await gatewayApi.createClient({ companyId, ...form })
      setNewKey(res.data.rawApiKey)
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleRotate = async (id) => {
    try {
      const res = await gatewayApi.rotateKey(id)
      setNewKey(res.data.rawApiKey)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const STATUS_COLOR = { ACTIVE: 'badge-green', SUSPENDED: 'badge-yellow', REVOKED: 'badge-red' }
  const TYPE_ICONS   = { WEBSITE: '🌐', MOBILE: '📱', IOT: '📟', PAYMENT_GATEWAY: '💳', DISCO: '⚡', VENDOR: '🏭', INTERNAL: '🔧' }

  const cols = [
    { key: 'clientName',  label: 'Client Name', render: (v, r) => <span>{TYPE_ICONS[r.clientType] || '🔑'} {v}</span> },
    { key: 'clientType',  label: 'Type', render: (v) => <span className="badge-gray">{v}</span> },
    { key: 'apiKeyPrefix',label: 'Key Prefix', render: (v) => <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{v}…</code> },
    { key: 'rateLimitPerMin', label: 'Rate Limit', render: (v) => `${v}/min` },
    { key: 'status',      label: 'Status', render: (v) => <span className={STATUS_COLOR[v] || 'badge-gray'}>{v}</span> },
    { key: 'lastUsedAt',  label: 'Last Used', render: (v) => v ? new Date(v).toLocaleString() : 'Never' },
    { key: 'id', label: '', render: (id, row) => (
      <div className="flex gap-1">
        <button className="btn-ghost btn-sm" onClick={() => handleRotate(id)}>🔄 Rotate</button>
        {row.status !== 'REVOKED' && (
          <button className="btn-danger btn-sm" onClick={() => gatewayApi.revokeClient(id).then(load)}>Revoke</button>
        )}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ New API Client</button>
      </div>

      <DataTable columns={cols} data={clients} loading={loading} empty="No API clients registered yet" />

      {modal === 'create' && (
        <Modal title="Register API Client" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Client Name" required>
                <input className="input" value={form.clientName} onChange={sf('clientName')} placeholder="Customer Mobile App" required />
              </FormField>
              <FormField label="Client Type" required>
                <select className="input" value={form.clientType} onChange={sf('clientType')}>
                  {Object.keys(TYPE_ICONS).map((t) => <option key={t} value={t}>{TYPE_ICONS[t]} {t}</option>)}
                </select>
              </FormField>
            </div>
            <FormField label="Description">
              <input className="input" value={form.description} onChange={sf('description')} />
            </FormField>
            <div className="form-grid">
              <FormField label="Rate Limit (per min)">
                <input type="number" className="input" value={form.rateLimitPerMin} onChange={sf('rateLimitPerMin')} />
              </FormField>
              <FormField label="Rate Limit (per day)">
                <input type="number" className="input" value={form.rateLimitPerDay} onChange={sf('rateLimitPerDay')} />
              </FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Client</button>
            </div>
          </form>
        </Modal>
      )}

      {newKey && (
        <Modal title="⚠️ Save Your API Key" onClose={() => setNewKey(null)}>
          <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl mb-4">
            <div className="font-bold text-amber-800 mb-2">⚠️ This key is shown ONCE. Copy and store it securely.</div>
            <code className="block text-xs bg-white border border-amber-300 rounded p-3 break-all font-mono select-all">{newKey}</code>
          </div>
          <p className="text-sm text-gray-600 mb-4">Use this key in the <code>X-API-Key</code> header for all external API requests.</p>
          <div className="flex justify-end">
            <button className="btn-primary" onClick={() => { navigator.clipboard?.writeText(newKey); setNewKey(null) }}>
              📋 Copy & Close
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// WEBHOOKS
// ─────────────────────────────────────────────────────────────────
function Webhooks({ companyId }) {
  const [webhooks,  setWebhooks]  = useState([])
  const [events,    setEvents]    = useState([])
  const [loading,   setLoading]   = useState(false)
  const [modal,     setModal]     = useState(null)
  const [deliveries,setDeliveries]= useState([])
  const [newSecret, setNewSecret] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ eventName: 'invoice.paid', targetUrl: '', description: '' })

  const load = () => {
    if (!companyId) return
    setLoading(true)
    Promise.all([
      gatewayApi.listWebhooks({ companyId }),
      gatewayApi.availableEvents(),
    ]).then(([wh, ev]) => {
      setWebhooks(wh.data || [])
      setEvents(ev.data || [])
    }).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [companyId])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      const res = await gatewayApi.createWebhook({ companyId, ...form })
      setNewSecret(res.data.secretKey)
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleTest = async (eventName) => {
    try {
      await gatewayApi.testWebhook({ companyId, eventName, payload: { test: true, timestamp: new Date().toISOString() } })
      setMsg({ type: 'success', text: `Test event fired: ${eventName}` })
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const viewDeliveries = async (id) => {
    const res = await gatewayApi.getDeliveries(id, 20)
    setDeliveries(res.data || [])
    setModal('deliveries')
  }

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const cols = [
    { key: 'eventName',  label: 'Event', render: (v) => <code className="badge-blue text-xs">{v}</code> },
    { key: 'targetUrl',  label: 'Target URL', render: (v) => <span className="text-xs truncate max-w-48 block">{v}</span> },
    { key: 'isActive',   label: 'Status', render: (v) => <StatusBadge status={v ? 'active' : 'inactive'} /> },
    { key: 'maxRetries', label: 'Max Retries' },
    { key: 'id', label: '', render: (id, row) => (
      <div className="flex gap-1">
        <button className="btn-ghost btn-sm" onClick={() => viewDeliveries(id)}>Deliveries</button>
        <button className="btn-ghost btn-sm" onClick={() => handleTest(row.eventName)}>🧪 Test</button>
        {row.isActive && <button className="btn-danger btn-sm" onClick={() => gatewayApi.deactivateWH(id).then(load)}>Deactivate</button>}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Subscribe to Event</button>
      </div>
      <DataTable columns={cols} data={webhooks} loading={loading} empty="No webhook subscriptions yet" />

      {modal === 'create' && (
        <Modal title="Subscribe to Webhook Event" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Event" required>
              <select className="input" value={form.eventName} onChange={sf('eventName')}>
                {events.map((e) => <option key={e.event} value={e.event}>{e.event}</option>)}
              </select>
            </FormField>
            <FormField label="Target URL" required hint="Your server endpoint that will receive POST requests">
              <input className="input" type="url" value={form.targetUrl} onChange={sf('targetUrl')} placeholder="https://your-app.com/webhooks/erp" required />
            </FormField>
            <FormField label="Description">
              <input className="input" value={form.description} onChange={sf('description')} />
            </FormField>
            <div className="text-xs text-gray-500 bg-gray-50 rounded p-3">
              We'll POST JSON to your URL with an <code>X-ERP-Signature</code> header (HMAC-SHA256). Your app should verify the signature using the secret key shown after creation.
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Subscribe</button>
            </div>
          </form>
        </Modal>
      )}

      {newSecret && (
        <Modal title="⚠️ Save Your Webhook Secret" onClose={() => setNewSecret(null)}>
          <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl mb-4">
            <div className="font-bold text-amber-800 mb-2">⚠️ This secret is shown ONCE. Store it to verify incoming webhooks.</div>
            <code className="block text-xs bg-white border border-amber-300 rounded p-3 break-all font-mono select-all">{newSecret}</code>
          </div>
          <p className="text-sm text-gray-600 mb-4">Use <code>HMAC-SHA256(secret, request_body)</code> to verify the <code>X-ERP-Signature</code> header.</p>
          <div className="flex justify-end">
            <button className="btn-primary" onClick={() => { navigator.clipboard?.writeText(newSecret); setNewSecret(null) }}>📋 Copy & Close</button>
          </div>
        </Modal>
      )}

      {modal === 'deliveries' && (
        <Modal title="Webhook Delivery Log" onClose={() => setModal(null)} wide>
          <DataTable data={deliveries} empty="No deliveries yet" columns={[
            { key: 'eventName', label: 'Event', render: (v) => <code className="badge-blue text-xs">{v}</code> },
            { key: 'status',    label: 'Status', render: (v) => <span className={v==='SUCCESS'?'badge-green':v==='FAILED'?'badge-red':'badge-yellow'}>{v}</span> },
            { key: 'statusCode',label: 'HTTP', render: (v) => v },
            { key: 'attempt',   label: 'Attempt' },
            { key: 'durationMs',label: 'Duration', render: (v) => v ? `${v}ms` : '—' },
            { key: 'createdAt', label: 'Time', render: (v) => new Date(v).toLocaleString() },
            { key: 'error',     label: 'Error', render: (v) => v ? <span className="text-red-500 text-xs">{v.slice(0,60)}</span> : '—' },
          ]} />
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────────────
function Notifications({ companyId }) {
  const [templates, setTemplates] = useState([])
  const [pending,   setPending]   = useState([])
  const [modal,     setModal]     = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [sendForm, setSendForm] = useState({ channel: 'EMAIL', recipient: '', subject: '', body: '' })

  useEffect(() => {
    if (!companyId) return
    gatewayApi.listTemplates(companyId).then((r) => setTemplates(r.data || [])).catch(() => {})
    gatewayApi.getPending(10).then((r) => setPending(r.data || [])).catch(() => {})
  }, [companyId])

  const handleSend = async (e) => {
    e.preventDefault()
    try {
      await gatewayApi.sendNotif({ companyId, ...sendForm })
      setMsg({ type: 'success', text: `Notification queued to ${sendForm.recipient}` })
      setModal(null)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const sf = (k) => (e) => setSendForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex gap-3 mb-4 justify-end">
        <button className="btn-ghost" onClick={() => gatewayApi.seedNotifTemplates(companyId).then(() => gatewayApi.listTemplates(companyId).then((r) => setTemplates(r.data||[])))}>
          Seed Default Templates
        </button>
        <button className="btn-primary" onClick={() => setModal('send')}>+ Send Notification</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="font-semibold text-gray-700 mb-3">📋 Templates ({templates.length})</div>
          <div className="space-y-2">
            {templates.map((t) => (
              <div key={t.id} className="card p-3 flex items-center gap-3">
                <span className={`badge-sm ${t.channel==='EMAIL'?'badge-blue':t.channel==='SMS'?'badge-green':'badge-purple'}`}>{t.channel}</span>
                <div className="flex-1">
                  <div className="font-semibold text-sm">{t.name}</div>
                  {t.subject && <div className="text-xs text-gray-500">{t.subject}</div>}
                </div>
              </div>
            ))}
            {templates.length === 0 && <div className="text-center py-6 text-gray-400 border border-dashed rounded-xl">No templates. Click "Seed Default Templates".</div>}
          </div>
        </div>

        <div>
          <div className="font-semibold text-gray-700 mb-3">⏳ Pending Queue ({pending.length})</div>
          <div className="space-y-2">
            {pending.map((n) => (
              <div key={n.id} className="card p-3 flex items-center gap-3">
                <span className="badge-yellow">{n.status}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{n.recipient}</div>
                  <div className="text-xs text-gray-500 truncate">{n.body?.slice(0, 60)}</div>
                </div>
                <span className="badge-gray text-xs">{n.channel}</span>
              </div>
            ))}
            {pending.length === 0 && <div className="text-center py-6 text-gray-400 border border-dashed rounded-xl">Queue is empty.</div>}
          </div>
        </div>
      </div>

      {modal === 'send' && (
        <Modal title="Send Notification" onClose={() => setModal(null)}>
          <form onSubmit={handleSend} className="space-y-4">
            <div className="form-grid">
              <FormField label="Channel" required>
                <select className="input" value={sendForm.channel} onChange={sf('channel')}>
                  <option value="EMAIL">📧 Email</option>
                  <option value="SMS">📱 SMS</option>
                  <option value="WHATSAPP">💬 WhatsApp</option>
                </select>
              </FormField>
              <FormField label="Recipient" required>
                <input className="input" value={sendForm.recipient} onChange={sf('recipient')} placeholder="email@example.com or +2348012345678" required />
              </FormField>
            </div>
            {sendForm.channel === 'EMAIL' && (
              <FormField label="Subject"><input className="input" value={sendForm.subject} onChange={sf('subject')} /></FormField>
            )}
            <FormField label="Message" required>
              <textarea className="input h-24" value={sendForm.body} onChange={sf('body')} required />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Send</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// PAYMENTS
// ─────────────────────────────────────────────────────────────────
function Payments({ companyId }) {
  const [txns,    setTxns]    = useState([])
  const [loading, setLoading] = useState(false)
  const [modal,   setModal]   = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ gateway: 'PAYSTACK', amount: '', customerEmail: '', description: '', currency: 'NGN' })
  const [reconcileForm, setReconcileForm] = useState({ reference: '', amount: '' })

  const load = () => {
    if (!companyId) return
    setLoading(true)
    gatewayApi.listTxns({ companyId }).then((r) => setTxns(r.data || [])).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [companyId])

  const handleInitiate = async (e) => {
    e.preventDefault()
    try {
      const res = await gatewayApi.initPayment({ companyId, ...form, amount: Number(form.amount) })
      setMsg({ type: 'success', text: `Payment initiated. Reference: ${res.data.transaction.reference}` })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleReconcile = async (e) => {
    e.preventDefault()
    try {
      await gatewayApi.reconcile({ companyId, ...reconcileForm, amount: Number(reconcileForm.amount) })
      setMsg({ type: 'success', text: 'Bank transfer reconciled.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const STATUS_COLOR = { SUCCESS: 'badge-green', PENDING: 'badge-yellow', FAILED: 'badge-red', REVERSED: 'badge-purple' }
  const GW_ICONS = { PAYSTACK: '🟢', FLUTTERWAVE: '🔵', BANK_TRANSFER: '🏦' }

  const cols = [
    { key: 'reference', label: 'Reference', render: (v) => <code className="text-xs">{v}</code> },
    { key: 'gateway',   label: 'Gateway', render: (v) => <span>{GW_ICONS[v] || '💳'} {v}</span> },
    { key: 'amount',    label: 'Amount', render: (v, r) => `${r.currency} ${v?.toLocaleString()}` },
    { key: 'customerEmail', label: 'Customer' },
    { key: 'status',    label: 'Status', render: (v) => <span className={STATUS_COLOR[v] || 'badge-gray'}>{v}</span> },
    { key: 'paidAt',    label: 'Paid At', render: (v) => v ? new Date(v).toLocaleString() : '—' },
    { key: 'createdAt', label: 'Created',  render: (v) => new Date(v).toLocaleDateString() },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex gap-3 mb-4 justify-end">
        <button className="btn-ghost" onClick={() => setModal('reconcile')}>🏦 Reconcile Bank Transfer</button>
        <button className="btn-primary" onClick={() => setModal('initiate')}>+ Initiate Payment</button>
      </div>
      <DataTable columns={cols} data={txns} loading={loading} empty="No payment transactions yet" />

      {modal === 'initiate' && (
        <Modal title="Initiate Payment" onClose={() => setModal(null)}>
          <form onSubmit={handleInitiate} className="space-y-4">
            <FormField label="Gateway">
              <select className="input" value={form.gateway} onChange={(e) => setForm({ ...form, gateway: e.target.value })}>
                <option value="PAYSTACK">🟢 Paystack</option>
                <option value="FLUTTERWAVE">🔵 Flutterwave</option>
                <option value="BANK_TRANSFER">🏦 Bank Transfer</option>
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Amount (₦)" required>
                <input type="number" className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </FormField>
              <FormField label="Customer Email" required>
                <input type="email" className="input" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} required />
              </FormField>
            </div>
            <FormField label="Description">
              <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Initiate</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'reconcile' && (
        <Modal title="Reconcile Bank Transfer" onClose={() => setModal(null)}>
          <form onSubmit={handleReconcile} className="space-y-4">
            <FormField label="Reference" required hint="The ERP reference from the initiation step">
              <input className="input font-mono" value={reconcileForm.reference} onChange={(e) => setReconcileForm({ ...reconcileForm, reference: e.target.value })} required />
            </FormField>
            <FormField label="Amount Received (₦)" required>
              <input type="number" className="input" value={reconcileForm.amount} onChange={(e) => setReconcileForm({ ...reconcileForm, amount: e.target.value })} required />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-success">Reconcile</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// IoT DEVICES
// ─────────────────────────────────────────────────────────────────
function Devices({ companyId }) {
  const [devices,  setDevices]  = useState([])
  const [stats,    setStats]    = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [modal,    setModal]    = useState(null)
  const [selected, setSelected] = useState(null)
  const [telemetry,setTelemetry]= useState([])
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ serialNumber: '', deviceType: 'SMART_METER', manufacturer: '', firmwareVersion: '', protocol: 'GPRS', simNumber: '' })
  const [cmdForm, setCmdForm] = useState({ commandType: 'REQUEST_READING', payload: '' })

  const load = () => {
    if (!companyId) return
    setLoading(true)
    Promise.all([
      gatewayApi.listDevices({ companyId }),
      gatewayApi.deviceStats(companyId),
    ]).then(([d, s]) => {
      setDevices(d.data || [])
      setStats(s.data)
    }).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [companyId])

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleRegister = async (e) => {
    e.preventDefault()
    try {
      await gatewayApi.registerDevice({ companyId, ...form })
      setMsg({ type: 'success', text: `Device ${form.serialNumber} registered.` })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const viewTelemetry = async (device) => {
    setSelected(device)
    const res = await gatewayApi.getTelemetry(device.id, 50)
    setTelemetry(res.data || [])
    setModal('telemetry')
  }

  const sendCommand = async (e) => {
    e.preventDefault()
    try {
      await gatewayApi.sendCommand(selected.id, { commandType: cmdForm.commandType, payload: cmdForm.payload ? JSON.parse(cmdForm.payload) : undefined })
      setMsg({ type: 'success', text: `Command queued: ${cmdForm.commandType}` })
      setModal(null)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const STATUS_COLOR = { ACTIVE: 'badge-green', INACTIVE: 'badge-gray', TAMPERED: 'badge-red', FAULTY: 'badge-yellow', DECOMMISSIONED: 'badge-gray' }

  const cols = [
    { key: 'serialNumber',  label: 'Serial Number', render: (v) => <code className="text-xs font-mono">{v}</code> },
    { key: 'deviceType',    label: 'Type', render: (v) => <span className="badge-blue">{v.replace('_', ' ')}</span> },
    { key: 'status',        label: 'Status', render: (v, r) => (
      <span className={STATUS_COLOR[v] || 'badge-gray'}>
        {r.tamperFlag && '🚨 '}{v}
      </span>
    )},
    { key: 'latestVoltage', label: 'Voltage', render: (v) => v ? `${v}V` : '—' },
    { key: 'latestPower',   label: 'Power', render: (v) => v ? `${v}W` : '—' },
    { key: 'latestEnergy',  label: 'Energy', render: (v) => v ? `${v} kWh` : '—' },
    { key: 'lastSeenAt',    label: 'Last Seen', render: (v) => v ? new Date(v).toLocaleString() : 'Never' },
    { key: 'id', label: '', render: (id, row) => (
      <div className="flex gap-1">
        <button className="btn-ghost btn-sm" onClick={() => viewTelemetry(row)}>📈 Readings</button>
        <button className="btn-ghost btn-sm" onClick={() => { setSelected(row); setModal('command') }}>⚡ Cmd</button>
        {row.status === 'INACTIVE' && (
          <button className="btn-success btn-sm" onClick={() => gatewayApi.activateDevice(id).then(load)}>Activate</button>
        )}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="card p-4 text-center">
            <div className="text-2xl font-bold text-blue-700">{stats.total || 0}</div>
            <div className="text-xs text-gray-500">Total Devices</div>
          </div>
          {stats.byStatus?.map((s) => (
            <div key={s.status} className="card p-4 text-center">
              <div className={`text-2xl font-bold ${s.status==='ACTIVE'?'text-green-700':s.status==='TAMPERED'?'text-red-700':'text-gray-700'}`}>{s.count}</div>
              <div className="text-xs text-gray-500">{s.status}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('register')}>+ Register Device</button>
      </div>
      <DataTable columns={cols} data={devices} loading={loading} empty="No devices registered yet" />

      {modal === 'register' && (
        <Modal title="Register Smart Meter / IoT Device" onClose={() => setModal(null)}>
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="form-grid">
              <FormField label="Serial Number" required>
                <input className="input font-mono" value={form.serialNumber} onChange={sf('serialNumber')} placeholder="MTR202605091234" required />
              </FormField>
              <FormField label="Device Type">
                <select className="input" value={form.deviceType} onChange={sf('deviceType')}>
                  <option value="SMART_METER">📟 Smart Meter</option>
                  <option value="SENSOR">🌡️ Sensor</option>
                  <option value="GATEWAY">🌐 Gateway</option>
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Manufacturer"><input className="input" value={form.manufacturer} onChange={sf('manufacturer')} /></FormField>
              <FormField label="Firmware Version"><input className="input" value={form.firmwareVersion} onChange={sf('firmwareVersion')} placeholder="v3.2.1" /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Protocol">
                <select className="input" value={form.protocol} onChange={sf('protocol')}>
                  <option value="GPRS">GPRS</option>
                  <option value="NB-IoT">NB-IoT</option>
                  <option value="LoRa">LoRa</option>
                  <option value="TCP">TCP/IP</option>
                </select>
              </FormField>
              <FormField label="SIM Number"><input className="input" value={form.simNumber} onChange={sf('simNumber')} /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Register</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'telemetry' && selected && (
        <Modal title={`Readings — ${selected.serialNumber}`} onClose={() => setModal(null)} wide>
          {/* Latest snapshot */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              ['⚡', 'Voltage', `${selected.latestVoltage || '—'}V`],
              ['🔌', 'Current', `${selected.latestCurrent || '—'}A`],
              ['💡', 'Power',   `${selected.latestPower   || '—'}W`],
              ['📊', 'Energy',  `${selected.latestEnergy  || '—'} kWh`],
            ].map(([icon, label, val]) => (
              <div key={label} className="card p-3 text-center">
                <div className="text-xl">{icon}</div>
                <div className="text-lg font-bold text-gray-800">{val}</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>
          <DataTable data={telemetry} empty="No readings yet" columns={[
            { key: 'recordedAt', label: 'Time', render: (v) => new Date(v).toLocaleString() },
            { key: 'voltage',    label: 'Voltage (V)', render: (v) => v?.toFixed(1) },
            { key: 'current',    label: 'Current (A)', render: (v) => v?.toFixed(2) },
            { key: 'power',      label: 'Power (W)',   render: (v) => v?.toFixed(0) },
            { key: 'energy',     label: 'Energy (kWh)', render: (v) => v?.toFixed(3) },
            { key: 'tamper',     label: 'Tamper', render: (v) => v ? <span className="badge-red">🚨 YES</span> : '—' },
            { key: 'signalStrength', label: 'Signal (dBm)' },
          ]} />
        </Modal>
      )}

      {modal === 'command' && selected && (
        <Modal title={`Send Command — ${selected.serialNumber}`} onClose={() => setModal(null)}>
          <form onSubmit={sendCommand} className="space-y-4">
            <FormField label="Command">
              <select className="input" value={cmdForm.commandType} onChange={(e) => setCmdForm({ ...cmdForm, commandType: e.target.value })}>
                <option value="REQUEST_READING">📊 Request Reading</option>
                <option value="CONNECT">⚡ Connect (Turn On)</option>
                <option value="DISCONNECT">🔌 Disconnect (Turn Off)</option>
                <option value="REBOOT">🔄 Reboot Device</option>
                <option value="UPDATE_FIRMWARE">⬆️ Update Firmware</option>
              </select>
            </FormField>
            <FormField label="Payload (JSON, optional)">
              <input className="input font-mono text-xs" value={cmdForm.payload} onChange={(e) => setCmdForm({ ...cmdForm, payload: e.target.value })} placeholder='{"limit": 20}' />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Send Command</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// MONITORING
// ─────────────────────────────────────────────────────────────────
function Monitoring({ companyId }) {
  const [stats,    setStats]    = useState(null)
  const [logs,     setLogs]     = useState([])
  const [loading,  setLoading]  = useState(false)
  const [hours,    setHours]    = useState('24')

  const load = () => {
    if (!companyId) return
    setLoading(true)
    Promise.all([
      gatewayApi.apiStats({ companyId, hours }),
      gatewayApi.integrationLogs({ limit: 30 }),
    ]).then(([s, l]) => {
      setStats(s.data)
      setLogs(l.data || [])
    }).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [companyId, hours])

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-sm text-gray-600">Period:</span>
        {['1', '6', '24', '48', '168'].map((h) => (
          <button key={h} onClick={() => setHours(h)}
            className={`btn-sm ${hours===h?'btn-primary':'btn-ghost'}`}>
            {h==='168'?'7d':`${h}h`}
          </button>
        ))}
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ['📊', 'Total Requests',  stats.totalRequests, 'blue'],
            ['❌', 'Errors',          stats.errorRequests, 'red'],
            ['📉', 'Error Rate',      stats.errorRate,     stats.errorRate !== '0%' ? 'amber' : 'green'],
            ['⏱️', 'Avg Response',    `${stats.avgResponseMs}ms`, stats.avgResponseMs > 500 ? 'amber' : 'green'],
          ].map(([icon, label, val, color]) => (
            <div key={label} className={`card p-4 bg-${color}-50 border-${color}-200`}>
              <div className="text-xl">{icon}</div>
              <div className="text-2xl font-bold text-gray-800">{val}</div>
              <div className="text-xs text-gray-500">{label}</div>
            </div>
          ))}
        </div>
      )}

      {stats?.topEndpoints?.length > 0 && (
        <div className="card p-4">
          <div className="font-semibold text-gray-700 mb-3">🔥 Top Endpoints</div>
          <div className="space-y-2">
            {stats.topEndpoints.map((ep, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-6">{i + 1}.</span>
                <code className="text-xs flex-1 bg-gray-50 px-2 py-1 rounded">{ep.path}</code>
                <span className="text-sm font-semibold text-blue-700">{ep.count.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="font-semibold text-gray-700 mb-3">🔗 Integration Logs (last 30)</div>
        <DataTable data={logs} empty="No integration logs yet" columns={[
          { key: 'integrationType', label: 'Type', render: (v) => <span className="badge-blue text-xs">{v}</span> },
          { key: 'direction',       label: 'Direction', render: (v) => v === 'INBOUND' ? '⬇️ IN' : '⬆️ OUT' },
          { key: 'status',          label: 'Status', render: (v) => <span className={v==='SUCCESS'?'badge-green':'badge-red'}>{v}</span> },
          { key: 'statusCode',      label: 'HTTP' },
          { key: 'durationMs',      label: 'Duration', render: (v) => v ? `${v}ms` : '—' },
          { key: 'endpoint',        label: 'Endpoint', render: (v) => <span className="text-xs truncate max-w-40 block">{v}</span> },
          { key: 'createdAt',       label: 'Time', render: (v) => new Date(v).toLocaleString() },
        ]} />
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────────────────────────────────
export default function Gateway() {
  const [tab,       setTab]       = useState('clients')
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState('')

  useEffect(() => {
    orgApi.listCompanies().then((r) => {
      const cs = r.data || []
      setCompanies(cs)
      if (cs.length > 0) setCompanyId(cs[0].id)
    }).catch(() => {})
  }, [])

  return (
    <div>
      <PageHeader title="Integration Hub & API Gateway" subtitle="API clients, webhooks, IoT, payments, notifications" />

      <div className="flex flex-wrap items-end gap-4 mb-6">
        <div className="form-group">
          <label className="label">Company</label>
          <select className="input w-52" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            <option value="">— Select —</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {!companyId ? (
        <div className="card p-12 text-center text-gray-400">
          <div className="text-5xl mb-3">🔗</div>
          <p>Select a company to manage integrations.</p>
        </div>
      ) : (
        <>
          {tab === 'clients'       && <ApiClients   companyId={companyId} />}
          {tab === 'webhooks'      && <Webhooks      companyId={companyId} />}
          {tab === 'notifications' && <Notifications companyId={companyId} />}
          {tab === 'payments'      && <Payments      companyId={companyId} />}
          {tab === 'devices'       && <Devices       companyId={companyId} />}
          {tab === 'monitoring'    && <Monitoring    companyId={companyId} />}
        </>
      )}
    </div>
  )
}
