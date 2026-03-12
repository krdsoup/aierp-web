-- =============================================
-- AI ERP : RLS (Row Level Security) 정책
-- =============================================

-- RLS 활성화
ALTER TABLE accounts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners       ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals       ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_lines  ENABLE ROW LEVEL SECURITY;
ALTER TABLE cashflow_items ENABLE ROW LEVEL SECURITY;

-- ── 로그인 사용자 전체 허용 (읽기) ──────────────────
CREATE POLICY "auth_read_accounts"
  ON accounts FOR SELECT TO authenticated USING (true);

CREATE POLICY "auth_read_partners"
  ON partners FOR SELECT TO authenticated USING (true);

CREATE POLICY "auth_read_journals"
  ON journals FOR SELECT TO authenticated USING (true);

CREATE POLICY "auth_read_journal_lines"
  ON journal_lines FOR SELECT TO authenticated USING (true);

CREATE POLICY "auth_read_cashflow"
  ON cashflow_items FOR SELECT TO authenticated USING (true);

-- ── 로그인 사용자 쓰기 허용 ──────────────────────────
CREATE POLICY "auth_insert_journals"
  ON journals FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "auth_update_journals"
  ON journals FOR UPDATE TO authenticated USING (true);

CREATE POLICY "auth_insert_journal_lines"
  ON journal_lines FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "auth_delete_journal_lines"
  ON journal_lines FOR DELETE TO authenticated USING (true);

CREATE POLICY "auth_insert_cashflow"
  ON cashflow_items FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "auth_update_cashflow"
  ON cashflow_items FOR UPDATE TO authenticated USING (true);
