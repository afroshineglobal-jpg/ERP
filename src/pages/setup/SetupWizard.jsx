// src/pages/setup/SetupWizard.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { orgApi, currencyApi, platformApi } from '../../services/api'
import { Alert, Spinner } from '../../components/ui'

const STEPS = [
  { id: 'company',   label: 'Company',    icon: '🏢' },
  { id: 'modules',   label: 'Modules',    icon: '🧩' },
  { id: 'currency',  label: 'Currency',   icon: '💱' },
  { id: 'branding',  label: 'Branding',   icon: '🎨' },
  { id: 'settings',  label: 'Settings',   icon: '⚙️' },
  { id: 'done',      label: 'Done',       icon: '✅' },
]

const MODULE_LIST = [
  { code: 'FINANCE',       name: 'Finance & Accounting',    icon: '💰', desc: 'GL, AR, AP, Invoices, Reports',         required: true },
  { code: 'INVENTORY',     name: 'Inventory Management',    icon: '📦', desc: 'Products, Warehouses, Stock, FIFO',     required: true },
  { code: 'PROCUREMENT',   name: 'Procurement',             icon: '🛒', desc: 'PR, RFQ, PO, GRN, 3-Way Match',        required: false },
  { code: 'SALES',         name: 'Sales & CRM',             icon: '📈', desc: 'Customers, Invoices, Payments',         required: false },
  { code: 'HRMS',          name: 'HRMS & Payroll',          icon: '👥', desc: 'Employees, Nigeria Payroll, Attendance', required: false },
  { code: 'MANUFACTURING', name: 'Manufacturing (MES/MRP)', icon: '⚙️', desc: 'BoM, Production Orders, WIP, QC',       required: false },
  { code: 'CMMS',          name: 'Maintenance (CMMS)',      icon: '🔧', desc: 'Assets, PM Schedules, Work Orders',     required: false },
  { code: 'PLM',           name: 'Product Lifecycle (PLM)', icon: '📋', desc: 'ECO, Revisions, NPI, Documents',        required: false },
  { code: 'ANALYTICS',     name: 'BI & Analytics',          icon: '📊', desc: 'Dashboards, KPIs, Reports',             required: false },
  { code: 'GATEWAY',       name: 'Integration Hub',         icon: '🔗', desc: 'API Gateway, Webhooks, IoT, Payments',  required: false },
  { code: 'CURRENCY',      name: 'Multi-Currency',          icon: '💱', desc: 'FX Rates, Multi-currency GL, FX P&L',   required: false },
]

