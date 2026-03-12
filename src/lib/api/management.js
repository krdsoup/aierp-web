import { supabase } from '../supabase'

/**
 * 월별 매출/지출 집계 (바차트용)
 * 수익 계정(type='수익') credit 합계 → 매출
 * 비용 계정(type='비용') debit  합계 → 지출
 * @param {number} year
 */
export async function fetchMonthlyStats(year) {
  const from = `${year}-01-01`
  const to   = `${year}-12-31`

  const { data, error } = await supabase
    .from('journal_lines')
    .select(`
      side, amount,
      accounts!inner ( type ),
      journals!inner ( journal_date, status )
    `)
    .gte('journals.journal_date', from)
    .lte('journals.journal_date', to)
    .eq('journals.status', 'approved')

  if (error) throw error

  // 월별로 집계
  const monthly = {}
  for (let m = 1; m <= 12; m++) {
    monthly[m] = { month: `${m}월`, 매출: 0, 지출: 0 }
  }

  data.forEach(row => {
    const m = new Date(row.journals.journal_date).getMonth() + 1
    if (row.accounts.type === '수익' && row.side === 'credit') monthly[m].매출 += row.amount
    if (row.accounts.type === '비용' && row.side === 'debit')  monthly[m].지출 += row.amount
  })

  return Object.values(monthly).filter(m => m.매출 > 0 || m.지출 > 0)
}

/**
 * 손익계산서 집계 (월별 컬럼)
 * @param {number} year
 */
export async function fetchIncomeStatement(year) {
  const from = `${year}-01-01`
  const to   = `${year}-12-31`

  const { data, error } = await supabase
    .from('journal_lines')
    .select(`
      side, amount,
      accounts!inner ( code, name, type ),
      journals!inner ( journal_date, status )
    `)
    .gte('journals.journal_date', from)
    .lte('journals.journal_date', to)
    .eq('journals.status', 'approved')
    .in('accounts.type', ['수익', '비용'])

  if (error) throw error

  // 계정별 월별 합계 집계
  const map = {}
  data.forEach(row => {
    const key  = row.accounts.code
    const m    = new Date(row.journals.journal_date).getMonth() + 1
    if (!map[key]) map[key] = { label: row.accounts.name, type: row.accounts.type, monthly: {} }
    map[key].monthly[m] = (map[key].monthly[m] ?? 0) + (row.side === 'credit' ? row.amount : row.amount)
  })

  return map
}

/**
 * KPI 요약 — 이번달 매출/지출, 미결전표, 현금잔액
 */
export async function fetchKpiSummary() {
  const now   = new Date()
  const year  = now.getFullYear()
  const month = now.getMonth() + 1
  const from  = `${year}-${String(month).padStart(2,'0')}-01`
  const to    = `${year}-${String(month).padStart(2,'0')}-31`

  const [salesRes, expRes, pendingRes] = await Promise.all([
    // 이번달 매출 (수익 계정 credit 합계)
    supabase
      .from('journal_lines')
      .select('amount, accounts!inner(type), journals!inner(journal_date, status)')
      .eq('side', 'credit')
      .eq('accounts.type', '수익')
      .eq('journals.status', 'approved')
      .gte('journals.journal_date', from)
      .lte('journals.journal_date', to),
    // 이번달 지출 (비용 계정 debit 합계)
    supabase
      .from('journal_lines')
      .select('amount, accounts!inner(type), journals!inner(journal_date, status)')
      .eq('side', 'debit')
      .eq('accounts.type', '비용')
      .eq('journals.status', 'approved')
      .gte('journals.journal_date', from)
      .lte('journals.journal_date', to),
    // 미결 전표 건수
    supabase
      .from('journals')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),
  ])

  if (salesRes.error) throw salesRes.error
  if (expRes.error)   throw expRes.error
  if (pendingRes.error) throw pendingRes.error

  const sales   = (salesRes.data ?? []).reduce((s, r) => s + r.amount, 0)
  const expense = (expRes.data   ?? []).reduce((s, r) => s + r.amount, 0)
  const profit  = sales - expense
  const pending = pendingRes.count ?? 0

  return { sales, expense, profit, pending, profitRate: sales > 0 ? ((profit / sales) * 100).toFixed(1) : '0' }
}
