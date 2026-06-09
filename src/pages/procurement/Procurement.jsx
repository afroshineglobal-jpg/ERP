// src/pages/procurement/Procurement.jsx
import { useState, useEffect } from 'react'
import { procurementApi, inventoryApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField, Loading } from '../../components/ui'

// ─────────────────────────────────────────────────────────────────
// SHARED: useCompanies hook
// ─────────────────────────────────────────────────────────────────
function useCompanies() {
  const [companies, setCompanies] = useState([])
  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])
  return companies
}

// ─────────────────────────────────────────────────────────────────
// VENDORS
// ─────────────────────────────────────────────────────────────────
export function Vendors() {
  const companies = useCompanies()
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(false)
  const [modal,   setModal]   = useState(false)
  const [msg, setMsg]         = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')

  const [form, setForm] = useState({ vendorId: '', vendorType: 'GOODS', country: '', contactPerson: '', contactPhone: '' })

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    procurementApi.listVendorProfiles({ companyId: cId })
      .then((r) => setVendors(r.data || []))
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.createVendorProfile({ ...form, companyId })
      setMsg({ type: 'success', text: 'Vendor profile created' })
      setModal(false); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleApprove = async (id) => {
    try {
      await procurementApi.approveVendor(id)
      setMsg({ type: 'success', text: 'Vendor approved' }); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'vendor',        label: 'Vendor',   render: (v) => v?.name },
    { key: 'vendorType',    label: 'Type' },
    { key: 'country',       label: 'Country' },
    { key: 'contactPerson', label: 'Contact' },
    { key: 'isApproved',    label: 'Status', render: (v) => <StatusBadge status={v ? 'approved' : 'pending'} /> },
    { key: 'blacklisted',   label: 'Blacklist', render: (v) => v ? <span className="badge-red">Blacklisted</span> : '—' },
    { key: 'totalOrders',   label: 'Orders' },
    { key: 'rating',        label: 'Rating', render: (v) => v ? `${v}⭐` : '—' },
    { key: 'id', label: 'Actions', render: (id, row) => !row.isApproved && (
      <button className="btn-success btn-sm" onClick={() => handleApprove(id)}>✓ Approve</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Vendor Management"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Vendor Profile</button>}
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={vendors} loading={loading} />

      {modal && (
        <Modal title="Create Vendor Profile" onClose={() => setModal(false)}>
          <p className="text-xs text-gray-500 mb-4">This links a Finance Vendor to procurement. Create the Finance Vendor first via <code>/api/vendors</code></p>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Finance Vendor ID" required hint="UUID from Finance Vendor">
              <input className="input font-mono text-xs" value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })} required />
            </FormField>
            <div className="form-grid">
              <FormField label="Vendor Type">
                <select className="input" value={form.vendorType} onChange={(e) => setForm({ ...form, vendorType: e.target.value })}>
                  <option value="GOODS">GOODS</option>
                  <option value="SERVICE">SERVICE</option>
                  <option value="BOTH">BOTH</option>
                </select>
              </FormField>
              <FormField label="Country"><input className="input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Contact Person"><input className="input" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></FormField>
              <FormField label="Contact Phone"><input className="input" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></FormField>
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

// ─────────────────────────────────────────────────────────────────
// PURCHASE REQUISITIONS
// ─────────────────────────────────────────────────────────────────
export function Requisitions() {
  const companies = useCompanies()
  const [prs,       setPRs]       = useState([])
  const [products,  setProducts]  = useState([])
  const [loading,   setLoading]   = useState(false)
  const [modal,     setModal]     = useState(false)
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')
  const [form, setForm]           = useState({ title: '', description: '', priority: 'NORMAL', requiredDate: '', items: [{ productId: '', quantity: 1, estimatedUnitPrice: '' }] })

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    Promise.all([
      procurementApi.listPRs({ companyId: cId }),
      inventoryApi.listProducts({ companyId: cId }),
    ]).then(([p, prods]) => { setPRs(p.data || []); setProducts(prods.data || []) })
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, { productId: '', quantity: 1, estimatedUnitPrice: '' }] }))
  const setItem = (i, k) => (e) => setForm((f) => { const items = [...f.items]; items[i] = { ...items[i], [k]: e.target.value }; return { ...f, items } })

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.createPR({ ...form, companyId })
      setMsg({ type: 'success', text: 'PR created' }); setModal(false); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const action = (fn, id, successMsg) => async () => {
    try { await fn(id); setMsg({ type: 'success', text: successMsg }); load(companyId) }
    catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'prNumber',   label: 'PR No.' },
    { key: 'title',      label: 'Title' },
    { key: 'priority',   label: 'Priority', render: (v) => <span className="badge-yellow">{v}</span> },
    { key: 'status',     label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'items',      label: 'Items', render: (v) => v?.length },
    { key: 'createdAt',  label: 'Date', render: (v) => new Date(v).toLocaleDateString() },
    { key: 'id', label: 'Actions', render: (id, row) => (
      <div className="flex gap-2">
        {row.status === 'draft'     && <button className="btn-primary btn-sm" onClick={action(procurementApi.submitPR, id, 'Submitted')}>Submit</button>}
        {row.status === 'submitted' && <button className="btn-success btn-sm" onClick={action(procurementApi.approvePR, id, 'Approved')}>Approve</button>}
        {row.status === 'submitted' && <button className="btn-danger btn-sm"  onClick={action(() => procurementApi.rejectPR(id, 'Rejected by admin'), id, 'Rejected')}>Reject</button>}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Purchase Requisitions (PR)"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ New PR</button>}
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={prs} loading={loading} />

      {modal && (
        <Modal title="Create Purchase Requisition" onClose={() => setModal(false)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Title" required><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></FormField>
            <div className="form-grid">
              <FormField label="Priority">
                <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  <option>LOW</option><option>NORMAL</option><option>HIGH</option><option>URGENT</option>
                </select>
              </FormField>
              <FormField label="Required Date"><input type="date" className="input" value={form.requiredDate} onChange={(e) => setForm({ ...form, requiredDate: e.target.value })} /></FormField>
            </div>
            <FormField label="Description"><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>

            <div className="divider" />
            <div className="font-medium text-sm">Items</div>
            {form.items.map((item, i) => (
              <div key={i} className="grid grid-cols-3 gap-2">
                <FormField label={i === 0 ? 'Product' : ''}>
                  <select className="input" value={item.productId} onChange={setItem(i, 'productId')} required>
                    <option value="">— Select —</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </FormField>
                <FormField label={i === 0 ? 'Qty' : ''}>
                  <input type="number" className="input" min="0.01" step="0.01" value={item.quantity} onChange={setItem(i, 'quantity')} required />
                </FormField>
                <FormField label={i === 0 ? 'Est. Price (₦)' : ''}>
                  <input type="number" className="input" min="0" value={item.estimatedUnitPrice} onChange={setItem(i, 'estimatedUnitPrice')} />
                </FormField>
              </div>
            ))}
            <button type="button" className="btn-ghost btn-sm" onClick={addItem}>+ Add Item</button>

            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create PR</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// PURCHASE ORDERS (simplified)
// ─────────────────────────────────────────────────────────────────
export function PurchaseOrders() {
  const companies = useCompanies()
  const [pos,      setPos]      = useState([])
  const [vendors,  setVendors]  = useState([])
  const [products, setProducts] = useState([])
  const [loading,  setLoading]  = useState(false)
  const [modal,    setModal]    = useState(false)
  const [msg, setMsg]           = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')
  const [form, setForm]         = useState({ vendorId: '', currency: 'NGN', paymentTerms: 30, notes: '', items: [{ productId: '', quantity: 1, unitPrice: '', taxRate: 0 }] })

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    Promise.all([
      procurementApi.listPOs({ companyId: cId }),
      procurementApi.listVendorProfiles({ companyId: cId }),
      inventoryApi.listProducts({ companyId: cId }),
    ]).then(([p, v, pr]) => {
      setPos(p.data || [])
      setVendors(v.data?.filter((v) => v.isApproved) || [])
      setProducts(pr.data || [])
    }).catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, { productId: '', quantity: 1, unitPrice: '', taxRate: 0 }] }))
  const setItem = (i, k) => (e) => setForm((f) => { const items = [...f.items]; items[i] = { ...items[i], [k]: e.target.value }; return { ...f, items } })

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.createPO({ ...form, companyId })
      setMsg({ type: 'success', text: 'PO created' }); setModal(false); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleApprove = async (id) => {
    try { await procurementApi.approvePO(id); setMsg({ type: 'success', text: 'PO approved' }); load(companyId) }
    catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'poNumber',    label: 'PO No.' },
    { key: 'vendor',      label: 'Vendor', render: (v) => v?.name },
    { key: 'totalAmount', label: 'Total', render: (v) => `₦${v?.toLocaleString()}` },
    { key: 'status',      label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'expectedDeliveryDate', label: 'Delivery', render: (v) => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'id', label: 'Actions', render: (id, row) => (row.status === 'draft' || row.status === 'pending_approval') && (
      <button className="btn-success btn-sm" onClick={() => handleApprove(id)}>✓ Approve</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Purchase Orders"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ New PO</button>}
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={pos} loading={loading} />

      {modal && (
        <Modal title="Create Purchase Order" onClose={() => setModal(false)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Vendor (Approved)" required>
              <select className="input" value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })} required>
                <option value="">— Select —</option>
                {vendors.map((v) => <option key={v.vendorId} value={v.vendorId}>{v.vendor?.name}</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Currency"><input className="input" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></FormField>
              <FormField label="Payment Terms (days)"><input type="number" className="input" value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} /></FormField>
            </div>
            <div className="divider" />
            <div className="font-medium text-sm">Items</div>
            {form.items.map((item, i) => (
              <div key={i} className="grid grid-cols-4 gap-2">
                <FormField label={i === 0 ? 'Product' : ''}>
                  <select className="input" value={item.productId} onChange={setItem(i, 'productId')} required>
                    <option value="">—</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </FormField>
                <FormField label={i === 0 ? 'Qty' : ''}><input type="number" className="input" min="0.01" value={item.quantity} onChange={setItem(i, 'quantity')} required /></FormField>
                <FormField label={i === 0 ? 'Unit Price' : ''}><input type="number" className="input" min="0" value={item.unitPrice} onChange={setItem(i, 'unitPrice')} required /></FormField>
                <FormField label={i === 0 ? 'Tax %' : ''}><input type="number" className="input" min="0" max="100" value={item.taxRate} onChange={setItem(i, 'taxRate')} /></FormField>
              </div>
            ))}
            <button type="button" className="btn-ghost btn-sm" onClick={addItem}>+ Add Item</button>
            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create PO</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// GOODS RECEIPT (GRN)
// ─────────────────────────────────────────────────────────────────
export function GoodsReceipts() {
  const companies  = useCompanies()
  const [grns,      setGrns]      = useState([])
  const [pos,       setPOs]       = useState([])
  const [warehouses,setWarehouses]= useState([])
  const [loading,   setLoading]   = useState(false)
  const [modal,     setModal]     = useState(false)
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')
  const [selPO,     setSelPO]     = useState(null)
  const [form, setForm]           = useState({ poId: '', warehouseId: '', deliveryNote: '', inventoryAccountId: '', grniAccountId: '', items: [] })

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    Promise.all([
      procurementApi.listGRNs({ companyId: cId }),
      procurementApi.listPOs({ companyId: cId, status: 'approved' }),
      inventoryApi.listWarehouses({ companyId: cId }),
    ]).then(([g, p, w]) => { setGrns(g.data || []); setPOs(p.data || []); setWarehouses(w.data || []) })
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const selectPO = (poId) => {
    const po = pos.find((p) => p.id === poId)
    setSelPO(po)
    const items = po?.items?.map((i) => ({ poItemId: i.id, productId: i.productId, receivedQty: i.quantity, rejectedQty: 0 })) || []
    setForm((f) => ({ ...f, poId, items }))
  }

  const setItem = (i, k) => (e) => setForm((f) => { const items = [...f.items]; items[i] = { ...items[i], [k]: e.target.value }; return { ...f, items } })

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.createGRN({ ...form, companyId })
      setMsg({ type: 'success', text: 'GRN created (draft)' }); setModal(false); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handlePost = async (id) => {
    const accs = window.prompt('Enter: inventoryAccountId,grniAccountId (comma separated)\nLeave blank to skip finance journal')
    const [inv, grni] = (accs || ',').split(',').map((s) => s.trim())
    try {
      await procurementApi.postGRN(id, { inventoryAccountId: inv, grniAccountId: grni })
      setMsg({ type: 'success', text: 'GRN posted! Stock updated.' }); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'grnNumber',    label: 'GRN No.' },
    { key: 'po',           label: 'PO', render: (v) => v?.poNumber },
    { key: 'receivedDate', label: 'Date', render: (v) => new Date(v).toLocaleDateString() },
    { key: 'items',        label: 'Items', render: (v) => v?.length },
    { key: 'status',       label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'id', label: 'Actions', render: (id, row) => row.status === 'draft' && (
      <button className="btn-success btn-sm" onClick={() => handlePost(id)}>Post & Update Stock</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Goods Receipt Notes (GRN)"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ New GRN</button>}
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={grns} loading={loading} />

      {modal && (
        <Modal title="Create Goods Receipt Note" onClose={() => setModal(false)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Purchase Order" required>
              <select className="input" value={form.poId} onChange={(e) => selectPO(e.target.value)} required>
                <option value="">— Select Approved PO —</option>
                {pos.map((p) => <option key={p.id} value={p.id}>{p.poNumber} — {p.vendor?.name} (₦{p.totalAmount?.toLocaleString()})</option>)}
              </select>
            </FormField>
            <FormField label="Warehouse" required>
              <select className="input" value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })} required>
                <option value="">— Select —</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Delivery Note No."><input className="input" value={form.deliveryNote} onChange={(e) => setForm({ ...form, deliveryNote: e.target.value })} /></FormField>

            {form.items.length > 0 && (
              <>
                <div className="divider" />
                <div className="font-medium text-sm">Items Received</div>
                {form.items.map((item, i) => (
                  <div key={i} className="grid grid-cols-3 gap-2 text-sm items-end">
                    <div className="text-gray-600">{selPO?.items?.find((p) => p.id === item.poItemId)?.description || item.productId?.slice(0, 8) + '…'}</div>
                    <FormField label={i === 0 ? 'Received Qty' : ''}>
                      <input type="number" className="input" min="0" step="0.01" value={item.receivedQty} onChange={setItem(i, 'receivedQty')} required />
                    </FormField>
                    <FormField label={i === 0 ? 'Rejected Qty' : ''}>
                      <input type="number" className="input" min="0" step="0.01" value={item.rejectedQty} onChange={setItem(i, 'rejectedQty')} />
                    </FormField>
                  </div>
                ))}
              </>
            )}
            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={!form.poId}>Create GRN</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// VENDOR BILLS + 3-WAY MATCH
// ─────────────────────────────────────────────────────────────────
export function ProcurementBills() {
  const companies = useCompanies()
  const [bills,    setBills]    = useState([])
  const [pos,      setPOs]      = useState([])
  const [loading,  setLoading]  = useState(false)
  const [modal,    setModal]    = useState(false)
  const [msg, setMsg]           = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')
  const [form, setForm] = useState({ poId: '', vendorId: '', billNumber: '', billDate: '', dueDate: '', totalAmount: '', currency: 'NGN', apAccountId: '', expenseAccountId: '' })

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    Promise.all([
      procurementApi.listBills({ companyId: cId }),
      procurementApi.listPOs({ companyId: cId }),
    ]).then(([b, p]) => { setBills(b.data || []); setPOs(p.data || []) })
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.createBill({ ...form, companyId })
      setMsg({ type: 'success', text: 'Bill created' }); setModal(false); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleMatch = async (id) => {
    try {
      const res = await procurementApi.matchBill(id)
      setMsg({ type: res.data?.isMatched ? 'success' : 'warning', text: `3-Way Match: ${res.data?.result} | ${res.meta?.message}` })
      load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handlePost = async (id) => {
    const input = window.prompt('Enter: apAccountId,expenseAccountId (comma separated)')
    if (!input) return
    const [ap, exp] = input.split(',').map((s) => s.trim())
    try {
      await procurementApi.postBill(id, { apAccountId: ap, expenseAccountId: exp })
      setMsg({ type: 'success', text: 'Bill posted to Finance! AP journal created.' }); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'billNumber',  label: 'Bill No.' },
    { key: 'po',          label: 'PO', render: (v) => v?.poNumber },
    { key: 'totalAmount', label: 'Amount', render: (v) => `₦${v?.toLocaleString()}` },
    { key: 'status',      label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'matchStatus', label: 'Match', render: (v) => v ? <StatusBadge status={v?.toLowerCase()} /> : '—' },
    { key: 'id', label: 'Actions', render: (id, row) => (
      <div className="flex gap-2">
        {['draft', 'mismatch'].includes(row.status) && (
          <button className="btn-warning btn-sm" onClick={() => handleMatch(id)}>🔍 Match</button>
        )}
        {row.status === 'matched' && (
          <button className="btn-success btn-sm" onClick={() => handlePost(id)}>Post to Finance</button>
        )}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Vendor Bills + 3-Way Match"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ New Bill</button>}
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={bills} loading={loading} />

      {modal && (
        <Modal title="Create Vendor Bill" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Purchase Order" required>
              <select className="input" value={form.poId} onChange={(e) => {
                const po = pos.find((p) => p.id === e.target.value)
                setForm({ ...form, poId: e.target.value, vendorId: po?.vendorId || '', totalAmount: po?.totalAmount || '' })
              }} required>
                <option value="">— Select PO —</option>
                {pos.map((p) => <option key={p.id} value={p.id}>{p.poNumber} — {p.vendor?.name}</option>)}
              </select>
            </FormField>
            <FormField label="Vendor's Invoice No." required><input className="input" value={form.billNumber} onChange={(e) => setForm({ ...form, billNumber: e.target.value })} required /></FormField>
            <div className="form-grid">
              <FormField label="Bill Date" required><input type="date" className="input" value={form.billDate} onChange={(e) => setForm({ ...form, billDate: e.target.value })} required /></FormField>
              <FormField label="Due Date" required><input type="date" className="input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required /></FormField>
            </div>
            <FormField label="Total Amount (₦)" required><input type="number" className="input" min="0" step="0.01" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} required /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Bill</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
