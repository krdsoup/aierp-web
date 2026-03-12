import { useState, useRef, useEffect } from 'react'

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY

const SYSTEM_PROMPT = `당신은 AI ERP 시스템 안내 어시스턴트입니다.
이 시스템은 일반전표, 경영현황, 현금흐름 3가지 기능을 제공합니다.
- 일반전표: 회계 전표 입력 및 조회, 차변/대변 관리
- 경영현황: 매출/지출/이익 현황 대시보드
- 현금흐름: 영업/투자/재무 활동별 현금 흐름 분석
사용자 질문에 친절하고 간결하게 2~3문장으로 답변하세요.`

const s = {
  panel: (open) => ({
    width: open ? 'var(--chatbot-w)' : 36,
    background: '#fff', borderLeft: '1px solid var(--border)',
    display: 'flex', flexDirection: 'column', flexShrink: 0,
    overflow: 'hidden', transition: 'width 0.2s ease',
  }),
  header: {
    background: 'var(--primary)', color: '#fff',
    padding: '10px 12px', fontWeight: 700, fontSize: 13,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    flexShrink: 0, cursor: 'pointer', whiteSpace: 'nowrap',
  },
  dot: { width: 8, height: 8, background: '#4ade80', borderRadius: '50%' },
  toggleBtn: {
    background: 'none', border: 'none', color: '#fff',
    cursor: 'pointer', fontSize: 14, padding: 0, lineHeight: 1,
  },
  messages: {
    flex: 1, overflowY: 'auto', padding: 12,
    display: 'flex', flexDirection: 'column', gap: 10,
  },
  msg: (role) => ({
    maxWidth: '85%', padding: '8px 10px',
    borderRadius: role === 'user' ? '10px 2px 10px 10px' : '2px 10px 10px 10px',
    fontSize: 12, lineHeight: 1.6,
    alignSelf: role === 'user' ? 'flex-end' : 'flex-start',
    background: role === 'user' ? 'var(--primary)' : '#eff6ff',
    color: role === 'user' ? '#fff' : 'var(--text)',
    border: role === 'user' ? 'none' : '1px solid var(--border)',
  }),
  inputRow: {
    padding: 10, borderTop: '1px solid var(--border)',
    display: 'flex', gap: 6, flexShrink: 0,
  },
  input: {
    flex: 1, border: '1px solid #93c5fd', borderRadius: 20,
    padding: '6px 12px', fontSize: 12, outline: 'none', fontFamily: 'inherit',
  },
  sendBtn: {
    background: 'var(--primary)', color: '#fff', border: 'none',
    borderRadius: '50%', width: 30, height: 30,
    cursor: 'pointer', fontSize: 14, flexShrink: 0,
  },
}

const INIT_MSGS = [
  { role: 'bot', text: '안녕하세요! AI ERP 어시스턴트입니다.\n궁금하신 기능이나 사용법을 질문해 주세요.' },
  { role: 'bot', text: '예시: 전표 입력 방법은? / 경영현황은 어떻게 보나요?' },
]

export default function Chatbot() {
  const [open, setOpen] = useState(true)
  const [messages, setMessages] = useState(INIT_MSGS)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text }])
    setLoading(true)

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 512,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: text }],
        }),
      })
      const data = await res.json()
      const reply = data.content?.[0]?.text ?? data.error?.message ?? '응답을 받지 못했습니다.'
      setMessages(prev => [...prev, { role: 'bot', text: reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'bot', text: '서버 연결 오류가 발생했습니다.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={s.panel(open)}>
      <div style={s.header} onClick={() => setOpen(o => !o)}>
        {open && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={s.dot} />
              💬 AI 어시스턴트
            </div>
            <button style={s.toggleBtn} onClick={e => { e.stopPropagation(); setOpen(false) }}>✕</button>
          </>
        )}
        {!open && <span style={{ writingMode: 'vertical-rl', fontSize: 11, margin: 'auto' }}>💬 AI</span>}
      </div>

      {open && (
        <>
          <div style={s.messages}>
            {messages.map((m, i) => (
              <div key={i} style={s.msg(m.role)}>
                {m.text.split('\n').map((line, j) => <div key={j}>{line}</div>)}
              </div>
            ))}
            {loading && <div style={s.msg('bot')}>⏳ 답변 생성 중...</div>}
            <div ref={bottomRef} />
          </div>
          <div style={s.inputRow}>
            <input
              style={s.input}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder="질문을 입력하세요..."
            />
            <button style={s.sendBtn} onClick={send}>➤</button>
          </div>
        </>
      )}
    </div>
  )
}
