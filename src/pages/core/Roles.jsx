// src/pages/core/Roles.jsx
import { useState, useEffect } from 'react'
import { rolesApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField, Loading } from '../../components/ui'

export default function Roles() {
  const [roles, setRoles]           = useState([])
  const [perms, setPerms]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [roleModal, setRoleModal]   = useState(false)
  const [permModal, setPermModal]   = useState(false)
  const [assignModal, setAssignModal] = useState(null) // { role }
  const [msg, setMsg] = useState({ type: '', text: '' })

  const [roleForm, setRoleForm] = useState({ name: '', description: '' })
  const [permForm, setPermForm] = useState({ name: '', description: '' })
  const [selectedPerms, setSelectedPerms] = useState([])

  const load = async () => {
    setLoading(true)
    try {
      const [r, p] = await Promise.all([rolesApi.list(), rolesApi.listPermissions()])
      setRoles(r.data || [])
      setPerms(p.data || [])
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const createRole = async (e) => {
    e.preventDefault()
    try {
      await rolesApi.create(roleForm)
      setMsg({ type: 'success', text: 'Role created' })
      setRoleModal(false); setRoleForm({ name: '', description: '' }); load()
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
  }

  const createPerm = async (e) => {
    e.preventDefault()
    try {
      await rolesApi.createPermission(permForm)
      setMsg({ type: 'success', text: 'Permission created' })
      setPermModal(false); setPermForm({ name: '', description: '' }); load()
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
  }

  const assignPerms = async () => {
    try {
      await rolesApi.assignPermissions({ roleId: assignModal.id, permissionIds: selectedPerms })
      setMsg({ type: 'success', text: 'Permissions assigned' })
      setAssignModal(null); setSelectedPerms([]); load()
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
  }

  const togglePerm = (id) => setSelectedPerms((p) =>
    p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
  )

  // Group permissions by module
  const permsByModule = perms.reduce((acc, p) => {
    acc[p.module] = acc[p.module] || []
    acc[p.module].push(p)
    return acc
  }, {})

  const roleCols = [
    { key: 'name',        label: 'Role Name' },
    { key: 'description', label: 'Description' },
    { key: 'rolePermissions', label: '# Permissions', render: (v) => v?.length ?? '—' },
    {
      key: 'id', label: 'Actions', render: (_, row) => (
        <button className="btn-ghost btn-sm" onClick={() => { setAssignModal(row); setSelectedPerms([]) }}>
          Assign Perms
        </button>
      ),
    },
  ]

  const permCols = [
    { key: 'name',   label: 'Permission (module.action)' },
    { key: 'module', label: 'Module' },
    { key: 'action', label: 'Action' },
    { key: 'description', label: 'Description' },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Roles */}
      <PageHeader title="Roles"
        action={
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={() => setPermModal(true)}>+ Permission</button>
            <button className="btn-primary" onClick={() => setRoleModal(true)}>+ Role</button>
          </div>
        }
      />
      {loading ? <Loading /> : <DataTable columns={roleCols} data={roles} />}

      <div className="divider" />

      {/* Permissions */}
      <PageHeader title="Permissions" subtitle="Format: module.action" />
      <DataTable columns={permCols} data={perms} loading={loading} />

      {/* Create Role Modal */}
      {roleModal && (
        <Modal title="Create Role" onClose={() => setRoleModal(false)}>
          <form onSubmit={createRole} className="space-y-4">
            <FormField label="Role Name" required hint="Lowercase, underscores (e.g. finance_manager)">
              <input className="input" value={roleForm.name}
                onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} required />
            </FormField>
            <FormField label="Description">
              <input className="input" value={roleForm.description}
                onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setRoleModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Role</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create Permission Modal */}
      {permModal && (
        <Modal title="Create Permission" onClose={() => setPermModal(false)}>
          <form onSubmit={createPerm} className="space-y-4">
            <FormField label="Permission Name" required hint="Format: module.action (e.g. finance.create)">
              <input className="input" value={permForm.name} placeholder="finance.create"
                onChange={(e) => setPermForm({ ...permForm, name: e.target.value })} required />
            </FormField>
            <FormField label="Description">
              <input className="input" value={permForm.description}
                onChange={(e) => setPermForm({ ...permForm, description: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setPermModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Permission</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Assign Permissions Modal */}
      {assignModal && (
        <Modal title={`Assign Permissions — ${assignModal.name}`} onClose={() => setAssignModal(null)} wide>
          <p className="text-sm text-gray-500 mb-4">Select permissions to assign to this role.</p>
          {Object.entries(permsByModule).map(([mod, modPerms]) => (
            <div key={mod} className="mb-4">
              <div className="text-xs font-bold text-gray-500 uppercase mb-2">{mod}</div>
              <div className="grid grid-cols-2 gap-2">
                {modPerms.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" checked={selectedPerms.includes(p.id)}
                      onChange={() => togglePerm(p.id)} />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="flex gap-3 justify-end pt-4 border-t">
            <button className="btn-ghost" onClick={() => setAssignModal(null)}>Cancel</button>
            <button className="btn-primary" onClick={assignPerms} disabled={!selectedPerms.length}>
              Assign ({selectedPerms.length}) Permissions
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
