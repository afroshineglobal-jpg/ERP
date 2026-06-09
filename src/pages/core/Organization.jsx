// src/pages/core/Organization.jsx
import { useState, useEffect } from 'react'
import { orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField, Loading } from '../../components/ui'

export default function Organization() {
  const [companies, setCompanies] = useState([])
  const [branches,  setBranches]  = useState([])
  const [depts,     setDepts]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [modal, setModal]         = useState(null) // 'company' | 'branch' | 'dept'
  const [msg,   setMsg]           = useState({ type: '', text: '' })

  const [compForm, setCompForm] = useState({ name: '', code: '', email: '', phone: '', address: '' })
  const [branchForm, setBranchForm] = useState({ name: '', code: '', companyId: '', address: '' })
  const [deptForm,   setDeptForm]   = useState({ name: '', code: '', branchId: '' })

  const load = async () => {
    setLoading(true)
    try {
      const [c, b, d] = await Promise.all([
        orgApi.listCompanies(),
        orgApi.listBranches({}),
        orgApi.listDepts({}),
      ])
      setCompanies(c.data || [])
      setBranches(b.data  || [])
      setDepts(d.data     || [])
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleCreate = (type) => async (e) => {
    e.preventDefault()
    try {
      if (type === 'company') await orgApi.createCompany(compForm)
      if (type === 'branch')  await orgApi.createBranch(branchForm)
      if (type === 'dept')    await orgApi.createDept(deptForm)
      setMsg({ type: 'success', text: `${type} created` })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  if (loading) return <Loading />

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Companies */}
      <PageHeader title="Companies"
        action={<button className="btn-primary" onClick={() => setModal('company')}>+ Company</button>}
      />
      <DataTable
        data={companies}
        columns={[
          { key: 'code',  label: 'Code' },
          { key: 'name',  label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: '_count', label: 'Branches', render: (_, r) => r._count?.branches ?? '—' },
        ]}
      />

      <div className="divider" />

      {/* Branches */}
      <PageHeader title="Branches"
        action={<button className="btn-primary" onClick={() => setModal('branch')}>+ Branch</button>}
      />
      <DataTable
        data={branches}
        columns={[
          { key: 'code',    label: 'Code' },
          { key: 'name',    label: 'Name' },
          { key: 'company', label: 'Company', render: (v) => v?.name },
          { key: 'address', label: 'Address' },
        ]}
      />

      <div className="divider" />

      {/* Departments */}
      <PageHeader title="Departments"
        action={<button className="btn-primary" onClick={() => setModal('dept')}>+ Department</button>}
      />
      <DataTable
        data={depts}
        columns={[
          { key: 'code',   label: 'Code' },
          { key: 'name',   label: 'Name' },
          { key: 'branch', label: 'Branch', render: (v) => v?.name },
        ]}
      />

      {/* Company Modal */}
      {modal === 'company' && (
        <Modal title="Create Company" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate('company')} className="space-y-4">
            <div className="form-grid">
              <FormField label="Name" required><input className="input" value={compForm.name} onChange={(e) => setCompForm({ ...compForm, name: e.target.value })} required /></FormField>
              <FormField label="Code" required hint="e.g. HQ001"><input className="input" value={compForm.code} onChange={(e) => setCompForm({ ...compForm, code: e.target.value })} required /></FormField>
            </div>
            <FormField label="Email"><input type="email" className="input" value={compForm.email} onChange={(e) => setCompForm({ ...compForm, email: e.target.value })} /></FormField>
            <FormField label="Phone"><input className="input" value={compForm.phone} onChange={(e) => setCompForm({ ...compForm, phone: e.target.value })} /></FormField>
            <FormField label="Address"><input className="input" value={compForm.address} onChange={(e) => setCompForm({ ...compForm, address: e.target.value })} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Branch Modal */}
      {modal === 'branch' && (
        <Modal title="Create Branch" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate('branch')} className="space-y-4">
            <div className="form-grid">
              <FormField label="Name" required><input className="input" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} required /></FormField>
              <FormField label="Code" required hint="e.g. LG-BR001"><input className="input" value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} required /></FormField>
            </div>
            <FormField label="Company" required>
              <select className="input" value={branchForm.companyId} onChange={(e) => setBranchForm({ ...branchForm, companyId: e.target.value })} required>
                <option value="">— Select —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </FormField>
            <FormField label="Address"><input className="input" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Dept Modal */}
      {modal === 'dept' && (
        <Modal title="Create Department" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate('dept')} className="space-y-4">
            <div className="form-grid">
              <FormField label="Name" required><input className="input" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} required /></FormField>
              <FormField label="Code" required hint="e.g. DEPT-IT"><input className="input" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} required /></FormField>
            </div>
            <FormField label="Branch" required>
              <select className="input" value={deptForm.branchId} onChange={(e) => setDeptForm({ ...deptForm, branchId: e.target.value })} required>
                <option value="">— Select —</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </FormField>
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
