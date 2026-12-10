-- MONERA Initial PostgreSQL Schema & Row Level Security (SPEC-005 & SPEC-006)
CREATE TYPE public.asset_type_enum AS ENUM (
  'WALLET',
  'BUSINESS_POS',
  'CREDIT_PAYLATER',
  'SAVING_JAR',
  'DEBT_CREDIT',
  'INVESTMENT'
);

CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_type public.asset_type_enum NOT NULL,
  name TEXT NOT NULL,
  currency_code CHAR(3) NOT NULL DEFAULT 'IDR',
  initial_balance_minor BIGINT NOT NULL DEFAULT 0,
  cached_balance_minor BIGINT NOT NULL DEFAULT 0,
  credit_limit_minor BIGINT,
  billing_day INT,
  due_day INT,
  target_amount_minor BIGINT,
  target_date TIMESTAMPTZ,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('INCOME', 'EXPENSE')),
  icon_key TEXT NOT NULL,
  color_token TEXT NOT NULL,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  tx_kind TEXT NOT NULL CHECK (tx_kind IN ('INCOME', 'EXPENSE', 'TRANSFER', 'REVERSAL', 'ADJUSTMENT')),
  adjustment_direction TEXT,
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency_code CHAR(3) NOT NULL DEFAULT 'IDR',
  asset_id UUID NOT NULL REFERENCES public.assets(id),
  counterparty_asset_id UUID REFERENCES public.assets(id),
  category_id UUID REFERENCES public.categories(id),
  note TEXT,
  occurred_at TIMESTAMPTZ NOT NULL,
  reverses_tx_id UUID REFERENCES public.transactions(id),
  status TEXT NOT NULL DEFAULT 'POSTED' CHECK (status IN ('POSTED', 'REVERSED')),
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id),
  period_month TEXT NOT NULL,
  limit_minor BIGINT NOT NULL CHECK (limit_minor > 0),
  currency_code CHAR(3) NOT NULL DEFAULT 'IDR',
  rollover_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.saving_jars (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  linked_asset_id UUID NOT NULL REFERENCES public.assets(id),
  title TEXT NOT NULL,
  target_minor BIGINT NOT NULL CHECK (target_minor > 0),
  current_minor BIGINT NOT NULL DEFAULT 0,
  deadline_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.debts_credits (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  linked_asset_id UUID NOT NULL REFERENCES public.assets(id),
  direction TEXT NOT NULL,
  person_name TEXT NOT NULL,
  principal_minor BIGINT NOT NULL CHECK (principal_minor > 0),
  remaining_minor BIGINT NOT NULL DEFAULT 0,
  due_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'OPEN',
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.payment_schedules (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  asset_id UUID NOT NULL REFERENCES public.assets(id),
  category_id UUID REFERENCES public.categories(id),
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  frequency TEXT NOT NULL,
  next_due_at TIMESTAMPTZ NOT NULL,
  auto_remind BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.gamification_state (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  xp_total INT NOT NULL DEFAULT 0,
  level INT NOT NULL DEFAULT 1,
  current_streak_days INT NOT NULL DEFAULT 0,
  last_log_date TEXT,
  unlocked_badges_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Enable Row Level Security on ALL user tables (DEC-020, SPEC-006)
DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'assets','categories','transactions','budgets',
    'saving_jars','debts_credits','payment_schedules','gamification_state'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);',
      tbl || '_owner_isolation',
      tbl
    );
  END LOOP;
END $$;
