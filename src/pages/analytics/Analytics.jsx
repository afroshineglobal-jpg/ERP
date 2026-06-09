// src/pages/analytics/Analytics.jsx
import { useState, useEffect, useCallback } from 'react'
import { analyticsApi, orgApi } from '../../services/api'
import { Loading, Alert } from '../../components/ui'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, AreaChart, Area,
} from 'recharts'

// ─────────────────────────────────────────────────────────────────
// COLOR SYSTEM
// ─────────────────────────────────────────────────────────────────
const COLORS = {
  primary:  '#2563eb',
  success:  '#16a34a',
  warning:  '#d97706',
  danger:   '#dc2626',
  info:     '#0891b2',
  purple:   '#7c3aed',
  pink:     '#db2777',
  gray:     '#6b7280',
}
const CHART_COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#0891b2', '#7c3aed']

const STATUS_STYLES = {
  success: 'bg-green-50 border-green-200 text-green-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  danger:  'bg-red-50   border-red-200   text-red-800',
  info:    'bg-blue-50  border-blue-200  text-blue-800',
  neutral: 'bg-gray-50  border-gray-200  text-gray-700',
}

// ─────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, status = 'info', trend, change, target }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.info
  const trendIcon = trend === 'UP' ? '↑' : trend === 'DOWN' ? '↓' : '→'
  const trendColor = trend === 'UP'
    ? (status === 'danger' ? 'text-red-600' : 'text-green-600')
    : trend === 'DOWN'
    ? (status === 'danger' ? 'text-green-600' : 'text-red-600')
    : 'text-gray-400'

  return (
    <div className={`rounded-xl border p-4 ${s}`}>
      <div className="text-xs font-semibold uppercase tracking-wider opacity-70 mb-1">{label}</div>
      <div className="text-2xl font-bold">{value ?? '—'}</div>
      {(trend || change !== undefined) && (
        <div className={`text-xs mt-1 flex items-center gap-1 ${trendColor}`}>
          <span>{trendIcon}</span>
          {change !== undefined && <span>{Math.abs(change).toFixed(1)}% vs last period</span>}
        </div>
      )}
      {target && (
        <div className="text-xs opacity-60 mt-1">Target: {target}</div>
      )}
    </div>
  )
}

