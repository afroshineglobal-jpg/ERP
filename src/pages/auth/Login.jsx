// src/pages/auth/Login.jsx — self-contained, no context dependency
import { useState, useEffect } from 'react'

const API = 'http://localhost:3000/api'

export default function Login() {
  const [email,    setEmail]    = useState('admin@enterprise.com')
  const [password, setPassword] = useState('Admin@123')
  const [error,    setError]    = useState('')
  const [info,     setInfo]     = useState('')
  const [loading,  setLoading]  = useState(false)
  const [health,   setHealth]   = useState('checking')

  // If already logged in, go straight to dashboard
  useEffect(() => {
    const t = localStorage.getItem('erp_token')
    if (t && t !== 'undefined' && t !== 'null') {
      window.location.href = '/dashboard'
      return
    }
    // Backend health
    fetch(`${API}/health`, { signal: AbortSignal.timeout(4000) })
      .then(r => setHealth(r.ok ? 'online' : 'offline'))
      .catch(() => setHealth('offline'))
  }, [])

  const handle = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('Sending login request…')
    setLoading(true)

    try {
      const res = await fetch(`${API}/auth/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email, password }),
      })

      const json = await res.json()
      setInfo(`Response received (status ${res.status})`)

      if (!res.ok) {
        setError(json.error || json.message || `Server error ${res.status}`)
        setLoading(false)
        return
      }

      // Backend: { success: true, data: { token, user } }
      const payload = json.data ?? json
      const token   = payload.token
      const user    = payload.user

      if (!token) {
        setError(`No token in response. Got: ${JSON.stringify(json).slice(0, 200)}`)
        setLoading(false)
        return
      }

      // Store and redirect — full page reload avoids all state-timing issues
      localStorage.setItem('erp_token', token)
      localStorage.setItem('erp_user',  JSON.stringify(user || {}))
      setInfo('Login successful! Redirecting…')

      setTimeout(() => { window.location.href = '/dashboard' }, 300)

    } catch (err) {
      setError(`Network error: ${err.message}. Is the backend running on port 3000?`)
      setLoading(false)
    }
  }

  const fill = (em, pw) => { setEmail(em); setPassword(pw); setError(''); setInfo('') }

  const DOT = { checking:'🟡', online:'🟢', offline:'🔴' }
  const LBL = {
    checking: 'Checking backend…',
    online:   'Backend online — localhost:3000',
    offline:  'Backend OFFLINE — run "npm run start:dev" in C:\\ERP\\erp-core',
  }

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#0f172a,#1e3a8a)', display:'flex', alignItems:'center', justifyContent:'center', padding:'16px' }}>
      <div style={{ background:'#fff', borderRadius:'16px', boxShadow:'0 20px 60px rgba(0,0,0,0.3)', width:'100%', maxWidth:'420px', padding:'32px' }}>

        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:'24px' }}>
          <div style={{ width:'52px', height:'52px', background:'#1d4ed8', borderRadius:'12px', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:'22px', fontWeight:'bold', margin:'0 auto 12px' }}>E</div>
          <h1 style={{ margin:0, fontSize:'20px', fontWeight:'700', color:'#111' }}>ERP Admin Panel</h1>
          <p style={{ margin:'4px 0 0', fontSize:'13px', color:'#6b7280' }}>Enterprise Resource Planning</p>
        </div>

        {/* Backend status */}
        <div style={{ display:'flex', alignItems:'center', gap:'8px', padding:'8px 12px', borderRadius:'8px', border:'1px solid #e5e7eb', background:'#f9fafb', marginBottom:'16px', fontSize:'12px' }}>
          <span>{DOT[health]}</span>
          <span style={{ fontWeight:'500', color: health === 'offline' ? '#dc2626' : health === 'online' ? '#16a34a' : '#92400e' }}>{LBL[health]}</span>
          {health === 'offline' && (
            <button onClick={() => { setHealth('checking'); fetch(`${API}/health`,{signal:AbortSignal.timeout(4000)}).then(r=>setHealth(r.ok?'online':'offline')).catch(()=>setHealth('offline')) }}
              style={{ marginLeft:'auto', fontSize:'11px', color:'#2563eb', cursor:'pointer', border:'none', background:'none', textDecoration:'underline' }}>
              Retry
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div style={{ background:'#fef2f2', border:'1px solid #fca5a5', color:'#dc2626', borderRadius:'8px', padding:'10px 14px', marginBottom:'16px', fontSize:'13px' }}>
            ✕ {error}
          </div>
        )}

        {/* Info */}
        {info && !error && (
          <div style={{ background:'#eff6ff', border:'1px solid #93c5fd', color:'#1d4ed8', borderRadius:'8px', padding:'10px 14px', marginBottom:'16px', fontSize:'13px' }}>
            ℹ {info}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handle}>
          <div style={{ marginBottom:'14px' }}>
            <label style={{ display:'block', fontSize:'11px', fontWeight:'600', color:'#374151', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:'6px' }}>Email</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required
              style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:'8px', padding:'10px 12px', fontSize:'14px', boxSizing:'border-box', outline:'none' }} />
          </div>
          <div style={{ marginBottom:'20px' }}>
            <label style={{ display:'block', fontSize:'11px', fontWeight:'600', color:'#374151', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:'6px' }}>Password</label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required
              style={{ width:'100%', border:'1px solid #d1d5db', borderRadius:'8px', padding:'10px 12px', fontSize:'14px', boxSizing:'border-box', outline:'none' }} />
          </div>
          <button type="submit" disabled={loading || health==='offline'}
            style={{ width:'100%', background: loading||health==='offline' ? '#9ca3af' : '#1d4ed8', color:'#fff', border:'none', borderRadius:'8px', padding:'12px', fontSize:'15px', fontWeight:'600', cursor: loading||health==='offline' ? 'not-allowed' : 'pointer' }}>
            {loading ? '⏳ Signing in…' : health==='offline' ? '⚠️ Backend offline' : '→ Sign In'}
          </button>
        </form>

        {/* Quick fill */}
        <div style={{ marginTop:'20px', padding:'12px', background:'#f9fafb', borderRadius:'10px', border:'1px solid #e5e7eb' }}>
          <p style={{ fontSize:'11px', fontWeight:'600', color:'#6b7280', marginBottom:'8px', textTransform:'uppercase' }}>Quick access — click to fill:</p>
          {[
            ['admin@enterprise.com',    'Admin@123',    'super_admin'],
            ['manager@enterprise.com',  'Manager@123',  'manager'],
            ['cfo@enterprise.com',      'Cfo@12345',    'cfo'],
            ['director@enterprise.com', 'Director@123', 'director'],
          ].map(([em,pw,role]) => (
            <button key={em} type="button" onClick={()=>fill(em,pw)}
              style={{ display:'flex', width:'100%', justifyContent:'space-between', alignItems:'center', padding:'6px 8px', borderRadius:'6px', border: email===em ? '1px solid #93c5fd' : '1px solid transparent', background: email===em ? '#eff6ff' : 'transparent', cursor:'pointer', marginBottom:'2px', fontSize:'12px' }}>
              <span style={{ color:'#2563eb', fontWeight:'500' }}>{em}</span>
              <span style={{ color:'#6b7280' }}>{pw}</span>
            </button>
          ))}
        </div>

        {/* Debug help */}
        <p style={{ textAlign:'center', fontSize:'11px', color:'#9ca3af', marginTop:'16px' }}>
          If login fails, press <strong>F12 → Console</strong> and paste any red errors here.
        </p>
      </div>
    </div>
  )
}
