import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'
import { fetchMonthlyStats, fetchKpiSummary } from '../lib/api/management'

const PIE_COLORS = ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe']
const fmt = n => Number(n ?? 0).toLocaleString()
const fmtM = n => `₩${(n / 1000000).toFixed(1)}M`

export default function Management() {
  const year = new Date().getFullYear()
  const [kpi,       setKpi]       = useState(null)
  const [barData,   setBarData]   = useState([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true); setError(null)
      try {
        const [kpiData, monthly] = await Promise.all([
          fetchKpiSummary(),
          fetchMonthlyStats(year),
        ])
        setKpi(kpiData)
        setBarData(monthly)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [year])

  // KPI 카드 데이터 (실제 kpi 값 반영)
  const kpiCards = kpi ? [
    { label: '이번달 매출',  value: fmtM(kpi.sales),    sub: '승인 전표 기준', pos: true },
    { label: '이번달 지출',  value: fmtM(kpi.expense),  sub: '승인 전표 기준', pos: false },
    { label: '영업이익',     value: fmtM(kpi.profit),   sub: '매출 - 지출',   pos: kpi.profit >= 0 },
    { label: '미결 전표',    value: `${kpi.pending}건`,  sub: '승인 대기 중',  pos: false },
    { label: '영업이익률',   value: `${kpi.profitRate}%`, sub: '이번달 기준',  pos: Number(kpi.profitRate) >= 0 },
    { label: '기준 연도',    value: `${year}년`,          sub: '실시간 집계',  pos: true },
  ] : []

  // 파이차트 (지출 구성 — barData에서 추출)
  const totalExpense = barData.reduce((s, r) => s + r.지출, 0)
  const pieData = barData.length > 0
    ? barData.slice(-3).map((r, i) => ({ name: r.month, value: Math.round((r.지출 / (totalExpense || 1)) * 100) }))
    : [{ name: '데이터 없음', value: 100 }]

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-sub)' }}>⏳ 불러오는 중...</div>
  if (error)   return <div style={{ padding: 16, color: '#dc2626', background: '#fee2e2', borderRadius: 6 }}>⚠️ {error}</div>

  return (
    <div>
      <div className="page-title">📊 경영현황 대시보드</div>

      {/* KPI 카드 (2×3) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
        {kpiCards.map((k, i) => (
          <div className="card" key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{k.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary-dark)' }}>{k.value}</div>
            <div style={{ fontSize: 11, color: k.pos ? '#22c55e' : '#ef4444' }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* 그래프 */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 16 }}>
        <div className="card">
          <div style={{ fontWeight: 700, color: 'var(--primary-dark)', marginBottom: 12, fontSize: 13 }}>월별 매출/지출 현황</div>
          {barData.length === 0
            ? <div style={{ textAlign: 'center', color: 'var(--text-sub)', padding: 40 }}>데이터가 없습니다.</div>
            : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={barData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0edff" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000000).toFixed(0)}M`} />
                  <Tooltip formatter={v => `₩${v.toLocaleString()}`} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="매출" fill="#3b82f6" radius={[3,3,0,0]} />
                  <Bar dataKey="지출" fill="#93c5fd" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )
          }
        </div>

        <div className="card">
          <div style={{ fontWeight: 700, color: 'var(--primary-dark)', marginBottom: 12, fontSize: 13 }}>월별 지출 구성</div>
          <ResponsiveContainer width="100%" height={130}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value">
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={v => `${v}%`} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ marginTop: 4 }}>
            {pieData.map((d, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, marginBottom: 2 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: PIE_COLORS[i % PIE_COLORS.length], flexShrink: 0 }} />
                {d.name} {d.value}%
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 월별 매출/지출 목록 */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>월</th><th>매출</th><th>지출</th><th>이익</th><th>이익률</th>
            </tr>
          </thead>
          <tbody>
            {barData.map((r, i) => {
              const profit = r.매출 - r.지출
              const rate   = r.매출 > 0 ? ((profit / r.매출) * 100).toFixed(1) : '0'
              return (
                <tr key={i}>
                  <td>{r.month}</td>
                  <td className="debit">{fmt(r.매출)}</td>
                  <td className="credit">{fmt(r.지출)}</td>
                  <td style={{ color: profit >= 0 ? '#1d4ed8' : '#dc2626', fontWeight: 600 }}>{fmt(profit)}</td>
                  <td style={{ color: Number(rate) >= 0 ? '#22c55e' : '#ef4444' }}>{rate}%</td>
                </tr>
              )
            })}
            {barData.length === 0 && (
              <tr><td colSpan={5} style={{ padding: 20, textAlign: 'center', color: 'var(--text-sub)' }}>데이터가 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
