-- =============================================
-- AI ERP : 샘플 데이터 (Seed)
-- =============================================

-- 1. 계정과목
INSERT INTO accounts (code, name, type) VALUES
  ('1010', '현금',         '자산'),
  ('1020', '보통예금',     '자산'),
  ('1100', '외상매출금',   '자산'),
  ('1200', '재고자산',     '자산'),
  ('1500', '유형자산',     '자산'),
  ('2010', '외상매입금',   '부채'),
  ('2100', '단기차입금',   '부채'),
  ('3010', '자본금',       '자본'),
  ('4010', '매출',         '수익'),
  ('4020', '용역수입',     '수익'),
  ('5010', '매출원가',     '비용'),
  ('5020', '급여',         '비용'),
  ('5030', '임차료',       '비용'),
  ('5040', '사무용품비',   '비용'),
  ('5050', '감가상각비',   '비용')
ON CONFLICT (code) DO NOTHING;

-- 2. 거래처
INSERT INTO partners (code, name) VALUES
  ('C001',          '(주)한국무역'),
  ('C002',          '서울상사'),
  ('C003',          '부산물산'),
  ('81100',         '임직원'),
  ('SHINHAN-52899', '신한은행-52899')
ON CONFLICT (code) DO NOTHING;

-- 3. 전표 + 라인 (임시 변수 방식)
DO $$
DECLARE
  v_j1 uuid; v_j2 uuid; v_j3 uuid; v_j4 uuid; v_j5 uuid; v_j6 uuid;

  a_cash     uuid := (SELECT id FROM accounts WHERE code='1010');
  a_bank     uuid := (SELECT id FROM accounts WHERE code='1020');
  a_sale_ar  uuid := (SELECT id FROM accounts WHERE code='1100');
  a_sales    uuid := (SELECT id FROM accounts WHERE code='4010');
  a_service  uuid := (SELECT id FROM accounts WHERE code='4020');
  a_cogs     uuid := (SELECT id FROM accounts WHERE code='5010');
  a_salary   uuid := (SELECT id FROM accounts WHERE code='5020');
  a_rent     uuid := (SELECT id FROM accounts WHERE code='5030');
  a_supplies uuid := (SELECT id FROM accounts WHERE code='5040');
  a_loan     uuid := (SELECT id FROM accounts WHERE code='2100');

  p_c001     uuid := (SELECT id FROM partners WHERE code='C001');
  p_emp      uuid := (SELECT id FROM partners WHERE code='81100');
  p_bank     uuid := (SELECT id FROM partners WHERE code='SHINHAN-52899');
