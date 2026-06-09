// src/pages/procurement/RFQs.jsx
import { useState, useEffect } from 'react'
import { procurementApi, inventoryApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField, Loading } from '../../components/ui'

export default function RFQs() {
  const [companies,  setCompanies]  = useState([])
  const [rfqs,       setRfqs]       = useState([])
  const [products,   setProducts]   = useState([])
  const [vendors,    setVendors]    = useState([])
  const [prs,        setPRs]        = useState([])
  const [loading,    setLoading]    = useState(false)
  const [modal,      setModal]      = useState(null)
  const [selected,   setSelected]   = useState(null)
  const [comparison, setComparison] = useState(null)
  const [msg, setMsg]               = useState({ type: '', text: '' })
  const [companyId,  setCompanyId]  = useState('')

  const [rfqForm, setRfqForm] = useState({
    title: '', description: '', currency: 'NGN',
    submissionDeadline: '',
    prId: '',
    items: [{ productId: '', quantity: 1, unit: '', notes: '' }],
    vendorIds: [],
  })

  const [quoteForm, setQuoteForm] = useState({
    vendorId: '', terms: '', notes: '',
    lines: [],
  })

  const [awardForm, setAwardForm] = useState({ vendorId: '', notes: '' })

  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
  }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    Promise.all([
      procurementApi.listRFQs({ companyId: cId }),
      inventoryApi.listProducts({ companyId: cId }),
      procurementApi.listVendorProfiles({ companyId: cId, isApproved: true }),
      procurementApi.listPRs({ companyId: cId, status: 'approved' }),
    ]).then(([r, p, v, prs]) => {
      setRfqs(r.data || [])
      setProducts(p.data || [])
      setVendors(v.data || [])
      setPRs(prs.data || [])
    }).catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const addItem = () => setRfqForm((f) => ({ ...f, items: [...f.items, { productId: '', quantity: 1, unit: '', notes: '' }] }))
  const setItem = (i, k) => (e) => setRfqForm((f) => { const items = [...f.items]; items[i] = { ...items[i], [k]: e.target.value }; return { ...f, items } })
  const toggleVendor = (id) => setRfqForm((f) => ({ ...f, vendorIds: f.vendorIds.includes(id) ? f.vendorIds.filter((v) => v !== id) : [...f.vendorIds, id] }))

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.createRFQ({ ...rfqForm, companyId })
      setMsg({ type: 'success', text: 'RFQ created' })
      setModal(null); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleSend = async (id) => {
    try {
      await procurementApi.sendRFQ(id)
      setMsg({ type: 'success', text: 'RFQ sent to vendors' }); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const openQuote = (rfq) => {
    setSelected(rfq)
    setQuoteForm({
      vendorId: '', terms: '', notes: '',
      lines: rfq.items?.map((item) => ({
        rfqItemId: item.id,
        productId: item.productId,
        unitPrice: '',
        leadTimeDays: '',
        notes: '',
        qty: item.quantity,
        description: item.description,
      })) || [],
    })
    setModal('quote')
  }

  const setQuoteLine = (i, k) => (e) => setQuoteForm((f) => {
    const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: e.target.value }; return { ...f, lines }
  })

  const handleSubmitQuote = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.submitQuote(selected.id, {
        ...quoteForm,
        rfqId: selected.id,
        lines: quoteForm.lines.map((l) => ({
          rfqItemId:   l.rfqItemId,
          unitPrice:   Number(l.unitPrice),
          leadTimeDays: Number(l.leadTimeDays) || undefined,
          notes:        l.notes || undefined,
        })),
      })
      setMsg({ type: 'success', text: 'Quote submitted' })
      setModal(null); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleComparison = async (rfq) => {
    try {
      const res = await procurementApi.rfqComparison(rfq.id)
      setSelected(rfq)
      setComparison(res.data)
      setAwardForm({ vendorId: '', notes: '' })
      setModal('comparison')
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleAward = async (e) => {
    e.preventDefault()
    try {
      await procurementApi.awardRFQ(selected.id, awardForm)
      setMsg({ type: 'success', text: `RFQ awarded to vendor!` })
      setModal(null); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'rfqNumber',  label: 'RFQ No.' },
    { key: 'title',      label: 'Title' },
    { key: 'pr',         label: 'PR', render: (v) => v?.prNumber || '—' },
    { key: 'status',     label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'vendors',    label: 'Vendors', render: (v) => v?.length || 0 },
    { key: 'awardedVendorId', label: 'Awarded', render: (v) => v ? <span className="badge-green">Awarded</span> : '—' },
    { key: 'createdAt',  label: 'Date', render: (v) => new Date(v).toLocaleDateString() },
    {
      key: 'id', label: 'Actions', render: (_, row) => (
        <div className="flex gap-2 flex-wrap">
          {row.status === 'draft' && <button className="btn-primary btn-sm" onClick={() => handleSend(row.id)}>Send</button>}
          {row.status === 'sent'  && <button className="btn-warning btn-sm" onClick={() => openQuote(row)}>+ Quote</button>}
          {(row.status === 'sent' || row.status === 'closed') && (
            <button className="btn-ghost btn-sm" onClick={() => handleComparison(row)}>Compare</button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Request for Quotation (RFQ)"
        action={<button className="btn-primary" onClick={() => setModal('create')}>+ New RFQ</button>}
      />
      <div className="mb-4">
        <select className="input w-56" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={rfqs} loading={loading} empty="Select a company to view RFQs" />

      {/* Create RFQ Modal */}
      {modal === 'create' && (
        <Modal title="Create Request for Quotation" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Title" required>
              <input className="input" value={rfqForm.title} onChange={(e) => setRfqForm({ ...rfqForm, title: e.target.value })} required />
            </FormField>
            <div className="form-grid">
              <FormField label="Linked PR (Optional)">
                <select className="input" value={rfqForm.prId} onChange={(e) => setRfqForm({ ...rfqForm, prId: e.target.value })}>
                  <option value="">— None —</option>
                  {prs.map((p) => <option key={p.id} value={p.id}>{p.prNumber} — {p.title}</option>)}
                </select>
              </FormField>
              <FormField label="Submission Deadline">
                <input type="datetime-local" className="input" value={rfqForm.submissionDeadline} onChange={(e) => setRfqForm({ ...rfqForm, submissionDeadline: e.target.value })} />
              </FormField>
            </div>

            {/* Items */}
            <div className="divider" />
            <div className="font-semibold text-sm">Items to Quote</div>
            {rfqForm.items.map((item, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 items-end">
                <FormField label={i === 0 ? 'Product' : ''}>
                  <select className="input" value={item.productId} onChange={setItem(i, 'productId')} required>
                    <option value="">— Select —</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                  </select>
                </FormField>
                <FormField label={i === 0 ? 'Quantity' : ''}>
                  <input type="number" className="input" min="0.01" step="0.01" value={item.quantity} onChange={setItem(i, 'quantity')} required />
                </FormField>
                <FormField label={i === 0 ? 'Unit' : ''}>
                  <input className="input" value={item.unit} onChange={setItem(i, 'unit')} placeholder="EA, KG…" />
                </FormField>
              </div>
            ))}
            <button type="button" className="btn-ghost btn-sm" onClick={addItem}>+ Add Item</button>

            {/* Vendor invite */}
            {vendors.length > 0 && (
              <>
                <div className="divider" />
                <div className="font-semibold text-sm">Invite Vendors (Optional)</div>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {vendors.map((v) => (
                    <label key={v.vendorId} className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded border border-gray-200 hover:bg-gray-50">
                      <input type="checkbox"
                        checked={rfqForm.vendorIds.includes(v.vendorId)}
                        onChange={() => toggleVendor(v.vendorId)} />
                      {v.vendor?.name}
                    </label>
                  ))}
                </div>
              </>
            )}

            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create RFQ</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Submit Quote Modal */}
      {modal === 'quote' && selected && (
        <Modal title={`Submit Quote — ${selected.rfqNumber}`} onClose={() => setModal(null)} wide>
          <form onSubmit={handleSubmitQuote} className="space-y-4">
            <FormField label="Vendor" required>
              <select className="input" value={quoteForm.vendorId} onChange={(e) => setQuoteForm({ ...quoteForm, vendorId: e.target.value })} required>
                <option value="">— Select Vendor —</option>
                {selected.vendors?.map((v) => <option key={v.vendorId} value={v.vendorId}>{v.vendor?.name}</option>)}
              </select>
            </FormField>

            <div className="divider" />
            <div className="font-semibold text-sm">Quote Lines</div>
            {quoteForm.lines.map((line, i) => (
              <div key={i} className="grid grid-cols-3 gap-2 items-end bg-gray-50 p-3 rounded border border-gray-200">
                <div>
                  <div className="text-xs text-gray-500 mb-1">Item {i + 1}</div>
                  <div className="text-sm font-medium">{products.find((p) => p.id === line.productId)?.name || line.rfqItemId?.slice(0, 8)}</div>
                  <div className="text-xs text-gray-400">Qty requested: {line.qty}</div>
                </div>
                <FormField label="Unit Price (₦)" required>
                  <input type="number" className="input" min="0" step="0.01" value={line.unitPrice} onChange={setQuoteLine(i, 'unitPrice')} required />
                </FormField>
                <FormField label="Lead Time (days)">
                  <input type="number" className="input" min="1" value={line.leadTimeDays} onChange={setQuoteLine(i, 'leadTimeDays')} />
                </FormField>
              </div>
            ))}

            <FormField label="Terms & Conditions">
              <input className="input" value={quoteForm.terms} onChange={(e) => setQuoteForm({ ...quoteForm, terms: e.target.value })} placeholder="Payment terms, warranty…" />
            </FormField>

            <div className="flex gap-3 justify-end pt-2 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-success">Submit Quote</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Comparison Modal */}
      {modal === 'comparison' && comparison && (
        <Modal title={`Quote Comparison — ${selected?.rfqNumber}`} onClose={() => setModal(null)} wide>
          <div className="space-y-6">
            {comparison.comparison?.map((item, i) => (
              <div key={i} className="card p-4">
                <div className="font-semibold text-sm mb-3">
                  Item {i + 1} — Qty: {item.quantity}
                </div>
                {item.quotes.length === 0 ? (
                  <p className="text-gray-400 text-xs">No quotes yet</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr><th>Vendor</th><th className="text-right">Unit Price</th><th className="text-right">Total</th><th>Lead Time</th><th>Lowest?</th></tr>
                      </thead>
                      <tbody>
                        {item.quotes.map((q) => (
                          <tr key={q.quoteId} className={q.isLowest ? 'bg-green-50' : ''}>
                            <td>{q.vendorName}</td>
                            <td className="text-right">₦{q.unitPrice?.toLocaleString()}</td>
                            <td className="text-right">₦{q.totalPrice?.toLocaleString()}</td>
                            <td>{q.leadTimeDays ? `${q.leadTimeDays}d` : '—'}</td>
                            <td>{q.isLowest ? <span className="badge-green">✓ Lowest</span> : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}

            {selected?.status !== 'awarded' && (
              <>
                <div className="divider" />
                <form onSubmit={handleAward} className="space-y-3">
                  <div className="font-semibold text-sm">Award RFQ</div>
                  <FormField label="Winning Vendor" required>
                    <select className="input" value={awardForm.vendorId} onChange={(e) => setAwardForm({ ...awardForm, vendorId: e.target.value })} required>
                      <option value="">— Select Vendor to Award —</option>
                      {selected?.vendors?.map((v) => <option key={v.vendorId} value={v.vendorId}>{v.vendor?.name}</option>)}
                    </select>
                  </FormField>
                  <FormField label="Award Notes">
                    <input className="input" value={awardForm.notes} onChange={(e) => setAwardForm({ ...awardForm, notes: e.target.value })} />
                  </FormField>
                  <div className="flex gap-3 justify-end">
                    <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
                    <button type="submit" className="btn-success">🏆 Award RFQ</button>
                  </div>
                </form>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
