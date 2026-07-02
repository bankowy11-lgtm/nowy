-- ================================================================
-- Portfolio AI Pro 2.0 — Initial Database Schema
-- Migration: 001_initial_schema
-- ================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";    -- fuzzy search
CREATE EXTENSION IF NOT EXISTS "btree_gin";  -- composite GIN indexes

-- ─── ENUMS ──────────────────────────────────────────────────────

CREATE TYPE asset_class AS ENUM (
  'stocks', 'etf', 'bonds', 'crypto', 'commodities', 'cash', 'realestate', 'funds'
);

CREATE TYPE transaction_type AS ENUM (
  'buy', 'sell', 'dividend', 'split', 'merger', 'rights'
);

CREATE TYPE alert_type AS ENUM (
  'price_above', 'price_below', 'takeprofit', 'stoploss',
  'earnings', 'dividend', 'ai_recommendation'
);

CREATE TYPE import_source AS ENUM (
  'csv', 'excel', 'pdf', 'ocr', 'paste', 'manual'
);

CREATE TYPE health_status AS ENUM (
  'excellent', 'good', 'fair', 'poor', 'critical'
);

CREATE TYPE ai_risk AS ENUM ('high', 'medium', 'low');
CREATE TYPE ai_potential AS ENUM ('high', 'medium', 'low');

-- ─── USER SETTINGS ──────────────────────────────────────────────

CREATE TABLE user_settings (
  user_id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme           TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light','system')),
  accent_color    TEXT NOT NULL DEFAULT 'blue',
  base_currency   TEXT NOT NULL DEFAULT 'PLN',
  language        TEXT NOT NULL DEFAULT 'pl' CHECK (language IN ('pl','en')),
  benchmark_index TEXT NOT NULL DEFAULT 'WIG20',
  notifications   JSONB NOT NULL DEFAULT '{"priceAlerts":true,"dividendAlerts":true,"aiRecommendations":true,"weeklyReport":false}',
  display         JSONB NOT NULL DEFAULT '{"showCents":true,"showPercentages":true,"compactNumbers":false,"animationsEnabled":true}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── PORTFOLIOS ─────────────────────────────────────────────────

CREATE TABLE portfolios (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  base_currency   TEXT NOT NULL DEFAULT 'PLN',
  version         INTEGER NOT NULL DEFAULT 1,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_portfolios_user_id ON portfolios(user_id);
CREATE INDEX idx_portfolios_active ON portfolios(user_id, is_active);

-- ─── POSITIONS ──────────────────────────────────────────────────

CREATE TABLE positions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  portfolio_id    UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Identification
  ticker          TEXT NOT NULL,
  name            TEXT NOT NULL,
  logo_url        TEXT,
  isin            TEXT,

  -- Classification
  asset_class     asset_class NOT NULL DEFAULT 'stocks',
  sector          TEXT NOT NULL DEFAULT 'Unknown',
  industry        TEXT NOT NULL DEFAULT 'Unknown',
  country         TEXT NOT NULL DEFAULT 'Unknown',
  exchange        TEXT NOT NULL DEFAULT 'OTHER',
  currency        TEXT NOT NULL DEFAULT 'PLN',

  -- Transaction data
  quantity        NUMERIC(18, 8) NOT NULL DEFAULT 0,
  average_price   NUMERIC(18, 4) NOT NULL DEFAULT 0,
  total_cost      NUMERIC(18, 2) NOT NULL DEFAULT 0,

  -- AI scoring
  ai_score        INTEGER CHECK (ai_score BETWEEN 0 AND 100),
  ai_potential    ai_potential,
  ai_risk         ai_risk,
  ai_summary      TEXT,
  ai_updated_at   TIMESTAMPTZ,

  -- Meta
  notes           TEXT,
  tags            TEXT[] DEFAULT '{}',
  added_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Ensure one position per ticker per portfolio
  CONSTRAINT uq_portfolio_ticker UNIQUE (portfolio_id, ticker)
);

CREATE INDEX idx_positions_portfolio ON positions(portfolio_id);
CREATE INDEX idx_positions_user ON positions(user_id);
CREATE INDEX idx_positions_ticker ON positions(ticker);
CREATE INDEX idx_positions_sector ON positions(sector);
CREATE INDEX idx_positions_country ON positions(country);
CREATE INDEX idx_positions_trgm ON positions USING GIN (ticker gin_trgm_ops, name gin_trgm_ops);

-- ─── TRANSACTIONS ────────────────────────────────────────────────

CREATE TABLE transactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  position_id     UUID REFERENCES positions(id) ON DELETE SET NULL,
  portfolio_id    UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  type            transaction_type NOT NULL,
  ticker          TEXT NOT NULL,
  date            DATE NOT NULL,
  quantity        NUMERIC(18, 8) NOT NULL,
  price           NUMERIC(18, 4) NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'PLN',
  fx_rate         NUMERIC(12, 6) NOT NULL DEFAULT 1,
  commission      NUMERIC(12, 4) NOT NULL DEFAULT 0,
  total_pln       NUMERIC(18, 2) NOT NULL,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  import_session_id UUID
);

