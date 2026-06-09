// src/pages/finance/InvoicesBillsPayments.jsx
import { useState, useEffect, useCallback } from 'react'
import { arApi, apApi, paymentsApi, accountsApi, orgApi } from '../../services/api'
import {
  Alert, Modal, PageHeader, DataTable, StatusBadge,
  FormField, Loading, Pagination,
} from '../../components/ui'

// ─────────────────────────────────────────────────────────────────
// HELPER — company picker hook
// ─────────────────────────────────────────────────────────────────
function useSetup() {
  const [companies,  setCompanies]  = useState([])
  const [companyId,  setCompanyId]  = useState('')
  const [accounts,   setAccounts]   = useState([])
  const [customers,  setCustomers]  = useState([])
  const [vendors,    setVendors]    = useState([])

  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
  }, [])

  const onCompany = useCallback((cId) => {
    setCompanyId(cId)
    if (!cId) return
    accountsApi.list({ companyId: cId })
      .then((r) => setAccounts(r.data || [])).catch(() => {})
    arApi.listCustomers({ companyId: cId })
      .then((r) => setCustomers(r.data || [])).catch(() => {})
    apApi.listVendors({ companyId: cId })
      .then((r) => setVendors(r.data || [])).catch(() => {})
  }, [])

  return { companies, companyId, onCompany, accounts, customers, vendors }
}

