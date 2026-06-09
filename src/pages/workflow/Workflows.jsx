// src/pages/workflow/Workflows.jsx
import { useState, useEffect } from 'react'
import { workflowApi, rolesApi } from '../../services/api'
import {
  Alert, Modal, PageHeader, DataTable, StatusBadge,
  FormField, Loading, EmptyState,
} from '../../components/ui'

export default function Workflows() {
  const [workflows, setWorkflows] = useState([])
  const [roles,     setRoles]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [modal, setModal]         = useState(null) // 'create' | 'addStep' | 'trigger'
  const [selected, setSelected]   = useState(null)
  const [msg, setMsg]             = useState({ type: '', text: '' })

  const [wfForm, setWfForm] = useState({ name: '', module: 'procurement', triggerEvent: 'PO_CREATED', description: '' })
  const [stepForm, setStepForm] = useState({ stepOrder: 1, name: '', approverType: 'ROLE_BASED', approverId: '', conditionJson: '', timeoutHours: 24 })
  const [triggerForm, setTriggerForm] = useState({ module: 'procurement', triggerEvent: 'PO_CREATED', entityId: '', entityType: 'PURCHASE_ORDER', data: '{"amount": 150000, "department": "Procurement"}' })

  useEffect(() => {
    Promise.all([workflowApi.list(), rolesApi.list()]).then(([w, r]) => {
      setWorkflows(w.data || [])
      setRoles(r.data || [])
    }).catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false))
  }, [])

  const createWF = async (e) => {
    e.preventDefault()
    try {
      await workflowApi.create(wfForm)
      setMsg({ type: 'success', text: 'Workflow created' })
      setModal(null)
      const r = await workflowApi.list()
      setWorkflows(r.data || [])
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const addStep = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...stepForm,
        stepOrder: Number(stepForm.stepOrder),
        timeoutHours: Number(stepForm.timeoutHours) || undefined,
        conditionJson: stepForm.conditionJson || undefined,
      }
      await workflowApi.addStep(selected.id, payload)
      setMsg({ type: 'success', text: 'Step added' })
      setModal(null)
      const r = await workflowApi.list()
      setWorkflows(r.data || [])
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const triggerWF = async (e) => {
    e.preventDefault()
    try {
      const data = JSON.parse(triggerForm.data)
      const res = await workflowApi.trigger({ ...triggerForm, data })
      setMsg({ type: 'success', text: `Workflow triggered! Instance ID: ${res.data?.id}` })
      setModal(null)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const cols = [
    { key: 'name',        label: 'Workflow Name' },
    { key: 'module',      label: 'Module' },
    { key: 'triggerEvent',label: 'Trigger Event' },
    { key: 'isActive',    label: 'Status', render: (v) => <StatusBadge status={v ? 'active' : 'inactive'} /> },
    { key: 'steps',       label: 'Steps', render: (v) => v?.length ?? 0 },
    {
      key: 'id', label: 'Actions', render: (_, row) => (
        <div className="flex gap-2">
          <button className="btn-ghost btn-sm" onClick={() => { setSelected(row); setModal('addStep') }}>+ Step</button>
          <button className="btn-primary btn-sm" onClick={() => { setSelected(row); setModal('trigger') }}>Trigger</button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <PageHeader title="Workflow Engine"
        action={<button className="btn-primary" onClick={() => setModal('create')}>+ New Workflow</button>}
      />

      <DataTable columns={cols} data={workflows} loading={loading} />

      {/* Expanded step view */}
      {workflows.map((wf) => wf.steps?.length > 0 && (
        <details key={wf.id} className="mt-2 card p-4">
          <summary className="cursor-pointer font-medium text-sm text-gray-700">
            {wf.name} — {wf.steps.length} step(s)
          </summary>
          <div className="mt-3 space-y-2">
            {[...(wf.steps || [])].sort((a, b) => a.stepOrder - b.stepOrder).map((step) => (
              <div key={step.id} className="flex items-center gap-4 text-sm bg-gray-50 p-3 rounded border border-gray-200">
                <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                  {step.stepOrder}
                </span>
                <div className="flex-1">
                  <div className="font-medium">{step.name}</div>
                  <div className="text-xs text-gray-500">{step.approverType} {step.approverId ? `(${step.approverId.slice(0, 8)}…)` : ''}</div>
                </div>
                {step.conditionJson && (
                  <div className="text-xs bg-amber-50 border border-amber-200 text-amber-700 px-2 py-1 rounded font-mono max-w-xs truncate">
                    {step.conditionJson}
                  </div>
                )}
              </div>
            ))}
          </div>
        </details>
      ))}

      {/* Create Workflow */}
      {modal === 'create' && (
        <Modal title="Create Workflow" onClose={() => setModal(null)}>
          <form onSubmit={createWF} className="space-y-4">
            <FormField label="Workflow Name" required>
              <input className="input" value={wfForm.name} onChange={(e) => setWfForm({ ...wfForm, name: e.target.value })} required />
            </FormField>
            <div className="form-grid">
              <FormField label="Module" required hint="Lowercase, underscores">
                <input className="input" value={wfForm.module} onChange={(e) => setWfForm({ ...wfForm, module: e.target.value })} />
              </FormField>
              <FormField label="Trigger Event" required hint="SCREAMING_SNAKE_CASE">
                <input className="input" value={wfForm.triggerEvent} onChange={(e) => setWfForm({ ...wfForm, triggerEvent: e.target.value })} />
              </FormField>
            </div>
            <FormField label="Description">
              <input className="input" value={wfForm.description} onChange={(e) => setWfForm({ ...wfForm, description: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Step */}
      {modal === 'addStep' && selected && (
        <Modal title={`Add Step — ${selected.name}`} onClose={() => setModal(null)}>
          <form onSubmit={addStep} className="space-y-4">
            <div className="form-grid">
              <FormField label="Step Order" required>
                <input type="number" className="input" min={1} value={stepForm.stepOrder}
                  onChange={(e) => setStepForm({ ...stepForm, stepOrder: e.target.value })} required />
              </FormField>
              <FormField label="Step Name" required>
                <input className="input" value={stepForm.name}
                  onChange={(e) => setStepForm({ ...stepForm, name: e.target.value })} required />
              </FormField>
            </div>
            <FormField label="Approver Type">
              <select className="input" value={stepForm.approverType}
                onChange={(e) => setStepForm({ ...stepForm, approverType: e.target.value })}>
                <option value="ROLE_BASED">ROLE_BASED</option>
                <option value="USER_BASED">USER_BASED</option>
                <option value="DYNAMIC">DYNAMIC</option>
              </select>
            </FormField>
            <FormField label="Approver (Role or User ID)">
              <select className="input" value={stepForm.approverId}
                onChange={(e) => setStepForm({ ...stepForm, approverId: e.target.value })}>
                <option value="">— Select Role —</option>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </FormField>
            <FormField label="Condition JSON (optional)" hint='e.g. {"field":"amount","operator":">","value":100000}'>
              <input className="input font-mono text-xs" value={stepForm.conditionJson}
                onChange={(e) => setStepForm({ ...stepForm, conditionJson: e.target.value })}
                placeholder='{"field":"amount","operator":">","value":100000}' />
            </FormField>
            <FormField label="Timeout (hours)">
              <input type="number" className="input" value={stepForm.timeoutHours}
                onChange={(e) => setStepForm({ ...stepForm, timeoutHours: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Add Step</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Trigger Workflow */}
      {modal === 'trigger' && (
        <Modal title="Trigger Workflow" onClose={() => setModal(null)}>
          <form onSubmit={triggerWF} className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
              This will create a new workflow instance and start the approval chain.
            </div>
            <div className="form-grid">
              <FormField label="Module">
                <input className="input" value={triggerForm.module}
                  onChange={(e) => setTriggerForm({ ...triggerForm, module: e.target.value })} />
              </FormField>
              <FormField label="Trigger Event">
                <input className="input" value={triggerForm.triggerEvent}
                  onChange={(e) => setTriggerForm({ ...triggerForm, triggerEvent: e.target.value })} />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Entity ID" hint="The PO/Invoice/Leave UUID">
                <input className="input" value={triggerForm.entityId}
                  onChange={(e) => setTriggerForm({ ...triggerForm, entityId: e.target.value })} />
              </FormField>
              <FormField label="Entity Type">
                <input className="input" value={triggerForm.entityType}
                  onChange={(e) => setTriggerForm({ ...triggerForm, entityType: e.target.value })} />
              </FormField>
            </div>
            <FormField label="Context Data (JSON)">
              <textarea className="input h-28 font-mono text-xs" value={triggerForm.data}
                onChange={(e) => setTriggerForm({ ...triggerForm, data: e.target.value })} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-success">🚀 Trigger</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
