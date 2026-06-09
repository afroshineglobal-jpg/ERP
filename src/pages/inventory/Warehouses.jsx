// src/pages/inventory/Warehouses.jsx
import { useState, useEffect } from 'react'
import { inventoryApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, FormField, Loading } from '../../components/ui'

export default function Warehouses() {
  const [companies,  setCompanies]  = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loading,    setLoading]    = useState(false)
  const [modal,      setModal]      = useState(null) // 'warehouse' | 'location'
  const [selected,   setSelected]   = useState(null) // warehouse for adding location
  const [msg, setMsg]               = useState({ type: '', text: '' })
  const [companyId,  setCompanyId]  = useState('')

  const [whForm, setWhForm]   = useState({ code: '', name: '', address: '' })
  const [locForm, setLocForm] = useState({ code: '', name: '', type: 'INTERNAL' })

  useEffect(() => {
    orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {})
  }, [])

  const load = (cId) => {
    if (!cId) return
    setLoading(true)
    inventoryApi.listWarehouses({ companyId: cId })
      .then((r) => setWarehouses(r.data || []))
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }

  const handleCreateWH = async (e) => {
    e.preventDefault()
    try {
      await inventoryApi.createWarehouse({ ...whForm, companyId })
      setMsg({ type: 'success', text: 'Warehouse created with default locations' })
      setModal(null); setWhForm({ code: '', name: '', address: '' }); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleAddLocation = async (e) => {
    e.preventDefault()
    try {
      await inventoryApi.addLocation(selected.id, locForm)
      setMsg({ type: 'success', text: 'Location added' })
      setModal(null); setLocForm({ code: '', name: '', type: 'INTERNAL' }); load(companyId)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const LOC_TYPE_COLORS = {
    INTERNAL: 'badge-green', SUPPLIER: 'badge-blue',
    CUSTOMER: 'badge-yellow', VIRTUAL: 'badge-gray',
  }

  const whCols = [
    { key: 'code',      label: 'Code' },
    { key: 'name',      label: 'Warehouse Name' },
    { key: 'address',   label: 'Address' },
    { key: 'locations', label: '# Locations', render: (v) => v?.length ?? 0 },
    { key: 'isActive',  label: 'Status', render: (v) => <StatusBadge status={v ? 'active' : 'inactive'} /> },
    {
      key: 'id', label: 'Actions', render: (_, row) => (
        <button className="btn-ghost btn-sm" onClick={() => { setSelected(row); setModal('location') }}>
          + Location
        </button>
      ),
    },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Warehouses & Locations"
        action={
          <div className="flex gap-2">
            <select className="input w-52" value={companyId} onChange={(e) => { setCompanyId(e.target.value); load(e.target.value) }}>
              <option value="">— Select Company —</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button className="btn-primary" onClick={() => setModal('warehouse')}>+ Warehouse</button>
          </div>
        }
      />

      <DataTable columns={whCols} data={warehouses} loading={loading} empty="Select a company to view warehouses" />

      {/* Locations expanded view */}
      {warehouses.map((wh) => wh.locations?.length > 0 && (
        <details key={wh.id} className="mt-3 card p-4">
          <summary className="cursor-pointer font-medium text-sm text-gray-700">
            📍 {wh.name} — {wh.locations.length} location(s)
          </summary>
          <div className="mt-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {wh.locations.map((loc) => (
              <div key={loc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200 text-sm">
                <div>
                  <div className="font-medium">{loc.code}</div>
                  <div className="text-xs text-gray-500">{loc.name}</div>
                </div>
                <span className={LOC_TYPE_COLORS[loc.type] || 'badge-gray'}>{loc.type}</span>
              </div>
            ))}
          </div>
        </details>
      ))}

      {/* Create Warehouse Modal */}
      {modal === 'warehouse' && (
        <Modal title="Create Warehouse" onClose={() => setModal(null)}>
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
            5 default locations will be auto-created: STOCK, LOC-SUPPLIER, LOC-CUSTOMER, LOC-ADJUSTMENT, LOC-OPENING
          </div>
          <form onSubmit={handleCreateWH} className="space-y-4">
            <div className="form-grid">
              <FormField label="Code" required hint="Unique warehouse code e.g. WH-LG-01">
                <input className="input" value={whForm.code} onChange={(e) => setWhForm({ ...whForm, code: e.target.value })} required />
              </FormField>
              <FormField label="Name" required>
                <input className="input" value={whForm.name} onChange={(e) => setWhForm({ ...whForm, name: e.target.value })} required />
              </FormField>
            </div>
            <FormField label="Address">
              <input className="input" value={whForm.address} onChange={(e) => setWhForm({ ...whForm, address: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Warehouse</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Location Modal */}
      {modal === 'location' && selected && (
        <Modal title={`Add Location — ${selected.name}`} onClose={() => setModal(null)}>
          <form onSubmit={handleAddLocation} className="space-y-4">
            <div className="form-grid">
              <FormField label="Location Code" required hint="e.g. RACK-A1, BIN-01">
                <input className="input" value={locForm.code} onChange={(e) => setLocForm({ ...locForm, code: e.target.value })} required />
              </FormField>
              <FormField label="Name" required>
                <input className="input" value={locForm.name} onChange={(e) => setLocForm({ ...locForm, name: e.target.value })} required />
              </FormField>
            </div>
            <FormField label="Location Type">
              <select className="input" value={locForm.type} onChange={(e) => setLocForm({ ...locForm, type: e.target.value })}>
                <option value="INTERNAL">INTERNAL (physical bin/zone)</option>
                <option value="SUPPLIER">SUPPLIER (virtual — in transit)</option>
                <option value="CUSTOMER">CUSTOMER (virtual — delivered)</option>
                <option value="VIRTUAL">VIRTUAL (adjustments)</option>
              </select>
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Add Location</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
