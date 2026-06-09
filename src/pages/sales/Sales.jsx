// src/pages/sales/Sales.jsx
// Sales & CRM — uses the Finance AR API endpoints as the backend
// (createCustomer is already in arApi, invoicing in arApi, payments in paymentsApi)
import { useState, useEffect } from 'react'
import { arApi, accountsApi, paymentsApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField, Loading } from '../../components/ui'

// ─────────────────────────────────────────────────────────────────
// CUSTOMERS (Sales view of Finance Customers)
// ─────────────────────────────────────────────────────────────────
export function Customers() {
  const [companies,  setCompanies]  = useState([])
  const [customers,  setCustomers]  = useState([])
  const [loading,    setLoading]    = useState(false)
  const [modal,      setModal]      = useState(false)
  const [msg, setMsg]               = useState({ type: '', text: '' })
  const [companyId,  setCompanyId]  = useState('')
  const [detail,     setDetail]     = useState(null)

  const [form, setForm] = useState({
    name: '', email: '', phone: '', address: '',
    taxId: '', creditLimit: '', paymentTerms: 30, currency: 'NGN',
  })

  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
  }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    arApi.listCustomers({ companyId: cId })
      .then((r) => setCustomers(r.data || []))
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await arApi.createCustomer({ ...form, companyId })
      setMsg({ type: 'success', text: 'Customer created' })
      setModal(false); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const viewDetail = async (id) => {
    try {
      const res = await arApi.getCustomer(id)
      setDetail(res.data)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'code',     label: 'Code' },
    { key: 'name',     label: 'Customer Name' },
    { key: 'email',    label: 'Email' },
    { key: 'phone',    label: 'Phone' },
    { key: 'paymentTerms', label: 'Terms', render: (v) => `Net ${v}` },
    { key: 'currency', label: 'Currency', render: (v) => <span className="badge-blue">{v}</span> },
    { key: 'creditLimit', label: 'Credit Limit', render: (v) => v ? `₦${Number(v).toLocaleString()}` : 'Unlimited' },
    { key: 'isActive', label: 'Status', render: (v) => <StatusBadge status={v ? 'active' : 'inactive'} /> },
    { key: 'id', label: 'Detail', render: (id) => (
      <button className="btn-ghost btn-sm" onClick={() => viewDetail(id)}>View</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Customers"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ New Customer</button>}
      />
      <div className="mb-4">
        <select className="input w-56" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={customers} loading={loading} empty="Select a company" />

      {/* Create Customer Modal */}
      {modal && (
        <Modal title="Create Customer" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
              <FormField label="Email"><input type="email" className="input" value={form.email} onChange={sf('email')} /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Phone"><input className="input" value={form.phone} onChange={sf('phone')} /></FormField>
              <FormField label="Tax ID / VAT"><input className="input" value={form.taxId} onChange={sf('taxId')} /></FormField>
            </div>
            <FormField label="Address"><input className="input" value={form.address} onChange={sf('address')} /></FormField>
            <div className="form-grid">
              <FormField label="Credit Limit (₦)"><input type="number" className="input" min="0" value={form.creditLimit} onChange={sf('creditLimit')} /></FormField>
              <FormField label="Payment Terms (days)"><input type="number" className="input" min="0" value={form.paymentTerms} onChange={sf('paymentTerms')} /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Currency">
                <select className="input" value={form.currency} onChange={sf('currency')}>
                  <option value="NGN">NGN — Nigerian Naira</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="GBP">GBP — British Pound</option>
                  <option value="EUR">EUR — Euro</option>
                </select>
              </FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Customer</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Detail Modal */}
      {detail && (
        <Modal title={`Customer — ${detail.name}`} onClose={() => setDetail(null)} wide>
          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            {[
              ['Code', detail.code], ['Email', detail.email],
              ['Phone', detail.phone], ['Tax ID', detail.taxId],
              ['Credit Limit', detail.creditLimit ? `₦${Number(detail.creditLimit).toLocaleString()}` : 'Unlimited'],
              ['Payment Terms', `Net ${detail.paymentTerms}`],
            ].map(([k, v]) => (
              <div key={k}><span className="label">{k}</span>{v || '—'}</div>
            ))}
          </div>

          {detail.invoices?.length > 0 && (
            <>
              <div className="font-semibold text-sm mb-2">Recent Invoices</div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Invoice #</th><th>Total</th><th>Balance Due</th><th>Status</th></tr></thead>
                  <tbody>
                    {detail.invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td>{inv.invoiceNumber}</td>
                        <td>₦{inv.totalAmount?.toLocaleString()}</td>
                        <td className="text-red-600 font-semibold">₦{inv.balanceDue?.toLocaleString()}</td>
                        <td><StatusBadge status={inv.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// LEADS (Lightweight CRM — stored as metadata notes since no dedicated module)
// ─────────────────────────────────────────────────────────────────
export function Leads() {
  // Lightweight client-side lead tracker for testing
  const [leads, setLeads] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('erp_leads') || '[]') } catch { return [] }
  })
  const [modal, setModal] = useState(false)
  const [form, setForm]   = useState({ company: '', contact: '', email: '', phone: '', value: '', status: 'NEW', notes: '' })

  const save = (updated) => { setLeads(updated); sessionStorage.setItem('erp_leads', JSON.stringify(updated)) }
  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleCreate = (e) => {
    e.preventDefault()
    save([...leads, { ...form, id: Date.now().toString(), createdAt: new Date().toISOString() }])
    setModal(false); setForm({ company: '', contact: '', email: '', phone: '', value: '', status: 'NEW', notes: '' })
  }

  const updateStatus = (id, status) => save(leads.map((l) => l.id === id ? { ...l, status } : l))

  const STATUS_COLORS = { NEW: 'badge-blue', CONTACTED: 'badge-yellow', QUALIFIED: 'badge-green', LOST: 'badge-red', WON: 'badge-green' }

  const cols = [
    { key: 'company',   label: 'Company' },
    { key: 'contact',   label: 'Contact' },
    { key: 'email',     label: 'Email' },
    { key: 'value',     label: 'Est. Value', render: (v) => v ? `₦${Number(v).toLocaleString()}` : '—' },
    { key: 'status',    label: 'Status', render: (v) => <span className={STATUS_COLORS[v] || 'badge-gray'}>{v}</span> },
    { key: 'id', label: 'Actions', render: (id, row) => (
      <select className="input w-32 text-xs" value={row.status} onChange={(e) => updateStatus(id, e.target.value)}>
        {['NEW', 'CONTACTED', 'QUALIFIED', 'WON', 'LOST'].map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
  ]

  return (
    <div>
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700 mb-4">
        ℹ️ Leads are stored in session memory only — for testing purposes. Connect a dedicated Sales CRM module for persistence.
      </div>
      <PageHeader title="Sales Leads (CRM)"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ New Lead</button>}
      />
      <DataTable columns={cols} data={leads} empty="No leads yet — create one to test the flow" />

      {modal && (
        <Modal title="Create Lead" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Company" required><input className="input" value={form.company} onChange={sf('company')} required /></FormField>
              <FormField label="Contact Name" required><input className="input" value={form.contact} onChange={sf('contact')} required /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Email"><input type="email" className="input" value={form.email} onChange={sf('email')} /></FormField>
              <FormField label="Phone"><input className="input" value={form.phone} onChange={sf('phone')} /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Estimated Value (₦)"><input type="number" className="input" min="0" value={form.value} onChange={sf('value')} /></FormField>
              <FormField label="Status">
                <select className="input" value={form.status} onChange={sf('status')}>
                  <option value="NEW">NEW</option><option value="CONTACTED">CONTACTED</option>
                  <option value="QUALIFIED">QUALIFIED</option>
                </select>
              </FormField>
            </div>
            <FormField label="Notes"><textarea className="input h-20" value={form.notes} onChange={sf('notes')} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Add Lead</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// SALES ORDERS — thin wrapper that creates an Invoice as a Sales Order
// ─────────────────────────────────────────────────────────────────
export function SalesOrders() {
  return (
    <div>
      <PageHeader title="Sales Orders" />
      <div className="card p-8 text-center">
        <div className="text-5xl mb-4">🧾</div>
        <h3 className="font-semibold text-gray-700 mb-2">Sales Orders = AR Invoices</h3>
        <p className="text-gray-500 text-sm mb-4">
          In this ERP, a Sales Order flows through the <strong>AR Invoices</strong> module.
          Create an Invoice → Post it → Record a Payment to complete the sales cycle.
        </p>
        <div className="flex gap-3 justify-center">
          <a href="/invoices" className="btn-primary">Go to AR Invoices →</a>
          <a href="/payments" className="btn-ghost">Record Payment →</a>
        </div>
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700 text-left max-w-md mx-auto">
          <div className="font-semibold mb-2">💡 Full Sales Flow:</div>
          <ol className="list-decimal pl-4 space-y-1">
            <li>Create Customer (this page → Customers tab)</li>
            <li>Create Invoice (AR Invoices → Post Invoice)</li>
            <li>Auto: DR Accounts Receivable / CR Revenue</li>
            <li>Record Payment (Payments → CUSTOMER_RECEIPT)</li>
            <li>Auto: DR Cash/Bank / CR Accounts Receivable</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
