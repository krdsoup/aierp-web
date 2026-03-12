import { Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import Header     from './components/Header'
import Sidebar    from './components/Sidebar'
import Chatbot    from './components/Chatbot'
import LoginModal from './components/LoginModal'
import Journal    from './pages/Journal'
import Management from './pages/Management'
import Cashflow   from './pages/Cashflow'

const layout = {
  root: { display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' },
  body: { display: 'flex', flex: 1, overflow: 'hidden' },
  main: { flex: 1, overflowY: 'auto', padding: 16, background: 'var(--bg)' },
}

export default function App() {
  const [user,       setUser]       = useState(null)
  const [showLogin,  setShowLogin]  = useState(false)

  // 세션 복원
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUser(null)
  }

  return (
    <div style={layout.root}>
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} onLogin={setUser} />}
      <Header
        user={user}
        onLogin={() => setShowLogin(true)}
        onLogout={handleLogout}
      />
      <div style={layout.body}>
        <Sidebar />
        <main style={layout.main}>
          <Routes>
            <Route path="/"           element={<Navigate to="/journal" replace />} />
            <Route path="/journal"    element={<Journal />} />
            <Route path="/management" element={<Management />} />
            <Route path="/cashflow"   element={<Cashflow />} />
          </Routes>
        </main>
        <Chatbot />
      </div>
    </div>
  )
}
