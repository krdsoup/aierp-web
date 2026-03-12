import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

const menus = [
  { key: 'journal',    label: '일반전표', icon: '📋', path: '/journal' },
  { key: 'management', label: '경영현황', icon: '📊', path: '/management' },
  { key: 'cashflow',   label: '현금흐름', icon: '💰', path: '/cashflow' },
]

const s = {
  aside: (collapsed) => ({
    width: collapsed ? 52 : 'var(--sidebar-w)',
    background: 'var(--sidebar-bg)', color: '#fff',
    display: 'flex', flexDirection: 'column', flexShrink: 0,
    overflow: 'hidden', transition: 'width 0.2s ease',
  }),
  toggleBtn: {
    background: 'none', border: 'none', color: '#93c5fd',
    padding: '10px', cursor: 'pointer', fontSize: 16,
    textAlign: 'right', display: 'block', width: '100%',
  },
  groupTitle: (collapsed) => ({
    fontSize: 10, color: '#93c5fd', letterSpacing: 1,
    padding: collapsed ? '8px 0' : '12px 16px 6px',
    textTransform: 'uppercase',
    opacity: collapsed ? 0 : 1, transition: 'opacity 0.15s',
    textAlign: collapsed ? 'center' : 'left',
  }),
  item: (active, collapsed) => ({
    display: 'flex', alignItems: 'center',
    gap: collapsed ? 0 : 10,
    padding: collapsed ? '12px 0' : '10px 16px',
    justifyContent: collapsed ? 'center' : 'flex-start',
    cursor: 'pointer',
    background: active ? 'var(--sidebar-active)' : 'transparent',
    borderLeft: active ? '3px solid #93c5fd' : '3px solid transparent',
    transition: 'background 0.15s',
    fontSize: 13,
  }),
  icon: { fontSize: 16 },
  label: (collapsed) => ({
    opacity: collapsed ? 0 : 1,
    width: collapsed ? 0 : 'auto',
    overflow: 'hidden', transition: 'opacity 0.15s',
    whiteSpace: 'nowrap',
  }),
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <aside style={s.aside(collapsed)}>
      <button style={s.toggleBtn} onClick={() => setCollapsed(c => !c)} title={collapsed ? '펼치기' : '접기'}>
        {collapsed ? '▶' : '◀'}
      </button>
      <div>
        <div style={s.groupTitle(collapsed)}>회계관리</div>
        {menus.map(m => (
          <div
            key={m.key}
            style={s.item(pathname === m.path || (pathname === '/' && m.path === '/journal'), collapsed)}
            onClick={() => navigate(m.path)}
            title={m.label}
          >
            <span style={s.icon}>{m.icon}</span>
            <span style={s.label(collapsed)}>{m.label}</span>
          </div>
        ))}
      </div>
    </aside>
  )
}
