// src/pages/platform/Platform.jsx
import { useState, useEffect } from 'react'
import { platformApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField, Loading } from '../../components/ui'

// ─────────────────────────────────────────────────────────────────
// TENANTS
// ─────────────────────────────────────────────────────────────────
export function Tenants() {
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal,   setModal]   = useState(false)
  const [detail,  setDetail]  = useState(null)
  const [msg, setMsg]         = useState({ type: '', text: '' })
  const [companies, setCompanies] = useState([])
  const [form, setForm] = useState({ companyCode:'', companyName:'', adminEmail:'', adminName:'', plan:'STARTER', country:'Nigeria', timezone:'Africa/Lagos' })

  useEffect(() => {
    platformApi.seedModules().catch(() => {})
    Promise.all([
      platformApi.listTenants().then((r) => setTenants(r.data || [])),
      orgApi.listCompanies().then((r) => setCompanies(r.data || [])),
    ]).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleCreate = async (e) => {
    e.preventDefault()
    const company = companies.find((c) => c.code === form.companyCode) || companies[0]
    try {
      await platformApi.createTenant({ ...form, companyId: company?.id })
      setMsg({ type: 'success', text: 'Tenant created.' })
      setModal(false)
      platformApi.listTenants().then((r) => setTenants(r.data || []))
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const PLAN_COLORS = { STARTER: 'badge-gray', PROFESSIONAL: 'badge-blue', ENTERPRISE: 'badge-green' }
  const STATUS_COLORS = { ACTIVE: 'badge-green', TRIAL: 'badge-yellow', SUSPENDED: 'badge-red', CANCELLED: 'badge-red' }

  const cols = [
    { key: 'companyName', label: 'Company' },
    { key: 'companyCode', label: 'Code', render: (v) => <code className="badge-gray">{v}</code> },
    { key: 'plan',   label: 'Plan',   render: (v) => <span className={PLAN_COLORS[v]||'badge-gray'}>{v}</span> },
    { key: 'status', label: 'Status', render: (v) => <span className={STATUS_COLORS[v]||'badge-gray'}>{v}</span> },
    { key: 'isOnboarded', label: 'Onboarded', render: (v) => v ? <span className="badge-green">✓</span> : <span className="badge-yellow">Pending</span> },
    { key: 'userCount', label: 'Users' },
    { key: 'trialEndsAt', label: 'Trial Ends', render: (v) => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'id', label: 'Actions', render: (id, row) => (
      <div className="flex gap-2">
        <button className="btn-ghost btn-sm" onClick={() => setDetail(row)}>Modules</button>
        {!row.isOnboarded && <button className="btn-success btn-sm" onClick={() => platformApi.markOnboarded(id).then(() => platformApi.listTenants().then((r) => setTenants(r.data||[])))}>Mark Onboarded</button>}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Tenant Management" subtitle="Multi-company SaaS platform"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Onboard Tenant</button>}
      />
      <DataTable columns={cols} data={tenants} loading={loading} />

      {modal && (
        <Modal title="Onboard New Tenant" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Company" required>
              <select className="input" value={form.companyCode} onChange={sf('companyCode')} required>
                <option value="">— Select existing company —</option>
                {companies.map((c) => <option key={c.id} value={c.code}>{c.name} ({c.code})</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Company Name" required><input className="input" value={form.companyName} onChange={sf('companyName')} required /></FormField>
              <FormField label="Plan">
                <select className="input" value={form.plan} onChange={sf('plan')}>
                  <option value="STARTER">STARTER (10 users)</option>
                  <option value="PROFESSIONAL">PROFESSIONAL (50 users)</option>
                  <option value="ENTERPRISE">ENTERPRISE (500 users)</option>
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Admin Email" required><input type="email" className="input" value={form.adminEmail} onChange={sf('adminEmail')} required /></FormField>
              <FormField label="Admin Name" required><input className="input" value={form.adminName} onChange={sf('adminName')} required /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Tenant</button>
            </div>
          </form>
        </Modal>
      )}

      {detail && <ModuleActivationModal tenant={detail} onClose={() => setDetail(null)} />}
    </div>
  )
}

function ModuleActivationModal({ tenant, onClose }) {
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    platformApi.getModuleStatus(tenant.id).then((r) => setModules(r.data || [])).finally(() => setLoading(false))
  }, [tenant.id])

  const toggle = async (code, enabled) => {
    try {
      if (!enabled) {
        await platformApi.activateModule({ tenantId: tenant.id, moduleCode: code })
      } else {
        await platformApi.deactivateModule({ tenantId: tenant.id, moduleCode: code })
      }
      platformApi.getModuleStatus(tenant.id).then((r) => setModules(r.data || []))
    } catch (err) { setMsg(err.message) }
  }

  return (
    <Modal title={`Module Activation — ${tenant.companyName}`} onClose={onClose} wide>
      {msg && <Alert type="error" msg={msg} onClose={() => setMsg('')} />}
      {loading ? <Loading /> : (
        <div className="grid grid-cols-2 gap-3">
          {modules.map((m) => (
            <div key={m.moduleCode} className={`flex items-center gap-3 p-3 rounded-xl border-2 ${m.isEnabled ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
              <div className="flex-1">
                <div className="font-semibold text-sm">{m.moduleName}</div>
                {m.dependencies?.length > 0 && <div className="text-xs text-gray-400">Needs: {m.dependencies.join(', ')}</div>}
                {m.isCore && <span className="text-xs badge-blue">Core</span>}
              </div>
              <button
                className={`btn-sm ${m.isEnabled ? 'btn-danger' : 'btn-success'}`}
                disabled={m.isCore}
                onClick={() => toggle(m.moduleCode, m.isEnabled)}
              >
                {m.isEnabled ? 'Disable' : 'Enable'}
              </button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────
// DYNAMIC FIELDS
// ─────────────────────────────────────────────────────────────────
export function DynamicFields() {
  const [companies,  setCompanies]  = useState([])
  const [companyId,  setCompanyId]  = useState('')
  const [fields,     setFields]     = useState([])
  const [loading,    setLoading]    = useState(false)
  const [modal,      setModal]      = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ moduleName: 'finance', entityName: 'Customer', fieldKey: '', fieldLabel: '', fieldType: 'TEXT', isRequired: false, helpText: '', optionsJson: '' })

  const ENTITIES = ['Customer', 'Vendor', 'Product', 'Employee', 'Invoice', 'PurchaseOrder']
  const MODULES = ['finance', 'inventory', 'procurement', 'hrms', 'manufacturing']
  const FIELD_TYPES = ['TEXT', 'NUMBER', 'DATE', 'DROPDOWN', 'BOOLEAN', 'EMAIL', 'PHONE', 'TEXTAREA', 'URL']

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    platformApi.listFields({ companyId: cId }).then((r) => setFields(r.data || [])).catch((e) => setMsg({ type: 'error', text: e.message })).finally(() => setLoading(false))
  }

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      const options = form.optionsJson ? JSON.parse(form.optionsJson) : undefined
      await platformApi.createField({ ...form, companyId, options })
      setMsg({ type: 'success', text: 'Field created.' }); setModal(false); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'entityName', label: 'Entity', render: (v) => <span className="badge-blue">{v}</span> },
    { key: 'fieldKey',   label: 'Field Key', render: (v) => <code className="text-xs bg-gray-100 px-1 rounded">{v}</code> },
    { key: 'fieldLabel', label: 'Label' },
    { key: 'fieldType',  label: 'Type', render: (v) => <span className="badge-gray">{v}</span> },
    { key: 'isRequired', label: 'Required', render: (v) => v ? '✅' : '—' },
    { key: 'moduleName', label: 'Module' },
    { key: 'helpText',   label: 'Help' },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Dynamic Fields" subtitle="Add custom fields to any entity — no code changes"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Add Field</button>}
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={fields} loading={loading} empty="Select a company and add custom fields" />

      {modal && (
        <Modal title="Create Dynamic Field" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Module" required>
                <select className="input" value={form.moduleName} onChange={sf('moduleName')}>
                  {MODULES.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </FormField>
              <FormField label="Entity" required>
                <select className="input" value={form.entityName} onChange={sf('entityName')}>
                  {ENTITIES.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Field Key" required hint="snake_case, unique per entity">
                <input className="input font-mono" value={form.fieldKey} onChange={sf('fieldKey')} placeholder="meter_number" required />
              </FormField>
              <FormField label="Label" required>
                <input className="input" value={form.fieldLabel} onChange={sf('fieldLabel')} placeholder="Meter Number" required />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Field Type">
                <select className="input" value={form.fieldType} onChange={sf('fieldType')}>
                  {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </FormField>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.isRequired} onChange={sf('isRequired')} />
                  <span className="text-sm font-medium">Required</span>
                </label>
              </div>
            </div>
            {form.fieldType === 'DROPDOWN' && (
              <FormField label="Options (JSON)" hint='[{"value":"A","label":"Option A"},{"value":"B","label":"Option B"}]'>
                <textarea className="input h-20 font-mono text-xs" value={form.optionsJson} onChange={sf('optionsJson')} placeholder='[{"value":"R1","label":"Residential R1"},{"value":"C1","label":"Commercial C1"}]' />
              </FormField>
            )}
            <FormField label="Help Text"><input className="input" value={form.helpText} onChange={sf('helpText')} placeholder="Instructions for this field" /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Field</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// BRANDING
// ─────────────────────────────────────────────────────────────────
export function Branding() {
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState('')
  const [form, setForm] = useState({ primaryColor: '#1e40af', secondaryColor: '#0f172a', accentColor: '#16a34a', appName: '', logoUrl: '', addressLine1: '', taxId: '', phone: '', website: '', emailFromName: '', emailFromAddress: '' })
  const [msg, setMsg] = useState({ type: '', text: '' })

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const loadBranding = (cId) => {
    platformApi.getBranding(cId).then((r) => {
      if (r.data) setForm((f) => ({ ...f, ...r.data }))
    }).catch(() => {})
  }

  const handleSave = async (e) => {
    e.preventDefault()
    try {
      await platformApi.upsertBranding({ companyId, ...form })
      setMsg({ type: 'success', text: 'Branding saved.' })
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const bf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <PageHeader title="Branding & White-Label" />
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="mb-6">
        <select className="input w-56" value={companyId} onChange={(e) => { setCompanyId(e.target.value); loadBranding(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <form onSubmit={handleSave}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5 space-y-4">
            <div className="font-semibold text-gray-700 mb-2">🏢 Company Identity</div>
            <FormField label="App Name"><input className="input" value={form.appName} onChange={bf('appName')} placeholder="Company ERP" /></FormField>
            <FormField label="Logo URL"><input className="input" value={form.logoUrl||''} onChange={bf('logoUrl')} placeholder="https://cdn.company.com/logo.png" /></FormField>
            <FormField label="Office Address"><input className="input" value={form.addressLine1||''} onChange={bf('addressLine1')} placeholder="1 Power House Street, Victoria Island" /></FormField>
            <div className="form-grid">
              <FormField label="Tax ID / TIN"><input className="input" value={form.taxId||''} onChange={bf('taxId')} /></FormField>
              <FormField label="Phone"><input className="input" value={form.phone||''} onChange={bf('phone')} /></FormField>
            </div>
            <FormField label="Website"><input className="input" value={form.website||''} onChange={bf('website')} /></FormField>
          </div>

          <div className="card p-5 space-y-4">
            <div className="font-semibold text-gray-700 mb-2">🎨 Colors & Theme</div>
            {[
              ['primaryColor',   'Primary Color',   'Buttons, sidebar active state'],
              ['secondaryColor', 'Secondary Color', 'Sidebar background'],
              ['accentColor',    'Accent Color',    'Success states, highlights'],
            ].map(([key, label, hint]) => (
              <FormField key={key} label={label} hint={hint}>
                <div className="flex gap-2 items-center">
                  <input type="color" value={form[key]} onChange={bf(key)} className="h-10 w-16 rounded border border-gray-300 cursor-pointer p-1" />
                  <input className="input flex-1 font-mono" value={form[key]} onChange={bf(key)} />
                </div>
              </FormField>
            ))}
            {/* Preview */}
            <div className="mt-4 rounded-xl overflow-hidden border border-gray-200">
              <div className="p-3 text-white text-sm font-semibold" style={{ backgroundColor: form.secondaryColor }}>
                {form.appName || 'ERP Platform'} — Sidebar
              </div>
              <div className="p-3 flex gap-2">
                <button className="px-4 py-2 rounded text-white text-xs font-semibold" style={{ backgroundColor: form.primaryColor }}>Primary Button</button>
                <button className="px-4 py-2 rounded text-white text-xs font-semibold" style={{ backgroundColor: form.accentColor }}>Success</button>
              </div>
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <div className="font-semibold text-gray-700 mb-2">📧 Email Branding</div>
            <FormField label="Email Sender Name"><input className="input" value={form.emailFromName||''} onChange={bf('emailFromName')} placeholder="Company Name" /></FormField>
            <FormField label="From Email Address"><input type="email" className="input" value={form.emailFromAddress||''} onChange={bf('emailFromAddress')} placeholder="noreply@company.com" /></FormField>
            <FormField label="Email Logo URL"><input className="input" value={form.emailLogoUrl||''} onChange={bf('emailLogoUrl')} placeholder="https://..." /></FormField>
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button type="submit" className="btn-primary px-8" disabled={!companyId}>💾 Save Branding</button>
        </div>
      </form>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// SYSTEM SETTINGS
// ─────────────────────────────────────────────────────────────────
export function SystemSettings() {
  const [companies, setCompanies]  = useState([])
  const [companyId, setCompanyId]  = useState('')
  const [settings,  setSettings]   = useState([])
  const [loading,   setLoading]    = useState(false)
  const [changed,   setChanged]    = useState({})
  const [msg, setMsg] = useState({ type: '', text: '' })

  const CATEGORIES = ['SYSTEM', 'FINANCE', 'HRMS', 'INVENTORY', 'NOTIFICATIONS']

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    platformApi.getAllSettings({ companyId: cId }).then((r) => setSettings(r.data || [])).catch((e) => setMsg({ type: 'error', text: e.message })).finally(() => setLoading(false))
  }

  const handleChange = (key, value) => {
    setSettings((s) => s.map((s2) => s2.settingKey === key ? { ...s2, settingValue: String(value) } : s2))
    setChanged((c) => ({ ...c, [key]: value }))
  }

  const handleSave = async () => {
    try {
      const settingsArray = Object.entries(changed).map(([key, value]) => ({ key, value }))
      await platformApi.bulkSettings({ companyId, settings: settingsArray })
      setMsg({ type: 'success', text: 'Settings saved.' })
      setChanged({})
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const grouped = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = settings.filter((s) => s.category === cat)
    return acc
  }, {})

  return (
    <div>
      <PageHeader title="System Settings"
        action={Object.keys(changed).length > 0 ? (
          <button className="btn-success" onClick={handleSave}>💾 Save {Object.keys(changed).length} Change(s)</button>
        ) : null}
      />
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="mb-6">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {loading ? <Loading /> : settings.length === 0 ? (
        <div className="card p-8 text-center text-gray-400">Select a company to view settings. Run the setup wizard first.</div>
      ) : (
        <div className="space-y-6">
          {CATEGORIES.map((cat) => grouped[cat]?.length > 0 && (
            <div key={cat} className="card p-5">
              <div className="font-semibold text-gray-700 mb-4 pb-2 border-b border-gray-200">{cat}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {grouped[cat].map((s) => (
                  <div key={s.settingKey}>
                    <label className="label">{s.label || s.settingKey}</label>
                    {s.valueType === 'BOOLEAN' ? (
                      <select className="input" value={s.settingValue} onChange={(e) => handleChange(s.settingKey, e.target.value)}>
                        <option value="true">Enabled</option>
                        <option value="false">Disabled</option>
                      </select>
                    ) : (
                      <input
                        type={s.valueType === 'NUMBER' ? 'number' : 'text'}
                        className={`input ${changed[s.settingKey] !== undefined ? 'border-amber-400' : ''}`}
                        value={s.settingValue}
                        onChange={(e) => handleChange(s.settingKey, e.target.value)}
                        disabled={!s.isEditable}
                      />
                    )}
                    {s.description && <span className="text-xs text-gray-400 mt-0.5 block">{s.description}</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// PORTAL ACCESS
// ─────────────────────────────────────────────────────────────────
export function PortalAccess() {
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState('')
  const [access,    setAccess]    = useState([])
  const [loading,   setLoading]   = useState(false)
  const [modal,     setModal]     = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ portalType: 'CUSTOMER', entityId: '', entityEmail: '', permissions: ['invoices', 'payments'] })

  const PORTAL_PERMS = {
    CUSTOMER: ['invoices', 'payments', 'orders', 'statements'],
    VENDOR:   ['rfqs', 'purchase_orders', 'invoices', 'deliveries'],
    EMPLOYEE: ['leave', 'payslips', 'attendance', 'profile'],
  }

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    platformApi.listPortalAccess({ companyId: cId }).then((r) => setAccess(r.data || [])).catch((e) => setMsg({ type: 'error', text: e.message })).finally(() => setLoading(false))
  }

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const togglePerm = (perm) => setForm((f) => ({
    ...f, permissions: f.permissions.includes(perm) ? f.permissions.filter((p) => p !== perm) : [...f.permissions, perm],
  }))

  const handleCreate = async (e) => {
    e.preventDefault()
    const tenant = { id: 'default' }
    try {
      const res = await platformApi.createPortalAccess({ companyId, tenantId: tenant.id, ...form })
      setMsg({ type: 'success', text: `Portal access created. Token: ${res.data.portalToken}` })
      setModal(false)
      load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const TYPE_ICONS = { CUSTOMER: '🤝', VENDOR: '📦', EMPLOYEE: '👤' }

  const cols = [
    { key: 'portalType', label: 'Portal', render: (v) => <span>{TYPE_ICONS[v]} {v}</span> },
    { key: 'entityEmail', label: 'Email' },
    { key: 'entityId',    label: 'Entity ID', render: (v) => <code className="text-xs">{v?.slice(0,8)}…</code> },
    { key: 'permissions', label: 'Permissions', render: (v) => { try { return JSON.parse(v).join(', ') } catch { return v } } },
    { key: 'isActive',    label: 'Status', render: (v) => <StatusBadge status={v ? 'active' : 'inactive'} /> },
    { key: 'lastLoginAt', label: 'Last Login', render: (v) => v ? new Date(v).toLocaleString() : 'Never' },
    { key: 'id', label: 'Actions', render: (id, row) => row.isActive && (
      <button className="btn-danger btn-sm" onClick={async () => { await platformApi.revokePortal(id); load(companyId) }}>Revoke</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Portal Access Management" subtitle="Customer · Vendor · Employee portals"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Grant Portal Access</button>}
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={access} loading={loading} empty="No portal access granted yet" />

      {modal && (
        <Modal title="Grant Portal Access" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Portal Type" required>
              <select className="input" value={form.portalType} onChange={(e) => setForm({ ...form, portalType: e.target.value, permissions: PORTAL_PERMS[e.target.value] || [] })}>
                <option value="CUSTOMER">🤝 Customer Portal</option>
                <option value="VENDOR">📦 Vendor Portal</option>
                <option value="EMPLOYEE">👤 Employee Portal</option>
              </select>
            </FormField>
            <FormField label="Portal Email" required hint="User logs in with this email">
              <input type="email" className="input" value={form.entityEmail} onChange={sf('entityEmail')} required />
            </FormField>
            <FormField label="Entity ID" required hint="UUID of the Customer / Vendor / Employee">
              <input className="input font-mono text-xs" value={form.entityId} onChange={sf('entityId')} required placeholder="Paste the UUID from the entity record" />
            </FormField>
            <div>
              <label className="label">Permissions</label>
              <div className="grid grid-cols-2 gap-2">
                {PORTAL_PERMS[form.portalType]?.map((perm) => (
                  <label key={perm} className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded border border-gray-200 hover:bg-gray-50">
                    <input type="checkbox" checked={form.permissions.includes(perm)} onChange={() => togglePerm(perm)} />
                    {perm.replace(/_/g, ' ')}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Grant Access</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
