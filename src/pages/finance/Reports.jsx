// src/pages/finance/Reports.jsx
import { useState, useEffect } from 'react'
import { reportsApi, orgApi } from '../../services/api'
import { Alert, Loading, EmptyState } from '../../components/ui'

function ReportTable({ headers, rows, totals }) {
  if (!rows?.length) return <EmptyState label="No data for this period" />
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{headers.map((h, i) => <th key={i} className={i > 0 ? 'text-right' : ''}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className={j > 0 ? 'text-right font-mono' : ''}>
                  {typeof cell === 'number' ? `₦${cell.toLocaleString('en-NG', { minimumFractionDigits: 2 })}` : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {totals && (
          <tfoot className="bg-gray-100 font-semibold border-t-2 border-gray-300">
            <tr>{totals.map((t, i) => (
              <td key={i} className={i > 0 ? 'text-right font-mono px-4 py-3' : 'px-4 py-3'}>
                {typeof t === 'number' ? `₦${t.toLocaleString('en-NG', { minimumFractionDigits: 2 })}` : t}
              </td>
            ))}</tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

function SectionBlock({ title, items, total }) {
  return (
    <div className="mb-4">
      <div className="font-semibold text-gray-700 bg-gray-100 px-4 py-2 text-sm rounded-t">{title}</div>
      <div className="table-wrap rounded-t-none">
        <table>
          <tbody>
            {items?.map((item, i) => (
              <tr key={i}>
                <td className="pl-8">{item.accountCode} — {item.accountName}</td>
                <td className="text-right font-mono">₦{item.balance.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</td>
              </tr>
            ))}
            <tr className="bg-gray-50 font-semibold">
              <td className="pl-4">Total {title}</td>
              <td className="text-right font-mono">₦{(total || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function Reports() {
  const [companies, setCompanies] = useState([])
  const [params, setParams]       = useState({ companyId: '', asAt: new Date().toISOString().split('T')[0], dateFrom: '', dateTo: '' })
  const [activeTab, setActiveTab] = useState('trial-balance')
  const [data, setData]           = useState(null)
  const [loading, setLoading]     = useState(false)
  const [msg, setMsg]             = useState('')

  useEffect(() => { orgApi.listCompanies().then((r) => setCompanies(r.data || [])).catch(() => {}) }, [])

  const runReport = async () => {
    if (!params.companyId) { setMsg('Select a company first'); return }
    setLoading(true); setData(null); setMsg('')
    try {
      let res
      if (activeTab === 'trial-balance') res = await reportsApi.trialBalance({ companyId: params.companyId, asAt: params.asAt })
      else if (activeTab === 'balance-sheet') res = await reportsApi.balanceSheet({ companyId: params.companyId, asAt: params.asAt })
      else if (activeTab === 'profit-loss') res = await reportsApi.profitLoss({ companyId: params.companyId, dateFrom: params.dateFrom, dateTo: params.dateTo })
      else if (activeTab === 'ar-aging') res = await reportsApi.arAging({ companyId: params.companyId })
      setData(res.data)
    } catch (e) { setMsg(e.message) }
    finally { setLoading(false) }
  }

  const TABS = [
    { id: 'trial-balance',  label: '📊 Trial Balance' },
    { id: 'balance-sheet',  label: '⚖️ Balance Sheet' },
    { id: 'profit-loss',    label: '📈 Profit & Loss' },
    { id: 'ar-aging',       label: '⏰ AR Aging' },
  ]

  return (
    <div>
      <h1 className="page-title">Financial Reports</h1>
      <Alert type="error" msg={msg} onClose={() => setMsg('')} />

      {/* Controls */}
      <div className="card p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div className="form-group">
          <label className="label">Company</label>
          <select className="input w-52" value={params.companyId} onChange={(e) => setParams({ ...params, companyId: e.target.value })}>
            <option value="">— Select Company —</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {(activeTab === 'trial-balance' || activeTab === 'balance-sheet') && (
          <div className="form-group">
            <label className="label">As At Date</label>
            <input type="date" className="input" value={params.asAt} onChange={(e) => setParams({ ...params, asAt: e.target.value })} />
          </div>
        )}
        {activeTab === 'profit-loss' && (
          <>
            <div className="form-group">
              <label className="label">From</label>
              <input type="date" className="input" value={params.dateFrom} onChange={(e) => setParams({ ...params, dateFrom: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">To</label>
              <input type="date" className="input" value={params.dateTo} onChange={(e) => setParams({ ...params, dateTo: e.target.value })} />
            </div>
          </>
        )}
        <button className="btn-primary" onClick={runReport} disabled={loading}>
          {loading ? 'Running…' : '▶ Run Report'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setActiveTab(t.id); setData(null) }}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === t.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? <Loading label="Generating report…" /> : data && (
        <>
          <div className="text-xs text-gray-500 mb-4">
            Report: <strong>{data.reportName}</strong> | Generated: {new Date(data.generatedAt).toLocaleString()}
            {data.asAt && ` | As at: ${data.asAt}`}
            {data.period && ` | Period: ${data.period.from} → ${data.period.to}`}
          </div>

          {/* Trial Balance */}
          {activeTab === 'trial-balance' && (
            <>
              <div className={`mb-4 p-3 rounded border text-sm ${data.totals?.isBalanced ? 'bg-green-50 border-green-300 text-green-800' : 'bg-red-50 border-red-300 text-red-800'}`}>
                {data.totals?.isBalanced ? '✅ Trial Balance is BALANCED' : `❌ UNBALANCED — Difference: ₦${data.totals?.difference}`}
              </div>
              <ReportTable
                headers={['Account', 'Type', 'Debit Total', 'Credit Total', 'Balance']}
                rows={data.rows?.map((r) => [
                  `${r.accountCode} — ${r.accountName}`, r.accountType,
                  r.debitTotal, r.creditTotal, r.balance,
                ])}
                totals={['TOTALS', '', data.totals?.totalDebit, data.totals?.totalCredit, '']}
              />
            </>
          )}

          {/* Balance Sheet */}
          {activeTab === 'balance-sheet' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <SectionBlock title="Assets" items={data.assets?.items} total={data.assets?.total} />
              </div>
              <div>
                <SectionBlock title="Liabilities" items={data.liabilities?.items} total={data.liabilities?.total} />
                <SectionBlock title="Equity" items={data.equity?.items} total={data.equity?.total} />
                <div className={`mt-4 p-4 rounded border text-sm font-semibold ${data.summary?.isBalanced ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                  {data.summary?.isBalanced ? '✅ BALANCED' : '❌ UNBALANCED'} &nbsp;|&nbsp;
                  Assets: ₦{data.summary?.totalAssets?.toLocaleString()} &nbsp;=&nbsp;
                  Liabilities + Equity: ₦{data.summary?.totalLiabilitiesAndEquity?.toLocaleString()}
                  {data.summary?.netIncome !== 0 && ` | Net Income: ₦${data.summary?.netIncome?.toLocaleString()}`}
                </div>
              </div>
            </div>
          )}

          {/* P&L */}
          {activeTab === 'profit-loss' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SectionBlock title="Income" items={data.income?.items?.map((i) => ({ ...i, balance: i.amount }))} total={data.income?.total} />
              <SectionBlock title="Expenses" items={data.expenses?.items?.map((i) => ({ ...i, balance: i.amount }))} total={data.expenses?.total} />
              <div className={`lg:col-span-2 p-4 rounded border font-semibold text-sm ${data.summary?.isProfit ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                {data.summary?.isProfit ? '📈 NET PROFIT' : '📉 NET LOSS'}: ₦{Math.abs(data.summary?.grossProfit).toLocaleString()}
              </div>
            </div>
          )}

          {/* AR Aging */}
          {activeTab === 'ar-aging' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.buckets && Object.entries(data.buckets).map(([key, bucket]) => (
                <div key={key} className="card p-4">
                  <div className="font-medium text-sm text-gray-700 mb-1">{bucket.label}</div>
                  <div className="text-2xl font-bold text-blue-700">₦{(bucket.total || 0).toLocaleString()}</div>
                  <div className="text-xs text-gray-500 mt-1">{bucket.invoices?.length} invoice(s)</div>
                </div>
              ))}
              <div className="card p-4 bg-blue-700 text-white">
                <div className="font-medium text-sm mb-1">Total Outstanding</div>
                <div className="text-2xl font-bold">₦{(data.grandTotal || 0).toLocaleString()}</div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
