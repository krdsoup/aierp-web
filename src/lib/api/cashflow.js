import { supabase } from '../supabase'

/**
 * 활동별 현금흐름 합계 (요약 카드용)
 * @param {number} year
 */
export async function fetchCashflowSummary(year) {
  const { data, error } = await supabase
    .from('cashflow_items')
    .select('activity, amount')
    .eq('year', year)

  if (error) throw error

  const summary = { 영업활동: 0, 투자활동: 0, 재무활동: 0 }
  data.forEach(r => { summary[r.activity] += r.amount })
  return summary
}

/**
 * 월별 트렌드 (바차트용)
 * @param {number} year
 */
export async function fetchCashflowTrend(year) {
  const { data, error } = await supabase
    .from('cashflow_items')
    .select('month, activity, amount')
    .eq('year', year)
    .eq('level', 1)   // 상위 항목만 사용

  if (error) throw error

  const monthly = {}
  data.forEach(r => {
    if (!monthly[r.month]) monthly[r.month] = { month: `${r.month}월`, 영업: 0, 투자: 0, 재무: 0 }
    const key = r.activity.replace('활동', '')
    monthly[r.month][key] += r.amount
  })

  return Object.values(monthly).sort((a, b) => parseInt(a.month) - parseInt(b.month))
}

/**
 * 탭별 상세 항목 (테이블용)
 * @param {number} year
 * @param {string} activity  '영업활동' | '투자활동' | '재무활동'
 */
export async function fetchCashflowItems(year, activity) {
  const { data, error } = await supabase
    .from('cashflow_items')
    .select('label, level, month, amount, sort_order')
    .eq('year', year)
    .eq('activity', activity)
    .order('sort_order')
    .order('month')

  if (error) throw error

  // 항목별로 월 데이터 피벗
  const itemMap = {}
  data.forEach(r => {
    if (!itemMap[r.label]) itemMap[r.label] = { label: r.label, level: r.level, monthly: {}, total: 0 }
    itemMap[r.label].monthly[r.month] = r.amount
    itemMap[r.label].total += r.amount
  })

  return Object.values(itemMap)
}
