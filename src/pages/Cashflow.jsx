import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { fetchCashflowSummary, fetchCashflowTrend, fetchCashflowItems } from '../lib/api/cashflow'

const TABS       = ['영업활동', '투자활동', '재무활동']
const fmt        = n => n ? Number(n).toLocaleString() : '-'
const colorOf    = n => n > 0 ? '#1d4ed8' : n < 0 ? '#dc2626' : 'inherit'
const summaryColor = { 영업활동: '#1d4ed8', 투자활동: '#dc2626', 재무활동: '#166534' }
const year       = new Date().getFullYear()

export default function Cashflow() {
  const [tab,      setTab]      = useState('영업활동')
  const [summary,  setSummary]  = useState({})
  const [trend,    setTrend]    = useState([])
  const [items,    setItems]    = useState([])
  const [loading,  setLoading]  = useState(true)
  const [tabLoading, setTabLoading] = useState(false)
  const [error,    setError]    = useState(null)

  // 최초 로딩: 요약 + 트렌드
  useEffect(() => {
    const load = async () => {
      setLoading(true); setError(null)
      try {
        const [s, t] = await Promise.all([
          fetchCashflowSummary(year),
          fetchCashflowTrend(year),
        ])
        setSummary(s)
        setTrend(t)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // 탭 변경시: 상세 항목
  useEffect(() => {
    const load = async () => {
      setTabLoading(true)
      try {
        const data = await fetchCashflowItems(year, tab)
        setItems(data)
      } catch { setItems([]) }
      finally { setTabLoading(false) }
    }
    load()
  }, [tab])

  const months = trend.map(r => r.month)

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-sub)' }}>⏳ 불러오는 중...</div>
  if (error)   return <div style={{ padding: 16, color: '#dc2626', background: '#fee2e2', borderRadius: 6 }}>⚠️ {error}</div>

  return (
    <div>
      <div className="page-title">💰 현금흐름 대시보드</div>

      {/* 검색바 */}
      <div className="search-bar">
        <label>기준년도</label>
        <select defaultValue={year}>
          <option>{year}</option><option>{year - 1}</option>
        </select>
        <label>분기</label>
        <select><option>전체</option><option>1분기</option><option>2분기</option><option>3분기</option><option>4분기</option></select>
        <button className="btn btn-primary">🔍 조회</button>
        <button className="btn btn-outline">📥 엑셀 다운로드</button>
      </div>

      {/* 상단 — 요약 카드 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 14 }}>
        {TABS.map(t => {
          const val = summary[t] ?? 0
          return (
            <div className="card" key={t} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 4 }}>{t} 현금흐름</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: summaryColor[t] }}>
                {val >= 0 ? '+' : ''}₩{Number(val).toLocaleString()}
              </div>
            </div>
          )
        })}
      </div>

      {/* 중단 — 탭 + 그래프 */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: 14 }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: '7px 18px', border: 'none', cursor: 'pointer',
              fontFamily: 'inherit', fontSize: 12, fontWeight: tab === t ? 700 : 400,
              background: 'none',
              borderBottom: tab === t ? '2px solid var(--primary)' : '2px solid transparent',
              color: tab === t ? 'var(--primary-dark)' : 'var(--text-sub)',
            }}>{t}</button>
          ))}
        </div>

        {trend.length === 0
          ? <div style={{ textAlign: 'center', color: 'var(--text-sub)', padding: 40 }}>데이터가 없습니다.</div>
          : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={trend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0edff" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000000).toFixed(1)}M`} />
                <Tooltip formatter={v => `₩${Number(v).toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="영업" fill="#3b82f6" radius={[3,3,0,0]} />
                <Bar dataKey="투자" fill="#f87171" radius={[3,3,0,0]} />
                <Bar dataKey="재무" fill="#34d399" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )
        }
      </div>

      {/* 하단 — 탭별 상세 목록 */}
      <div className="table-wrap">
        {tabLoading
          ? <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-sub)' }}>⏳ 불러오는 중...</div>
          : (
            <table>
              <thead>
                <tr>
                  <th>항목</th>
                  {months.map(m => <th key={m}>{m}</th>)}
                  <th>누계</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr><td colSpan={months.length + 2} style={{ padding: 20, textAlign: 'center', color: 'var(--text-sub)' }}>데이터가 없습니다.</td></tr>
                )}
                {items.map((r, i) => (
                  <tr key={i} style={r.level === 1 ? { background: '#dbeafe' } : {}}>
                    <td className="left" style={{ paddingLeft: r.level === 2 ? 24 : 10, fontWeight: r.level === 1 ? 700 : 400 }}>
                      {r.level === 2 ? '└ ' : ''}{r.label}
                    </td>
                    {months.map((m, j) => {
                      const monthNum = j + 1
                      const val = r.monthly[monthNum] ?? 0
                      return <td key={m} style={{ color: colorOf(val) }}>{fmt(val)}</td>
                    })}
                    <td style={{ color: colorOf(r.total), fontWeight: 600 }}>{fmt(r.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>소 계</td>
                  {months.map(m => <td key={m}></td>)}
                  <td style={{ color: colorOf(summary[tab] ?? 0) }}>{fmt(summary[tab] ?? 0)}</td>
                </tr>
              </tfoot>
            </table>
          )
        }
      </div>
    </div>
  )
}
