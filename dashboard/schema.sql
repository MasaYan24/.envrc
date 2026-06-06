-- ====================================================
-- 家計ダッシュボード Supabase スキーマ
-- Supabase の SQL Editor で実行してください
-- ====================================================

-- 取引データテーブル
CREATE TABLE IF NOT EXISTS transactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_date DATE NOT NULL,
  transaction_type VARCHAR(1) NOT NULL,   -- '1'=入金, '2'=出金
  amount       INTEGER NOT NULL,
  remarks      TEXT NOT NULL DEFAULT '',
  balance      INTEGER NOT NULL DEFAULT 0,
  item_key     TEXT UNIQUE NOT NULL,       -- 重複防止キー
  category     VARCHAR(50),
  source_type  VARCHAR(20) NOT NULL DEFAULT 'bank',  -- 'bank' | 'credit_card'
  bank_name    VARCHAR(100),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(transaction_type);

-- LINEユーザーテーブル（リマインド送信先）
CREATE TABLE IF NOT EXISTS line_users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_user_id TEXT UNIQUE NOT NULL,
  display_name TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security: 認証不要（アプリ側でパスワード管理）
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE line_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_all_transactions" ON transactions FOR ALL USING (true);
CREATE POLICY "allow_all_line_users"   ON line_users   FOR ALL USING (true);
