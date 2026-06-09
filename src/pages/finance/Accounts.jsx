// src/pages/finance/Accounts.jsx
import { useState, useEffect } from 'react'
import { accountsApi, journalsApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField, StatusBadge } from '../../components/ui'

const ACCOUNT_TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE']

export function Accounts() {
  const [accounts,  setAccounts]  = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading]     = useState(true)
  const [modal, setModal]         = useState(false)
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [filter, setFilter]       = useState({ companyId: '', type: '' })
  const [form, setForm] = useState({ companyId: '', code: '', name: '', type: 'ASSET', description: '', parentId: '' })

  const load = async () => {
    setLoading(true)
    try {
      const res = await accountsApi.list({ ...filter, includeInactive: true })
      setAccounts(res.data || [])
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])
  useEffect(() => { if (filter.companyId) { load() } else { setLoading(false) } }, [filter])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await accountsApi.create(form)
      setMsg({ type: 'success', text: 'Account created' })
      setModal(false); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const sf = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const TYPE_COLORS = { ASSET: 'badge-green', LIABILITY: 'badge-red', EQUITY: 'badge-blue', INCOME: 'badge-green', EXPENSE: 'badge-yellow' }

  const cols = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Account Name' },
    { key: 'type', label: 'Type', render: (v) => <span className={TYPE_COLORS[v] || 'badge-gray'}>{v}</span> },
    { key: 'normalBalance', label: 'Normal Balance' },
    { key: 'parent', label: 'Parent', render: (v) => v?.name || '—' },
    { key: 'isActive', label: 'Active', render: (v) => <StatusBadge status={v ? 'active' : 'inactive'} /> },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Chart of Accounts"
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Account</button>}
      />
      <div className="flex gap-3 mb-4">
        <select className="input w-52" value={filter.companyId} onChange={(e) => setFilter({ ...filter, companyId: e.target.value })}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-40" value={filter.type} onChange={(e) => setFilter({ ...filter, type: e.target.value })}>
          <option value="">All Types</option>
          {ACCOUNT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={accounts} loading={loading} empty="Select a company to view accounts" />

      {modal && (
        <Modal title="Create Account" onClose={() => setModal(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Company" required>
              <select className="input" value={form.companyId} onChange={sf('companyId')} required>
                <option value="">— Select —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Code" required hint="e.g. 1001">
                <input className="input" value={form.code} onChange={sf('code')} required />
              </FormField>
              <FormField label="Type" required>
                <select className="input" value={form.type} onChange={sf('type')}>
                  {ACCOUNT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </FormField>
            </div>
            <FormField label="Account Name" required>
              <input className="input" value={form.name} onChange={sf('name')} required />
            </FormField>
            <FormField label="Description">
              <input className="input" value={form.description} onChange={sf('description')} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Account</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────

export function Journals() {
  const [journals,  setJournals]  = useState([])
  const [accounts,  setAccounts]  = useState([])
  const [companies, setCompanies] = useState([])
  const [loading,   setLoading]   = useState(false)
  const [modal,     setModal]     = useState(null)
  const [detail,    setDetail]    = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [companyId, setCompanyId] = useState('')

  const [form, setForm] = useState({
    companyId: '', description: '', date: new Date().toISOString().split('T')[0],
    lines: [
      { accountId: '', debit: 0, credit: 0, description: '' },
      { accountId: '', debit: 0, credit: 0, description: '' },
    ],
  })

  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
  }, [])

  const loadJournals = async (cId) => {
    if (!cId) return
    setLoading(true)
    try {
      const [j, a] = await Promise.all([
        journalsApi.list({ companyId: cId }),
        accountsApi.list({ companyId: cId }),
      ])
      setJournals(j.data || [])
      setAccounts(a.data || [])
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }

  const addLine = () => setForm((f) => ({ ...f, lines: [...f.lines, { accountId: '', debit: 0, credit: 0, description: '' }] }))
  const setLine = (i, k) => (e) => setForm((f) => {
    const lines = [...f.lines]; lines[i] = { ...lines[i], [k]: e.target.value }; return { ...f, lines }
  })

  const totalDebit  = form.lines.reduce((s, l) => s + Number(l.debit),  0)
  const totalCredit = form.lines.reduce((s, l) => s + Number(l.credit), 0)
  const balanced    = Math.abs(totalDebit - totalCredit) < 0.01

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!balanced) { setMsg({ type: 'error', text: 'Journal does not balance! Debit ≠ Credit.' }); return }
    try {
      await journalsApi.create({ ...form, companyId: companyId || form.companyId })
      setMsg({ type: 'success', text: 'Journal entry created' })
      setModal(null); loadJournals(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handlePost = async (id) => {
    try {
      await journalsApi.post(id)
      setMsg({ type: 'success', text: 'Journal posted!' })
      loadJournals(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'reference',   label: 'Reference' },
    { key: 'date',        label: 'Date', render: (v) => new Date(v).toLocaleDateString() },
    { key: 'description', label: 'Description' },
    { key: 'totalDebit',  label: 'Amount', render: (_, r) => `₦${(r.totalDebit || 0).toLocaleString()}` },
    { key: 'status',      label: 'Status', render: (v) => <StatusBadge status={v} /> },
    {
      key: 'id', label: 'Actions', render: (id, row) => (
        <div className="flex gap-2">
          <button className="btn-ghost btn-sm" onClick={() => setDetail(row)}>View</button>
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
      <PageHeader title="Journal Entries"
        action={<button className="btn-primary" onClick={() => setModal('create')}>+ Journal Entry</button>}
      />
      <div className="flex gap-3 mb-4">
        <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); loadJournals(e.target.value) }}>
          <option value="">— Select Company —</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <DataTable columns={cols} data={journals} loading={loading} empty="Select a company to view journals" />

      {/* Create Journal Modal */}
      {modal === 'create' && (
        <Modal title="Create Journal Entry" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreate} className="space-y-4">
            <Alert type={!balanced ? 'error' : 'success'}
              msg={!balanced
                ? `⚠️ Unbalanced! Debit: ₦${totalDebit.toFixed(2)} ≠ Credit: ₦${totalCredit.toFixed(2)}`
                : `✅ Balanced: ₦${totalDebit.toFixed(2)}`}
            />
            <div className="form-grid">
              <FormField label="Company" required>
                <select className="input" value={form.companyId || companyId}
                  onChange={(e) => setForm({ ...form, companyId: e.target.value })} required>
                  <option value="">— Select —</option>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </FormField>
              <FormField label="Date" required>
                <input type="date" className="input" value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              </FormField>
            </div>
            <FormField label="Description" required>
              <input className="input" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            </FormField>

            {/* Lines */}
            <div className="divider" />
            <div className="font-medium text-sm mb-2">Journal Lines</div>
            <div className="space-y-2">
              {form.lines.map((line, i) => (
                <div key={i} className="grid grid-cols-4 gap-2 items-end">
                  <FormField label={i === 0 ? 'Account' : ''}>
                    <select className="input" value={line.accountId} onChange={setLine(i, 'accountId')} required>
                      <option value="">— Account —</option>
                      {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
                    </select>
                  </FormField>
                  <FormField label={i === 0 ? 'Debit' : ''}>
                    <input type="number" className="input" value={line.debit} min="0" step="0.01"
                      onChange={setLine(i, 'debit')} placeholder="0.00" />
                  </FormField>
                  <FormField label={i === 0 ? 'Credit' : ''}>
                    <input type="number" className="input" value={line.credit} min="0" step="0.01"
                      onChange={setLine(i, 'credit')} placeholder="0.00" />
                  </FormField>
                  <FormField label={i === 0 ? 'Desc' : ''}>
                    <input className="input" value={line.description} onChange={setLine(i, 'description')} />
                  </FormField>
                </div>
              ))}
            </div>
            <button type="button" className="btn-ghost btn-sm" onClick={addLine}>+ Add Line</button>

            <div className="flex gap-3 justify-end pt-4 border-t">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={!balanced}>Create Draft</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Detail Modal */}
      {detail && (
        <Modal title={`Journal — ${detail.reference}`} onClose={() => setDetail(null)} wide>
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-3 gap-3">
              <div><span className="label">Date</span>{new Date(detail.date).toLocaleDateString()}</div>
              <div><span className="label">Status</span><StatusBadge status={detail.status} /></div>
              <div><span className="label">Amount</span>₦{(detail.totalDebit || 0).toLocaleString()}</div>
            </div>
            <p className="text-gray-600">{detail.description}</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Account</th><th>Debit</th><th>Credit</th><th>Note</th></tr></thead>
                <tbody>
                  {detail.lines?.map((l) => (
                    <tr key={l.id}>
                      <td>{l.account?.code} — {l.account?.name}</td>
                      <td className="text-green-700">{l.debit > 0 ? `₦${l.debit.toLocaleString()}` : '—'}</td>
                      <td className="text-red-700">{l.credit > 0 ? `₦${l.credit.toLocaleString()}` : '—'}</td>
                      <td>{l.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
