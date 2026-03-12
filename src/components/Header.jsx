import { useState } from 'react'

const style = {
  header: {
    background: '#1e3a5f', color: '#fff', height: 'var(--header-h)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 20px', flexShrink: 0, zIndex: 100,
  },
  logo: { fontSize: 18, fontWeight: 700, letterSpacing: 1, color: '#93c5fd' },
  right: { display: 'flex', alignItems: 'center', gap: 16 },
  userBox: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: '#2d5a8e', borderRadius: 6, padding: '4px 12px',
    cursor: 'pointer', fontSize: 12, color: '#bfdbfe',
  },
  loginBtn: {
    background: '#3b82f6', color: '#fff', border: 'none',
    borderRadius: 6, padding: '5px 14px', cursor: 'pointer',
    fontSize: 12, fontFamily: 'inherit',
  },
  date: { fontSize: 12, color: '#93c5fd' },
}

export default function Header({ user, onLogin, onLogout }) {
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })

  return (
    <header style={style.header}>
      <div style={style.logo}>🏢 AI ERP</div>
      <div style={style.right}>
        <span style={style.date}>📅 {today}</span>
        {user ? (
          <div style={style.userBox} onClick={onLogout} title="클릭하여 로그아웃">
            👤 {user.email ?? user.name ?? '관리자'} ▾
          </div>
        ) : (
          <button style={style.loginBtn} onClick={onLogin}>🔐 로그인</button>
        )}
      </div>
    </header>
  )
}
