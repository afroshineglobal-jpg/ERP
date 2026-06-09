// src/pages/core/Users.jsx
import { useState, useEffect, useCallback } from 'react'
import { usersApi, orgApi } from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import {
  Alert, Modal, PageHeader, DataTable, StatusBadge,
  FormField, Pagination, Loading,
} from '../../components/ui'

const EMPTY_FORM = {
  firstName: '', lastName: '', email: '', phone: '',
  password: 'TempPass@123', status: 'active', companyId: '', branchId: '',
}

export default function Users() {
  const { user: me } = useAuth()
  const [users, setUsers]       = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(false)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [error, setError]       = useState('')
  const [success, setSuccess]   = useState('')
  const [saving, setSaving]     = useState(false)
  const [page, setPage]         = useState(1)
  const [total, setTotal]       = useState(0)
  const [search, setSearch]     = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await usersApi.list({ page, limit: 20, search: search || undefined })
      setUsers(res.data || [])
      setTotal(res.meta?.pagination?.total || 0)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      await usersApi.create(form)
      setSuccess('User created successfully')
      setModal(false)
      setForm(EMPTY_FORM)
      load()
    } catch (err) { setError(err.message) }
    finally { setSaving(false) }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const cols = [
    { key: 'firstName', label: 'Name', render: (_, r) => `${r.firstName} ${r.lastName}` },
    { key: 'email',     label: 'Email' },
    { key: 'phone',     label: 'Phone' },
    { key: 'status',    label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'roles',     label: 'Roles',  render: (v) => v?.map((r) => r.name).join(', ') || '—' },
    { key: 'createdAt', label: 'Created', render: (v) => new Date(v).toLocaleDateString() },
  ]

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle={`${total} total users`}
        action={<button className="btn-primary" onClick={() => setModal(true)}>+ Create User</button>}
      />

      <Alert type="success" msg={success} onClose={() => setSuccess('')} />
      <Alert type="error"   msg={error}   onClose={() => setError('')} />

      {/* Search */}
      <div className="mb-4">
        <input
          className="input max-w-xs"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
        />
      </div>

      <DataTable columns={cols} data={users} loading={loading} />
      <Pagination page={page} totalPages={Math.ceil(total / 20)} onChange={setPage} />

      {modal && (
        <Modal title="Create New User" onClose={() => setModal(false)}>
          <Alert type="error" msg={error} onClose={() => setError('')} />
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="First Name" required>
                <input className="input" value={form.firstName} onChange={set('firstName')} required />
              </FormField>
              <FormField label="Last Name" required>
                <input className="input" value={form.lastName} onChange={set('lastName')} required />
              </FormField>
            </div>
            <FormField label="Email" required>
              <input type="email" className="input" value={form.email} onChange={set('email')} required />
            </FormField>
            <div className="form-grid">
              <FormField label="Phone">
                <input className="input" value={form.phone} onChange={set('phone')} />
              </FormField>
              <FormField label="Status">
                <select className="input" value={form.status} onChange={set('status')}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </FormField>
            </div>
            <FormField label="Password" required hint="Min 8 chars, 1 upper, 1 lower, 1 number, 1 special">
              <input type="password" className="input" value={form.password} onChange={set('password')} required />
            </FormField>
            <FormField label="Company">
              <select className="input" value={form.companyId} onChange={set('companyId')}>
                <option value="">— Select Company —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FormField>
            <div className="flex gap-3 justify-end pt-2">
              <button type="button" className="btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Creating…' : 'Create User'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