BEGIN

  -- 전표 1 : 매출 대금 수령 (입금, 승인완료)
  INSERT INTO journals (journal_no, journal_date, type, memo, writer, status, approved_at, approved_by)
  VALUES ('A202601050001','2026-01-05','입금','매출 대금 수령','김철수','approved','2026-01-05','이팀장')
  RETURNING id INTO v_j1;
  INSERT INTO journal_lines (journal_id, side, account_id, partner_id, amount) VALUES
    (v_j1, 'debit',  a_cash,   p_c001, 1500000),
    (v_j1, 'credit', a_sales,  p_c001, 1500000);

  -- 전표 2 : 사무용품 구입 (출금, 승인완료)
  INSERT INTO journals (journal_no, journal_date, type, memo, writer, status, approved_at, approved_by)
  VALUES ('A202601120001','2026-01-12','출금','사무용품 구입','이영희','approved','2026-01-13','이팀장')
  RETURNING id INTO v_j2;
  INSERT INTO journal_lines (journal_id, side, account_id, amount) VALUES
    (v_j2, 'debit',  a_supplies, 85000),
    (v_j2, 'credit', a_cash,     85000);

  -- 전표 3 : 급여 지급 (대체, 승인완료)
  INSERT INTO journals (journal_no, journal_date, type, memo, writer, status, approved_at, approved_by)
  VALUES ('A202602030001','2026-02-03','대체','급여 지급','박민준','approved','2026-02-04','이팀장')
  RETURNING id INTO v_j3;
  INSERT INTO journal_lines (journal_id, side, account_id, partner_id, amount) VALUES
    (v_j3, 'debit',  a_salary, p_emp,  3200000),
    (v_j3, 'credit', a_bank,   p_bank, 3200000);

  -- 전표 4 : 용역비 수령 (입금, 승인대기)
  INSERT INTO journals (journal_no, journal_date, type, memo, writer, status)
  VALUES ('A202602180001','2026-02-18','입금','용역비 수령','김철수','pending')
  RETURNING id INTO v_j4;
  INSERT INTO journal_lines (journal_id, side, account_id, amount) VALUES
    (v_j4, 'debit',  a_cash,    800000),
    (v_j4, 'credit', a_service, 800000);

  -- 전표 5 : 임차료 납부 (출금, 승인대기)
  INSERT INTO journals (journal_no, journal_date, type, memo, writer, status)
  VALUES ('A202603050001','2026-03-05','출금','임차료 납부','이영희','pending')
  RETURNING id INTO v_j5;
  INSERT INTO journal_lines (journal_id, side, account_id, amount) VALUES
    (v_j5, 'debit',  a_rent, 1200000),
    (v_j5, 'credit', a_bank, 1200000);

  -- 전표 6 : 반려된 전표 (대체, 반려)
  INSERT INTO journals (journal_no, journal_date, type, memo, writer, status, approved_at, approved_by)
  VALUES ('A202603100001','2026-03-10','대체','잘못 입력된 전표','박민준','rejected','2026-03-11','이팀장')
  RETURNING id INTO v_j6;
  INSERT INTO journal_lines (journal_id, side, account_id, amount) VALUES
    (v_j6, 'debit',  a_cogs, 500000),
    (v_j6, 'credit', a_bank, 500000);

END $$;

-- 4. 현금흐름 항목 (2026)
INSERT INTO cashflow_items (year, month, activity, label, level, amount, sort_order) VALUES
-- 1월
(2026,1,'영업활동','당기순이익',   1, 8200000,1),
(2026,1,'영업활동','감가상각비',   2,  500000,2),
(2026,1,'영업활동','매출채권 감소',2,-1200000,3),
(2026,1,'영업활동','재고자산 감소',2,  300000,4),
(2026,1,'투자활동','유형자산 취득',1,-5000000,1),
(2026,1,'투자활동','투자자산 처분',2,       0,2),
(2026,1,'재무활동','단기차입금 조달',1,5000000,1),
(2026,1,'재무활동','배당금 지급',  2,       0,2),
-- 2월
(2026,2,'영업활동','당기순이익',   1, 9100000,1),
(2026,2,'영업활동','감가상각비',   2,  500000,2),
(2026,2,'영업활동','매출채권 감소',2,  800000,3),
(2026,2,'영업활동','재고자산 감소',2, -200000,4),
(2026,2,'투자활동','유형자산 취득',1,       0,1),
(2026,2,'투자활동','투자자산 처분',2,       0,2),
(2026,2,'재무활동','단기차입금 조달',1,     0,1),
(2026,2,'재무활동','배당금 지급',  2,       0,2),
-- 3월
(2026,3,'영업활동','당기순이익',   1, 7200000,1),
(2026,3,'영업활동','감가상각비',   2,  500000,2),
(2026,3,'영업활동','매출채권 감소',2, -300000,3),
(2026,3,'영업활동','재고자산 감소',2, -100000,4),
(2026,3,'투자활동','유형자산 취득',1,-3200000,1),
(2026,3,'투자활동','투자자산 처분',2,       0,2),
(2026,3,'재무활동','단기차입금 조달',1,     0,1),
(2026,3,'재무활동','배당금 지급',  2,       0,2);
