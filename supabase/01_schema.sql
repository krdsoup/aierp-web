-- =============================================
-- AI ERP : 테이블 스키마
-- Supabase SQL Editor 에서 순서대로 실행
-- =============================================

-- 1. 계정과목
CREATE TABLE IF NOT EXISTS accounts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code       varchar(10)  NOT NULL UNIQUE,
  name       varchar(50)  NOT NULL,
  type       varchar(10)  NOT NULL CHECK (type IN ('자산','부채','자본','수익','비용')),
  is_active  boolean      NOT NULL DEFAULT true,
  created_at timestamptz  NOT NULL DEFAULT now()
);

-- 2. 거래처
CREATE TABLE IF NOT EXISTS partners (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code       varchar(20)  NOT NULL UNIQUE,
  name       varchar(100) NOT NULL,
  is_active  boolean      NOT NULL DEFAULT true,
  created_at timestamptz  NOT NULL DEFAULT now()
);

-- 3. 전표 헤더
CREATE TABLE IF NOT EXISTS journals (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_no   varchar(20)  NOT NULL UNIQUE,         -- A202601050001
  journal_date date         NOT NULL,
  type         varchar(10)  NOT NULL CHECK (type IN ('입금','출금','대체')),
  memo         varchar(200),
  writer       varchar(50)  NOT NULL,
  status       varchar(10)  NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending','approved','rejected')),
  approved_at  date,
  approved_by  varchar(50),
  created_at   timestamptz  NOT NULL DEFAULT now(),
  updated_at   timestamptz  NOT NULL DEFAULT now()
);

-- 4. 전표 라인 (차대변)
CREATE TABLE IF NOT EXISTS journal_lines (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_id uuid         NOT NULL REFERENCES journals(id) ON DELETE CASCADE,
  side       varchar(6)   NOT NULL CHECK (side IN ('debit','credit')),
  account_id uuid         NOT NULL REFERENCES accounts(id),
  partner_id uuid         REFERENCES partners(id),
  amount     bigint       NOT NULL CHECK (amount >= 0),
  created_at timestamptz  NOT NULL DEFAULT now()
);

-- 5. 현금흐름 항목
CREATE TABLE IF NOT EXISTS cashflow_items (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year       smallint     NOT NULL,
  month      smallint     NOT NULL CHECK (month BETWEEN 1 AND 12),
  activity   varchar(10)  NOT NULL CHECK (activity IN ('영업활동','투자활동','재무활동')),
  label      varchar(100) NOT NULL,
  level      smallint     NOT NULL DEFAULT 2 CHECK (level IN (1,2)),
  amount     bigint       NOT NULL DEFAULT 0,
  sort_order smallint     NOT NULL DEFAULT 0,
  created_at timestamptz  NOT NULL DEFAULT now()
);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_journals_date   ON journals(journal_date);
CREATE INDEX IF NOT EXISTS idx_journals_status ON journals(status);
CREATE INDEX IF NOT EXISTS idx_jlines_journal  ON journal_lines(journal_id);
CREATE INDEX IF NOT EXISTS idx_cf_year_month   ON cashflow_items(year, month);

-- updated_at 자동 갱신 함수
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE OR REPLACE TRIGGER trg_journals_updated
  BEFORE UPDATE ON journals
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
