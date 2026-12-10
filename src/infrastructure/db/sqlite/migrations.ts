import type { SQLiteDatabase } from 'expo-sqlite';

const INITIAL_SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('WALLET','BUSINESS_POS','CREDIT_PAYLATER','SAVING_JAR','DEBT_CREDIT','INVESTMENT')),
  name TEXT NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'IDR',
  initial_balance_minor INTEGER NOT NULL DEFAULT 0,
  cached_balance_minor INTEGER NOT NULL DEFAULT 0,
  credit_limit_minor INTEGER,
  billing_day INTEGER,
  due_day INTEGER,
  target_amount_minor INTEGER,
  target_date TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_assets_scope ON assets(owner_scope_id);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('INCOME','EXPENSE')),
  icon_key TEXT NOT NULL,
  color_token TEXT NOT NULL,
  is_system INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_categories_scope ON categories(owner_scope_id);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  tx_kind TEXT NOT NULL CHECK (tx_kind IN ('INCOME','EXPENSE','TRANSFER','REVERSAL','ADJUSTMENT')),
  adjustment_direction TEXT,
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  currency_code TEXT NOT NULL DEFAULT 'IDR',
  asset_id TEXT NOT NULL REFERENCES assets(id),
  counterparty_asset_id TEXT REFERENCES assets(id),
  category_id TEXT REFERENCES categories(id),
  note TEXT,
  occurred_at TEXT NOT NULL,
  reverses_tx_id TEXT,
  status TEXT NOT NULL DEFAULT 'POSTED' CHECK (status IN ('POSTED','REVERSED')),
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_tx_scope_idempotency ON transactions(owner_scope_id, idempotency_key);
CREATE INDEX IF NOT EXISTS idx_tx_scope_occurred ON transactions(owner_scope_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_tx_asset_occurred ON transactions(asset_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_tx_category_occurred ON transactions(category_id, occurred_at);

CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id),
  period_month TEXT NOT NULL,
  limit_minor INTEGER NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'IDR',
  rollover_enabled INTEGER NOT NULL DEFAULT 0,
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT,
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_budgets_scope_month ON budgets(owner_scope_id, period_month);

CREATE TABLE IF NOT EXISTS saving_jars (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  linked_asset_id TEXT NOT NULL REFERENCES assets(id),
  title TEXT NOT NULL,
  target_minor INTEGER NOT NULL,
  current_minor INTEGER NOT NULL DEFAULT 0,
  deadline_at TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS debts_credits (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  linked_asset_id TEXT NOT NULL REFERENCES assets(id),
  direction TEXT NOT NULL,
  person_name TEXT NOT NULL,
  principal_minor INTEGER NOT NULL,
  remaining_minor INTEGER NOT NULL,
  due_at TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN',
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS payment_schedules (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  title TEXT NOT NULL,
  asset_id TEXT NOT NULL REFERENCES assets(id),
  category_id TEXT REFERENCES categories(id),
  amount_minor INTEGER NOT NULL,
  frequency TEXT NOT NULL,
  next_due_at TEXT NOT NULL,
  auto_remind INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS gamification_state (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  xp_total INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  current_streak_days INTEGER NOT NULL DEFAULT 0,
  last_log_date TEXT,
  unlocked_badges_json TEXT NOT NULL DEFAULT '[]',
  sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  server_updated_at TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS sync_state (
  owner_scope_id TEXT PRIMARY KEY NOT NULL,
  last_server_cursor TEXT,
  last_synced_at TEXT
);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  owner_scope_id TEXT NOT NULL,
  entity_table TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  client_base_version INTEGER NOT NULL DEFAULT 1,
  payload_json TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  retry_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING',
  last_error_code TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_outbox_idempotency ON sync_outbox(idempotency_key);
`;

export async function runSqliteMigrations(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(INITIAL_SCHEMA_SQL);
}