function StepIndicator({ steps, current }) {
  return (
    <div className="flex items-center justify-center mb-8">
      {steps.map((step, i) => (
        <div key={step.id} className="flex items-center">
          <div className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold transition-all ${
            i < current  ? 'bg-green-500 text-white' :
            i === current ? 'bg-blue-700 text-white ring-4 ring-blue-200' :
            'bg-gray-200 text-gray-500'
          }`}>
            {i < current ? '✓' : step.icon}
          </div>
          {i < steps.length - 1 && (
            <div className={`w-12 h-1 mx-1 ${i < current ? 'bg-green-500' : 'bg-gray-200'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

export default function SetupWizard() {
  const navigate  = useNavigate()
  const [step, setStep]     = useState(0)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg]       = useState({ type: '', text: '' })

  // Step data
  const [company,   setCompany]   = useState(null)
  const [tenantId,  setTenantId]  = useState(null)
  const [selectedModules, setSelectedModules] = useState(['FINANCE','INVENTORY','PROCUREMENT','SALES','HRMS'])
  const [currencies, setCurrencies] = useState([])
  const [currencyForm, setCurrencyForm] = useState({ baseCurrencyCode: 'NGN', reportingCurrencyCode: 'USD', fxGainAccountId: '', fxLossAccountId: '' })
  const [rates, setRates] = useState([{ fromCurrencyCode: 'USD', toCurrencyCode: 'NGN', rate: '1620' }, { fromCurrencyCode: 'GBP', toCurrencyCode: 'NGN', rate: '2050' }])
  const [branding, setBranding] = useState({ primaryColor: '#1e40af', secondaryColor: '#0f172a', accentColor: '#16a34a', appName: '', emailFromName: '' })
  const [settings, setSettings] = useState({
    fiscal_year_start: '01-01', tax_rate_vat: '7.5',
    approval_above_amount: '100000', pension_employee_rate: '0.08',
    nhf_rate: '0.025', low_stock_alert_days: '7',
  })
  const [companies, setCompanies] = useState([])

  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
    currencyApi.seed().then(() => currencyApi.list().then((r) => setCurrencies(r.data || []))).catch(() => {})
    platformApi.seedModules().catch(() => {})
  }, [])

  // ─── STEP HANDLERS ─────────────────────────────────────────────

  // Step 0: Company selection
  const handleCompany = async () => {
    if (!company) { setMsg({ type: 'error', text: 'Select or enter a company.' }); return }
    setLoading(true)
    try {
      // Try to create tenant record
      const res = await platformApi.createTenant({
        companyId:   company.id,
        companyName: company.name,
        companyCode: company.code,
        adminEmail:  'admin@enterprise.com',
        adminName:   'System Admin',
        plan:        'ENTERPRISE',
      })
      setTenantId(res.data.id)
      setBranding((b) => ({ ...b, appName: `${company.name} ERP`, emailFromName: company.name }))
      next()
    } catch (err) {
      // Tenant might already exist — just proceed
      setMsg({ type: 'info', text: 'Using existing tenant configuration.' })
      next()
    } finally { setLoading(false) }
  }

  // Step 1: Module activation
  const handleModules = async () => {
    if (!tenantId) { next(); return }
    setLoading(true)
    try {
      for (const mod of selectedModules) {
        await platformApi.activateModule({ tenantId, moduleCode: mod }).catch(() => {})
      }
      setMsg({ type: 'success', text: `${selectedModules.length} modules activated.` })
      next()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
    finally { setLoading(false) }
  }

  // Step 2: Currency setup
  const handleCurrency = async () => {
    if (!company) { next(); return }
    setLoading(true)
    try {
      await currencyApi.upsertSettings({ companyId: company.id, ...currencyForm })
      // Set exchange rates
      for (const rate of rates) {
        if (rate.rate && Number(rate.rate) > 0) {
          await currencyApi.setRate({ companyId: company.id, ...rate, rate: Number(rate.rate) }).catch(() => {})
        }
      }
      setMsg({ type: 'success', text: 'Currency configured.' })
      next()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
    finally { setLoading(false) }
  }

  // Step 3: Branding
  const handleBranding = async () => {
    if (!company) { next(); return }
    setLoading(true)
    try {
      await platformApi.upsertBranding({ companyId: company.id, tenantId, ...branding })
      setMsg({ type: 'success', text: 'Branding saved.' })
      next()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
    finally { setLoading(false) }
  }

  // Step 4: System Settings
  const handleSettings = async () => {
    if (!company) { next(); return }
    setLoading(true)
    try {
      const settingsArray = Object.entries(settings).map(([key, value]) => ({
        key, value,
        category: ['fiscal_year_start'].includes(key) ? 'SYSTEM'
          : ['pension_employee_rate','nhf_rate'].includes(key) ? 'HRMS'
          : ['low_stock_alert_days'].includes(key) ? 'INVENTORY'
          : 'FINANCE',
      }))
      await platformApi.bulkSettings({ companyId: company.id, settings: settingsArray })
      if (tenantId) await platformApi.markOnboarded(tenantId).catch(() => {})
      setMsg({ type: 'success', text: 'Settings saved. Setup complete!' })
      next()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
    finally { setLoading(false) }
  }

  const next = () => { setMsg({ type: '', text: '' }); setStep((s) => s + 1) }
  const prev = () => { setMsg({ type: '', text: '' }); setStep((s) => s - 1) }

  const toggleModule = (code) => {
    const required = MODULE_LIST.find((m) => m.code === code)?.required
    if (required) return
    setSelectedModules((prev) => prev.includes(code) ? prev.filter((m) => m !== code) : [...prev, code])
  }

  const sf = (k) => (e) => setSettings((s) => ({ ...s, [k]: e.target.value }))
  const bf = (k) => (e) => setBranding((b) => ({ ...b, [k]: e.target.value }))

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-950 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-900 rounded-t-2xl p-8 text-white text-center">
          <div className="text-4xl mb-2">🏗️</div>
          <h1 className="text-2xl font-bold">ERP Initial Setup</h1>
          <p className="text-blue-200 text-sm mt-1">Configure your platform — takes about 5 minutes</p>
        </div>

        <div className="p-8">
          <StepIndicator steps={STEPS} current={step} />
          <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

          {/* ── STEP 0: COMPANY ─────────────────────────────── */}
          {step === 0 && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Select Your Company</h2>
              <p className="text-gray-500 text-sm mb-6">Choose the company to configure. Companies are created under Organization.</p>
              <div className="space-y-3">
                {companies.map((c) => (
                  <button key={c.id} onClick={() => setCompany(c)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                      company?.id === c.id ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                    <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg">
                      {c.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.code} · {c.email || 'No email'}</div>
                    </div>
                    {company?.id === c.id && <span className="ml-auto text-blue-600 text-xl">✓</span>}
                  </button>
                ))}
                {companies.length === 0 && (
                  <div className="p-8 text-center bg-amber-50 border border-amber-200 rounded-xl">
                    <div className="text-3xl mb-2">⚠️</div>
                    <p className="text-amber-800 font-medium">No companies found.</p>
                    <p className="text-amber-700 text-sm mt-1">Go to <strong>Organization → + Company</strong> first, then return here.</p>
                  </div>
                )}
              </div>
              <div className="flex justify-end mt-6">
                <button className="btn-primary px-8" onClick={handleCompany} disabled={!company || loading}>
                  {loading ? <><Spinner size="sm" /> Working…</> : 'Continue →'}
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 1: MODULES ─────────────────────────────── */}
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Activate Modules</h2>
              <p className="text-gray-500 text-sm mb-6">Select the modules your company needs. Dependencies are auto-activated.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {MODULE_LIST.map((m) => {
                  const enabled = selectedModules.includes(m.code)
                  return (
                    <button key={m.code} onClick={() => toggleModule(m.code)}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${
                        enabled ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                      } ${m.required ? 'opacity-90' : ''}`}>
                      <span className="text-2xl">{m.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-gray-800 flex items-center gap-2">
                          {m.name}
                          {m.required && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">Required</span>}
                        </div>
                        <div className="text-xs text-gray-500 truncate">{m.desc}</div>
                      </div>
                      <div className={`w-5 h-5 rounded flex-shrink-0 border-2 flex items-center justify-center ${enabled ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                        {enabled && <span className="text-white text-xs">✓</span>}
                      </div>
                    </button>
                  )
                })}
              </div>
              <div className="flex gap-3 justify-between mt-6">
                <button className="btn-ghost" onClick={prev}>← Back</button>
                <button className="btn-primary px-8" onClick={handleModules} disabled={loading}>
                  {loading ? <><Spinner size="sm" /> Activating…</> : 'Activate & Continue →'}
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 2: CURRENCY ────────────────────────────── */}
          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Currency Configuration</h2>
              <p className="text-gray-500 text-sm mb-6">Set your base currency, reporting currency, and today's exchange rates.</p>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="form-group">
                  <label className="label">Base Currency <span className="text-red-500">*</span></label>
                  <select className="input" value={currencyForm.baseCurrencyCode} onChange={(e) => setCurrencyForm({ ...currencyForm, baseCurrencyCode: e.target.value })}>
                    {currencies.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.name} ({c.symbol})</option>)}
                  </select>
                  <span className="text-xs text-gray-400 mt-1">Your local currency (usually NGN)</span>
                </div>
                <div className="form-group">
                  <label className="label">Reporting Currency</label>
                  <select className="input" value={currencyForm.reportingCurrencyCode} onChange={(e) => setCurrencyForm({ ...currencyForm, reportingCurrencyCode: e.target.value })}>
                    {currencies.map((c) => <option key={c.code} value={c.code}>{c.code} — {c.name} ({c.symbol})</option>)}
                  </select>
                  <span className="text-xs text-gray-400 mt-1">For management/group reporting (usually USD)</span>
                </div>
              </div>

              <div className="divider" />
              <div className="font-semibold text-sm text-gray-700 mb-3">Today's Exchange Rates</div>
              <div className="space-y-3">
                {rates.map((rate, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <select className="input w-28" value={rate.fromCurrencyCode} onChange={(e) => setRates((r) => { const n=[...r]; n[i]={...n[i],fromCurrencyCode:e.target.value}; return n })}>
                      {currencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                    </select>
                    <span className="text-gray-500 font-medium">→</span>
                    <select className="input w-28" value={rate.toCurrencyCode} onChange={(e) => setRates((r) => { const n=[...r]; n[i]={...n[i],toCurrencyCode:e.target.value}; return n })}>
                      {currencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                    </select>
                    <span className="text-gray-500 text-sm">Rate:</span>
                    <input type="number" className="input w-32" placeholder="e.g. 1620" value={rate.rate} onChange={(e) => setRates((r) => { const n=[...r]; n[i]={...n[i],rate:e.target.value}; return n })} />
                    <button className="text-red-400 hover:text-red-600 text-lg" onClick={() => setRates((r) => r.filter((_,j)=>j!==i))}>×</button>
                  </div>
                ))}
                <button className="btn-ghost btn-sm" onClick={() => setRates((r) => [...r, { fromCurrencyCode: 'EUR', toCurrencyCode: 'NGN', rate: '' }])}>
                  + Add Rate
                </button>
              </div>

              <div className="flex gap-3 justify-between mt-6">
                <button className="btn-ghost" onClick={prev}>← Back</button>
                <button className="btn-primary px-8" onClick={handleCurrency} disabled={loading}>
                  {loading ? <><Spinner size="sm" /> Saving…</> : 'Save & Continue →'}
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3: BRANDING ────────────────────────────── */}
          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Branding & White-Label</h2>
              <p className="text-gray-500 text-sm mb-6">Customize the look and feel of the platform.</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="label">App Name</label>
                  <input className="input" value={branding.appName} onChange={bf('appName')} placeholder="Company ERP" />
                </div>
                <div className="form-group">
                  <label className="label">Email Sender Name</label>
                  <input className="input" value={branding.emailFromName} onChange={bf('emailFromName')} placeholder="Company Name" />
                </div>
                <div className="form-group">
                  <label className="label">Logo URL</label>
                  <input className="input" value={branding.logoUrl||''} onChange={bf('logoUrl')} placeholder="https://..." />
                </div>
                <div className="form-group">
                  <label className="label">Company Website</label>
                  <input className="input" value={branding.website||''} onChange={bf('website')} placeholder="https://..." />
                </div>
                <div className="form-group">
                  <label className="label">Primary Color</label>
                  <div className="flex gap-2 items-center">
                    <input type="color" value={branding.primaryColor} onChange={bf('primaryColor')} className="h-10 w-16 rounded border border-gray-300 cursor-pointer" />
                    <input className="input flex-1" value={branding.primaryColor} onChange={bf('primaryColor')} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="label">Accent Color</label>
                  <div className="flex gap-2 items-center">
                    <input type="color" value={branding.accentColor} onChange={bf('accentColor')} className="h-10 w-16 rounded border border-gray-300 cursor-pointer" />
                    <input className="input flex-1" value={branding.accentColor} onChange={bf('accentColor')} />
                  </div>
                </div>
                <div className="form-group col-span-2">
                  <label className="label">Office Address (for documents)</label>
                  <input className="input" value={branding.addressLine1||''} onChange={bf('addressLine1')} placeholder="1 Power House Street, Victoria Island, Lagos" />
                </div>
                <div className="form-group">
                  <label className="label">Tax ID / TIN</label>
                  <input className="input" value={branding.taxId||''} onChange={bf('taxId')} placeholder="TIN-12345678" />
                </div>
                <div className="form-group">
                  <label className="label">Office Phone</label>
                  <input className="input" value={branding.phone||''} onChange={bf('phone')} placeholder="+234 800 000 0000" />
                </div>
              </div>

              {/* Preview */}
              <div className="mt-4 p-4 rounded-xl border-2 text-sm" style={{ borderColor: branding.primaryColor, backgroundColor: branding.primaryColor + '10' }}>
                <div className="font-semibold" style={{ color: branding.primaryColor }}>Preview — {branding.appName || 'ERP Platform'}</div>
                <div className="text-gray-600 text-xs mt-1">Sidebar and buttons will use your brand colors.</div>
              </div>

              <div className="flex gap-3 justify-between mt-6">
                <button className="btn-ghost" onClick={prev}>← Back</button>
                <button className="btn-primary px-8" onClick={handleBranding} disabled={loading}>
                  {loading ? <><Spinner size="sm" /> Saving…</> : 'Save & Continue →'}
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 4: SETTINGS ────────────────────────────── */}
          {step === 4 && (
            <div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">System Settings</h2>
              <p className="text-gray-500 text-sm mb-6">Configure default system parameters. These can be changed later in Settings.</p>

              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <div className="font-semibold text-xs text-gray-500 uppercase tracking-wider mb-3">📅 General</div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="form-group">
                      <label className="label">Fiscal Year Start</label>
                      <select className="input" value={settings.fiscal_year_start} onChange={sf('fiscal_year_start')}>
                        <option value="01-01">January 1 (Calendar Year)</option>
                        <option value="04-01">April 1 (UK/India)</option>
                        <option value="07-01">July 1</option>
                        <option value="10-01">October 1</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="label">Low Stock Alert (days supply)</label>
                      <input type="number" className="input" value={settings.low_stock_alert_days} onChange={sf('low_stock_alert_days')} />
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                  <div className="font-semibold text-xs text-green-600 uppercase tracking-wider mb-3">💰 Finance</div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="form-group">
                      <label className="label">VAT Rate (%)</label>
                      <input type="number" className="input" value={settings.tax_rate_vat} onChange={sf('tax_rate_vat')} step="0.1" />
                      <span className="text-xs text-gray-400">Nigeria VAT = 7.5%</span>
                    </div>
                    <div className="form-group">
                      <label className="label">Auto-approve below (₦)</label>
                      <input type="number" className="input" value={settings.approval_above_amount} onChange={sf('approval_above_amount')} />
                      <span className="text-xs text-gray-400">POs below this skip approval</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                  <div className="font-semibold text-xs text-purple-600 uppercase tracking-wider mb-3">👥 HRMS (Nigeria)</div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="form-group">
                      <label className="label">Employee Pension Rate</label>
                      <select className="input" value={settings.pension_employee_rate} onChange={sf('pension_employee_rate')}>
                        <option value="0.08">8% (Standard)</option>
                        <option value="0.09">9%</option>
                        <option value="0.10">10%</option>
                      </select>
                      <span className="text-xs text-gray-400">Minimum 8% by PRA</span>
                    </div>
                    <div className="form-group">
                      <label className="label">NHF Rate</label>
                      <select className="input" value={settings.nhf_rate} onChange={sf('nhf_rate')}>
                        <option value="0.025">2.5% (Standard)</option>
                        <option value="0">0% (Not applicable)</option>
                      </select>
                      <span className="text-xs text-gray-400">National Housing Fund</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-between mt-6">
                <button className="btn-ghost" onClick={prev}>← Back</button>
                <button className="btn-success px-8" onClick={handleSettings} disabled={loading}>
                  {loading ? <><Spinner size="sm" /> Finishing…</> : '🚀 Complete Setup'}
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 5: DONE ─────────────────────────────────── */}
          {step === 5 && (
            <div className="text-center py-6">
              <div className="text-7xl mb-6 animate-bounce">🎉</div>
              <h2 className="text-2xl font-bold text-gray-800 mb-3">Setup Complete!</h2>
              <p className="text-gray-500 mb-8">Your ERP platform is configured and ready to use.</p>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8 text-left">
                {[
                  ['🏢', 'Company',    'Organization configured'],
                  ['🧩', 'Modules',    `${selectedModules.length} modules active`],
                  ['💱', 'Currency',   `Base: ${currencyForm.baseCurrencyCode} | Report: ${currencyForm.reportingCurrencyCode}`],
                  ['🎨', 'Branding',   'Logo & colors set'],
                  ['⚙️', 'Settings',   'Defaults configured'],
                  ['✅', 'Ready',      'All systems go!'],
                ].map(([icon, title, desc]) => (
                  <div key={title} className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-xl">
                    <span className="text-xl">{icon}</span>
                    <div>
                      <div className="font-semibold text-sm text-green-800">{title}</div>
                      <div className="text-xs text-green-600">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800 mb-6 text-left">
                <div className="font-semibold mb-2">📋 Recommended Next Steps:</div>
                <ol className="list-decimal pl-5 space-y-1 text-xs">
                  <li>Go to <strong>Chart of Accounts</strong> → verify 25 accounts are seeded</li>
                  <li>Create <strong>Products</strong> and <strong>Warehouses</strong></li>
                  <li>Perform first <strong>Stock Receipt</strong> to test inventory</li>
                  <li>Create a <strong>Vendor</strong> and test the procurement flow</li>
                  <li>Create an <strong>Employee</strong> and run first payroll</li>
                  <li>Go to <strong>Analytics</strong> → click Refresh Data for live dashboards</li>
                </ol>
              </div>

              <button className="btn-primary px-12 py-3 text-lg" onClick={() => navigate('/dashboard')}>
                🏠 Go to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
