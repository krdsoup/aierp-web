import { useState, useEffect, useCallback, useRef } from 'react'
import {
  fetchJournals, fetchJournalLines, fetchAccounts, fetchPartners, saveJournal, deleteJournal,
} from '../lib/api/journal'

/* ── 상수 ── */
const today      = new Date().toISOString().slice(0, 10)
const monthStart = today.slice(0, 7) + '-01'
const BADGE = {
  approved: ['badge badge-approved', '승인완료'],
  pending:  ['badge badge-pending',  '승인대기'],
  rejected: ['badge badge-rejected', '반려'],
}
const EMPTY_MASTER = () => ({ _key: 'new', journal_date: today, type: '대체', memo: '', writer: '' })
const EMPTY_LINE   = () => ({ _key: crypto.randomUUID(), debit: '', code: '', name: '', partner: '', credit: '', account_id: null, partner_id: null })

/* ── 숫자 포맷 ── */
const fmt      = n => n ? Number(n).toLocaleString() : ''
const toN      = s => Number(String(s).replace(/,/g, '')) || 0
const fmtInput = v => v === '' ? '' : toN(v) === 0 ? '' : toN(v).toLocaleString()

/* ══════════════════════════════════════════════
   메인 컴포넌트
══════════════════════════════════════════════ */
export default function Journal() {

  /* 목록 */
  const [filters,     setFilters]     = useState({ dateFrom: monthStart, dateTo: today, type: '전체', status: '전체' })
  const [journals,    setJournals]    = useState([])
  const [listLoading, setListLoading] = useState(false)
  const [listError,   setListError]   = useState(null)

  /* 마스터 인라인 편집 */
  const [editId,      setEditId]      = useState(null)
  const [editData,    setEditData]    = useState(EMPTY_MASTER())
  const [deleteError, setDeleteError] = useState(null)
  const masterRef = useRef(null)

  /* 라인 상세 */
  const [selId,       setSelId]       = useState(null)
  const [lines,       setLines]       = useState([EMPTY_LINE(), EMPTY_LINE()])
  const [saveError,   setSaveError]   = useState(null)
  const [saving,      setSaving]      = useState(false)
  const [acDropKey,   setAcDropKey]   = useState(null)
  const [acSearch,    setAcSearch]    = useState({})
  const lineRef = useRef(null)

  /* 마스터 데이터 */
  const [accounts, setAccounts] = useState([])
  const [partners, setPartners] = useState([])

  /* ── 초기 로딩 ── */
  useEffect(() => {
    fetchAccounts().then(setAccounts).catch(() => {})
    fetchPartners().then(setPartners).catch(() => {})
    loadList()
  }, [])

  const loadList = useCallback(async () => {
    setListLoading(true); setListError(null)
    try { setJournals(await fetchJournals(filters)) }
    catch (e) { setListError(e.message) }
    finally   { setListLoading(false) }
  }, [filters])

  /* ── 마스터 행 클릭 → 인라인 편집 진입 ── */
  const startEditMaster = (j) => {
    setEditId(j.id)
    setEditData({ journal_date: j.journal_date, type: j.type, memo: j.memo ?? '', writer: j.writer })
    selectLines(j.id)
  }

  /* 신규 행 클릭 */
  const startNewMaster = () => {
    if (editId === 'new') return   // 이미 신규행 편집 중
    setEditId('new')
    setEditData(EMPTY_MASTER())
    setSelId(null)
    setLines([EMPTY_LINE(), EMPTY_LINE()])
    setSaveError(null)
  }

  /* 라인 불러오기 */
  const selectLines = async (id) => {
    setSelId(id); setSaveError(null)
    try {
      const raw = await fetchJournalLines(id)
      setLines(raw.length
        ? raw.map(l => ({
            _key:       l.id,
            debit:      l.side === 'debit'  ? l.amount : '',
            credit:     l.side === 'credit' ? l.amount : '',
            code:       l.accounts?.code ?? '',
            name:       l.accounts?.name ?? '',
            partner:    l.partners?.name ?? '',
            account_id: l.accounts?.id ?? null,
            partner_id: l.partners?.id ?? null,
          }))
        : [EMPTY_LINE(), EMPTY_LINE()])
    } catch { setLines([EMPTY_LINE(), EMPTY_LINE()]) }
  }

  /* ── 마스터 행 저장 (Tab/Enter 로 다음 셀 이동 시 또는 blur) ── */
  const commitMaster = useCallback(async () => {
    if (!editId) return
    const { journal_date, type, memo, writer } = editData
    if (!journal_date || !writer.trim()) return   // 필수값 없으면 스킵

    setSaving(true)
    try {
      const savedId = await saveJournal(
        editId === 'new' ? null : editId,
        { journal_date, type, memo, writer },
        [],   // 라인은 라인 섹션에서 별도 저장
      )
      await loadList()
      if (editId === 'new') {
        // 신규 저장 후 해당 행을 선택 상태로
        setEditId(savedId)
        setSelId(savedId)
        setLines([EMPTY_LINE(), EMPTY_LINE()])
      }
    } catch { /* 에러는 라인 저장 시 표시 */ }
    finally { setSaving(false) }
  }, [editId, editData, loadList])

  /* 마스터 셀 Tab 키 핸들링 */
  const onMasterKeyDown = (e, colIdx) => {
    const LAST = 3   // 작성자 = 마지막 열
    if (e.key === 'Tab') {
      e.preventDefault()
      const nc = e.shiftKey ? colIdx - 1 : colIdx + 1
      if (nc > LAST) {
        commitMaster()
        // 첫 번째 라인 셀로 포커스 이동
        setTimeout(() => {
          lineRef.current?.querySelector('[data-cell="0-0"]')?.focus()
        }, 100)
      } else if (nc < 0) {
        // 맨 앞에서 Shift+Tab → 이전 행
      } else {
        setTimeout(() => {
          masterRef.current?.querySelector(`[data-mcol="${nc}"]`)?.focus()
        }, 0)
      }
    }
    if (e.key === 'Escape') { setEditId(null) }
  }

  /* ── 삭제 ── */
  const handleDelete = async () => {
    if (!selId || !window.confirm('이 전표를 삭제하시겠습니까?')) return
    setDeleteError(null)
    try {
      await deleteJournal(selId)
      await loadList()
      setEditId(null); setSelId(null)
    } catch (e) { setDeleteError(e.message) }
  }

  /* ══════════════════════════════════════════
     라인(차대변) 편집 핸들러
  ══════════════════════════════════════════ */
  const updateLine = (key, field, val) =>
    setLines(ls => ls.map(l => l._key === key ? { ...l, [field]: val } : l))

  const addLine = () => setLines(ls => [...ls, EMPTY_LINE()])

  const removeLine = (key) =>
    setLines(ls => ls.length > 1 ? ls.filter(l => l._key !== key) : ls)

  const onCodeChange = (key, val) => {
    updateLine(key, 'code', val)
    setAcSearch(s => ({ ...s, [key]: val }))
    setAcDropKey(val ? key : null)
    const exact = accounts.find(a => a.code === val)
    if (exact) fillAccount(key, exact)
  }

  const fillAccount = (key, acc) => {
    setLines(ls => ls.map(l => l._key === key
      ? { ...l, code: acc.code, name: acc.name, account_id: acc.id }
      : l))
    setAcDropKey(null)
    setAcSearch(s => ({ ...s, [key]: '' }))
  }

  const onLineKeyDown = (e, ri, ci) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const COLS = 5
      let nr = ri, nc = e.shiftKey ? ci - 1 : ci + 1
      if (nc >= COLS) { nc = 0; nr++ }
      if (nc < 0)     { nc = COLS - 1; nr-- }
      if (nr < 0)     { nr = 0; nc = 0 }
      if (nr >= lines.length) addLine()
      setTimeout(() => {
        lineRef.current?.querySelector(`[data-cell="${nr}-${nc}"]`)?.focus()
      }, 0)
    }
    if (e.key === 'Enter' && ci === 4) { e.preventDefault(); addLine() }
    if (e.key === 'Delete' && e.ctrlKey) { e.preventDefault(); removeLine(lines[ri]._key) }
  }

  const acFiltered = (key) => {
    const q = (acSearch[key] ?? '').toLowerCase()
    if (!q) return []
    return accounts.filter(a => a.code.startsWith(q) || a.name.includes(q)).slice(0, 8)
  }

  /* 라인 저장 */
  const saveLines = async () => {
    setSaveError(null)
    const targetId = selId ?? (editId !== 'new' ? editId : null)
    if (!targetId) { setSaveError('전표 헤더를 먼저 저장하세요.'); return }

    const valid = lines.filter(l => l.account_id && (toN(l.debit) > 0 || toN(l.credit) > 0))
    if (valid.length < 2)      { setSaveError('차변과 대변 라인을 각 1개 이상 입력하세요.'); return }
    const totalD = valid.reduce((s, l) => s + toN(l.debit), 0)
    const totalC = valid.reduce((s, l) => s + toN(l.credit), 0)
    if (totalD !== totalC)     { setSaveError(`차변(${fmt(totalD)}) ≠ 대변(${fmt(totalC)})`); return }
    if (!editData.writer?.trim()) { setSaveError('작성자를 입력하세요.'); return }

    setSaving(true)
    try {
      await saveJournal(
        targetId,
        { journal_date: editData.journal_date, type: editData.type, memo: editData.memo, writer: editData.writer },
        valid.map(l => ({
          side:       toN(l.debit) > 0 ? 'debit' : 'credit',
          account_id: l.account_id,
          partner_id: l.partner_id ?? null,
          amount:     toN(l.debit) > 0 ? toN(l.debit) : toN(l.credit),
        })),
      )
      await loadList()
      setSaveError(null)
    } catch (e) { setSaveError(e.message) }
    finally     { setSaving(false) }
  }

  /* 집계 */
  const totalDebit  = lines.reduce((s, l) => s + toN(l.debit),  0)
  const totalCredit = lines.reduce((s, l) => s + toN(l.credit), 0)
  const balanced    = totalDebit > 0 && totalDebit === totalCredit

  /* ════════════════════════════════════════
     렌더
  ════════════════════════════════════════ */
  return (
    <div>
      <div className="page-title">📋 일반전표 입력/조회</div>

      {/* 검색바 */}
      <div className="search-bar">
        <label>기간</label>
        <input type="date" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))} />
        <span>~</span>
        <input type="date" value={filters.dateTo}   onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))} />
        <label>전표유형</label>
        <select value={filters.type}   onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}>
          <option>전체</option><option>입금</option><option>출금</option><option>대체</option>
        </select>
        <label>승인상태</label>
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option>전체</option><option>approved</option><option>pending</option><option>rejected</option>
        </select>
        <button className="btn btn-primary" onClick={loadList}>🔍 조회</button>
        {selId && (
          <button className="btn btn-outline" onClick={handleDelete}
            style={{ color: '#dc2626', borderColor: '#dc2626', marginLeft: 'auto' }}>
            🗑 전표삭제
          </button>
        )}
      </div>

      {listError    && <ErrBox msg={listError} />}
      {deleteError  && <ErrBox msg={`전표 삭제 실패: ${deleteError}`} />}

      {/* ── 마스터 테이블 (인라인 편집) ── */}
      <div className="table-wrap" style={{ marginBottom: 14 }} ref={masterRef}>
        {listLoading
          ? <Loading />
          : (
            <table>
              <thead>
                <tr>
                  <th style={{ width: 32 }}>No</th>
                  <th>전표일자</th>
                  <th>전표유형</th>
                  <th style={{ minWidth: 200 }}>적요</th>
                  <th>작성자</th>
                  <th>전표번호</th>
                  <th>승인일자</th>
                  <th>승인상태</th>
                </tr>
              </thead>
              <tbody>

                {/* 기존 전표 행 */}
                {journals.map((j, i) => {
                  const isEdit = editId === j.id
                  return (
                    <tr key={j.id}
                      onClick={() => !isEdit && startEditMaster(j)}
                      style={{
                        cursor: isEdit ? 'default' : 'pointer',
                        background: isEdit ? '#eff6ff' : selId === j.id ? '#f0f7ff' : '',
                        outline: isEdit ? '2px solid #3b82f6' : 'none',
                        outlineOffset: -1,
                      }}>
                      <td>{i + 1}</td>

                      {/* 전표일자 */}
                      <td style={mTd}>
                        {isEdit
                          ? <input data-mcol="0" style={mInput} type="date"
                              value={editData.journal_date}
                              onChange={e => setEditData(d => ({ ...d, journal_date: e.target.value }))}
                              onKeyDown={e => onMasterKeyDown(e, 0)} autoFocus />
                          : j.journal_date}
                      </td>

                      {/* 전표유형 */}
                      <td style={mTd}>
                        {isEdit
                          ? <select data-mcol="1" style={mInput}
                              value={editData.type}
                              onChange={e => setEditData(d => ({ ...d, type: e.target.value }))}
                              onKeyDown={e => onMasterKeyDown(e, 1)}>
                              <option>입금</option><option>출금</option><option>대체</option>
                            </select>
                          : j.type}
                      </td>

                      {/* 적요 */}
                      <td style={mTd} className="left">
                        {isEdit
                          ? <input data-mcol="2" style={{ ...mInput, width: '100%' }}
                              value={editData.memo}
                              onChange={e => setEditData(d => ({ ...d, memo: e.target.value }))}
                              onKeyDown={e => onMasterKeyDown(e, 2)}
                              placeholder="거래 내용" />
                          : j.memo}
                      </td>

                      {/* 작성자 */}
                      <td style={mTd}>
                        {isEdit
                          ? <input data-mcol="3" style={{ ...mInput, width: 80 }}
                              value={editData.writer}
                              onChange={e => setEditData(d => ({ ...d, writer: e.target.value }))}
                              onKeyDown={e => onMasterKeyDown(e, 3)}
                              onBlur={commitMaster}
                              placeholder="홍길동" />
                          : j.writer}
                      </td>

                      <td>{j.journal_no}</td>
                      <td>{j.approved_at ?? ''}</td>
                      <td>
                        <span className={(BADGE[j.status] ?? BADGE.pending)[0]}>
                          {(BADGE[j.status] ?? BADGE.pending)[1]}
                        </span>
                      </td>
                    </tr>
                  )
                })}

                {/* 신규 입력 행 (항상 하단에 표시) */}
                <tr
                  style={{
                    background: editId === 'new' ? '#eff6ff' : '#f8fbff',
                    outline: editId === 'new' ? '2px solid #3b82f6' : 'none',
                    outlineOffset: -1,
                    cursor: editId === 'new' ? 'default' : 'cell',
                  }}
                  onClick={startNewMaster}
                >
                  <td style={{ color: 'var(--text-sub)', textAlign: 'center' }}>
                    {editId === 'new' ? '✏️' : '+'}
                  </td>

                  <td style={mTd}>
                    {editId === 'new'
                      ? <input data-mcol="0" style={mInput} type="date"
                          value={editData.journal_date}
                          onChange={e => setEditData(d => ({ ...d, journal_date: e.target.value }))}
                          onKeyDown={e => onMasterKeyDown(e, 0)} autoFocus />
                      : <span style={{ color: '#94a3b8', fontSize: 11 }}>여기를 클릭하여 전표 추가</span>}
                  </td>

                  <td style={mTd}>
                    {editId === 'new' &&
                      <select data-mcol="1" style={mInput}
                        value={editData.type}
                        onChange={e => setEditData(d => ({ ...d, type: e.target.value }))}
                        onKeyDown={e => onMasterKeyDown(e, 1)}>
                        <option>입금</option><option>출금</option><option>대체</option>
                      </select>}
                  </td>

                  <td style={mTd} className="left">
                    {editId === 'new' &&
                      <input data-mcol="2" style={{ ...mInput, width: '100%' }}
                        value={editData.memo}
                        onChange={e => setEditData(d => ({ ...d, memo: e.target.value }))}
                        onKeyDown={e => onMasterKeyDown(e, 2)}
                        placeholder="거래 내용" />}
                  </td>

                  <td style={mTd}>
                    {editId === 'new' &&
                      <input data-mcol="3" style={{ ...mInput, width: 80 }}
                        value={editData.writer}
                        onChange={e => setEditData(d => ({ ...d, writer: e.target.value }))}
                        onKeyDown={e => onMasterKeyDown(e, 3)}
                        onBlur={commitMaster}
                        placeholder="홍길동" />}
                  </td>
                  <td colSpan={3}></td>
                </tr>

              </tbody>
            </table>
          )
        }
      </div>

      {/* ── 라인(차대변) 섹션 ── */}
      {(selId || editId === 'new') && (
        <div className="card">
          <div style={{ fontWeight: 700, color: 'var(--primary-dark)', marginBottom: 12, fontSize: 13 }}>
            📄 차대변 입력
            {selId && <span style={{ fontSize: 11, color: 'var(--text-sub)', marginLeft: 8 }}>
              {journals.find(j => j.id === selId)?.journal_no}
            </span>}
          </div>

          {/* 라인 그리드 */}
          <div ref={lineRef} style={{ overflowX: 'auto', marginBottom: 8 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={gTh}>차변금액</th>
                  <th style={gTh}>계정코드</th>
                  <th style={gTh}>계정명</th>
                  <th style={gTh}>거래처</th>
                  <th style={gTh}>대변금액</th>
                  <th style={{ ...gTh, width: 28 }}></th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, ri) => (
                  <tr key={line._key}>

                    {/* 차변 */}
                    <td style={gTd}>
                      <input data-cell={`${ri}-0`}
                        style={{ ...gInput, color: '#1d4ed8', textAlign: 'right' }}
                        value={fmtInput(line.debit)}
                        onChange={e => updateLine(line._key, 'debit', e.target.value.replace(/,/g, ''))}
                        onFocus={e => { e.target.select(); if (toN(line.credit) > 0) updateLine(line._key, 'credit', '') }}
                        onKeyDown={e => onLineKeyDown(e, ri, 0)}
                        placeholder="0" />
                    </td>

                    {/* 계정코드 */}
                    <td style={{ ...gTd, position: 'relative' }}>
                      <input data-cell={`${ri}-1`}
                        style={gInput}
                        value={line.code}
                        onChange={e => onCodeChange(line._key, e.target.value)}
                        onKeyDown={e => onLineKeyDown(e, ri, 1)}
                        onBlur={() => setTimeout(() => setAcDropKey(null), 150)}
                        placeholder="1010" />
                      {acDropKey === line._key && acFiltered(line._key).length > 0 && (
                        <div style={dropStyle}>
                          {acFiltered(line._key).map(a => (
                            <div key={a.id} style={dropItem} onMouseDown={() => fillAccount(line._key, a)}>
                              <span style={{ color: 'var(--primary)', marginRight: 6 }}>{a.code}</span>{a.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* 계정명 */}
                    <td style={gTd}>
                      <input data-cell={`${ri}-2`} style={gInput}
                        value={line.name}
                        onChange={e => updateLine(line._key, 'name', e.target.value)}
                        onKeyDown={e => onLineKeyDown(e, ri, 2)}
                        placeholder="현금" />
                    </td>

                    {/* 거래처 */}
                    <td style={gTd}>
                      <input data-cell={`${ri}-3`} style={gInput}
                        value={line.partner}
                        onChange={e => {
                          updateLine(line._key, 'partner', e.target.value)
                          const p = partners.find(x => x.name.includes(e.target.value) || x.code === e.target.value)
                          if (p) updateLine(line._key, 'partner_id', p.id)
                        }}
                        onKeyDown={e => onLineKeyDown(e, ri, 3)}
                        placeholder="(선택)" />
                    </td>

                    {/* 대변 */}
                    <td style={gTd}>
                      <input data-cell={`${ri}-4`}
                        style={{ ...gInput, color: '#dc2626', textAlign: 'right' }}
                        value={fmtInput(line.credit)}
                        onChange={e => updateLine(line._key, 'credit', e.target.value.replace(/,/g, ''))}
                        onFocus={e => { e.target.select(); if (toN(line.debit) > 0) updateLine(line._key, 'debit', '') }}
                        onKeyDown={e => onLineKeyDown(e, ri, 4)}
                        placeholder="0" />
                    </td>

                    <td style={{ ...gTd, textAlign: 'center' }}>
                      <button style={delBtn} onClick={() => removeLine(line._key)} tabIndex={-1}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>

              {/* 합계 + 행 추가 */}
              <tfoot>
                <tr>
                  <td style={{ ...gTd, fontWeight: 700, color: '#1d4ed8', textAlign: 'right', background: '#f0f7ff' }}>
                    {fmt(totalDebit)}
                  </td>
                  <td colSpan={2} style={{ ...gTd, textAlign: 'center', background: '#f0f7ff' }}>
                    {balanced
                      ? <span style={{ color: '#166534', fontWeight: 700 }}>✅ 차대변 일치</span>
                      : (totalDebit > 0 || totalCredit > 0)
                        ? <span style={{ color: '#dc2626', fontWeight: 700 }}>⚠️ 불일치</span>
                        : null}
                  </td>
                  <td style={{ ...gTd, background: '#f0f7ff' }}>
                    <button style={{ ...gInput, background: '#dbeafe', color: 'var(--primary)', border: '1px dashed #93c5fd', cursor: 'pointer', width: '100%' }}
                      onClick={addLine} tabIndex={-1}>+ 행 추가</button>
                  </td>
                  <td style={{ ...gTd, fontWeight: 700, color: '#dc2626', textAlign: 'right', background: '#f0f7ff' }}>
                    {fmt(totalCredit)}
                  </td>
                  <td style={{ background: '#f0f7ff' }}></td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 10 }}>
            Tab: 다음 셀 &nbsp;|&nbsp; Shift+Tab: 이전 셀 &nbsp;|&nbsp; Enter(마지막열): 행 추가 &nbsp;|&nbsp; Ctrl+Delete: 행 삭제
          </div>

          {saveError && <ErrBox msg={saveError} />}

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={saveLines} disabled={saving} style={{ minWidth: 80 }}>
              {saving ? '저장 중...' : '💾 저장'}
            </button>
            <button className="btn btn-outline" onClick={() => { setSelId(null); setEditId(null); setSaveError(null) }}>
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── 서브 컴포넌트 ── */
const Loading = () => <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-sub)' }}>⏳ 불러오는 중...</div>
const ErrBox  = ({ msg }) => (
  <div style={{ color: '#dc2626', background: '#fee2e2', borderRadius: 6, padding: '7px 12px', marginBottom: 10, fontSize: 12 }}>⚠️ {msg}</div>
)

/* ── 스타일 ── */
const mTd    = { padding: '3px 4px' }
const mInput = { border: '1px solid #93c5fd', borderRadius: 3, padding: '4px 6px', fontSize: 12, fontFamily: 'inherit', outline: 'none', width: 120 }
const gTh    = { background: '#dbeafe', color: 'var(--primary-dark)', fontSize: 12, padding: '7px 8px', textAlign: 'center', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }
const gTd    = { padding: '3px 4px', borderBottom: '1px solid #e0edff' }
const gInput = { width: '100%', border: '1px solid transparent', borderRadius: 3, padding: '5px 6px', fontSize: 12, fontFamily: 'inherit', outline: 'none', background: 'transparent' }
const delBtn = { background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 13, padding: '2px 4px', lineHeight: 1 }
const dropStyle = {
  position: 'absolute', top: '100%', left: 0, zIndex: 200,
  background: '#fff', border: '1px solid var(--border)', borderRadius: 6,
  boxShadow: '0 4px 12px rgba(0,0,0,0.1)', minWidth: 200, maxHeight: 200, overflowY: 'auto',
}
const dropItem = { padding: '6px 10px', fontSize: 12, cursor: 'pointer', borderBottom: '1px solid #f0f7ff' }
