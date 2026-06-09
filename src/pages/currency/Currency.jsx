// src/pages/currency/Currency.jsx
import { useState, useEffect } from 'react'
import { orgApi, currencyApi } from '../../services/api'
import { Alert, Modal, PageHeader, DataTable, FormField, Loading } from '../../components/ui'

const TABS = ['⚙️ Settings','💱 Rates','🔄 Convert','📊 FX Report','🌐 Exposure','📋 MC Trial Balance']
const TAB_IDS = ['settings','rates','convert','fx-report','exposure','mc-tb']

export default function CurrencyPage() {
  const [tab, setTab]             = useState(0)
  const [companies, setCompanies] = useState([])
  const [currencies, setCurrencies] = useState([])
  const [companyId, setCompanyId] = useState('')
  const [rates, setRates]         = useState([])
  const [settings, setSettings]   = useState(null)
  const [modal, setModal]         = useState(null)
  const [msg, setMsg]             = useState({ type:'', text:'' })
  const [result, setResult]       = useState(null)
  const [loading, setLoading]     = useState(false)

  const [rateForm, setRateForm]   = useState({ fromCurrencyCode:'USD', toCurrencyCode:'NGN', rate:'', source:'CBN', effectiveDate:'' })
  const [sForm, setSForm]         = useState({ baseCurrencyCode:'NGN', reportingCurrencyCode:'USD', fxGainAccountId:'', fxLossAccountId:'' })
  const [cvForm, setCvForm]       = useState({ from:'USD', to:'NGN', amount:'1000', date:'' })

  useEffect(() => {
    orgApi.listCompanies().then(r => setCompanies(r.data||[])).catch(()=>{})
    currencyApi.list().then(r => setCurrencies(r.data||[])).catch(()=>{})
  }, [])

  useEffect(() => {
    if (!companyId) return
    currencyApi.listRates(companyId).then(r => setRates(r.data||[])).catch(()=>{})
    currencyApi.getSettings(companyId).then(r => {
      setSettings(r.data)
      if (r.data) setSForm({ baseCurrencyCode: r.data.baseCurrencyCode||'NGN', reportingCurrencyCode: r.data.reportingCurrencyCode||'USD', fxGainAccountId: r.data.fxGainAccountId||'', fxLossAccountId: r.data.fxLossAccountId||'' })
    }).catch(()=>{})
  }, [companyId])

  const f = (setter,k) => e => setter(p=>({...p,[k]:e.target.value}))

  const seedCurrencies = async () => {
    try { const r = await currencyApi.seed(); setMsg({type:'success',text:`✅ ${r.data?.created} currencies seeded`}); currencyApi.list().then(r=>setCurrencies(r.data||[])) }
    catch(e) { setMsg({type:'error',text:e.message}) }
  }

  const saveSettings = async () => {
    try { await currencyApi.saveSettings({companyId,...sForm}); setMsg({type:'success',text:'Settings saved'}) }
    catch(e) { setMsg({type:'error',text:e.message}) }
  }

  const addRate = async e => {
    e.preventDefault()
    try {
      await currencyApi.setRate({companyId,...rateForm,rate:Number(rateForm.rate)})
      setMsg({type:'success',text:`✅ 1 ${rateForm.fromCurrencyCode} = ${rateForm.rate} ${rateForm.toCurrencyCode}`})
      setModal(null); currencyApi.listRates(companyId).then(r=>setRates(r.data||[]))
    } catch(e) { setMsg({type:'error',text:e.message}) }
  }

  const doConvert = async () => {
    try { const r = await currencyApi.convert({companyId,...cvForm}); setResult(r.data) }
    catch(e) { setMsg({type:'error',text:e.message}) }
  }

  const loadReport = async () => {
    setLoading(true); setResult(null)
    try {
      if (TAB_IDS[tab]==='fx-report')  setResult((await currencyApi.fxReport({companyId})).data)
      if (TAB_IDS[tab]==='exposure')    setResult((await currencyApi.fxExposure(companyId)).data)
      if (TAB_IDS[tab]==='mc-tb')       setResult((await currencyApi.mcTrialBalance({companyId,asAt:new Date().toISOString().split('T')[0]})).data)
    } catch(e) { setMsg({type:'error',text:e.message}) }
    finally { setLoading(false) }
  }

  const rateCols = [
    { key:'fromCurrencyCode', label:'From' },
    { key:'toCurrencyCode',   label:'To' },
    { key:'rate',             label:'Rate', render:v=><strong>{v}</strong> },
    { key:'inverseRate',      label:'Inverse', render:v=>Number(v).toFixed(6) },
    { key:'effectiveDate',    label:'Effective', render:v=>new Date(v).toLocaleDateString() },
    { key:'source',           label:'Source', render:v=><span className="badge-blue">{v}</span> },
    { key:'expiryDate',       label:'Status', render:v=>v?<span className="badge-gray">Expired</span>:<span className="badge-green">Active</span> },
  ]

  return (
    <div>
      <PageHeader title="💱 Multi-Currency Engine"
        action={<div className="flex gap-2">
          <select className="input w-52" value={companyId} onChange={e=>setCompanyId(e.target.value)}>
            <option value="">— Select Company —</option>
            {companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button className="btn-ghost" onClick={seedCurrencies}>🌍 Seed 10 Currencies</button>
        </div>}
      />
      <Alert type={msg.type} msg={msg.text} onClose={()=>setMsg({type:'',text:''})} />

      {currencies.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {currencies.map(c=><span key={c.code} className="badge-blue px-2 py-1 text-xs">{c.symbol} {c.code}</span>)}
        </div>
      )}

      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        {TABS.map((t,i)=>(
          <button key={i} onClick={()=>{setTab(i);setResult(null)}}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${tab===i?'border-blue-600 text-blue-700':'border-transparent text-gray-500 hover:text-gray-700'}`}>{t}</button>
        ))}
      </div>

      {!companyId && <div className="card p-12 text-center text-gray-400"><div className="text-5xl mb-3">💱</div><p>Select a company to configure currencies.</p></div>}

      {companyId && TAB_IDS[tab]==='settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6 space-y-4">
            <h3 className="font-semibold text-gray-700">Company Currency Settings</h3>
            {settings && <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm">Current: Base=<strong>{settings.baseCurrencyCode}</strong> | Reporting=<strong>{settings.reportingCurrencyCode}</strong></div>}
            <FormField label="Base Currency" hint="Local currency — all GL entries stored in this"><select className="input" value={sForm.baseCurrencyCode} onChange={f(setSForm,'baseCurrencyCode')}>{currencies.map(c=><option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}</select></FormField>
            <FormField label="Reporting Currency" hint="Management reports converted to this currency"><select className="input" value={sForm.reportingCurrencyCode} onChange={f(setSForm,'reportingCurrencyCode')}>{currencies.map(c=><option key={c.code} value={c.code}>{c.code} — {c.name}</option>)}</select></FormField>
            <FormField label="FX Gain Account ID" hint="GL account for realized FX gains (Revenue)"><input className="input font-mono text-xs" value={sForm.fxGainAccountId} onChange={f(setSForm,'fxGainAccountId')} placeholder="Account UUID" /></FormField>
            <FormField label="FX Loss Account ID" hint="GL account for realized FX losses (Expense)"><input className="input font-mono text-xs" value={sForm.fxLossAccountId} onChange={f(setSForm,'fxLossAccountId')} placeholder="Account UUID" /></FormField>
            <button className="btn-primary w-full" onClick={saveSettings}>Save Settings</button>
          </div>
          <div className="card p-6 space-y-3">
            <h3 className="font-semibold text-gray-700">How It Works</h3>
            {[['🏦 Base Currency','All transactions auto-converted to base (NGN). GL always in base currency.'],['📊 Reporting Currency','Trial Balance & reports can be viewed in USD using live rates.'],['📈 FX Gain/Loss','When payment rate ≠ invoice rate, gain/loss auto-posted to GL.'],['📅 Rate History','Every rate change is versioned — full history preserved forever.'],['🌐 Cross Rates','No GBP→EUR rate? Auto-calculated via NGN base currency.']].map(([t,d])=>(
              <div key={t} className="p-3 bg-gray-50 rounded border border-gray-200"><div className="font-semibold text-sm mb-1">{t}</div><div className="text-xs text-gray-600">{d}</div></div>
            ))}
          </div>
        </div>
      )}

      {companyId && TAB_IDS[tab]==='rates' && (
        <div>
          <PageHeader title="Exchange Rates" subtitle="Versioned — each change creates a new record"
            action={<button className="btn-primary" onClick={()=>setModal('rate')}>+ Set Rate</button>}
          />
          <DataTable columns={rateCols} data={rates} empty="No rates set yet. Add your first exchange rate above." />
        </div>
      )}

      {companyId && TAB_IDS[tab]==='convert' && (
        <div className="max-w-lg mx-auto">
          <div className="card p-6 space-y-4">
            <h3 className="font-semibold text-gray-700">Currency Converter</h3>
            <div className="grid grid-cols-3 gap-3 items-end">
              <FormField label="From"><select className="input" value={cvForm.from} onChange={f(setCvForm,'from')}>{currencies.map(c=><option key={c.code} value={c.code}>{c.code}</option>)}</select></FormField>
              <FormField label="Amount"><input type="number" className="input" value={cvForm.amount} onChange={f(setCvForm,'amount')} /></FormField>
              <FormField label="To"><select className="input" value={cvForm.to} onChange={f(setCvForm,'to')}>{currencies.map(c=><option key={c.code} value={c.code}>{c.code}</option>)}</select></FormField>
            </div>
            <FormField label="As At Date (optional — blank = today)"><input type="date" className="input" value={cvForm.date} onChange={f(setCvForm,'date')} /></FormField>
            <button className="btn-primary w-full" onClick={doConvert}>🔄 Convert</button>
            {result && <div className="p-5 bg-green-50 border border-green-200 rounded text-center">
              <div className="text-3xl font-bold text-green-700">{Number(result.amount).toLocaleString()} {result.toCode}</div>
              <div className="text-sm text-gray-500 mt-2">{cvForm.amount} {result.fromCode} × {result.rate} = {Number(result.amount).toLocaleString()} {result.toCode}</div>
            </div>}
          </div>
        </div>
      )}

      {companyId && ['fx-report','exposure','mc-tb'].includes(TAB_IDS[tab]) && (
        <div>
          <div className="flex gap-3 mb-4">
            <button className="btn-primary" onClick={loadReport}>▶ Load Report</button>
          </div>
          {loading ? <Loading /> : result && TAB_IDS[tab]==='fx-report' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="card p-4 bg-green-50"><div className="text-xs text-green-600">FX GAIN</div><div className="text-2xl font-bold text-green-700">₦{(result.summary?.totalGain||0).toLocaleString()}</div></div>
                <div className="card p-4 bg-red-50"><div className="text-xs text-red-600">FX LOSS</div><div className="text-2xl font-bold text-red-700">₦{(result.summary?.totalLoss||0).toLocaleString()}</div></div>
                <div className="card p-4 bg-blue-50"><div className="text-xs text-gray-600">Net FX P&L</div><div className={`text-2xl font-bold ${(result.summary?.netFxPL||0)>=0?'text-blue-700':'text-amber-700'}`}>₦{(result.summary?.netFxPL||0).toLocaleString()}</div></div>
              </div>
              <DataTable data={result.entries||[]} columns={[
                {key:'direction',label:'Type',render:v=><span className={v==='GAIN'?'badge-green':'badge-red'}>{v}</span>},
                {key:'type',label:'Category',render:v=><span className="badge-blue">{v}</span>},
                {key:'currencyCode',label:'Currency'},
                {key:'invoiceRate',label:'Invoice Rate'},
                {key:'settlementRate',label:'Settlement Rate'},
                {key:'amount',label:'FX Difference',render:v=>`₦${v?.toLocaleString()}`},
                {key:'createdAt',label:'Date',render:v=>new Date(v).toLocaleDateString()},
              ]} />
            </div>
          )}
          {result && TAB_IDS[tab]==='exposure' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="card p-4"><div className="text-xs text-gray-500">Total AR (base)</div><div className="text-xl font-bold text-blue-700">₦{(result.totalArBase||0).toLocaleString()}</div></div>
                <div className="card p-4"><div className="text-xs text-gray-500">Total AP (base)</div><div className="text-xl font-bold text-red-700">₦{(result.totalApBase||0).toLocaleString()}</div></div>
              </div>
              <DataTable data={result.exposures||[]} columns={[
                {key:'currency',label:'Currency'},
                {key:'arAmount',label:'Open AR',render:v=>v?.toLocaleString()},
                {key:'apAmount',label:'Open AP',render:v=>v?.toLocaleString()},
                {key:'netAmount',label:'Net Position',render:(v,r)=><strong className={v>=0?'text-green-600':'text-red-600'}>{v?.toLocaleString()} {r.currency}</strong>},
                {key:'currentRate',label:'Current Rate'},
                {key:'baseEquivalent',label:'NGN Equivalent',render:v=>`₦${v?.toLocaleString()}`},
              ]} />
            </div>
          )}
          {result && TAB_IDS[tab]==='mc-tb' && (
            <div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm mb-4">
                Base: <strong>{result.baseCurrency}</strong> | Reporting: <strong>{result.reportingCurrency}</strong> | Rate: 1 {result.baseCurrency} = {result.reportingRate?.toFixed(6)} {result.reportingCurrency} | <span className={result.totals?.isBalanced?'text-green-700 font-bold':'text-red-700 font-bold'}>{result.totals?.isBalanced?'✅ BALANCED':'❌ UNBALANCED'}</span>
              </div>
              <DataTable data={result.rows||[]} columns={[
                {key:'accountCode',label:'Code'},
                {key:'accountName',label:'Account'},
                {key:'accountType',label:'Type'},
                {key:'baseDebit',label:`DR (${result.baseCurrency})`,render:v=>v>0?v?.toLocaleString():'—'},
                {key:'baseCredit',label:`CR (${result.baseCurrency})`,render:v=>v>0?v?.toLocaleString():'—'},
                {key:'baseBalance',label:'Balance',render:v=><strong>{v?.toLocaleString()}</strong>},
                {key:'reportingBalance',label:`${result.reportingCurrency} Balance`,render:v=>v?.toFixed(2)},
              ]} />
            </div>
          )}
        </div>
      )}

      {modal==='rate' && (
        <Modal title="Set Exchange Rate" onClose={()=>setModal(null)}>
          <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-700 mb-4">⚠️ Each rate change creates a new versioned record. Old rates are never deleted.</div>
          <form onSubmit={addRate} className="space-y-4">
            <div className="grid grid-cols-3 gap-3 items-end">
              <FormField label="From" required><select className="input" value={rateForm.fromCurrencyCode} onChange={f(setRateForm,'fromCurrencyCode')}>{currencies.map(c=><option key={c.code} value={c.code}>{c.code}</option>)}</select></FormField>
              <FormField label={`Rate (1 ${rateForm.fromCurrencyCode} = ? ${rateForm.toCurrencyCode})`} required><input type="number" className="input" step="0.000001" value={rateForm.rate} onChange={f(setRateForm,'rate')} required /></FormField>
              <FormField label="To" required><select className="input" value={rateForm.toCurrencyCode} onChange={f(setRateForm,'toCurrencyCode')}>{currencies.map(c=><option key={c.code} value={c.code}>{c.code}</option>)}</select></FormField>
            </div>
            {rateForm.rate && <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded">Inverse: 1 {rateForm.toCurrencyCode} = {(1/Number(rateForm.rate)).toFixed(6)} {rateForm.fromCurrencyCode}</div>}
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Source"><select className="input" value={rateForm.source} onChange={f(setRateForm,'source')}><option value="CBN">CBN</option><option value="MANUAL">Manual</option><option value="OPENEXCHANGERATES">OpenExchangeRates</option></select></FormField>
              <FormField label="Effective Date (blank = today)"><input type="date" className="input" value={rateForm.effectiveDate} onChange={f(setRateForm,'effectiveDate')} /></FormField>
            </div>
            <div className="flex gap-3 justify-end">
              <button type="button" className="btn-ghost" onClick={()=>setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary">Set Rate</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
