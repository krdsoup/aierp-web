-- =============================================
-- journals DELETE RLS 정책 추가 (누락 수정)
-- Supabase SQL Editor 에서 실행
-- =============================================

CREATE POLICY "auth_delete_journals"
  ON journals FOR DELETE TO authenticated USING (true);
