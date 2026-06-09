// src/pages/workflow/Approvals.jsx
import { useState, useEffect } from 'react'
import { workflowApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, StatusBadge, Loading, EmptyState } from '../../components/ui'

export default function Approvals() {
  const [instances, setInstances] = useState([])
  const [pending,   setPending]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [detail, setDetail]       = useState(null)
  const [actionModal, setActionModal] = useState(null) // { instanceId, action }
  const [remarks, setRemarks]     = useState('')
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [filter, setFilter]       = useState('all')

  const load = async () => {
    setLoading(true)
    try {
      const [all, mine] = await Promise.all([
        workflowApi.listInstances({ limit: 50 }),
        workflowApi.myPending(),
      ])
      setInstances(all.data || [])
      setPending(mine.data || [])
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const handleAction = async () => {
    const { instanceId, action } = actionModal
    try {
      if (action === 'approve') await workflowApi.approve(instanceId, { remarks })
      else                       await workflowApi.reject(instanceId, { remarks })
      setMsg({ type: 'success', text: `${action} successful` })
      setActionModal(null); setRemarks(''); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const viewDetail = async (id) => {
    try {
      const res = await workflowApi.getStatus(id)
      setDetail(res.data)
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
  }

  const filtered = filter === 'pending'
    ? instances.filter((i) => i.status === 'in_progress')
    : instances

  const cols = [
    { key: 'workflow',    label: 'Workflow', render: (v) => v?.name },
    { key: 'entityType',  label: 'Entity Type' },
    { key: 'entityId',    label: 'Entity ID', render: (v) => v?.slice(0, 8) + '…' },
    { key: 'status',      label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'currentStep', label: 'Step' },
    { key: 'createdAt',   label: 'Started', render: (v) => new Date(v).toLocaleString() },
    {
      key: 'id', label: 'Actions', render: (id, row) => (
        <div className="flex gap-2">
          <button className="btn-ghost btn-sm" onClick={() => viewDetail(id)}>View</button>
          {row.status === 'in_progress' && (
            <>
              <button className="btn-success btn-sm" onClick={() => setActionModal({ instanceId: id, action: 'approve' })}>Approve</button>
              <button className="btn-danger btn-sm"  onClick={() => setActionModal({ instanceId: id, action: 'reject' })}>Reject</button>
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* My Pending */}
      {pending.length > 0 && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <div className="font-semibold text-amber-800 mb-3">⚠️ Your Pending Approvals ({pending.length})</div>
          <div className="space-y-2">
            {pending.map((p) => (
              <div key={p.stepId} className="flex items-center justify-between bg-white border border-amber-200 rounded p-3">
                <div>
                  <span className="font-medium text-sm">{p.stepName}</span>
                  <span className="text-xs text-gray-500 ml-3">{p.instance?.workflow?.name} — {p.instance?.entityType}</span>
                </div>
                <div className="flex gap-2">
                  <button className="btn-success btn-sm" onClick={() => setActionModal({ instanceId: p.instance.id, action: 'approve' })}>✓ Approve</button>
                  <button className="btn-danger btn-sm"  onClick={() => setActionModal({ instanceId: p.instance.id, action: 'reject' })}>✗ Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <PageHeader title="Workflow Instances"
        action={
          <select className="input w-40" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="pending">In Progress</option>
          </select>
        }
      />
      <DataTable columns={cols} data={filtered} loading={loading} />

      {/* Action Modal */}
      {actionModal && (
        <Modal title={`${actionModal.action === 'approve' ? '✅ Approve' : '❌ Reject'} Step`} onClose={() => setActionModal(null)}>
          <div className="space-y-4">
            <div className={`p-3 rounded border text-sm ${actionModal.action === 'approve' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
              {actionModal.action === 'approve' ? 'Confirm approval of this step.' : 'This will reject the workflow instance.'}
            </div>
            <div className="form-group">
              <label className="label">Remarks {actionModal.action === 'reject' && <span className="text-red-500">*</span>}</label>
              <textarea className="input h-24" value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder={actionModal.action === 'approve' ? 'Optional remarks…' : 'Rejection reason (required)'}
                required={actionModal.action === 'reject'}
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button className="btn-ghost" onClick={() => setActionModal(null)}>Cancel</button>
              <button
                className={actionModal.action === 'approve' ? 'btn-success' : 'btn-danger'}
                onClick={handleAction}
              >
                {actionModal.action === 'approve' ? '✅ Confirm Approve' : '❌ Confirm Reject'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Detail Modal */}
      {detail && (
        <Modal title={`Instance — ${detail.workflow?.name}`} onClose={() => setDetail(null)} wide>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div><span className="label">Entity</span><span>{detail.entityType}</span></div>
              <div><span className="label">Status</span><StatusBadge status={detail.status} /></div>
              <div><span className="label">Current Step</span><span>{detail.currentStep}</span></div>
            </div>

            <div className="divider" />
            <div className="font-medium text-sm mb-2">Steps</div>
            <div className="space-y-2">
              {detail.steps?.map((s) => (
                <div key={s.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded border border-gray-200 text-sm">
                  <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">{s.stepOrder}</span>
                  <div className="flex-1">
                    <div className="font-medium">{s.stepName}</div>
                    {s.remarks && <div className="text-xs text-gray-500 mt-0.5">"{s.remarks}"</div>}
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>

            <div className="divider" />
            <div className="font-medium text-sm mb-2">Audit Trail</div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {detail.auditTrail?.map((log) => (
                <div key={log.id} className="flex items-center gap-3 text-xs py-2 border-b border-gray-100">
                  <span className="badge-blue">{log.action}</span>
                  <span className="text-gray-600">{log.actor?.firstName} {log.actor?.lastName}</span>
                  {log.remarks && <span className="text-gray-400 italic">"{log.remarks}"</span>}
                  <span className="ml-auto text-gray-400">{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
