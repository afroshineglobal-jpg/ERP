// src/pages/inventory/Inventory.jsx
import { useState, useEffect } from 'react'
import { inventoryApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField, Loading } from '../../components/ui'

// ─────────────────────────────────────────────────────────────────
// PRODUCTS
// ─────────────────────────────────────────────────────────────────
export function Products() {
  const [products,  setProducts]  = useState([])
  const [uoms,      setUoms]      = useState([])
  const [companies, setCompanies] = useState([])
  const [loading,   setLoading]   = useState(false)
  const [modal,     setModal]     = useState(null) // 'product' | 'uom'
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')

  const [form, setForm] = useState({
    companyId: '', sku: '', name: '', type: 'STOCKABLE', trackingType: 'NONE',
    uomId: '', costingMethod: 'FIFO', description: '',
    inventoryAccountId: '', cogsAccountId: '',
  })
  const [uomForm, setUomForm] = useState({ companyId: '', name: '', symbol: '', type: 'unit' })

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    Promise.all([
      inventoryApi.listProducts({ companyId: cId }),
      inventoryApi.listUoM({ companyId: cId }),
    ]).then(([p, u]) => { setProducts(p.data || []); setUoms(u.data || []) })
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleCreateProduct = async (e) => {
    e.preventDefault()
    try {
      await inventoryApi.createProduct({ ...form, companyId })
      setMsg({ type: 'success', text: 'Product created' })
      setModal(null); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleCreateUoM = async (e) => {
    e.preventDefault()
    try {
      await inventoryApi.createUoM({ ...uomForm, companyId })
      setMsg({ type: 'success', text: 'UoM created' })
      setModal(null); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'sku',          label: 'SKU' },
    { key: 'name',         label: 'Name' },
    { key: 'type',         label: 'Type', render: (v) => <StatusBadge status={v?.toLowerCase()} /> },
    { key: 'trackingType', label: 'Tracking', render: (v) => <span className="badge-blue">{v}</span> },
    { key: 'uom',          label: 'UoM', render: (v) => v?.symbol },
    { key: 'costingMethod',label: 'Costing' },
    { key: 'isActive',     label: 'Active', render: (v) => <StatusBadge status={v ? 'active' : 'inactive'} /> },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Products"
        action={
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => setModal('uom')}>+ UoM</button>
            <button className="btn-primary" onClick={() => setModal('product')}>+ Product</button>
          </div>
        }
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={products} loading={loading} empty="Select a company to view products" />

      {/* Create Product Modal */}
      {modal === 'product' && (
        <Modal title="Create Product" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreateProduct} className="space-y-4">
            <div className="form-grid">
              <FormField label="SKU" required>
                <input className="input" value={form.sku} onChange={sf('sku')} required />
              </FormField>
              <FormField label="Name" required>
                <input className="input" value={form.name} onChange={sf('name')} required />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Type">
                <select className="input" value={form.type} onChange={sf('type')}>
                  <option value="STOCKABLE">STOCKABLE</option>
                  <option value="CONSUMABLE">CONSUMABLE</option>
                  <option value="SERVICE">SERVICE</option>
                </select>
              </FormField>
              <FormField label="Tracking Type">
                <select className="input" value={form.trackingType} onChange={sf('trackingType')}>
                  <option value="NONE">NONE (Quantity only)</option>
                  <option value="BATCH">BATCH</option>
                  <option value="SERIAL">SERIAL (per unit)</option>
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Unit of Measure" required>
                <select className="input" value={form.uomId} onChange={sf('uomId')} required>
                  <option value="">— Select UoM —</option>
                  {uoms.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>)}
                </select>
              </FormField>
              <FormField label="Costing Method">
                <select className="input" value={form.costingMethod} onChange={sf('costingMethod')}>
                  <option value="FIFO">FIFO</option>
                  <option value="AVERAGE">Average Cost</option>
                </select>
              </FormField>
            </div>
            <FormField label="Description">
              <input className="input" value={form.description} onChange={sf('description')} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Product</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create UoM Modal */}
      {modal === 'uom' && (
        <Modal title="Create Unit of Measure" onClose={() => setModal(null)}>
          <form onSubmit={handleCreateUoM} className="space-y-4">
            <div className="form-grid">
              <FormField label="Name" required><input className="input" value={uomForm.name} onChange={(e) => setUomForm({ ...uomForm, name: e.target.value })} required /></FormField>
              <FormField label="Symbol" required hint="e.g. ea, kg, m"><input className="input" value={uomForm.symbol} onChange={(e) => setUomForm({ ...uomForm, symbol: e.target.value })} required /></FormField>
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

// ─────────────────────────────────────────────────────────────────
// STOCK MOVEMENTS
// ─────────────────────────────────────────────────────────────────
export function StockMoves() {
  const [moves,     setMoves]     = useState([])
  const [products,  setProducts]  = useState([])
  const [warehouses,setWarehouses]= useState([])
  const [accounts,  setAccounts]  = useState([])
  const [companies, setCompanies] = useState([])
  const [loading,   setLoading]   = useState(false)
  const [modal,     setModal]     = useState(null) // 'receipt' | 'delivery' | 'transfer' | 'adjustment'
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')

  const [grForm, setGrForm] = useState({ productId: '', quantity: '', unitCost: '', warehouseId: '', inventoryAccountId: '', grniAccountId: '', reference: '' })
  const [delForm, setDelForm] = useState({ productId: '', quantity: '', warehouseId: '', inventoryAccountId: '', cogsAccountId: '', reference: '' })
  const [trfForm, setTrfForm] = useState({ productId: '', quantity: '', fromWarehouseId: '', toWarehouseId: '' })
  const [adjForm, setAdjForm] = useState({ productId: '', quantity: '', unitCost: '', warehouseId: '', reason: '' })

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    Promise.all([
      inventoryApi.listMoves({ companyId: cId, limit: 50 }),
      inventoryApi.listProducts({ companyId: cId }),
      inventoryApi.listWarehouses({ companyId: cId }),
    ]).then(([m, p, w]) => {
      setMoves(m.data || [])
      setProducts(p.data || [])
      setWarehouses(w.data || [])
    }).catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const run = (fn, data) => async (e) => {
    e.preventDefault()
    try {
      await fn({ ...data, companyId })
      setMsg({ type: 'success', text: 'Movement created' })
      setModal(null); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'product',             label: 'Product',   render: (v) => v?.name },
    { key: 'movementType',        label: 'Type',      render: (v) => <span className="badge-blue">{v}</span> },
    { key: 'quantity',            label: 'Qty' },
    { key: 'unitCost',            label: 'Unit Cost', render: (v) => v ? `₦${v.toLocaleString()}` : '—' },
    { key: 'sourceLocation',      label: 'From', render: (v) => v?.code },
    { key: 'destinationLocation', label: 'To',   render: (v) => v?.code },
    { key: 'reference',           label: 'Ref' },
    { key: 'createdAt',           label: 'Date', render: (v) => new Date(v).toLocaleDateString() },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Stock Movements"
        action={
          <div className="flex gap-2">
            <button className="btn-success btn-sm" onClick={() => setModal('receipt')}>+ Receipt</button>
            <button className="btn-danger btn-sm"  onClick={() => setModal('delivery')}>+ Delivery</button>
            <button className="btn-warning btn-sm" onClick={() => setModal('transfer')}>⇄ Transfer</button>
            <button className="btn-ghost btn-sm"   onClick={() => setModal('adjustment')}>± Adjust</button>
          </div>
        }
      />
      <div className="mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={moves} loading={loading} empty="Select a company to view movements" />

      {/* Goods Receipt Modal */}
      {modal === 'receipt' && (
        <Modal title="📦 Goods Receipt (Stock IN)" onClose={() => setModal(null)}>
          <form onSubmit={run(inventoryApi.goodsReceipt, grForm)} className="space-y-4">
            <div className="p-3 bg-green-50 border border-green-200 rounded text-xs text-green-700">
              DR: Inventory Account &nbsp;|&nbsp; CR: GRNI/Payables
            </div>
            <FormField label="Product" required>
              <select className="input" value={grForm.productId} onChange={(e) => setGrForm({ ...grForm, productId: e.target.value })} required>
                <option value="">— Select —</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Quantity" required><input type="number" className="input" min="0.01" step="0.01" value={grForm.quantity} onChange={(e) => setGrForm({ ...grForm, quantity: e.target.value })} required /></FormField>
              <FormField label="Unit Cost (₦)" required><input type="number" className="input" min="0" step="0.01" value={grForm.unitCost} onChange={(e) => setGrForm({ ...grForm, unitCost: e.target.value })} required /></FormField>
            </div>
            <FormField label="Warehouse" required>
              <select className="input" value={grForm.warehouseId} onChange={(e) => setGrForm({ ...grForm, warehouseId: e.target.value })} required>
                <option value="">— Select —</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Inventory GL Account ID" hint="Paste account UUID">
                <input className="input font-mono text-xs" value={grForm.inventoryAccountId} onChange={(e) => setGrForm({ ...grForm, inventoryAccountId: e.target.value })} />
              </FormField>
              <FormField label="GRNI Account ID">
                <input className="input font-mono text-xs" value={grForm.grniAccountId} onChange={(e) => setGrForm({ ...grForm, grniAccountId: e.target.value })} />
              </FormField>
            </div>
            <FormField label="Reference (e.g. PO-2024-0001)">
              <input className="input" value={grForm.reference} onChange={(e) => setGrForm({ ...grForm, reference: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-success">Post Receipt</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delivery Modal */}
      {modal === 'delivery' && (
        <Modal title="📤 Delivery (Stock OUT)" onClose={() => setModal(null)}>
          <form onSubmit={run(inventoryApi.delivery, delForm)} className="space-y-4">
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              DR: COGS Account &nbsp;|&nbsp; CR: Inventory (at FIFO cost)
            </div>
            <FormField label="Product" required>
              <select className="input" value={delForm.productId} onChange={(e) => setDelForm({ ...delForm, productId: e.target.value })} required>
                <option value="">— Select —</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Quantity" required><input type="number" className="input" min="0.01" step="0.01" value={delForm.quantity} onChange={(e) => setDelForm({ ...delForm, quantity: e.target.value })} required /></FormField>
              <FormField label="Warehouse" required>
                <select className="input" value={delForm.warehouseId} onChange={(e) => setDelForm({ ...delForm, warehouseId: e.target.value })} required>
                  <option value="">— Select —</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Inventory GL Account ID"><input className="input font-mono text-xs" value={delForm.inventoryAccountId} onChange={(e) => setDelForm({ ...delForm, inventoryAccountId: e.target.value })} /></FormField>
              <FormField label="COGS Account ID"><input className="input font-mono text-xs" value={delForm.cogsAccountId} onChange={(e) => setDelForm({ ...delForm, cogsAccountId: e.target.value })} /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-danger">Post Delivery</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Transfer Modal */}
      {modal === 'transfer' && (
        <Modal title="⇄ Warehouse Transfer" onClose={() => setModal(null)}>
          <form onSubmit={run(inventoryApi.transfer, trfForm)} className="space-y-4">
            <FormField label="Product" required>
              <select className="input" value={trfForm.productId} onChange={(e) => setTrfForm({ ...trfForm, productId: e.target.value })} required>
                <option value="">— Select —</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormField>
            <FormField label="Quantity" required><input type="number" className="input" min="0.01" step="0.01" value={trfForm.quantity} onChange={(e) => setTrfForm({ ...trfForm, quantity: e.target.value })} required /></FormField>
            <div className="form-grid">
              <FormField label="From Warehouse" required>
                <select className="input" value={trfForm.fromWarehouseId} onChange={(e) => setTrfForm({ ...trfForm, fromWarehouseId: e.target.value })} required>
                  <option value="">— From —</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </FormField>
              <FormField label="To Warehouse" required>
                <select className="input" value={trfForm.toWarehouseId} onChange={(e) => setTrfForm({ ...trfForm, toWarehouseId: e.target.value })} required>
                  <option value="">— To —</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-warning">Transfer</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Adjustment Modal */}
      {modal === 'adjustment' && (
        <Modal title="± Stock Adjustment" onClose={() => setModal(null)}>
          <form onSubmit={run(inventoryApi.adjustment, adjForm)} className="space-y-4">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-700">
              Positive qty = add stock | Negative qty = remove stock
            </div>
            <FormField label="Product" required>
              <select className="input" value={adjForm.productId} onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })} required>
                <option value="">— Select —</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Quantity (+/-)" required><input type="number" className="input" step="0.01" value={adjForm.quantity} onChange={(e) => setAdjForm({ ...adjForm, quantity: e.target.value })} required /></FormField>
              <FormField label="Unit Cost">
                <input type="number" className="input" min="0" step="0.01" value={adjForm.unitCost} onChange={(e) => setAdjForm({ ...adjForm, unitCost: e.target.value })} />
              </FormField>
            </div>
            <FormField label="Warehouse" required>
              <select className="input" value={adjForm.warehouseId} onChange={(e) => setAdjForm({ ...adjForm, warehouseId: e.target.value })} required>
                <option value="">— Select —</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="Reason" required>
              <input className="input" value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} required placeholder="Physical count variance, damage, etc." />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Post Adjustment</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// STOCK REPORTS
// ─────────────────────────────────────────────────────────────────
export function StockReports() {
  const [companies,  setCompanies]  = useState([])
  const [products,   setProducts]   = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [data,       setData]       = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [msg, setMsg]               = useState('')
  const [params, setParams]         = useState({ companyId: '', productId: '', warehouseId: '' })
  const [tab, setTab]               = useState('balance')

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const onCompanyChange = (cId) => {
    setParams({ companyId: cId, productId: '', warehouseId: '' })
    Promise.all([inventoryApi.listProducts({ companyId: cId }), inventoryApi.listWarehouses({ companyId: cId })])
      .then(([p, w]) => { setProducts(p.data || []); setWarehouses(w.data || []) })
      .catch(() => {})
  }

  const run = async () => {
    if (!params.companyId) { setMsg('Select a company first'); return }
    setLoading(true); setData(null); setMsg('')
    try {
      let res
      if (tab === 'balance')   res = await inventoryApi.stockBalance(params)
      else if (tab === 'ledger') {
        if (!params.productId) { setMsg('Select a product for ledger'); setLoading(false); return }
        res = await inventoryApi.stockLedger(params)
      }
      else if (tab === 'valuation') res = await inventoryApi.valuation(params)
      setData(res.data)
    } catch (e) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div>
      <h1 className="page-title">Stock Reports</h1>
      <Alert type="error" msg={msg} onClose={() => setMsg('')} />

      {/* Filters */}
      <div className="card p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div className="form-group">
          <label className="label">Company</label>
          <select className="input w-48" value={params.companyId} onChange={(e) => onCompanyChange(e.target.value)}>
            <option value="">— Select —</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="label">Warehouse</label>
          <select className="input w-44" value={params.warehouseId} onChange={(e) => setParams({ ...params, warehouseId: e.target.value })}>
            <option value="">All Warehouses</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="label">Product</label>
          <select className="input w-48" value={params.productId} onChange={(e) => setParams({ ...params, productId: e.target.value })}>
            <option value="">All Products</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <button className="btn-primary" onClick={run} disabled={loading}>▶ Run</button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 border-b border-gray-200">
        {[['balance', '📊 Stock Balance'], ['ledger', '📋 Stock Ledger'], ['valuation', '💰 Valuation']].map(([id, label]) => (
          <button key={id} onClick={() => { setTab(id); setData(null) }}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === id ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >{label}</button>
        ))}
      </div>

      {loading ? <Loading /> : data && (
        <>
          {/* Stock Balance */}
          {tab === 'balance' && (
            <>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="card p-4"><div className="text-xs text-gray-500">Total Products</div><div className="text-2xl font-bold">{data.summary?.totalProducts}</div></div>
                <div className="card p-4"><div className="text-xs text-gray-500">Total Value</div><div className="text-2xl font-bold text-blue-700">₦{(data.summary?.totalValue || 0).toLocaleString()}</div></div>
                <div className="card p-4 bg-amber-50"><div className="text-xs text-amber-600">Low Stock Items</div><div className="text-2xl font-bold text-amber-700">{data.summary?.lowStockItems}</div></div>
              </div>
              <DataTable
                data={data.rows}
                columns={[
                  { key: 'sku', label: 'SKU' },
                  { key: 'productName', label: 'Product' },
                  { key: 'warehouseName', label: 'Warehouse' },
                  { key: 'quantityOnHand', label: 'Qty On Hand', render: (v) => <strong>{v}</strong> },
                  { key: 'averageCost', label: 'Avg Cost', render: (v) => `₦${v?.toLocaleString()}` },
                  { key: 'stockValue', label: 'Stock Value', render: (v) => `₦${v?.toLocaleString()}` },
                  { key: 'isLowStock', label: 'Status', render: (v) => v ? <span className="badge-red">⚠ Low</span> : <span className="badge-green">OK</span> },
                ]}
              />
            </>
          )}

          {/* Ledger */}
          {tab === 'ledger' && (
            <DataTable
              data={data.entries}
              columns={[
                { key: 'createdAt', label: 'Date', render: (v) => new Date(v).toLocaleString() },
                { key: 'stockMove', label: 'Type', render: (v) => <span className="badge-blue">{v?.movementType}</span> },
                { key: 'quantityIn',   label: 'In',  render: (v) => v > 0 ? <span className="text-green-700">+{v}</span> : '—' },
                { key: 'quantityOut',  label: 'Out', render: (v) => v > 0 ? <span className="text-red-700">-{v}</span> : '—' },
                { key: 'balanceQuantity', label: 'Balance', render: (v) => <strong>{v}</strong> },
                { key: 'unitCost',  label: 'Cost', render: (v) => `₦${v?.toLocaleString()}` },
                { key: 'warehouse', label: 'Warehouse', render: (v) => v?.name },
                { key: 'reference', label: 'Reference' },
              ]}
            />
          )}

          {/* Valuation */}
          {tab === 'valuation' && (
            <>
              <div className="card p-4 mb-4 bg-blue-700 text-white inline-block mr-4">
                <div className="text-xs">Total Inventory Value</div>
                <div className="text-3xl font-bold">₦{(data.grandTotal || 0).toLocaleString()}</div>
              </div>
              <DataTable
                data={data.rows}
                columns={[
                  { key: 'sku', label: 'SKU' },
                  { key: 'productName', label: 'Product' },
                  { key: 'warehouse', label: 'Warehouse' },
                  { key: 'qty', label: 'Qty Available' },
                  { key: 'averageCost', label: 'Avg FIFO Cost', render: (v) => `₦${v?.toLocaleString()}` },
                  { key: 'totalValue', label: 'Total Value', render: (v) => <strong>₦{v?.toLocaleString()}</strong> },
                  { key: 'layers', label: 'FIFO Layers' },
                ]}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
