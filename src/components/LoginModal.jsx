import { useState } from 'react'
import { supabase } from '../lib/supabase'

const overlay = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
}
const modal = {
  background: '#fff', borderRadius: 10, padding: 32,
  width: 360, boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
}
const title = { fontSize: 16, fontWeight: 700, color: 'var(--primary-dark)', marginBottom: 20, textAlign: 'center' }
const field = { marginBottom: 14 }
const label = { display: 'block', fontSize: 12, color: 'var(--text-sub)', marginBottom: 4 }
const input = {
  width: '100%', border: '1px solid #93c5fd', borderRadius: 6,
  padding: '8px 10px', fontSize: 13, outline: 'none', fontFamily: 'inherit',
}
const errBox = { fontSize: 12, color: '#dc2626', background: '#fee2e2', borderRadius: 6, padding: '6px 10px', marginBottom: 12 }
const btnRow = { display: 'flex', gap: 8, marginTop: 4 }

export default function LoginModal({ onClose, onLogin }) {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (err) { setError(err.message); return }
    onLogin(data.user)
    onClose()
  }

  return (
    <div style={overlay} onClick={onClose}>
      <div style={modal} onClick={e => e.stopPropagation()}>
        <div style={title}>🔐 로그인</div>
        <form onSubmit={submit}>
          {error && <div style={errBox}>{error}</div>}
          <div style={field}>
            <label style={label}>이메일</label>
            <input style={input} type="email" value={email}
              onChange={e => setEmail(e.target.value)} placeholder="email@example.com" required />
          </div>
          <div style={field}>
            <label style={label}>비밀번호</label>
            <input style={input} type="password" value={password}
              onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          <div style={btnRow}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '9px 0' }} disabled={loading}>
              {loading ? '로그인 중...' : '로그인'}
            </button>
            <button type="button" className="btn btn-outline" onClick={onClose} style={{ flex: 1, padding: '9px 0' }}>
              취소
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
