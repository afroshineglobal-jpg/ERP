// src/pages/hrm/HRMGovernance.jsx
import { useState, useEffect } from 'react'
import { hrmApi, orgApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField, Loading, StatusBadge } from '../../components/ui'

const TABS = [
  { id: 'recruitment',  label: '🎯 Recruitment' },
  { id: 'onboarding',   label: '🚀 Onboarding' },
  { id: 'performance',  label: '📊 Performance' },
  { id: 'movements',    label: '📈 Promotions' },
  { id: 'disciplinary', label: '⚖️ Disciplinary' },
  { id: 'recognition',  label: '🏆 Recognition' },
  { id: 'payroll-policy', label: '💰 Payroll Policy' },
  { id: 'tax',          label: '🧾 Tax Engine' },
  { id: 'training',     label: '🎓 Training' },
  { id: 'policies',     label: '📋 HR Policies' },
  { id: 'documents',    label: '📁 Documents' },
]

// ─────────────────────────────────────────────────────────────────
// RECRUITMENT TAB
// ─────────────────────────────────────────────────────────────────
function Recruitment({ companyId }) {
  const [jobs,     setJobs]    = useState([])
  const [pipeline, setPipeline] = useState({})
  const [modal,    setModal]   = useState(null)
  const [selJob,   setSelJob]  = useState(null)
  const [loading,  setLoading] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ designation: '', openings: 1, employmentType: 'FULL_TIME', description: '', location: '', salaryMin: '', salaryMax: '' })
  const [candForm, setCandForm] = useState({ fullName: '', email: '', phone: '', source: 'DIRECT' })

  const load = async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const [j, p] = await Promise.all([
        hrmApi.listJobs({ companyId }),
        hrmApi.getPipeline({ companyId }),
      ])
      setJobs(j.data || [])
      setPipeline(p.data?.pipeline || {})
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [companyId])

  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))
  const cf = (k) => (e) => setCandForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreateJob = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createJob({ companyId, ...form, openings: Number(form.openings) })
      setMsg({ type: 'success', text: 'Job requisition created.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleAddCandidate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.addCandidate({ companyId, jobRequisitionId: selJob?.id, ...candForm })
      setMsg({ type: 'success', text: 'Candidate added.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const move = async (candidateId, stage) => {
    try {
      await hrmApi.moveCandidate(candidateId, { stage })
      setMsg({ type: 'success', text: `Candidate moved to ${stage}` })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const STAGE_COLORS = { APPLIED: 'badge-gray', SCREENING: 'badge-blue', INTERVIEW: 'badge-yellow', OFFER: 'badge-purple', HIRED: 'badge-green', REJECTED: 'badge-red' }
  const STAGES = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED']

  const jobCols = [
    { key: 'designation', label: 'Position' },
    { key: 'employmentType', label: 'Type', render: v => <span className="badge-gray">{v}</span> },
    { key: 'openings', label: 'Openings' },
    { key: 'status', label: 'Status', render: v => <span className={v==='ACTIVE'?'badge-green':v==='CLOSED'?'badge-red':'badge-yellow'}>{v}</span> },
    { key: '_count', label: 'Candidates', render: v => v?.candidates || 0 },
    { key: 'id', label: '', render: (id, row) => (
      <div className="flex gap-1">
        <button className="btn-ghost btn-sm" onClick={() => { setSelJob(row); setModal('pipeline') }}>Pipeline</button>
        <button className="btn-ghost btn-sm" onClick={() => { setSelJob(row); setModal('addCandidate') }}>+ Candidate</button>
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {Object.entries(pipeline).map(([stage, candidates]) => (
          <div key={stage} className="card p-4 text-center">
            <div className={`text-2xl font-bold ${stage==='HIRED'?'text-green-700':stage==='REJECTED'?'text-red-700':'text-blue-700'}`}>{candidates?.length || 0}</div>
            <div className="text-xs text-gray-500">{stage}</div>
          </div>
        ))}
      </div>

      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('createJob')}>+ Post Job</button>
      </div>
      <DataTable columns={jobCols} data={jobs} loading={loading} empty="No job requisitions yet" />

      {/* Create Job Modal */}
      {modal === 'createJob' && (
        <Modal title="Post Job Requisition" onClose={() => setModal(null)}>
          <form onSubmit={handleCreateJob} className="space-y-4">
            <div className="form-grid">
              <FormField label="Position/Designation" required>
                <input className="input" value={form.designation} onChange={sf('designation')} required />
              </FormField>
              <FormField label="Employment Type">
                <select className="input" value={form.employmentType} onChange={sf('employmentType')}>
                  {['FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Number of Openings">
                <input type="number" className="input" value={form.openings} onChange={sf('openings')} min="1" />
              </FormField>
              <FormField label="Location">
                <input className="input" value={form.location} onChange={sf('location')} placeholder="Lagos, Nigeria" />
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Min Salary (₦)">
                <input type="number" className="input" value={form.salaryMin} onChange={sf('salaryMin')} />
              </FormField>
              <FormField label="Max Salary (₦)">
                <input type="number" className="input" value={form.salaryMax} onChange={sf('salaryMax')} />
              </FormField>
            </div>
            <FormField label="Job Description">
              <textarea className="input h-24" value={form.description} onChange={sf('description')} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Post Job</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Candidate */}
      {modal === 'addCandidate' && (
        <Modal title={`Add Candidate — ${selJob?.designation}`} onClose={() => setModal(null)}>
          <form onSubmit={handleAddCandidate} className="space-y-4">
            <FormField label="Full Name" required><input className="input" value={candForm.fullName} onChange={cf('fullName')} required /></FormField>
            <div className="form-grid">
              <FormField label="Email" required><input type="email" className="input" value={candForm.email} onChange={cf('email')} required /></FormField>
              <FormField label="Phone"><input className="input" value={candForm.phone} onChange={cf('phone')} /></FormField>
            </div>
            <FormField label="Source">
              <select className="input" value={candForm.source} onChange={cf('source')}>
                {['DIRECT','REFERRAL','JOB_BOARD','LINKEDIN','AGENCY'].map(s => <option key={s}>{s}</option>)}
              </select>
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Add Candidate</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Pipeline Kanban */}
      {modal === 'pipeline' && selJob && (
        <Modal title={`Pipeline — ${selJob.designation}`} onClose={() => setModal(null)} wide>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {STAGES.map(stage => {
              const cands = (pipeline[stage] || []).filter(c => c.jobRequisitionId === selJob.id)
              return (
                <div key={stage} className="flex-shrink-0 w-48">
                  <div className={`text-center text-xs font-bold py-1.5 px-2 rounded-t ${STAGE_COLORS[stage]}`}>{stage} ({cands.length})</div>
                  <div className="bg-gray-50 border border-gray-200 rounded-b p-2 min-h-24 space-y-2">
                    {cands.map(c => (
                      <div key={c.id} className="bg-white border border-gray-200 rounded p-2 text-xs">
                        <div className="font-semibold">{c.fullName}</div>
                        <div className="text-gray-500 truncate">{c.email}</div>
                        <div className="mt-1 flex gap-1 flex-wrap">
                          {stage !== 'HIRED' && stage !== 'REJECTED' && (
                            <button className="text-xs text-blue-600 hover:underline" onClick={() => move(c.id, STAGES[STAGES.indexOf(stage)+1])}>→ Next</button>
                          )}
                          {stage !== 'REJECTED' && <button className="text-xs text-red-600 hover:underline" onClick={() => move(c.id, 'REJECTED')}>Reject</button>}
                        </div>
                      </div>
                    ))}
                    {cands.length === 0 && <div className="text-center text-gray-300 text-xs py-4">Empty</div>}
                  </div>
                </div>
              )
            })}
          </div>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// PAYROLL POLICY TAB
// ─────────────────────────────────────────────────────────────────
function PayrollPolicy({ companyId }) {
  const [components, setComponents] = useState([])
  const [modal,      setModal]      = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name:'', code:'', componentType:'EARNING', calculationType:'FIXED', fixedAmount:'', percentageOf:'BASIC', percentage:'', isStatutory:false, isTaxable:true })

  const load = () => {
    if (!companyId) return
    hrmApi.listComponents({ companyId }).then(r => setComponents(r.data || [])).catch(() => {})
  }
  useEffect(() => { load() }, [companyId])

  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type==='checkbox' ? e.target.checked : e.target.value }))

  const handleSeed = async () => {
    try {
      const r = await hrmApi.seedComponents(companyId)
      setMsg({ type: 'success', text: `Seeded ${r.data.created} components.` })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createComponent({ companyId, ...form, fixedAmount: form.fixedAmount ? Number(form.fixedAmount) : null, percentage: form.percentage ? Number(form.percentage) : null })
      setMsg({ type: 'success', text: 'Component created.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }


  // Salary Structures
  const [structures, setStructures] = useState([])
  const [increments, setIncrements] = useState([])
  const [sModal, setSModal] = useState(null)
  const [sForm, setSForm] = useState({
    name: '', grade: 'L1', totalGross: '',
    components: [
      { componentCode: 'BASIC', amount: 0, percentage: null, percentageOf: null },
      { componentCode: 'HOUSING', amount: null, percentage: 40, percentageOf: 'BASIC' },
      { componentCode: 'TRANSPORT', amount: null, percentage: 20, percentageOf: 'BASIC' },
    ]
  })

  useEffect(() => {
    if (!companyId) return
    hrmApi.listSalaryStructures(companyId).then(r => setStructures(r.data || [])).catch(() => {})
    hrmApi.listIncrements({ companyId }).then(r => setIncrements(r.data || [])).catch(() => {})
  }, [companyId])

  const handleCreateStructure = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createSalaryStructure({ companyId, ...sForm, totalGross: Number(sForm.totalGross) })
      setMsg({ type: 'success', text: 'Salary structure created.' })
      setSModal(null)
      hrmApi.listSalaryStructures(companyId).then(r => setStructures(r.data || [])).catch(() => {})
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const TYPE_COLOR = { EARNING: 'badge-green', DEDUCTION: 'badge-red', EMPLOYER_CONTRIBUTION: 'badge-blue', STATUTORY: 'badge-purple' }
  const cols = [
    { key: 'name', label: 'Component' },
    { key: 'code', label: 'Code', render: v => <code className="badge-gray">{v}</code> },
    { key: 'componentType', label: 'Type', render: v => <span className={TYPE_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'calculationType', label: 'Calc', render: v => <span className="badge-gray">{v}</span> },
    { key: 'percentage', label: 'Rate', render: (v, r) => {
      if (r.calculationType === 'PERCENTAGE') return `${v}% of ${r.percentageOf}`
      if (r.calculationType === 'FIXED') return `₦${(r.fixedAmount||0).toLocaleString()}`
      return r.formula || '—'
    }},
    { key: 'isStatutory', label: 'Statutory', render: v => v ? '✅' : '—' },
    { key: 'isTaxable',   label: 'Taxable',   render: v => v ? '✅' : '—' },
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
        💡 Payroll components are 100% configurable — no hardcoded rules. Set up Basic, Housing, Transport, PAYE, Pension, NHF, NSITF as needed.
      </div>
      <div className="flex gap-3 mb-4 justify-end">
        <button className="btn-ghost" onClick={handleSeed}>🌱 Seed Nigeria Defaults</button>
        <button className="btn-primary" onClick={() => setModal('create')}>+ Add Component</button>
      </div>
      <DataTable columns={cols} data={components} empty="No payroll components. Seed Nigeria defaults or add manually." />

      {modal === 'create' && (
        <Modal title="Create Payroll Component" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
              <FormField label="Code" required hint="Unique code e.g. HOUSING"><input className="input font-mono" value={form.code} onChange={sf('code')} required placeholder="HOUSING" /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Type" required>
                <select className="input" value={form.componentType} onChange={sf('componentType')}>
                  {['EARNING','DEDUCTION','EMPLOYER_CONTRIBUTION','STATUTORY'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField label="Calculation">
                <select className="input" value={form.calculationType} onChange={sf('calculationType')}>
                  {['FIXED','PERCENTAGE','FORMULA','GRADED'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
            </div>
            {form.calculationType === 'FIXED' && (
              <FormField label="Fixed Amount (₦)"><input type="number" className="input" value={form.fixedAmount} onChange={sf('fixedAmount')} /></FormField>
            )}
            {form.calculationType === 'PERCENTAGE' && (
              <div className="form-grid">
                <FormField label="Percentage (%)" hint="e.g. 40 for 40%"><input type="number" className="input" value={form.percentage} onChange={sf('percentage')} /></FormField>
                <FormField label="Percentage Of" hint="BASIC | GROSS | BASIC+HOUSING+TRANSPORT"><input className="input font-mono" value={form.percentageOf} onChange={sf('percentageOf')} /></FormField>
              </div>
            )}
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isStatutory} onChange={sf('isStatutory')} />
                Statutory (cannot be disabled)
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isTaxable} onChange={sf('isTaxable')} />
                Taxable
              </label>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Salary Structures ─────────────────────────────────────── */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <div className="font-semibold text-gray-700">📐 Salary Structures by Grade</div>
          <button className="btn-primary" onClick={() => setSModal('create')}>+ Create Grade Structure</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {structures.map(s => (
            <div key={s.id} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="font-bold text-gray-800">{s.name}</span>
                  <span className="ml-2 badge-blue">{s.grade}</span>
                </div>
                <div className="text-green-700 font-bold">₦{s.totalGross.toLocaleString()}</div>
              </div>
              <div className="space-y-1">
                {s.components?.map((c, i) => (
                  <div key={i} className="flex justify-between text-xs text-gray-600">
                    <span className="badge-gray">{c.componentCode}</span>
                    <span>{c.amount ? `₦${c.amount.toLocaleString()}` : `${c.percentage}% of ${c.percentageOf}`}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs text-gray-400 mt-2">
                Effective: {new Date(s.effectiveDate).toLocaleDateString()}
              </div>
            </div>
          ))}
          {structures.length === 0 && (
            <div className="col-span-3 text-center py-6 text-gray-400 border border-dashed rounded-xl text-sm">
              No salary grade structures yet. Create one per employment grade (L1, L2, M1 etc).
            </div>
          )}
        </div>
      </div>

      {/* ── Salary Increments History ─────────────────────────────── */}
      {increments.length > 0 && (
        <div className="mt-6">
          <div className="font-semibold text-gray-700 mb-3">📈 Recent Salary Increments</div>
          <DataTable
            data={increments.slice(0, 10)}
            empty="No increments"
            columns={[
              { key: 'oldSalary', label: 'Old (₦)', render: v => v?.toLocaleString() },
              { key: 'newSalary', label: 'New (₦)', render: v => v?.toLocaleString() },
              { key: 'incrementPercent', label: '% Change', render: v => (
                <span className={v > 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                  {v > 0 ? '+' : ''}{v?.toFixed(1)}%
                </span>
              )},
              { key: 'reason', label: 'Reason', render: v => <span className="badge-gray">{v}</span> },
              { key: 'effectiveDate', label: 'Effective', render: v => new Date(v).toLocaleDateString() },
            ]}
          />
        </div>
      )}

      {sModal === 'create' && (
        <Modal title="Create Salary Grade Structure" onClose={() => setSModal(null)}>
          <form onSubmit={handleCreateStructure} className="space-y-4">
            <div className="form-grid">
              <FormField label="Structure Name" required>
                <input className="input" value={sForm.name} onChange={e => setSForm(f => ({ ...f, name: e.target.value }))} placeholder="Junior Engineer — L1" required />
              </FormField>
              <FormField label="Grade Level" required>
                <select className="input" value={sForm.grade} onChange={e => setSForm(f => ({ ...f, grade: e.target.value }))}>
                  {['L1','L2','L3','M1','M2','SM','D','VP','C','GM'].map(g => <option key={g}>{g}</option>)}
                </select>
              </FormField>
            </div>
            <FormField label="Total Gross (₦/month)" required>
              <input type="number" className="input" value={sForm.totalGross} onChange={e => setSForm(f => ({ ...f, totalGross: e.target.value }))} required />
            </FormField>
            <div className="font-semibold text-sm text-gray-700">Components</div>
            <div className="space-y-2">
              {sForm.components.map((c, i) => (
                <div key={i} className="flex gap-2 items-center bg-gray-50 p-2 rounded">
                  <input className="input w-28 font-mono text-xs" placeholder="Code" value={c.componentCode}
                    onChange={e => { const n=[...sForm.components]; n[i].componentCode=e.target.value; setSForm(f=>({...f,components:n})) }} />
                  <input type="number" className="input w-28" placeholder="Fixed ₦"
                    value={c.amount ?? ''}
                    onChange={e => { const n=[...sForm.components]; n[i].amount=e.target.value?+e.target.value:null; setSForm(f=>({...f,components:n})) }} />
                  <span className="text-gray-400 text-xs">or</span>
                  <input type="number" className="input w-16" placeholder="%" value={c.percentage ?? ''}
                    onChange={e => { const n=[...sForm.components]; n[i].percentage=e.target.value?+e.target.value:null; setSForm(f=>({...f,components:n})) }} />
                  <input className="input w-28 text-xs" placeholder="of BASIC" value={c.percentageOf ?? ''}
                    onChange={e => { const n=[...sForm.components]; n[i].percentageOf=e.target.value||null; setSForm(f=>({...f,components:n})) }} />
                  <button type="button" className="text-red-400 font-bold"
                    onClick={() => setSForm(f => ({ ...f, components: f.components.filter((_,j)=>j!==i) }))}>×</button>
                </div>
              ))}
            </div>
            <button type="button" className="btn-ghost btn-sm"
              onClick={() => setSForm(f => ({ ...f, components: [...f.components, { componentCode: '', amount: null, percentage: null, percentageOf: null }] }))}>
              + Add Component
            </button>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setSModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Structure</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// TAX ENGINE TAB
// ─────────────────────────────────────────────────────────────────
function TaxEngine({ companyId }) {
  const [rules, setRules] = useState([])
  const [modal, setModal] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ taxName: '', taxCode: 'PAYE', taxType: 'PROGRESSIVE', effectiveDate: '', description: '', source: '' })
  const [bands, setBands] = useState([{ min: 0, max: 300000, rate: 0.07 }])

  const load = () => { if (companyId) hrmApi.listTaxRules(companyId).then(r => setRules(r.data || [])).catch(() => {}) }
  useEffect(() => { load() }, [companyId])
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSeed = async () => {
    try {
      const r = await hrmApi.seedNigeriaRules(companyId)
      setMsg({ type: 'success', text: `Seeded ${r.data.created} Nigeria tax rules (PAYE, NHF, NSITF, ITF).` })
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createTaxRule({ companyId, ...form, bands: form.taxType === 'PROGRESSIVE' ? bands : undefined })
      setMsg({ type: 'success', text: 'Tax rule created.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const TYPE_COLOR = { PROGRESSIVE: 'badge-blue', PERCENTAGE: 'badge-green', FLAT_RATE: 'badge-gray', FORMULA: 'badge-purple' }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded text-sm text-amber-700">
        ⚖️ All tax rules are versioned. Old rates are never deleted — full history retained. Changes take effect from the specified date.
      </div>
      <div className="flex gap-3 mb-4 justify-end">
        <button className="btn-ghost" onClick={handleSeed}>🌱 Seed Nigeria Tax Rules</button>
        <button className="btn-primary" onClick={() => setModal('create')}>+ Add Tax Rule</button>
      </div>
      <div className="space-y-4">
        {rules.map(rule => (
          <div key={rule.id} className={`card p-4 border-l-4 ${rule.isActive ? 'border-green-500' : 'border-gray-300 opacity-60'}`}>
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="font-semibold text-gray-800">{rule.taxName}</span>
                <code className="ml-2 badge-gray">{rule.taxCode}</code>
                <span className={`ml-2 ${TYPE_COLOR[rule.taxType]||'badge-gray'}`}>{rule.taxType}</span>
              </div>
              <div className="text-xs text-gray-500">
                Effective: {new Date(rule.effectiveDate).toLocaleDateString()}
                {rule.expiryDate && <> · Expired: {new Date(rule.expiryDate).toLocaleDateString()}</>}
                {rule.isActive && <span className="ml-2 badge-green">Active</span>}
              </div>
            </div>
            {rule.description && <p className="text-xs text-gray-500 mb-2">{rule.description}</p>}
            {rule.bands && rule.bands.length > 0 && (
              <div className="mt-2">
                <div className="text-xs font-semibold text-gray-600 mb-1">Progressive Tax Bands:</div>
                <div className="grid grid-cols-3 gap-1">
                  {rule.bands.map((b, i) => (
                    <div key={i} className="text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1">
                      ₦{(b.min||0).toLocaleString()} – {b.max ? `₦${b.max.toLocaleString()}` : '∞'} @ <strong>{(b.rate*100).toFixed(0)}%</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {rule.flatRate && <div className="text-sm text-gray-600 mt-1">Rate: <strong>{rule.flatRate}%</strong></div>}
            {rule.source && <div className="text-xs text-gray-400 mt-1">Source: {rule.source}</div>}
          </div>
        ))}
        {rules.length === 0 && (
          <div className="card p-8 text-center text-gray-400">
            <div className="text-4xl mb-2">🧾</div>
            <p>No tax rules configured. Click "Seed Nigeria Tax Rules" to get started.</p>
          </div>
        )}
      </div>

      {modal === 'create' && (
        <Modal title="Create Tax Rule" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Tax Name" required><input className="input" value={form.taxName} onChange={sf('taxName')} placeholder="PAYE Income Tax" required /></FormField>
              <FormField label="Tax Code" required><input className="input font-mono" value={form.taxCode} onChange={sf('taxCode')} placeholder="PAYE" required /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Type">
                <select className="input" value={form.taxType} onChange={sf('taxType')}>
                  {['PROGRESSIVE','PERCENTAGE','FLAT_RATE','FORMULA'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField label="Effective Date" required><input type="date" className="input" value={form.effectiveDate} onChange={sf('effectiveDate')} required /></FormField>
            </div>
            {form.taxType === 'PROGRESSIVE' && (
              <div>
                <div className="font-semibold text-sm text-gray-700 mb-2">Tax Bands</div>
                {bands.map((b, i) => (
                  <div key={i} className="flex gap-2 items-center mb-2">
                    <input type="number" className="input" placeholder="Min" value={b.min} onChange={e => { const n=[...bands]; n[i].min=+e.target.value; setBands(n) }} />
                    <span className="text-gray-400">–</span>
                    <input type="number" className="input" placeholder="Max (empty=∞)" value={b.max||''} onChange={e => { const n=[...bands]; n[i].max=e.target.value?+e.target.value:null; setBands(n) }} />
                    <input type="number" className="input w-24" placeholder="Rate" value={b.rate} step="0.01" min="0" max="1" onChange={e => { const n=[...bands]; n[i].rate=+e.target.value; setBands(n) }} />
                    <button type="button" className="text-red-400 hover:text-red-600" onClick={() => setBands(bands.filter((_,j)=>j!==i))}>×</button>
                  </div>
                ))}
                <button type="button" className="btn-ghost btn-sm" onClick={() => setBands([...bands, { min: 0, max: null, rate: 0 }])}>+ Add Band</button>
              </div>
            )}
            <FormField label="Description"><input className="input" value={form.description} onChange={sf('description')} /></FormField>
            <FormField label="Legal Source" hint="e.g. PITA 2011 (amended 2023)"><input className="input" value={form.source} onChange={sf('source')} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Rule</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// PERFORMANCE TAB
// ─────────────────────────────────────────────────────────────────
function Performance({ companyId }) {
  const [cycles,    setCycles]    = useState([])
  const [templates, setTemplates] = useState([])
  const [modal,     setModal]     = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name: '', cycleType: 'ANNUAL', startDate: '', endDate: '' })
  const [tForm, setTForm] = useState({ name: '', reviewType: 'SCORE_BASED', kpis: [{ kpiName: '', weightage: 100, maxScore: 100, category: 'TECHNICAL' }] })

  const load = () => {
    if (!companyId) return
    hrmApi.listCycles(companyId).then(r => setCycles(r.data || [])).catch(() => {})
    hrmApi.listPerfTemplates(companyId).then(r => setTemplates(r.data || [])).catch(() => {})
  }
  useEffect(() => { load() }, [companyId])
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreateCycle = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createCycle({ companyId, ...form })
      setMsg({ type: 'success', text: 'Performance cycle created.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleCreateTemplate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createPerfTemplate({ companyId, ...tForm })
      setMsg({ type: 'success', text: 'KPI template created.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const CYCLE_COLOR = { DRAFT: 'badge-gray', ACTIVE: 'badge-green', REVIEW: 'badge-yellow', CLOSED: 'badge-red' }
  const RATING_COLOR = { OUTSTANDING: 'badge-green', EXCEEDS: 'badge-blue', MEETS: 'badge-yellow', BELOW: 'badge-red', UNSATISFACTORY: 'badge-red' }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex gap-3 mb-6 justify-end">
        <button className="btn-ghost" onClick={() => setModal('template')}>+ KPI Template</button>
        <button className="btn-primary" onClick={() => setModal('cycle')}>+ New Review Cycle</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cycles */}
        <div>
          <div className="font-semibold text-gray-700 mb-3">📅 Review Cycles ({cycles.length})</div>
          <div className="space-y-3">
            {cycles.map(c => (
              <div key={c.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-xs text-gray-500">{c.cycleType} · {new Date(c.startDate).toLocaleDateString()} – {new Date(c.endDate).toLocaleDateString()}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={CYCLE_COLOR[c.status]||'badge-gray'}>{c.status}</span>
                    <span className="text-xs text-gray-400">{c._count?.reviews || 0} reviews</span>
                  </div>
                </div>
              </div>
            ))}
            {cycles.length === 0 && <div className="text-center py-6 text-gray-400 border border-dashed rounded-xl">No review cycles yet.</div>}
          </div>
        </div>

        {/* Templates */}
        <div>
          <div className="font-semibold text-gray-700 mb-3">📋 KPI Templates ({templates.length})</div>
          <div className="space-y-3">
            {templates.map(t => (
              <div key={t.id} className="card p-4">
                <div className="font-semibold">{t.name}</div>
                <div className="text-xs text-gray-500">{t.reviewType} · {t.kpis?.length || 0} KPIs · Scale: 1-{t.ratingScale}</div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {t.kpis?.map(k => (
                    <span key={k.id} className="text-xs badge-blue">{k.kpiName} ({k.weightage}%)</span>
                  ))}
                </div>
              </div>
            ))}
            {templates.length === 0 && <div className="text-center py-6 text-gray-400 border border-dashed rounded-xl">No KPI templates yet.</div>}
          </div>
        </div>
      </div>

      {modal === 'cycle' && (
        <Modal title="Create Review Cycle" onClose={() => setModal(null)}>
          <form onSubmit={handleCreateCycle} className="space-y-4">
            <FormField label="Cycle Name" required><input className="input" value={form.name} onChange={sf('name')} placeholder="Annual Review 2026" required /></FormField>
            <FormField label="Cycle Type">
              <select className="input" value={form.cycleType} onChange={sf('cycleType')}>
                {['ANNUAL','SEMI_ANNUAL','QUARTERLY','PROBATION','AD_HOC'].map(t => <option key={t}>{t}</option>)}
              </select>
            </FormField>
            <div className="form-grid">
              <FormField label="Start Date" required><input type="date" className="input" value={form.startDate} onChange={sf('startDate')} required /></FormField>
              <FormField label="End Date" required><input type="date" className="input" value={form.endDate} onChange={sf('endDate')} required /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Cycle</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'template' && (
        <Modal title="Create KPI Template" onClose={() => setModal(null)}>
          <form onSubmit={handleCreateTemplate} className="space-y-4">
            <FormField label="Template Name" required>
              <input className="input" value={tForm.name} onChange={e => setTForm(f => ({ ...f, name: e.target.value }))} required />
            </FormField>
            <div className="font-semibold text-sm text-gray-700">KPIs (must sum to 100%)</div>
            {tForm.kpis.map((kpi, i) => (
              <div key={i} className="flex gap-2 items-center p-2 bg-gray-50 rounded">
                <input className="input flex-1" placeholder="KPI Name" value={kpi.kpiName} onChange={e => { const n=[...tForm.kpis]; n[i].kpiName=e.target.value; setTForm(f=>({...f,kpis:n})) }} />
                <input type="number" className="input w-20" placeholder="Weight%" value={kpi.weightage} onChange={e => { const n=[...tForm.kpis]; n[i].weightage=+e.target.value; setTForm(f=>({...f,kpis:n})) }} />
                <button type="button" className="text-red-400" onClick={() => setTForm(f => ({ ...f, kpis: f.kpis.filter((_,j)=>j!==i) }))}>×</button>
              </div>
            ))}
            <div className="flex items-center justify-between">
              <button type="button" className="btn-ghost btn-sm" onClick={() => setTForm(f => ({ ...f, kpis: [...f.kpis, { kpiName: '', weightage: 0, maxScore: 100, category: 'TECHNICAL' }] }))}>
                + Add KPI
              </button>
              <span className={`text-sm font-semibold ${tForm.kpis.reduce((s,k)=>s+k.weightage,0)===100?'text-green-600':'text-red-600'}`}>
                Total: {tForm.kpis.reduce((s,k)=>s+k.weightage,0)}%
              </span>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Template</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// MOVEMENTS TAB (Promotions / Demotions / Transfers)
// ─────────────────────────────────────────────────────────────────
function Movements({ companyId }) {
  const [items,  setItems]  = useState([])
  const [modal,  setModal]  = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ employeeId: '', movementType: 'PROMOTION', oldDesignation: '', newDesignation: '', oldSalary: '', newSalary: '', effectiveDate: '', reason: '' })
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const load = () => { if (companyId) hrmApi.listMovements({ companyId }).then(r => setItems(r.data || [])).catch(() => {}) }
  useEffect(() => { load() }, [companyId])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createMovement({ companyId, ...form, oldSalary: form.oldSalary ? +form.oldSalary : null, newSalary: form.newSalary ? +form.newSalary : null })
      setMsg({ type: 'success', text: 'Movement record created. Awaiting approval.' })
      setModal(null)
      load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const TYPE_COLOR = { PROMOTION: 'badge-green', DEMOTION: 'badge-red', TRANSFER: 'badge-blue', LATERAL: 'badge-yellow' }
  const STATUS_COLOR = { PENDING: 'badge-yellow', APPROVED: 'badge-blue', REJECTED: 'badge-red', IMPLEMENTED: 'badge-green' }

  const cols = [
    { key: 'movementType',  label: 'Type', render: v => <span className={TYPE_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'oldDesignation', label: 'From' },
    { key: 'newDesignation', label: 'To →' },
    { key: 'oldSalary', label: 'Old Salary', render: v => v ? `₦${v.toLocaleString()}` : '—' },
    { key: 'newSalary', label: 'New Salary', render: v => v ? `₦${v.toLocaleString()}` : '—' },
    { key: 'incrementPercent', label: '% Change', render: v => v ? <span className={v>0?'text-green-600':'text-red-600'}>{v>0?'+':''}{v?.toFixed(1)}%</span> : '—' },
    { key: 'effectiveDate', label: 'Effective', render: v => new Date(v).toLocaleDateString() },
    { key: 'approvalStatus', label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'id', label: '', render: (id, row) => (
      <div className="flex gap-1">
        {row.approvalStatus === 'PENDING' && (
          <button className="btn-success btn-sm" onClick={async () => { await hrmApi.approveMovement(id); load() }}>Approve</button>
        )}
        {row.approvalStatus === 'APPROVED' && (
          <button className="btn-primary btn-sm" onClick={async () => { await hrmApi.implementMovement(id); load() }}>Implement</button>
        )}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Record Movement</button>
      </div>
      <DataTable columns={cols} data={items} empty="No promotions, demotions or transfers recorded" />

      {modal === 'create' && (
        <Modal title="Record Employee Movement" onClose={() => setModal(null)}>
          <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
            Once approved, this will automatically update the employee's designation and payroll structure.
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Employee ID" required hint="UUID of the employee">
                <input className="input font-mono text-xs" value={form.employeeId} onChange={sf('employeeId')} required placeholder="Paste employee UUID" />
              </FormField>
              <FormField label="Movement Type">
                <select className="input" value={form.movementType} onChange={sf('movementType')}>
                  {['PROMOTION','DEMOTION','TRANSFER','LATERAL','SECONDMENT','ACTING'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Old Designation"><input className="input" value={form.oldDesignation} onChange={sf('oldDesignation')} /></FormField>
              <FormField label="New Designation" required><input className="input" value={form.newDesignation} onChange={sf('newDesignation')} required /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Old Salary (₦)"><input type="number" className="input" value={form.oldSalary} onChange={sf('oldSalary')} /></FormField>
              <FormField label="New Salary (₦)"><input type="number" className="input" value={form.newSalary} onChange={sf('newSalary')} /></FormField>
            </div>
            {form.oldSalary && form.newSalary && (
              <div className={`p-2 rounded text-sm ${+form.newSalary > +form.oldSalary ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {+form.newSalary > +form.oldSalary ? '📈 Increment' : '📉 Reduction'}: {Math.abs(((+form.newSalary - +form.oldSalary) / +form.oldSalary) * 100).toFixed(1)}%
                &nbsp;(₦{Math.abs(+form.newSalary - +form.oldSalary).toLocaleString()})
              </div>
            )}
            <FormField label="Effective Date" required><input type="date" className="input" value={form.effectiveDate} onChange={sf('effectiveDate')} required /></FormField>
            <FormField label="Reason"><textarea className="input h-16" value={form.reason} onChange={sf('reason')} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Submit for Approval</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// TRAINING TAB
// ─────────────────────────────────────────────────────────────────
function Training({ companyId }) {
  const [programs, setPrograms] = useState([])
  const [certs,    setCerts]    = useState([])
  const [expiring, setExpiring] = useState([])
  const [modal,    setModal]    = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name: '', category: 'TECHNICAL', deliveryMode: 'IN_PERSON', durationDays: '', provider: '', validityMonths: '0', cost: '' })
  const [enrollForm, setEnrollForm] = useState({ programId: '', employeeId: '', scheduledDate: '' })
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const load = () => {
    if (!companyId) return
    hrmApi.listTrainingPrograms(companyId).then(r => setPrograms(r.data || [])).catch(() => {})
    hrmApi.listCertifications({ companyId }).then(r => setCerts(r.data || [])).catch(() => {})
    hrmApi.expiringCerts({ companyId, days: 60 }).then(r => setExpiring(r.data || [])).catch(() => {})
  }
  useEffect(() => { load() }, [companyId])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createTraining({ companyId, ...form, durationDays: form.durationDays ? +form.durationDays : null, validityMonths: +form.validityMonths, cost: form.cost ? +form.cost : null })
      setMsg({ type: 'success', text: 'Training program created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleEnroll = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.enroll({ companyId, ...enrollForm })
      setMsg({ type: 'success', text: 'Employee enrolled.' })
      setModal(null)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const CERT_STATUS_COLOR = { ACTIVE: 'badge-green', EXPIRED: 'badge-red', RENEWAL_PENDING: 'badge-yellow' }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {expiring.length > 0 && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-300 rounded">
          <div className="font-semibold text-amber-800 text-sm mb-1">⚠️ {expiring.length} certification(s) expiring in the next 60 days</div>
          <div className="flex flex-wrap gap-2">
            {expiring.map(c => <span key={c.id} className="badge-yellow text-xs">{c.certificationName} · {new Date(c.expiryDate).toLocaleDateString()}</span>)}
          </div>
        </div>
      )}

      <div className="flex gap-3 mb-4 justify-end">
        <button className="btn-ghost" onClick={() => setModal('enroll')}>+ Enroll Employee</button>
        <button className="btn-primary" onClick={() => setModal('create')}>+ Training Program</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {programs.map(p => (
          <div key={p.id} className="card p-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="badge-blue text-xs">{p.category}</span>
              <span className="badge-gray text-xs">{p.deliveryMode}</span>
            </div>
            <div className="font-semibold text-gray-800">{p.name}</div>
            {p.provider && <div className="text-xs text-gray-500">{p.provider}</div>}
            <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
              <span>{p.durationDays ? `${p.durationDays}d` : '—'}</span>
              <span>{p._count?.enrollments || 0} enrolled</span>
              <span>{p.validityMonths > 0 ? `Valid ${p.validityMonths}mo` : 'No expiry'}</span>
            </div>
          </div>
        ))}
        {programs.length === 0 && (
          <div className="col-span-3 text-center py-8 text-gray-400 border border-dashed rounded-xl">No training programs yet.</div>
        )}
      </div>

      {/* Certifications */}
      <div className="font-semibold text-gray-700 mb-3">🎓 Employee Certifications ({certs.length})</div>
      <DataTable data={certs} empty="No certifications recorded" columns={[
        { key: 'certificationName', label: 'Certification' },
        { key: 'issuingBody', label: 'Issuing Body' },
        { key: 'issueDate', label: 'Issued', render: v => new Date(v).toLocaleDateString() },
        { key: 'expiryDate', label: 'Expiry', render: v => v ? new Date(v).toLocaleDateString() : 'No expiry' },
        { key: 'status', label: 'Status', render: v => <span className={CERT_STATUS_COLOR[v]||'badge-gray'}>{v}</span> },
      ]} />

      {modal === 'create' && (
        <Modal title="Create Training Program" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Program Name" required><input className="input" value={form.name} onChange={sf('name')} required /></FormField>
            <div className="form-grid">
              <FormField label="Category">
                <select className="input" value={form.category} onChange={sf('category')}>
                  {['MANDATORY','TECHNICAL','SOFT_SKILLS','LEADERSHIP','COMPLIANCE','OPTIONAL'].map(c => <option key={c}>{c}</option>)}
                </select>
              </FormField>
              <FormField label="Delivery Mode">
                <select className="input" value={form.deliveryMode} onChange={sf('deliveryMode')}>
                  {['IN_PERSON','ONLINE','BLENDED','SELF_PACED'].map(m => <option key={m}>{m}</option>)}
                </select>
              </FormField>
            </div>
            <div className="form-grid">
              <FormField label="Duration (days)"><input type="number" className="input" value={form.durationDays} onChange={sf('durationDays')} /></FormField>
              <FormField label="Validity (months)" hint="0 = no expiry"><input type="number" className="input" value={form.validityMonths} onChange={sf('validityMonths')} /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Provider"><input className="input" value={form.provider} onChange={sf('provider')} /></FormField>
              <FormField label="Cost (₦)"><input type="number" className="input" value={form.cost} onChange={sf('cost')} /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'enroll' && (
        <Modal title="Enroll Employee" onClose={() => setModal(null)}>
          <form onSubmit={handleEnroll} className="space-y-4">
            <FormField label="Training Program" required>
              <select className="input" value={enrollForm.programId} onChange={e => setEnrollForm(f => ({ ...f, programId: e.target.value }))} required>
                <option value="">— Select —</option>
                {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormField>
            <FormField label="Employee ID" required><input className="input font-mono text-xs" value={enrollForm.employeeId} onChange={e => setEnrollForm(f => ({ ...f, employeeId: e.target.value }))} placeholder="Paste employee UUID" required /></FormField>
            <FormField label="Scheduled Date"><input type="date" className="input" value={enrollForm.scheduledDate} onChange={e => setEnrollForm(f => ({ ...f, scheduledDate: e.target.value }))} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Enroll</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// HR POLICIES TAB
// ─────────────────────────────────────────────────────────────────
function Policies({ companyId }) {
  const [policies, setPolicies] = useState([])
  const [modal,    setModal]    = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ policyName: '', policyCode: '', category: 'GENERAL', version: '1.0', effectiveDate: '', summary: '' })
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const load = () => { if (companyId) hrmApi.listPolicies({ companyId }).then(r => setPolicies(r.data || [])).catch(() => {}) }
  useEffect(() => { load() }, [companyId])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createPolicy({ companyId, ...form })
      setMsg({ type: 'success', text: 'Policy created as DRAFT.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const STATUS_COLOR = { DRAFT: 'badge-yellow', ACTIVE: 'badge-green', SUPERSEDED: 'badge-gray', ARCHIVED: 'badge-gray' }
  const CAT_COLOR = { LEAVE: 'badge-blue', CONDUCT: 'badge-red', COMPENSATION: 'badge-green', SAFETY: 'badge-yellow', IT: 'badge-purple', GENERAL: 'badge-gray' }

  const cols = [
    { key: 'policyName', label: 'Policy Name' },
    { key: 'policyCode', label: 'Code', render: v => <code className="badge-gray">{v}</code> },
    { key: 'category',   label: 'Category', render: v => <span className={CAT_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: 'version',    label: 'Version', render: v => `v${v}` },
    { key: 'effectiveDate', label: 'Effective', render: v => new Date(v).toLocaleDateString() },
    { key: 'status',     label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-gray'}>{v}</span> },
    { key: '_count',     label: 'Acknowledged', render: v => `${v?.acknowledgments || 0} staff` },
    { key: 'id', label: '', render: (id, row) => (
      <div className="flex gap-1">
        {row.status === 'DRAFT' && <button className="btn-success btn-sm" onClick={() => hrmApi.publishPolicy(id).then(load)}>Publish</button>}
      </div>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ New Policy</button>
      </div>
      <DataTable columns={cols} data={policies} empty="No HR policies yet" />

      {modal === 'create' && (
        <Modal title="Create HR Policy" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Policy Name" required><input className="input" value={form.policyName} onChange={sf('policyName')} required /></FormField>
              <FormField label="Policy Code" required hint="e.g. LEAVE-001"><input className="input font-mono" value={form.policyCode} onChange={sf('policyCode')} required /></FormField>
            </div>
            <div className="form-grid">
              <FormField label="Category">
                <select className="input" value={form.category} onChange={sf('category')}>
                  {['GENERAL','LEAVE','CONDUCT','COMPENSATION','SAFETY','IT'].map(c => <option key={c}>{c}</option>)}
                </select>
              </FormField>
              <FormField label="Effective Date" required><input type="date" className="input" value={form.effectiveDate} onChange={sf('effectiveDate')} required /></FormField>
            </div>
            <FormField label="Summary"><textarea className="input h-20" value={form.summary} onChange={sf('summary')} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Policy (Draft)</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// DISCIPLINARY TAB
// ─────────────────────────────────────────────────────────────────
function Disciplinary({ companyId }) {
  const [cases,  setCases]  = useState([])
  const [modal,  setModal]  = useState(null)
  const [selCase, setSelCase] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ employeeId: '', caseType: 'MISCONDUCT', description: '', severity: 'MEDIUM', incidentDate: '' })
  const [resolveForm, setResolveForm] = useState({ outcome: 'VERBAL_WARNING', notes: '' })
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const load = () => { if (companyId) hrmApi.listCases({ companyId }).then(r => setCases(r.data || [])).catch(() => {}) }
  useEffect(() => { load() }, [companyId])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createCase({ companyId, ...form })
      setMsg({ type: 'success', text: 'Disciplinary case opened and numbered.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleResolve = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.resolveCase(selCase.id, resolveForm)
      setMsg({ type: 'success', text: `Case resolved: ${resolveForm.outcome}` })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const SEV_COLOR = { LOW: 'badge-gray', MEDIUM: 'badge-yellow', HIGH: 'badge-red', CRITICAL: 'badge-red' }
  const STATUS_COLOR = { OPEN: 'badge-yellow', UNDER_INVESTIGATION: 'badge-blue', CHARGE_SHEET_ISSUED: 'badge-purple', HEARING_SCHEDULED: 'badge-blue', RESOLVED: 'badge-green', CLOSED: 'badge-gray' }

  const cols = [
    { key: 'caseNumber', label: 'Case #', render: v => <code className="font-mono text-xs">{v}</code> },
    { key: 'caseType', label: 'Type', render: v => <span className="badge-gray">{v.replace('_',' ')}</span> },
    { key: 'severity', label: 'Severity', render: v => <span className={SEV_COLOR[v]}>{v}</span> },
    { key: 'status', label: 'Status', render: v => <span className={STATUS_COLOR[v]||'badge-gray'}>{v.replace(/_/g,' ')}</span> },
    { key: 'outcome', label: 'Outcome', render: v => v ? <span className="badge-gray">{v.replace(/_/g,' ')}</span> : '—' },
    { key: 'chargeSheets', label: 'Charge Sheets', render: v => v?.length || 0 },
    { key: 'hearings', label: 'Hearings', render: v => v?.length || 0 },
    { key: 'createdAt', label: 'Opened', render: v => new Date(v).toLocaleDateString() },
    { key: 'id', label: '', render: (id, row) => row.status !== 'RESOLVED' && row.status !== 'CLOSED' && (
      <button className="btn-success btn-sm" onClick={() => { setSelCase(row); setModal('resolve') }}>Resolve</button>
    )},
  ]

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>+ Open Case</button>
      </div>
      <DataTable columns={cols} data={cases} empty="No disciplinary cases" />

      {modal === 'create' && (
        <Modal title="Open Disciplinary Case" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Employee ID" required><input className="input font-mono text-xs" value={form.employeeId} onChange={sf('employeeId')} placeholder="Paste employee UUID" required /></FormField>
            <div className="form-grid">
              <FormField label="Case Type">
                <select className="input" value={form.caseType} onChange={sf('caseType')}>
                  {['MISCONDUCT','ABSENTEEISM','INSUBORDINATION','FRAUD','HARASSMENT','POLICY_VIOLATION','OTHER'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
              <FormField label="Severity">
                <select className="input" value={form.severity} onChange={sf('severity')}>
                  {['LOW','MEDIUM','HIGH','CRITICAL'].map(s => <option key={s}>{s}</option>)}
                </select>
              </FormField>
            </div>
            <FormField label="Incident Date"><input type="date" className="input" value={form.incidentDate} onChange={sf('incidentDate')} /></FormField>
            <FormField label="Description of Incident" required><textarea className="input h-24" value={form.description} onChange={sf('description')} required /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-danger">Open Case</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'resolve' && selCase && (
        <Modal title={`Resolve ${selCase.caseNumber}`} onClose={() => setModal(null)}>
          <form onSubmit={handleResolve} className="space-y-4">
            <FormField label="Outcome" required>
              <select className="input" value={resolveForm.outcome} onChange={e => setResolveForm(f => ({ ...f, outcome: e.target.value }))}>
                {['VERBAL_WARNING','WRITTEN_WARNING','FINAL_WARNING','SUSPENSION','DEMOTION','DISMISSAL','ACQUITTED'].map(o => <option key={o}>{o.replace(/_/g,' ')}</option>)}
              </select>
            </FormField>
            <FormField label="Resolution Notes"><textarea className="input h-20" value={resolveForm.notes} onChange={e => setResolveForm(f => ({ ...f, notes: e.target.value }))} /></FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Resolve Case</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// RECOGNITION TAB
// ─────────────────────────────────────────────────────────────────
function Recognition({ companyId }) {
  const [items, setItems] = useState([])
  const [board, setBoard] = useState([])
  const [modal, setModal] = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ employeeId: '', recognitionType: 'BEST_EMPLOYEE', title: '', message: '', rewardType: 'CERTIFICATE', visibility: 'PUBLIC' })
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const load = () => {
    if (!companyId) return
    hrmApi.listRecognitions({ companyId }).then(r => setItems(r.data || [])).catch(() => {})
    hrmApi.getLeaderboard(companyId).then(r => setBoard(r.data || [])).catch(() => {})
  }
  useEffect(() => { load() }, [companyId])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.nominate({ companyId, ...form })
      setMsg({ type: 'success', text: 'Nomination submitted for approval.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const TYPE_ICONS = { BEST_EMPLOYEE: '🏆', INNOVATION: '💡', SAFETY: '🦺', TEAMWORK: '🤝', LEADERSHIP: '👑', MILESTONE: '🎯', CUSTOM: '⭐' }
  const STATUS_COLOR = { PENDING_APPROVAL: 'badge-yellow', APPROVED: 'badge-blue', ANNOUNCED: 'badge-green' }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {board.length > 0 && (
        <div className="card p-4 mb-6">
          <div className="font-semibold text-gray-700 mb-3">🏆 Recognition Leaderboard</div>
          <div className="flex flex-wrap gap-3">
            {board.slice(0, 5).map((entry, i) => (
              <div key={entry.employeeId} className={`flex items-center gap-2 p-2 rounded-lg border-2 ${i===0?'border-yellow-400 bg-yellow-50':i===1?'border-gray-300 bg-gray-50':'border-orange-200 bg-orange-50'}`}>
                <span className="text-xl">{['🥇','🥈','🥉','4️⃣','5️⃣'][i]}</span>
                <div>
                  <div className="font-semibold text-xs">{entry.employeeId.slice(0,8)}…</div>
                  <div className="text-xs text-gray-500">{entry.count} award{entry.count !== 1 ? 's' : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('create')}>🏆 Nominate Employee</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => (
          <div key={item.id} className={`card p-4 ${item.visibility==='PUBLIC'?'border-l-4 border-yellow-400':''}`}>
            <div className="flex items-start gap-3">
              <span className="text-3xl">{TYPE_ICONS[item.recognitionType] || '⭐'}</span>
              <div className="flex-1">
                <div className="font-semibold text-gray-800">{item.title}</div>
                <div className="text-xs text-gray-500 mb-2">{new Date(item.awardedDate).toLocaleDateString()}</div>
                <p className="text-sm text-gray-600 line-clamp-2">{item.message}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={STATUS_COLOR[item.status]||'badge-gray'}>{item.status.replace('_',' ')}</span>
                  <span className="badge-gray">{item.rewardType}</span>
                </div>
              </div>
            </div>
            {item.status === 'PENDING_APPROVAL' && (
              <div className="flex gap-2 mt-3">
                <button className="btn-success btn-sm flex-1" onClick={async () => { await hrmApi.approveRecognition(item.id); load() }}>Approve</button>
                <button className="btn-primary btn-sm flex-1" onClick={async () => { await hrmApi.announceRecognition(item.id); load() }}>Announce</button>
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-3 text-center py-8 text-gray-400 border border-dashed rounded-xl">
            <div className="text-4xl mb-2">🏆</div>
            <p>No recognitions yet. Start nominating outstanding employees!</p>
          </div>
        )}
      </div>

      {modal === 'create' && (
        <Modal title="Nominate for Recognition" onClose={() => setModal(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <FormField label="Employee ID" required><input className="input font-mono text-xs" value={form.employeeId} onChange={sf('employeeId')} placeholder="Paste employee UUID" required /></FormField>
            <div className="form-grid">
              <FormField label="Recognition Type">
                <select className="input" value={form.recognitionType} onChange={sf('recognitionType')}>
                  {Object.entries(TYPE_ICONS).map(([k,v]) => <option key={k} value={k}>{v} {k.replace('_',' ')}</option>)}
                </select>
              </FormField>
              <FormField label="Reward Type">
                <select className="input" value={form.rewardType} onChange={sf('rewardType')}>
                  {['CERTIFICATE','PLAQUE','MONETARY','POINTS','GIFT','NONE'].map(t => <option key={t}>{t}</option>)}
                </select>
              </FormField>
            </div>
            <FormField label="Award Title" required><input className="input" value={form.title} onChange={sf('title')} placeholder="Employee of the Month — May 2026" required /></FormField>
            <FormField label="Recognition Message" required><textarea className="input h-20" value={form.message} onChange={sf('message')} required /></FormField>
            <FormField label="Visibility">
              <select className="input" value={form.visibility} onChange={sf('visibility')}>
                {['PUBLIC','DEPARTMENT','PRIVATE'].map(v => <option key={v}>{v}</option>)}
              </select>
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Submit Nomination</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// DOCUMENTS TAB
// ─────────────────────────────────────────────────────────────────
function Documents({ companyId }) {
  const [docs,     setDocs]     = useState([])
  const [expiring, setExpiring] = useState([])
  const [modal,    setModal]    = useState(null)
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ employeeId: '', documentType: 'CONTRACT', title: '', documentPath: '', issueDate: '', expiryDate: '', accessLevel: 'HR_ONLY' })
  const sf = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const load = () => {
    if (!companyId) return
    hrmApi.listDocs({ companyId }).then(r => setDocs(r.data || [])).catch(() => {})
    hrmApi.expiringDocs({ companyId, days: 60 }).then(r => setExpiring(r.data || [])).catch(() => {})
  }
  useEffect(() => { load() }, [companyId])

  const handleUpload = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.uploadDoc({ companyId, ...form })
      setMsg({ type: 'success', text: 'Document record created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const DOC_ICONS = { CONTRACT: '📄', ID_CARD: '🪪', CERTIFICATE: '🎓', WARNING_LETTER: '⚠️', PAYSLIP: '💰', OFFER_LETTER: '📨', TERMINATION: '❌', NIN: '🪪', PASSPORT: '🛂', OTHER: '📎' }
  const ACCESS_COLOR = { HR_ONLY: 'badge-red', EMPLOYEE_ONLY: 'badge-blue', PUBLIC: 'badge-green', CONFIDENTIAL: 'badge-red' }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {expiring.length > 0 && (
        <div className="mb-4 p-3 bg-red-50 border border-red-300 rounded">
          <div className="font-semibold text-red-800 text-sm mb-1">🚨 {expiring.length} document(s) expiring in 60 days</div>
          <div className="flex flex-wrap gap-2">
            {expiring.map(d => <span key={d.id} className="badge-red text-xs">{d.title} · {new Date(d.expiryDate).toLocaleDateString()}</span>)}
          </div>
        </div>
      )}

      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setModal('upload')}>+ Add Document</button>
      </div>
      <DataTable data={docs} empty="No documents" columns={[
        { key: 'documentType', label: 'Type', render: v => <span>{DOC_ICONS[v]||'📎'} {v.replace(/_/g,' ')}</span> },
        { key: 'title', label: 'Title' },
        { key: 'version', label: 'Ver', render: v => `v${v}` },
        { key: 'issueDate', label: 'Issued', render: v => v ? new Date(v).toLocaleDateString() : '—' },
        { key: 'expiryDate', label: 'Expiry', render: v => v ? new Date(v).toLocaleDateString() : 'No expiry' },
        { key: 'accessLevel', label: 'Access', render: v => <span className={ACCESS_COLOR[v]||'badge-gray'}>{v}</span> },
        { key: 'status', label: 'Status', render: v => <span className={v==='ACTIVE'?'badge-green':'badge-gray'}>{v}</span> },
        { key: 'id', label: '', render: id => (
          <button className="btn-ghost btn-sm" onClick={async () => { await hrmApi.archiveDoc(id); load() }}>Archive</button>
        )},
      ]} />

      {modal === 'upload' && (
        <Modal title="Add Employee Document" onClose={() => setModal(null)}>
          <form onSubmit={handleUpload} className="space-y-4">
            <FormField label="Employee ID" required><input className="input font-mono text-xs" value={form.employeeId} onChange={sf('employeeId')} placeholder="Paste employee UUID" required /></FormField>
            <div className="form-grid">
              <FormField label="Document Type" required>
                <select className="input" value={form.documentType} onChange={sf('documentType')}>
                  {Object.keys(DOC_ICONS).map(t => <option key={t} value={t}>{DOC_ICONS[t]} {t.replace(/_/g,' ')}</option>)}
                </select>
              </FormField>
              <FormField label="Access Level">
                <select className="input" value={form.accessLevel} onChange={sf('accessLevel')}>
                  {['HR_ONLY','EMPLOYEE_ONLY','PUBLIC','CONFIDENTIAL'].map(a => <option key={a}>{a}</option>)}
                </select>
              </FormField>
            </div>
            <FormField label="Document Title" required><input className="input" value={form.title} onChange={sf('title')} required /></FormField>
            <FormField label="Document Path / URL" hint="File path or CDN URL"><input className="input" value={form.documentPath} onChange={sf('documentPath')} placeholder="https://docs.company.com/..." /></FormField>
            <div className="form-grid">
              <FormField label="Issue Date"><input type="date" className="input" value={form.issueDate} onChange={sf('issueDate')} /></FormField>
              <FormField label="Expiry Date" hint="Leave blank if no expiry"><input type="date" className="input" value={form.expiryDate} onChange={sf('expiryDate')} /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Add Document</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}


// ─────────────────────────────────────────────────────────────────
// ONBOARDING TAB
// ─────────────────────────────────────────────────────────────────
function Onboarding({ companyId }) {
  const [templates,  setTemplates]  = useState([])
  const [tasks,      setTasks]      = useState([])
  const [progress,   setProgress]   = useState(null)
  const [modal,      setModal]      = useState(null)
  const [selEmpId,   setSelEmpId]   = useState('')
  const [searchEmp,  setSearchEmp]  = useState('')
  const [msg, setMsg] = useState({ type: '', text: '' })
  const [tForm, setTForm] = useState({ name: '', isDefault: false, tasks: [
    { taskName: 'Issue Employee ID Card',        assignedDept: 'HR',      daysDue: 1 },
    { taskName: 'Create Company Email Account',  assignedDept: 'IT',      daysDue: 1 },
    { taskName: 'Allocate Laptop / Equipment',   assignedDept: 'IT',      daysDue: 2 },
    { taskName: 'NDA / Contract Signing',        assignedDept: 'HR',      daysDue: 1 },
    { taskName: 'Payroll & Benefits Enrollment', assignedDept: 'FINANCE', daysDue: 5 },
  ]})
  const [startForm, setStartForm] = useState({ employeeId: '', templateId: '', startDate: '' })

  const load = () => {
    if (!companyId) return
    hrmApi.listOnboardingTemplates(companyId).then(r => setTemplates(r.data || [])).catch(() => {})
  }
  useEffect(() => { load() }, [companyId])

  const loadEmployee = async () => {
    if (!selEmpId) return
    try {
      const [t, p] = await Promise.all([
        hrmApi.getOnboardingTasks(selEmpId),
        hrmApi.getOnboardingProgress(selEmpId),
      ])
      setTasks(t.data || [])
      setProgress(p.data)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }
  useEffect(() => { if (selEmpId) loadEmployee() }, [selEmpId])

  const handleCreateTemplate = async (e) => {
    e.preventDefault()
    try {
      await hrmApi.createOnboardingTemplate({ companyId, ...tForm })
      setMsg({ type: 'success', text: 'Onboarding template created.' })
      setModal(null); load()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const handleStart = async (e) => {
    e.preventDefault()
    try {
      const r = await hrmApi.startOnboarding({ companyId, ...startForm })
      setMsg({ type: 'success', text: `Onboarding started — ${r.data.tasksCreated} tasks created.` })
      setSelEmpId(startForm.employeeId)
      setModal(null)
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const updateTask = async (taskId, status) => {
    try {
      await hrmApi.updateOnboardingTask(taskId, { status })
      setMsg({ type: 'success', text: `Task marked ${status}` })
      loadEmployee()
    } catch (err) { setMsg({ type: 'error', text: err.message }) }
  }

  const DEPT_COLOR = { HR: 'badge-blue', IT: 'badge-purple', FINANCE: 'badge-green', ADMIN: 'badge-gray' }
  const STATUS_COLOR = { PENDING: 'badge-yellow', IN_PROGRESS: 'badge-blue', COMPLETED: 'badge-green', OVERDUE: 'badge-red', WAIVED: 'badge-gray' }
  const STATUS_ICON  = { PENDING: '⏳', IN_PROGRESS: '🔄', COMPLETED: '✅', OVERDUE: '🚨', WAIVED: '—' }

  return (
    <div>
      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left — Templates */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="font-semibold text-gray-700">📋 Templates ({templates.length})</div>
            <div className="flex gap-1">
              <button className="btn-ghost btn-sm" onClick={() => setModal('template')}>+ New</button>
            </div>
          </div>
          <div className="space-y-3">
            {templates.map(t => (
              <div key={t.id} className={`card p-3 cursor-pointer hover:border-blue-400 transition-colors ${t.isDefault ? 'border-blue-400' : ''}`}>
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm">{t.name}</div>
                  {t.isDefault && <span className="badge-blue text-xs">Default</span>}
                </div>
                <div className="text-xs text-gray-500 mt-1">{t._count?.tasks || 0} tasks</div>
              </div>
            ))}
            {templates.length === 0 && (
              <div className="text-center py-6 text-gray-400 border border-dashed rounded-xl text-xs">
                No templates yet. Create one or start onboarding with defaults.
              </div>
            )}
          </div>

          <div className="mt-4">
            <button className="btn-primary w-full" onClick={() => setModal('start')}>
              🚀 Start Employee Onboarding
            </button>
          </div>
        </div>

        {/* Right — Employee Tasks */}
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="font-semibold text-gray-700">🗂️ Employee Tasks</div>
            <div className="flex gap-2 flex-1">
              <input
                className="input flex-1 text-sm font-mono"
                placeholder="Paste Employee UUID to load their tasks…"
                value={searchEmp}
                onChange={e => setSearchEmp(e.target.value)}
              />
              <button className="btn-ghost" onClick={() => setSelEmpId(searchEmp)}>Load</button>
            </div>
          </div>

          {progress && (
            <div className="card p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-semibold text-gray-700">Onboarding Progress</div>
                <div className="text-lg font-bold text-blue-700">{progress.percentage}%</div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
                <div
                  className={`h-3 rounded-full transition-all ${progress.percentage === 100 ? 'bg-green-500' : 'bg-blue-600'}`}
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div><span className="badge-green">{progress.done}</span><div className="text-gray-500 mt-1">Done</div></div>
                <div><span className="badge-yellow">{progress.pending}</span><div className="text-gray-500 mt-1">Pending</div></div>
                <div><span className="badge-red">{progress.overdue}</span><div className="text-gray-500 mt-1">Overdue</div></div>
                <div><span className="badge-gray">{progress.total}</span><div className="text-gray-500 mt-1">Total</div></div>
              </div>
            </div>
          )}

          {tasks.length > 0 ? (
            <div className="space-y-2">
              {tasks.map(task => (
                <div key={task.id} className={`card p-3 flex items-center gap-3 ${task.status === 'COMPLETED' ? 'opacity-60' : ''}`}>
                  <span className="text-xl">{STATUS_ICON[task.status] || '⏳'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium text-sm ${task.status === 'COMPLETED' ? 'line-through text-gray-400' : ''}`}>{task.taskName}</span>
                      {task.assignedDept && <span className={`${DEPT_COLOR[task.assignedDept] || 'badge-gray'} text-xs`}>{task.assignedDept}</span>}
                      {task.isRequired && <span className="text-red-400 text-xs">*required</span>}
                    </div>
                    {task.dueDate && (
                      <div className={`text-xs mt-0.5 ${new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED' ? 'text-red-500 font-semibold' : 'text-gray-400'}`}>
                        Due: {new Date(task.dueDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    {task.status === 'PENDING' && (
                      <div className="flex gap-1">
                        <button className="btn-ghost btn-sm" onClick={() => updateTask(task.id, 'IN_PROGRESS')}>Start</button>
                        <button className="btn-success btn-sm" onClick={() => updateTask(task.id, 'COMPLETED')}>Done</button>
                      </div>
                    )}
                    {task.status === 'IN_PROGRESS' && (
                      <button className="btn-success btn-sm" onClick={() => updateTask(task.id, 'COMPLETED')}>✓ Complete</button>
                    )}
                    {task.status === 'COMPLETED' && (
                      <span className="text-green-600 text-xs">✅ {task.completedAt ? new Date(task.completedAt).toLocaleDateString() : ''}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : selEmpId ? (
            <div className="text-center py-8 text-gray-400 border border-dashed rounded-xl">
              No onboarding tasks found for this employee. Start onboarding to create tasks.
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 border border-dashed rounded-xl">
              <div className="text-4xl mb-2">🚀</div>
              <p>Enter an employee UUID above to view their onboarding progress.</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Template Modal */}
      {modal === 'template' && (
        <Modal title="Create Onboarding Template" onClose={() => setModal(null)} wide>
          <form onSubmit={handleCreateTemplate} className="space-y-4">
            <div className="form-grid">
              <FormField label="Template Name" required>
                <input className="input" value={tForm.name} onChange={e => setTForm(f => ({ ...f, name: e.target.value }))} required />
              </FormField>
              <FormField label="">
                <label className="flex items-center gap-2 text-sm mt-6 cursor-pointer">
                  <input type="checkbox" checked={tForm.isDefault} onChange={e => setTForm(f => ({ ...f, isDefault: e.target.checked }))} />
                  Set as Default Template
                </label>
              </FormField>
            </div>

            <div className="font-semibold text-sm text-gray-700 mb-2">Tasks</div>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {tForm.tasks.map((t, i) => (
                <div key={i} className="flex gap-2 items-center bg-gray-50 p-2 rounded">
                  <input className="input flex-1" placeholder="Task name" value={t.taskName}
                    onChange={e => { const n=[...tForm.tasks]; n[i].taskName=e.target.value; setTForm(f=>({...f,tasks:n})) }} />
                  <select className="input w-28" value={t.assignedDept}
                    onChange={e => { const n=[...tForm.tasks]; n[i].assignedDept=e.target.value; setTForm(f=>({...f,tasks:n})) }}>
                    {['HR','IT','FINANCE','ADMIN','MANAGER'].map(d => <option key={d}>{d}</option>)}
                  </select>
                  <input type="number" className="input w-20" placeholder="Days" value={t.daysDue} min="1"
                    onChange={e => { const n=[...tForm.tasks]; n[i].daysDue=+e.target.value; setTForm(f=>({...f,tasks:n})) }} />
                  <button type="button" className="text-red-400 hover:text-red-600 font-bold"
                    onClick={() => setTForm(f => ({ ...f, tasks: f.tasks.filter((_,j)=>j!==i) }))}>×</button>
                </div>
              ))}
            </div>
            <button type="button" className="btn-ghost btn-sm"
              onClick={() => setTForm(f => ({ ...f, tasks: [...f.tasks, { taskName: '', assignedDept: 'HR', daysDue: 7 }] }))}>
              + Add Task
            </button>

            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Create Template</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Start Onboarding Modal */}
      {modal === 'start' && (
        <Modal title="Start Employee Onboarding" onClose={() => setModal(null)}>
          <form onSubmit={handleStart} className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
              This will create all onboarding tasks for the employee based on the selected template (or 10 default tasks if none selected).
            </div>
            <FormField label="Employee ID" required hint="UUID from HRMS Employee record">
              <input className="input font-mono text-xs" value={startForm.employeeId}
                onChange={e => setStartForm(f => ({ ...f, employeeId: e.target.value }))}
                placeholder="Paste employee UUID" required />
            </FormField>
            <FormField label="Onboarding Template" hint="Leave blank to use default template">
              <select className="input" value={startForm.templateId}
                onChange={e => setStartForm(f => ({ ...f, templateId: e.target.value }))}>
                <option value="">— Use Default Tasks —</option>
                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </FormField>
            <FormField label="Joining Date" hint="Tasks due dates calculated from this date">
              <input type="date" className="input" value={startForm.startDate}
                onChange={e => setStartForm(f => ({ ...f, startDate: e.target.value }))} />
            </FormField>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">🚀 Start Onboarding</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────────────────────────────────
export default function HRMGovernance() {
  const [tab,       setTab]       = useState('recruitment')
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState('')

  useEffect(() => {
    orgApi.listCompanies().then(r => {
      const cs = r.data || []
      setCompanies(cs)
      if (cs.length > 0) setCompanyId(cs[0].id)
    }).catch(() => {})
  }, [])

  return (
    <div>
      <PageHeader title="HR Governance & Talent Management" subtitle="Recruitment · Performance · Payroll Policy · Compliance" />

      <div className="flex flex-wrap items-end gap-4 mb-4">
        <div className="form-group">
          <label className="label">Company</label>
          <select className="input w-52" value={companyId} onChange={e => setCompanyId(e.target.value)}>
            <option value="">— Select —</option>
            {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0.5 mb-6 border-b border-gray-200 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t.id ? 'border-blue-600 text-blue-700 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {!companyId ? (
        <div className="card p-12 text-center text-gray-400">
          <div className="text-5xl mb-3">👥</div>
          <p>Select a company to access HR Governance tools.</p>
        </div>
      ) : (
        <>
          {tab === 'recruitment'   && <Recruitment   companyId={companyId} />}
          {tab === 'onboarding'    && <Onboarding companyId={companyId} />}
          {tab === 'performance'   && <Performance   companyId={companyId} />}
          {tab === 'movements'     && <Movements     companyId={companyId} />}
          {tab === 'disciplinary'  && <Disciplinary  companyId={companyId} />}
          {tab === 'recognition'   && <Recognition   companyId={companyId} />}
          {tab === 'payroll-policy'&& <PayrollPolicy companyId={companyId} />}
          {tab === 'tax'           && <TaxEngine     companyId={companyId} />}
          {tab === 'training'      && <Training      companyId={companyId} />}
          {tab === 'policies'      && <Policies      companyId={companyId} />}
          {tab === 'documents'     && <Documents     companyId={companyId} />}
        </>
      )}
    </div>
  )
}