// ─────────────────────────────────────────────────────────────────
// AR INVOICES
// ─────────────────────────────────────────────────────────────────
export function Invoices() {
  const { companies, companyId, onCompany, accounts, customers } = useSetup()
  const [invoices,   setInvoices]   = useState([])
  const [loading,    setLoading]    = useState(false)
  const [modal,      setModal]      = useState(null) // 'create' | 'detail'
  const [selected,   setSelected]   = useState(null)
  const [page,       setPage]       = useState(1)
  const [total,      setTotal]      = useState(0)
  const [msg, setMsg]               = useState({ type: '', text: '' })

  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({
    customerId: '', date: today, dueDate: today,
    arAccountId: '', revenueAccountId: '', description: '',
    lines: [{ description: '', quantity: 1, unitPrice: '', taxRate: 0 }],
  })

  const load = useCallback(async (cId = companyId, p = page) => {
    if (!cId) return
    setLoading(true)
    try {
      const res = await arApi.listInvoices({ companyId: cId, page: p, limit: 20 })
      setInvoices(res.data || [])
      setTotal(res.meta?.pagination?.total || 0)
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }, [companyId, page])

  useEffect(() => { if (companyId) load() }, [companyId])

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setLine = (i, k) => (e) => setForm((f) => {
    const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: e.target.value }; return { ...f, lines }
  })
  const addLine = () => setForm((f) => ({ ...f, lines: [...f.lines, { description: '', quantity: 1, unitPrice: '', taxRate: 0 }] }))

  const lineTotal = form.lines.reduce((s, l) => {
    const sub = Number(l.quantity || 0) * Number(l.unitPrice || 0)
    return s + sub + sub * (Number(l.taxRate || 0) / 100)
  }, 0)

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await arApi.createInvoice({ ...form, companyId })
      setMsg({ type: 'success', text: 'Invoice created' })
      setModal(null)
      setForm({ customerId: '', date: today, dueDate: today, arAccountId: '', revenueAccountId: '', description: '', lines: [{ description: '', quantity: 1, unitPrice: '', taxRate: 0 }] })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handlePost = async (id) => {
    try {
      await arApi.postInvoice(id)
      setMsg({ type: 'success', text: 'Invoice posted! GL journal created.' })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleView = async (id) => {
    try {
      const res = await arApi.getInvoice(id)
      setSelected(res.data)
      setModal('detail')
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const assetAccounts   = accounts.filter((a) => a.type === 'ASSET')
  const incomeAccounts  = accounts.filter((a) => a.type === 'INCOME')

  const cols = [
    { key: 'invoiceNumber', label: 'Invoice #' },
    { key: 'customer',      label: 'Customer',  render: (v) => v?.name },
    { key: 'date',          label: 'Date',       render: (v) => new Date(v).toLocaleDateString() },
    { key: 'dueDate',       label: 'Due',        render: (v) => new Date(v).toLocaleDateString() },
    { key: 'totalAmount',   label: 'Total',      render: (v) => `₦${(v || 0).toLocaleString()}` },
    { key: 'balanceDue',    label: 'Balance Due',render: (v) => <strong>₦{(v || 0).toLocaleString()}</strong> },
    { key: 'status',        label: 'Status',     render: (v) => <StatusBadge status={v} /> },
    {
      key: 'id', label: 'Actions', render: (id, row) => (
        <div className="flex gap-2">
          <button className="btn-ghost btn-sm" onClick={() => handleView(id)}>View</button>
          {row.status === 'draft' && (
            <button className="btn-success btn-sm" onClick={() => handlePost(id)}>Post</button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader
        title="AR Invoices"
        subtitle={`${total} total`}
        action={<button className="btn-primary" onClick={() => setModal('create')}>+ New Invoice</button>}
      />

      {/* Company picker */}
      <div className="mb-4">
        <select className="input w-56" value={companyId} onChange={(e) => { onCompany(e.target.value); load(e.target.value, 1) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <DataTable columns={cols} data={invoices} loading={loading} empty="Select a company to view invoices" />
      <Pagination page={page} totalPages={Math.ceil(total / 20)} onChange={(p) => { setPage(p); load(companyId, p) }} />

      {/* Create Invoice Modal */}
      {modal === 'create' && (
        <Modal title="Create Invoice" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Customer" required>
                <select className="input" value={form.customerId} onChange={sf('customerId')} required>
                  <option value="">— Select —</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                </select>
              </FormField>
              <FormField label="Description">
                <input className="input" value={form.description} onChange={sf('description')} />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Invoice Date" required>
                <input type="date" className="input" value={form.date} onChange={sf('date')} required />
              </FormField>
              <FormField label="Due Date" required>
                <input type="date" className="input" value={form.dueDate} onChange={sf('dueDate')} required />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="AR Account (Asset)" required hint="Accounts Receivable control account">
                <select className="input" value={form.arAccountId} onChange={sf('arAccountId')} required>
                  <option value="">— Select —</option>
                  {assetAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                </select>
              </FormField>
              <FormField label="Revenue Account (Income)" required>
                <select className="input" value={form.revenueAccountId} onChange={sf('revenueAccountId')} required>
                  <option value="">— Select —</option>
                  {incomeAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                </select>
              </FormField>
            </div>

            <div className="divider" />
            <div className="font-semibold text-sm">Invoice Lines</div>

            {form.lines.map((line, i) => (
              <div key={i} className="grid grid-cols-4 gap-2 items-end">
                <FormField label={i === 0 ? 'Description' : ''}>
                  <input className="input" value={line.description} onChange={setLine(i, 'description')} required />
                </FormField>
                <FormField label={i === 0 ? 'Qty' : ''}>
                  <input type="number" className="input" min="0.01" step="0.01" value={line.quantity} onChange={setLine(i, 'quantity')} required />
                </FormField>
                <FormField label={i === 0 ? 'Unit Price (₦)' : ''}>
                  <input type="number" className="input" min="0" step="0.01" value={line.unitPrice} onChange={setLine(i, 'unitPrice')} required />
                </FormField>
                <FormField label={i === 0 ? 'Tax %' : ''}>
                  <input type="number" className="input" min="0" max="100" value={line.taxRate} onChange={setLine(i, 'taxRate')} />
                </FormField>
              </div>
            ))}
            <div className="flex items-center justify-between">
              <button type="button" className="btn-ghost btn-sm" onClick={addLine}>+ Add Line</button>
              <span className="text-sm font-semibold">Total: ₦{lineTotal.toFixed(2)}</span>
            </div>

            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Invoice</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Detail Modal */}
      {modal === 'detail' && selected && (
        <Modal title={`Invoice — ${selected.invoiceNumber}`} onClose={() => setModal(null)} wide>
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-4">
              <div><span className="label">Customer</span>{selected.customer?.name}</div>
              <div><span className="label">Status</span><StatusBadge status={selected.status} /></div>
              <div><span className="label">Due Date</span>{new Date(selected.dueDate).toLocaleDateString()}</div>
              <div><span className="label">Total</span><strong>₦{(selected.totalAmount || 0).toLocaleString()}</strong></div>
              <div><span className="label">Paid</span>₦{(selected.paidAmount || 0).toLocaleString()}</div>
              <div><span className="label">Balance Due</span><strong className="text-red-600">₦{(selected.balanceDue || 0).toLocaleString()}</strong></div>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Tax</th><th>Total</th></tr></thead>
                <tbody>
                  {selected.lines?.map((l) => (
                    <tr key={l.id}>
                      <td>{l.description}</td>
                      <td>{l.quantity}</td>
                      <td>₦{l.unitPrice?.toLocaleString()}</td>
                      <td>{l.taxRate}%</td>
                      <td><strong>₦{l.lineTotal?.toLocaleString()}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {selected.payments?.length > 0 && (
              <div>
                <div className="font-semibold mb-2">Payments</div>
                {selected.payments.map((p) => (
                  <div key={p.id} className="text-xs text-gray-600 flex gap-4">
                    <span>{p.payment?.paymentNumber}</span>
                    <span>₦{p.amount?.toLocaleString()}</span>
                    <span>{p.payment?.method}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end pt-2 border-t">
              {selected.status === 'draft' && (
                <button className="btn-success" onClick={() => { handlePost(selected.id); setModal(null) }}>
                  Post Invoice (Create GL Journal)
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// AP BILLS
// ─────────────────────────────────────────────────────────────────
export function Bills() {
  const { companies, companyId, onCompany, accounts, vendors } = useSetup()
  const [bills,   setBills]   = useState([])
  const [loading, setLoading] = useState(false)
  const [modal,   setModal]   = useState(null)
  const [page,    setPage]    = useState(1)
  const [total,   setTotal]   = useState(0)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({
    vendorId: '', date: today, dueDate: today,
    expenseAccountId: '', apAccountId: '', description: '',
    lines: [{ description: '', quantity: 1, unitPrice: '', taxRate: 0 }],
  })

  const load = useCallback(async (cId = companyId, p = page) => {
    if (!cId) return
    setLoading(true)
    try {
      const res = await apApi.listBills({ companyId: cId, page: p, limit: 20 })
      setBills(res.data || [])
      setTotal(res.meta?.pagination?.total || 0)
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }, [companyId, page])

  useEffect(() => { if (companyId) load() }, [companyId])

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setLine = (i, k) => (e) => setForm((f) => {
    const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: e.target.value }; return { ...f, lines }
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await apApi.createBill({ ...form, companyId })
      setMsg({ type: 'success', text: 'Bill created' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handlePost = async (id) => {
    try {
      await apApi.postBill(id)
      setMsg({ type: 'success', text: 'Bill posted! AP journal created.' })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const expenseAccounts  = accounts.filter((a) => a.type === 'EXPENSE')
  const liabilityAccounts = accounts.filter((a) => a.type === 'LIABILITY')

  const cols = [
    { key: 'billNumber', label: 'Bill #' },
    { key: 'vendor',     label: 'Vendor',  render: (v) => v?.name },
    { key: 'date',       label: 'Date',    render: (v) => new Date(v).toLocaleDateString() },
    { key: 'dueDate',    label: 'Due',     render: (v) => new Date(v).toLocaleDateString() },
    { key: 'totalAmount',label: 'Total',   render: (v) => `₦${(v || 0).toLocaleString()}` },
    { key: 'balanceDue', label: 'Balance', render: (v) => <strong>₦{(v || 0).toLocaleString()}</strong> },
    { key: 'status',     label: 'Status',  render: (v) => <StatusBadge status={v} /> },
    {
      key: 'id', label: 'Actions', render: (id, row) => row.status === 'draft' && (
        <button className="btn-success btn-sm" onClick={() => handlePost(id)}>Post</button>
      ),
    },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="AP Bills"
        action={<button className="btn-primary" onClick={() => setModal('create')}>+ New Bill</button>}
      />
      <div className="mb-4">
        <select className="input w-56" value={companyId} onChange={(e) => { onCompany(e.target.value); load(e.target.value, 1) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={bills} loading={loading} empty="Select a company to view bills" />
      <Pagination page={page} totalPages={Math.ceil(total / 20)} onChange={(p) => { setPage(p); load(companyId, p) }} />

      {modal === 'create' && (
        <Modal title="Create Vendor Bill" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Vendor" required>
              <select className="input" value={form.vendorId} onChange={sf('vendorId')} required>
                <option value="">— Select —</option>
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.code})</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Bill Date" required>
                <input type="date" className="input" value={form.date} onChange={sf('date')} required />
              </FormField>
              <FormField label="Due Date" required>
                <input type="date" className="input" value={form.dueDate} onChange={sf('dueDate')} required />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Expense Account" required>
                <select className="input" value={form.expenseAccountId} onChange={sf('expenseAccountId')} required>
                  <option value="">— Select —</option>
                  {expenseAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                </select>
              </FormField>
              <FormField label="AP Account (Liability)" required>
                <select className="input" value={form.apAccountId} onChange={sf('apAccountId')} required>
                  <option value="">— Select —</option>
                  {liabilityAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                </select>
              </FormField>
            </div>

            <div className="divider" />
            <div className="font-semibold text-sm">Bill Lines</div>
            {form.lines.map((line, i) => (
              <div key={i} className="grid grid-cols-4 gap-2 items-end">
                <FormField label={i === 0 ? 'Description' : ''}>
                  <input className="input" value={line.description} onChange={setLine(i, 'description')} required />
                </FormField>
                <FormField label={i === 0 ? 'Qty' : ''}>
                  <input type="number" className="input" min="0.01" step="0.01" value={line.quantity} onChange={setLine(i, 'quantity')} />
                </FormField>
                <FormField label={i === 0 ? 'Unit Price (₦)' : ''}>
                  <input type="number" className="input" min="0" step="0.01" value={line.unitPrice} onChange={setLine(i, 'unitPrice')} required />
                </FormField>
                <FormField label={i === 0 ? 'Tax %' : ''}>
                  <input type="number" className="input" min="0" max="100" value={line.taxRate} onChange={setLine(i, 'taxRate')} />
                </FormField>
              </div>
            ))}
            <button type="button" className="btn-ghost btn-sm" onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, { description: '', quantity: 1, unitPrice: '', taxRate: 0 }] }))}>
              + Add Line
            </button>

            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Bill</button>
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
export function Payments() {
  const { companies, companyId, onCompany, accounts, customers, vendors } = useSetup()
  const [payments, setPayments] = useState([])
  const [invoices, setInvoices] = useState([])
  const [bills,    setBills]    = useState([])
  const [loading,  setLoading]  = useState(false)
  const [modal,    setModal]    = useState(false)
  const [page,     setPage]     = useState(1)
  const [total,    setTotal]    = useState(0)
  const [msg, setMsg]           = useState({ type: '', text: '' })

  const today = new Date().toISOString().split('T')[0]
  const [form, setForm] = useState({
    type: 'CUSTOMER_RECEIPT', customerId: '', vendorId: '',
    date: today, amount: '', method: 'BANK_TRANSFER',
    bankAccountId: '', reference: '', notes: '',
    allocations: [],
  })

  const load = useCallback(async (cId = companyId, p = page) => {
    if (!cId) return
    setLoading(true)
    try {
      const [pRes, iRes, bRes] = await Promise.all([
        paymentsApi.list({ companyId: cId, page: p, limit: 20 }),
        arApi.listInvoices({ companyId: cId, status: 'posted', limit: 100 }),
        apApi.listBills({ companyId: cId, status: 'posted', limit: 100 }),
      ])
      setPayments(pRes.data || [])
      setTotal(pRes.meta?.pagination?.total || 0)
      setInvoices(iRes.data || [])
      setBills(bRes.data || [])
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }, [companyId, page])

  useEffect(() => { if (companyId) load() }, [companyId])

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const bankAccounts = accounts.filter((a) => a.type === 'ASSET')

  // Build allocation from selected doc
  const buildAlloc = (docId, amount) => setForm((f) => {
    const existing = f.allocations.find((a) => a.documentId === docId)
    if (existing) return { ...f, allocations: f.allocations.filter((a) => a.documentId !== docId) }
    return { ...f, allocations: [...f.allocations, { documentId: docId, amount: Number(amount) }] }
  })

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...form,
        companyId,
        amount: Number(form.amount),
        allocations: form.allocations.length ? form.allocations : undefined,
        customerId: form.type === 'CUSTOMER_RECEIPT' ? form.customerId : undefined,
        vendorId:   form.type === 'VENDOR_PAYMENT'   ? form.vendorId   : undefined,
      }
      await paymentsApi.create(payload)
      setMsg({ type: 'success', text: 'Payment posted! Journal entry created.' })
      setModal(false); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const TYPE_MAP = { CUSTOMER_RECEIPT: 'badge-green', VENDOR_PAYMENT: 'badge-red' }

  const cols = [
    { key: 'paymentNumber', label: 'Payment #' },
    { key: 'type',          label: 'Type',   render: (v) => <span className={TYPE_MAP[v] || 'badge-gray'}>{v}</span> },
    { key: 'customer',      label: 'Party',  render: (v, r) => v?.name || r.vendor?.name },
    { key: 'date',          label: 'Date',   render: (v) => new Date(v).toLocaleDateString() },
    { key: 'amount',        label: 'Amount', render: (v) => <strong>₦{(v || 0).toLocaleString()}</strong> },
    { key: 'method',        label: 'Method', render: (v) => <span className="badge-blue">{v}</span> },
    { key: 'bankAccount',   label: 'Account',render: (v) => v?.name },
    { key: 'status',        label: 'Status', render: (v) => <StatusBadge status={v} /> },
  ]

  const availableDocs = form.type === 'CUSTOMER_RECEIPT'
    ? invoices.filter((i) => !form.customerId || i.customerId === form.customerId)
    : bills.filter((b) => !form.vendorId || b.vendorId === form.vendorId)

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Payments"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Record Payment</button>}
      />
      <div className="mb-4">
        <select className="input w-56" value={companyId} onChange={(e) => { onCompany(e.target.value); load(e.target.value, 1) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={payments} loading={loading} empty="Select a company to view payments" />
      <Pagination page={page} totalPages={Math.ceil(total / 20)} onChange={(p) => { setPage(p); load(companyId, p) }} />

      {modal && (
        <Modal title="Record Payment" onClose={() => setModal(false)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Payment Type" required>
              <select className="input" value={form.type} onChange={sf('type')}>
                <option value="CUSTOMER_RECEIPT">CUSTOMER RECEIPT (Money IN)</option>
                <option value="VENDOR_PAYMENT">VENDOR PAYMENT (Money OUT)</option>
              </select>
            </FormField>

            {form.type === 'CUSTOMER_RECEIPT' ? (
              <FormField label="Customer" required>
                <select className="input" value={form.customerId} onChange={sf('customerId')} required>
                  <option value="">— Select —</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </FormField>
            ) : (
              <FormField label="Vendor" required>
                <select className="input" value={form.vendorId} onChange={sf('vendorId')} required>
                  <option value="">— Select —</option>
                  {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </FormField>
            )}

            <div className="form-grid">
              <FormField label="Date" required>
                <input type="date" className="input" value={form.date} onChange={sf('date')} required />
              </FormField>
              <FormField label="Amount (₦)" required>
                <input type="number" className="input" min="0.01" step="0.01" value={form.amount} onChange={sf('amount')} required />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Method">
                <select className="input" value={form.method} onChange={sf('method')}>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                </select>
              </FormField>
              <FormField label="Reference">
                <input className="input" value={form.reference} onChange={sf('reference')} placeholder="Transfer ref, cheque no." />
              </FormField>
            </div>
            <FormField label="Bank / Cash Account (Asset)" required>
              <select className="input" value={form.bankAccountId} onChange={sf('bankAccountId')} required>
                <option value="">— Select Account —</option>
                {bankAccounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
              </select>
            </FormField>

            {/* Allocations */}
            {availableDocs.length > 0 && (
              <>
                <div className="divider" />
                <div className="font-semibold text-sm">Allocate to {form.type === 'CUSTOMER_RECEIPT' ? 'Invoices' : 'Bills'}</div>
                <p className="text-xs text-gray-400">Optional — select documents to apply this payment against</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {availableDocs.map((doc) => {
                    const isChecked = form.allocations.some((a) => a.documentId === doc.id)
                    return (
                      <label key={doc.id} className="flex items-center gap-3 text-sm cursor-pointer p-2 rounded hover:bg-gray-50 border border-gray-200">
                        <input type="checkbox" checked={isChecked} onChange={() => buildAlloc(doc.id, doc.balanceDue)} />
                        <span className="flex-1">{doc.invoiceNumber || doc.billNumber}</span>
                        <span className="text-gray-500">Balance: ₦{doc.balanceDue?.toLocaleString()}</span>
                      </label>
                    )
                  })}
                </div>
              </>
            )}

            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-success">💳 Post Payment</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