CREATE INDEX idx_transactions_portfolio ON transactions(portfolio_id);
CREATE INDEX idx_transactions_position ON transactions(position_id);
CREATE INDEX idx_transactions_ticker ON transactions(ticker);
CREATE INDEX idx_transactions_date ON transactions(date);
CREATE INDEX idx_transactions_type ON transactions(type);

-- ─── PORTFOLIO SNAPSHOTS ──────────────────────────────────────

CREATE TABLE portfolio_snapshots (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  portfolio_id            UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id                 UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date                    DATE NOT NULL,
  total_value             NUMERIC(18, 2) NOT NULL,
  total_cost              NUMERIC(18, 2) NOT NULL,
  gain_loss               NUMERIC(18, 2) NOT NULL,
  gain_loss_percent       NUMERIC(10, 6) NOT NULL,
  dividends_cumulative    NUMERIC(18, 2) NOT NULL DEFAULT 0,
  metrics                 JSONB,          -- cached full metrics
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_snapshot_date UNIQUE (portfolio_id, date)
);

CREATE INDEX idx_snapshots_portfolio ON portfolio_snapshots(portfolio_id, date);

-- ─── DIVIDEND EVENTS ──────────────────────────────────────────

CREATE TABLE dividend_events (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  position_id     UUID REFERENCES positions(id) ON DELETE SET NULL,
  portfolio_id    UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ticker          TEXT NOT NULL,
  ex_date         DATE NOT NULL,
  pay_date        DATE,
  amount          NUMERIC(12, 6) NOT NULL,  -- per share
  amount_pln      NUMERIC(12, 4) NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'PLN',
  type            TEXT NOT NULL DEFAULT 'regular',
  quantity        NUMERIC(18, 8) NOT NULL,
  total_pln       NUMERIC(12, 2) NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dividends_portfolio ON dividend_events(portfolio_id);
CREATE INDEX idx_dividends_ticker ON dividend_events(ticker);
CREATE INDEX idx_dividends_ex_date ON dividend_events(ex_date);

-- ─── ALERTS ───────────────────────────────────────────────────

CREATE TABLE alerts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  portfolio_id    UUID REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ticker          TEXT,
  type            alert_type NOT NULL,
  threshold       NUMERIC(18, 4),
  message         TEXT NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_triggered    BOOLEAN NOT NULL DEFAULT FALSE,
  triggered_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_user ON alerts(user_id, is_active);
CREATE INDEX idx_alerts_ticker ON alerts(ticker);

-- ─── WATCHLIST ────────────────────────────────────────────────

CREATE TABLE watchlist_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ticker          TEXT NOT NULL,
  name            TEXT NOT NULL,
  logo_url        TEXT,
  target_price    NUMERIC(18, 4),
  notes           TEXT,
  ai_score        INTEGER CHECK (ai_score BETWEEN 0 AND 100),
  added_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_watchlist_ticker UNIQUE (user_id, ticker)
);

CREATE INDEX idx_watchlist_user ON watchlist_items(user_id);

-- ─── AI ANALYSES ──────────────────────────────────────────────

CREATE TABLE ai_analyses (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  portfolio_id    UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  generated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  model           TEXT NOT NULL DEFAULT 'claude-sonnet-4-6',
  overall_score   INTEGER NOT NULL,
  summary         TEXT NOT NULL,
  health_status   health_status NOT NULL,
  risks           JSONB NOT NULL DEFAULT '[]',
  opportunities   JSONB NOT NULL DEFAULT '[]',
  recommendations JSONB NOT NULL DEFAULT '[]',
  concentration_issues JSONB NOT NULL DEFAULT '[]',
  position_scores JSONB NOT NULL DEFAULT '[]',
  rebalancing_suggestion JSONB,
  raw_report      TEXT NOT NULL,
  tokens_used     INTEGER
);

