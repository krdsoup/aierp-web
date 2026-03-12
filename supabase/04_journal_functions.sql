-- =============================================
-- AI ERP : 전표번호 자동생성 함수 + 저장 프로시저
-- Supabase SQL Editor 에서 실행
-- =============================================

-- 1. 전표번호 자동생성 (A + YYYYMMDD + 4자리 일련번호)
--    예) A202603120001
CREATE OR REPLACE FUNCTION get_next_journal_no(p_date date)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  v_prefix  text;
  v_max_no  text;
  v_seq     int;
BEGIN
  v_prefix := 'A' || to_char(p_date, 'YYYYMMDD');

  SELECT MAX(journal_no)
  INTO   v_max_no
  FROM   journals
  WHERE  journal_no LIKE v_prefix || '%';

  IF v_max_no IS NULL THEN
    v_seq := 1;
  ELSE
    v_seq := right(v_max_no, 4)::int + 1;
  END IF;

  RETURN v_prefix || lpad(v_seq::text, 4, '0');
END;
$$;

-- 2. 전표 저장 프로시저 (헤더 upsert + 라인 replace 원자적 처리)
--    신규: id = NULL  →  INSERT
--    수정: id = 기존값 →  UPDATE (라인 전체 교체)
CREATE OR REPLACE FUNCTION save_journal(
  p_id           uuid,
  p_journal_date date,
  p_type         text,
  p_memo         text,
  p_writer       text,
  p_lines        jsonb   -- [{side, account_id, partner_id, amount}, ...]
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_id         uuid;
  v_journal_no text;
  v_line       jsonb;
BEGIN
  IF p_id IS NULL THEN
    -- 신규 전표
    v_journal_no := get_next_journal_no(p_journal_date);
    INSERT INTO journals (journal_no, journal_date, type, memo, writer, status)
    VALUES (v_journal_no, p_journal_date, p_type, p_memo, p_writer, 'pending')
    RETURNING id INTO v_id;
  ELSE
    -- 수정 전표
    UPDATE journals
    SET    journal_date = p_journal_date,
           type         = p_type,
           memo         = p_memo,
           writer       = p_writer
    WHERE  id = p_id
    RETURNING id INTO v_id;
  END IF;

  -- 기존 라인 전체 삭제 후 재삽입
  DELETE FROM journal_lines WHERE journal_id = v_id;

  FOR v_line IN SELECT * FROM jsonb_array_elements(p_lines) LOOP
    INSERT INTO journal_lines (journal_id, side, account_id, partner_id, amount)
    VALUES (
      v_id,
      v_line->>'side',
      (v_line->>'account_id')::uuid,
      NULLIF(v_line->>'partner_id', '')::uuid,
      (v_line->>'amount')::bigint
    );
  END LOOP;

  RETURN v_id;
END;
$$;

-- 3. save_journal RPC 권한 (로그인 사용자만 호출 가능)
REVOKE ALL ON FUNCTION save_journal FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION save_journal TO authenticated;
