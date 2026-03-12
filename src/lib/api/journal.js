import { supabase } from '../supabase'

/** 계정과목 전체 조회 (캐싱용) */
let _accountsCache = null
export async function fetchAccounts() {
  if (_accountsCache) return _accountsCache
  const { data, error } = await supabase
    .from('accounts')
    .select('id, code, name, type')
    .eq('is_active', true)
    .order('code')
  if (error) throw error
  _accountsCache = data
  return data
}

/** 거래처 전체 조회 */
let _partnersCache = null
export async function fetchPartners() {
  if (_partnersCache) return _partnersCache
  const { data, error } = await supabase
    .from('partners')
    .select('id, code, name')
    .eq('is_active', true)
    .order('code')
  if (error) throw error
  _partnersCache = data
  return data
}

/**
 * 전표 목록 조회 (헤더)
 * @param {{ dateFrom, dateTo, type, status }} filters
 */
export async function fetchJournals({ dateFrom, dateTo, type, status } = {}) {
  let q = supabase
    .from('journals')
    .select('*')
    .order('journal_date', { ascending: false })
    .order('journal_no',   { ascending: false })

  if (dateFrom) q = q.gte('journal_date', dateFrom)
  if (dateTo)   q = q.lte('journal_date', dateTo)
  if (type   && type   !== '전체') q = q.eq('type',   type)
  if (status && status !== '전체') q = q.eq('status', status)

  const { data, error } = await q
  if (error) throw error
  return data
}

/**
 * 전표 라인 조회 (계정과목·거래처 join)
 * @param {string} journalId
 */
export async function fetchJournalLines(journalId) {
  const { data, error } = await supabase
    .from('journal_lines')
    .select(`
      id, side, amount,
      accounts ( id, code, name ),
      partners ( id, code, name )
    `)
    .eq('journal_id', journalId)
    .order('side')
  if (error) throw error
  return data
}

/**
 * 전표 저장 (신규/수정 공통) — Supabase RPC 호출
 * @param {string|null}  id           null이면 신규
 * @param {{ journal_date, type, memo, writer }} header
 * @param {Array<{ side, account_id, partner_id, amount }>} lines
 * @returns {string} 저장된 journal id
 */
export async function saveJournal(id, header, lines) {
  const { data, error } = await supabase.rpc('save_journal', {
    p_id:           id ?? null,
    p_journal_date: header.journal_date,
    p_type:         header.type,
    p_memo:         header.memo ?? '',
    p_writer:       header.writer,
    p_lines:        lines,
  })
  if (error) throw error
  return data   // uuid
}

/**
 * 전표 삭제
 * @param {string} id
 */
export async function deleteJournal(id) {
  const { error } = await supabase
    .from('journals')
    .delete()
    .eq('id', id)
  if (error) throw error
}

/**
 * 전표 승인 상태 변경
 */
export async function updateJournalStatus(id, status, approvedBy) {
  const { data, error } = await supabase
    .from('journals')
    .update({
      status,
      approved_by: approvedBy,
      approved_at: status === 'approved' ? new Date().toISOString().slice(0, 10) : null,
    })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}