function AlertBadge({ alert }) {
  const colors = {
    CRITICAL: 'bg-red-100 border-red-300 text-red-800',
    WARNING:  'bg-amber-100 border-amber-300 text-amber-800',
    INFO:     'bg-blue-100 border-blue-300 text-blue-800',
  }
  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg border text-sm ${colors[alert.severity] || colors.INFO}`}>
      <span className="text-lg">{alert.severity === 'CRITICAL' ? '🚨' : alert.severity === 'WARNING' ? '⚠️' : 'ℹ️'}</span>
      <div className="flex-1">
        <div className="font-semibold">{alert.title}</div>
        <div className="text-xs opacity-80">{alert.message}</div>
      </div>
      <span className="text-xs badge bg-white/50 border border-current rounded px-2 py-0.5">{alert.module}</span>
    </div>
  )
}

function SectionTitle({ children, icon }) {
  return (
    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-200">
      <span className="text-xl">{icon}</span>
      <h2 className="font-bold text-gray-800 text-lg">{children}</h2>
    </div>
  )
}

function ChartCard({ title, children, className = '' }) {
  return (
    <div className={`bg-white rounded-xl border border-gray-200 shadow-sm p-5 ${className}`}>
      {title && <div className="font-semibold text-gray-700 mb-4 text-sm">{title}</div>}
      {children}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// EXECUTIVE DASHBOARD
// ─────────────────────────────────────────────────────────────────
function ExecutiveDashboard({ companyId, period }) {
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg]       = useState('')

  useEffect(() => {
    analyticsApi.executive({ companyId, period })
      .then((r) => setData(r.data))
      .catch((e) => setMsg(e.message))
      .finally(() => setLoading(false))
  }, [companyId, period])

  if (loading) return <Loading label="Loading executive dashboard…" />
  if (!data)   return <Alert type="error" msg={msg || 'No data'} />

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {data.kpis?.map((k, i) => <KpiCard key={i} label={k.label} value={k.value} status={k.status} />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend */}
        <ChartCard title="📈 Revenue vs Expenses (6 months)">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.charts?.revenueTrend || []}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={COLORS.primary} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}K`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => [`₦${v.toLocaleString()}`, '']} />
              <Legend />
              <Area type="monotone" dataKey="revenue"  name="Revenue"  stroke={COLORS.primary}  fill="url(#revGrad)" strokeWidth={2} />
              <Line  type="monotone" dataKey="expenses" name="Expenses" stroke={COLORS.danger}  strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Summary Cards */}
        <div className="space-y-3">
          <ChartCard title="📊 Period Summary">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Revenue',       `₦${(data.summary?.finance?.totalRevenue || 0).toLocaleString()}`],
                ['Expenses',      `₦${(data.summary?.finance?.totalExpenses || 0).toLocaleString()}`],
                ['Gross Profit',  `₦${(data.summary?.finance?.grossProfit || 0).toLocaleString()}`],
                ['AR Balance',    `₦${(data.summary?.finance?.arBalance || 0).toLocaleString()}`],
                ['Inventory',     `₦${(data.summary?.inventory?.totalStockValue || 0).toLocaleString()}`],
                ['Employees',     `${data.summary?.employeeCount || 0} active`],
                ['Open POs',      `${data.summary?.openPOs?.count || 0} (₦${((data.summary?.openPOs?.value || 0) / 1000).toFixed(0)}K)`],
                ['Overdue Inv.',  `${data.summary?.overdueInvoices?.count || 0} invoices`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-500">{k}</span>
                  <span className="font-semibold">{v}</span>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </div>

      {/* Profit Margin */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChartCard title="💰 Profit Margin">
          <div className="flex items-center justify-center h-24">
            <div className="text-center">
              <div className={`text-4xl font-bold ${data.charts?.profitMargin >= 20 ? 'text-green-600' : data.charts?.profitMargin >= 10 ? 'text-amber-600' : 'text-red-600'}`}>
                {data.charts?.profitMargin?.toFixed(1) || 0}%
              </div>
              <div className="text-xs text-gray-500 mt-1">Gross Profit Margin</div>
            </div>
          </div>
        </ChartCard>
        <ChartCard title="⚙️ Production OEE">
          <div className="flex items-center justify-center h-24">
            <div className="text-center">
              <div className={`text-4xl font-bold ${(data.summary?.production?.oeePercent || 0) >= 85 ? 'text-green-600' : 'text-amber-600'}`}>
                {(data.summary?.production?.oeePercent || 0).toFixed(1)}%
              </div>
              <div className="text-xs text-gray-500 mt-1">Overall Equipment Effectiveness</div>
              <div className="text-xs text-gray-400">Target: ≥85%</div>
            </div>
          </div>
        </ChartCard>
        <ChartCard title="📦 Inventory">
          <div className="flex items-center justify-center h-24">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-700">
                ₦{((data.summary?.inventory?.totalStockValue || 0) / 1_000_000).toFixed(1)}M
              </div>
              <div className="text-xs text-gray-500 mt-1">{data.summary?.inventory?.totalProducts} products tracked</div>
              {data.summary?.inventory?.lowStockCount > 0 && (
                <div className="text-xs text-amber-600">⚠️ {data.summary.inventory.lowStockCount} low stock</div>
              )}
            </div>
          </div>
        </ChartCard>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// FINANCE DASHBOARD
// ─────────────────────────────────────────────────────────────────
function FinanceDashboard({ companyId, period }) {
  const [data, setData]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsApi.finance({ companyId, period })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [companyId, period])

  if (loading) return <Loading />
  if (!data)   return null

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {data.kpis?.map((k, i) => <KpiCard key={i} label={k.label} value={k.value} status={k.status} />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="📅 Monthly P&L Trend (12 months)">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data.charts?.monthlyTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="period" tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}K`} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v) => `₦${v.toLocaleString()}`} />
              <Legend />
              <Bar dataKey="revenue"  name="Revenue"  fill={COLORS.primary} radius={[3, 3, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill={COLORS.danger}  radius={[3, 3, 0, 0]} />
              <Bar dataKey="profit"   name="Profit"   fill={COLORS.success} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="⏰ AR Aging Analysis">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data.charts?.arAging || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}K`} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v) => `₦${v.toLocaleString()}`} />
              <Bar dataKey="value" fill={COLORS.warning} radius={[3, 3, 0, 0]}>
                {(data.charts?.arAging || []).map((entry, index) => (
                  <Cell key={index} fill={index === 0 ? COLORS.success : index < 2 ? COLORS.warning : COLORS.danger} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="🏆 Top Customers by Revenue">
          <div className="space-y-2">
            {(data.charts?.topCustomers || []).map((c, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">{i + 1}</span>
                <span className="flex-1 text-sm">{c.customer}</span>
                <div className="text-right">
                  <div className="text-sm font-semibold">₦{c.revenue.toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// MANUFACTURING DASHBOARD
// ─────────────────────────────────────────────────────────────────
function ManufacturingDashboard({ companyId, period }) {
  const [data, setData]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsApi.manufacturing({ companyId, period })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [companyId, period])

  if (loading) return <Loading />
  if (!data)   return null

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {data.kpis?.map((k, i) => <KpiCard key={i} label={k.label} value={k.value} status={k.status} />)}
      </div>
      <ChartCard title="📊 Production Trend (6 months)">
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data.charts?.productionTrend || []}>
            <defs>
              <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.2} />
                <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="period" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Area yAxisId="left" type="monotone" dataKey="produced"  name="Produced Units" stroke={COLORS.primary} fill="url(#prodGrad)" strokeWidth={2} />
            <Bar  yAxisId="left"                  dataKey="rejected"  name="Rejected Units" fill={COLORS.danger} />
            <Line yAxisId="right" type="monotone" dataKey="oee"       name="OEE %" stroke={COLORS.success} strokeWidth={2} dot={false} strokeDasharray="5 5" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// MAINTENANCE DASHBOARD
// ─────────────────────────────────────────────────────────────────
function MaintenanceDashboard({ companyId, dateFrom, dateTo }) {
  const [data, setData]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsApi.maintenance({ companyId, dateFrom, dateTo })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [companyId, dateFrom, dateTo])

  if (loading) return <Loading />
  if (!data)   return null

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {data.kpis?.map((k, i) => <KpiCard key={i} label={k.label} value={k.value} status={k.status} />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="🔧 Work Orders by Status">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data.charts?.woByStatus || []} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label={({ status, percent }) => `${status} ${(percent * 100).toFixed(0)}%`}>
                {(data.charts?.woByStatus || []).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="⏰ Downtime Events">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={(data.charts?.downtimeLogs || []).slice(0, 10)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="duration" name="Minutes" fill={COLORS.danger} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// MAIN ANALYTICS PAGE
// ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'executive',     label: '🏢 Executive',    icon: '🏢' },
  { id: 'finance',       label: '💰 Finance',       icon: '💰' },
  { id: 'manufacturing', label: '⚙️ Manufacturing', icon: '⚙️' },
  { id: 'maintenance',   label: '🔧 Maintenance',   icon: '🔧' },
  { id: 'inventory',     label: '📦 Inventory',     icon: '📦' },
  { id: 'procurement',   label: '🛒 Procurement',   icon: '🛒' },
  { id: 'hr',            label: '👥 HR',            icon: '👥' },
  { id: 'kpis',          label: '📊 All KPIs',      icon: '📊' },
  { id: 'reports',       label: '📋 Reports',       icon: '📋' },
]

export default function Analytics() {
  const [tab,       setTab]       = useState('executive')
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState('')
  const [period,    setPeriod]    = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [dateFrom,  setDateFrom]  = useState('')
  const [dateTo,    setDateTo]    = useState('')
  const [alerts,    setAlerts]    = useState([])
  const [kpis,      setKpis]      = useState([])
  const [aggLoading, setAggLoading] = useState(false)
  const [msg,       setMsg]       = useState({ type: '', text: '' })
  const [reports,   setReports]   = useState([])
  const [reportLoading, setReportLoading] = useState(false)
  const [reportData, setReportData] = useState(null)
  const [selectedReport, setSelectedReport] = useState('sales_summary')

  useEffect(() => {
    orgApi.listCompanies().then((r) => {
      const cs = r.data || []
      setCompanies(cs)
      if (cs.length > 0) setCompanyId(cs[0].id)
    }).catch(() => {})
    analyticsApi.availableReports().then((r) => setReports(r.data || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!companyId) return
    analyticsApi.alerts({ companyId }).then((r) => setAlerts(r.data || [])).catch(() => {})
    if (tab === 'kpis') {
      analyticsApi.kpisLatest({ companyId }).then((r) => setKpis(r.data || [])).catch(() => {})
    }
  }, [companyId, tab])

  const runAggregation = async () => {
    if (!companyId) return
    setAggLoading(true)
    try {
      await analyticsApi.aggregate(companyId)
      setMsg({ type: 'success', text: '✅ Aggregation complete. Dashboards updated.' })
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
    } finally { setAggLoading(false) }
  }

  const runReport = async () => {
    if (!companyId) return
    setReportLoading(true); setReportData(null)
    try {
      const res = await analyticsApi.exportExcel({ companyId, reportType: selectedReport, dateFrom, dateTo, period })
      setReportData(res.data)
    } catch (e) { setMsg({ type: 'error', text: e.message }) }
    finally { setReportLoading(false) }
  }

  const MODULE_KPI_COLORS = {
    finance: 'bg-green-100 text-green-700', inventory: 'bg-blue-100 text-blue-700',
    manufacturing: 'bg-purple-100 text-purple-700', hr: 'bg-pink-100 text-pink-700',
    maintenance: 'bg-amber-100 text-amber-700', procurement: 'bg-cyan-100 text-cyan-700',
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">📊 Business Intelligence</h1>
          <p className="text-sm text-gray-500">Analytics, KPIs & Dashboards</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2"
          onClick={runAggregation}
          disabled={aggLoading || !companyId}
        >
          {aggLoading ? '⏳ Aggregating…' : '🔄 Refresh Data'}
        </button>
      </div>

      <Alert type={msg.type} msg={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div className="form-group">
          <label className="label">Company</label>
          <select className="input w-52" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            <option value="">— Select —</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="label">Period</label>
          <input type="month" className="input" value={period} onChange={(e) => setPeriod(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="label">Date From</label>
          <input type="date" className="input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="label">Date To</label>
          <input type="date" className="input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="mb-6 space-y-2">
          <div className="text-sm font-semibold text-gray-600 mb-2">🔔 System Alerts ({alerts.length})</div>
          {alerts.map((a, i) => <AlertBadge key={i} alert={a} />)}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >{t.label}</button>
        ))}
      </div>

      {/* Dashboard Content */}
      {!companyId ? (
        <div className="card p-12 text-center text-gray-400">
          <div className="text-5xl mb-3">📊</div>
          <p>Select a company to view analytics.</p>
        </div>
      ) : (
        <>
          {tab === 'executive'     && <ExecutiveDashboard    companyId={companyId} period={period} />}
          {tab === 'finance'       && <FinanceDashboard       companyId={companyId} period={period} />}
          {tab === 'manufacturing' && <ManufacturingDashboard companyId={companyId} period={period} />}
          {tab === 'maintenance'   && <MaintenanceDashboard   companyId={companyId} dateFrom={dateFrom} dateTo={dateTo} />}

          {/* Inventory, Procurement, HR — simplified KPI cards with chart */}
          {['inventory', 'procurement', 'hr'].includes(tab) && (
            <SimpleDashboard type={tab} companyId={companyId} period={period} dateFrom={dateFrom} dateTo={dateTo} />
          )}

          {/* ALL KPIs */}
          {tab === 'kpis' && (
            <div>
              <SectionTitle icon="📊">All KPI Definitions</SectionTitle>
              {kpis.length === 0 ? (
                <div className="card p-8 text-center">
                  <p className="text-gray-500 mb-4">No KPIs configured yet.</p>
                  <button className="btn-primary" onClick={async () => {
                    await analyticsApi.seedKpis(companyId)
                    analyticsApi.kpisLatest({ companyId }).then((r) => setKpis(r.data || []))
                  }}>Seed Default KPIs</button>
                </div>
              ) : (
                <>
                  {/* Group by module */}
                  {Object.entries(kpis.reduce((acc, k) => {
                    acc[k.module] = acc[k.module] || []
                    acc[k.module].push(k)
                    return acc
                  }, {})).map(([mod, modKpis]) => (
                    <div key={mod} className="mb-6">
                      <div className={`inline-block text-xs font-bold px-3 py-1 rounded-full mb-3 ${MODULE_KPI_COLORS[mod] || 'bg-gray-100 text-gray-700'}`}>
                        {mod.toUpperCase()}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {modKpis.map((k) => (
                          <div key={k.id} className="card p-3 text-center hover:shadow-md transition-shadow">
                            <div className="text-xs text-gray-500 mb-1">{k.name}</div>
                            <div className={`text-xl font-bold ${k.status === 'success' ? 'text-green-600' : k.status === 'danger' ? 'text-red-600' : k.status === 'warning' ? 'text-amber-600' : 'text-blue-600'}`}>
                              {k.value !== null ? `${k.value}${k.unit || ''}` : '—'}
                            </div>
                            {k.trend && (
                              <div className={`text-xs mt-1 ${k.trend === 'UP' ? 'text-green-500' : k.trend === 'DOWN' ? 'text-red-500' : 'text-gray-400'}`}>
                                {k.trend === 'UP' ? '↑' : k.trend === 'DOWN' ? '↓' : '→'} {Math.abs(k.change || 0).toFixed(1)}%
                              </div>
                            )}
                            {k.target && <div className="text-xs text-gray-400">Target: {k.target}{k.unit}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* REPORTS */}
          {tab === 'reports' && (
            <div className="space-y-6">
              <SectionTitle icon="📋">Export Reports</SectionTitle>
              <div className="card p-5">
                <div className="flex flex-wrap gap-4 items-end mb-4">
                  <div className="form-group">
                    <label className="label">Report Type</label>
                    <select className="input w-56" value={selectedReport} onChange={(e) => setSelectedReport(e.target.value)}>
                      {reports.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                  <button className="btn-primary" onClick={runReport} disabled={reportLoading}>
                    {reportLoading ? '⏳ Generating…' : '▶ Generate Report'}
                  </button>
                </div>

                {reportData && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-800">{reportData.title}</h3>
                      <button
                        className="btn-ghost btn-sm"
                        onClick={() => {
                          const csv = [reportData.headers.join(','), ...reportData.rows.map((r) => r.join(','))].join('\n')
                          const blob = new Blob([csv], { type: 'text/csv' })
                          const a = document.createElement('a')
                          a.href = URL.createObjectURL(blob)
                          a.download = `${selectedReport}_${new Date().toISOString().split('T')[0]}.csv`
                          a.click()
                        }}
                      >⬇️ Download CSV</button>
                    </div>

                    <div className="table-wrap max-h-96 overflow-y-auto">
                      <table>
                        <thead>
                          <tr>{reportData.headers?.map((h, i) => <th key={i}>{h}</th>)}</tr>
                        </thead>
                        <tbody>
                          {reportData.rows?.map((row, i) => (
                            <tr key={i}>{row.map((cell, j) => (
                              <td key={j}>{typeof cell === 'number' ? cell.toLocaleString() : cell}</td>
                            ))}</tr>
                          ))}
                        </tbody>
                        {reportData.totals && (
                          <tfoot className="bg-gray-100 font-semibold">
                            <tr>
                              <td colSpan={reportData.headers.length - Object.keys(reportData.totals).length}>TOTALS</td>
                              {Object.entries(reportData.totals).map(([k, v]) => (
                                <td key={k} className="text-right">{typeof v === 'number' ? v.toLocaleString() : v}</td>
                              ))}
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                    <div className="text-xs text-gray-400 mt-2">{reportData.rows?.length} rows</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────
// SIMPLE DASHBOARD — generic for inventory/procurement/hr
// ─────────────────────────────────────────────────────────────────
function SimpleDashboard({ type, companyId, period, dateFrom, dateTo }) {
  const [data, setData]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fn = type === 'inventory'   ? analyticsApi.inventory
             : type === 'procurement' ? analyticsApi.procurement
             : analyticsApi.hr
    fn({ companyId, period, dateFrom, dateTo })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [type, companyId, period])

  if (loading) return <Loading />
  if (!data)   return null

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {data.kpis?.map((k, i) => <KpiCard key={i} label={k.label} value={k.value} status={k.status} />)}
      </div>
      {data.charts && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.entries(data.charts).slice(0, 2).map(([key, chartData]) => (
            Array.isArray(chartData) && chartData.length > 0 && (
              <ChartCard key={key} title={key.replace(/([A-Z])/g, ' $1').trim()}>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey={Object.keys(chartData[0])[0]} tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey={Object.keys(chartData[0])[1]} fill={COLORS.primary} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            )
          ))}
        </div>
      )}
    </div>
  )
}