CREATE INDEX idx_ai_analyses_portfolio ON ai_analyses(portfolio_id, generated_at DESC);

-- ─── AI CHAT MESSAGES ─────────────────────────────────────────

CREATE TABLE ai_chat_messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  portfolio_id    UUID REFERENCES portfolios(id) ON DELETE SET NULL,
  role            TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content         TEXT NOT NULL,
  timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  session_id      UUID NOT NULL DEFAULT uuid_generate_v4()
);

CREATE INDEX idx_chat_user_session ON ai_chat_messages(user_id, session_id, timestamp);

-- ─── IMPORT SESSIONS ──────────────────────────────────────────

CREATE TABLE import_sessions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  portfolio_id    UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source          import_source NOT NULL,
  file_name       TEXT,
  imported_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  rows_total      INTEGER NOT NULL DEFAULT 0,
  rows_imported   INTEGER NOT NULL DEFAULT 0,
  rows_skipped    INTEGER NOT NULL DEFAULT 0,
  errors          JSONB NOT NULL DEFAULT '[]',
  preview         JSONB
);

CREATE INDEX idx_imports_portfolio ON import_sessions(portfolio_id, imported_at DESC);

-- ─── FX RATES CACHE ───────────────────────────────────────────

CREATE TABLE fx_rates (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_currency   TEXT NOT NULL,
  to_currency     TEXT NOT NULL,
  rate            NUMERIC(18, 8) NOT NULL,
  date            DATE NOT NULL,
  source          TEXT NOT NULL DEFAULT 'nbp',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_fx_rate_date UNIQUE (from_currency, to_currency, date)
);

CREATE INDEX idx_fx_rates_pair ON fx_rates(from_currency, to_currency, date DESC);

-- ─── MARKET QUOTES CACHE ──────────────────────────────────────

CREATE TABLE market_quotes (
  ticker          TEXT PRIMARY KEY,
  name            TEXT,
  price           NUMERIC(18, 4),
  previous_close  NUMERIC(18, 4),
  change          NUMERIC(18, 4),
  change_percent  NUMERIC(10, 6),
  volume          BIGINT,
  market_cap      NUMERIC(24, 2),
  currency        TEXT NOT NULL DEFAULT 'PLN',
  exchange        TEXT,
  sector          TEXT,
  industry        TEXT,
  country         TEXT,
  logo_url        TEXT,
  dividend_yield  NUMERIC(8, 6),
  pe_ratio        NUMERIC(10, 2),
  last_updated    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── RLS POLICIES ─────────────────────────────────────────────

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE dividend_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_sessions ENABLE ROW LEVEL SECURITY;

-- Helper: current user owns the row
CREATE OR REPLACE FUNCTION owns_row(row_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT auth.uid() = row_user_id;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Apply user-scoped policies for all tables
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'user_settings','portfolios','positions','transactions',
    'portfolio_snapshots','dividend_events','alerts','watchlist_items',
    'ai_analyses','ai_chat_messages','import_sessions'
  ]
  LOOP
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR ALL USING (owns_row(user_id)) WITH CHECK (owns_row(user_id))',
      'rls_' || t || '_owner', t
    );
  END LOOP;
END $$;

-- fx_rates and market_quotes are readable by all authenticated users
ALTER TABLE fx_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY fx_rates_read ON fx_rates FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY market_quotes_read ON market_quotes FOR SELECT USING (auth.role() = 'authenticated');

-- ─── FUNCTIONS & TRIGGERS ─────────────────────────────────────

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_portfolios_updated_at   BEFORE UPDATE ON portfolios   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_positions_updated_at    BEFORE UPDATE ON positions    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-create user settings on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_settings (user_id) VALUES (NEW.id)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_new_user
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Increment portfolio version on position/transaction change
CREATE OR REPLACE FUNCTION increment_portfolio_version()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE portfolios SET version = version + 1 WHERE id = NEW.portfolio_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_increment_version_on_import
  AFTER INSERT ON import_sessions
  FOR EACH ROW EXECUTE FUNCTION increment_portfolio_version();
