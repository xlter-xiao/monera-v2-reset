import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const assetsTable = sqliteTable(
  'assets',
  {
    id: text('id').primaryKey(),
    ownerScopeId: text('owner_scope_id').notNull(),
    assetType: text('asset_type').notNull(),
    name: text('name').notNull(),
    currencyCode: text('currency_code').notNull().default('IDR'),
    initialBalanceMinor: integer('initial_balance_minor').notNull().default(0),
    cachedBalanceMinor: integer('cached_balance_minor').notNull().default(0),
    creditLimitMinor: integer('credit_limit_minor'),
    billingDay: integer('billing_day'),
    dueDay: integer('due_day'),
    targetAmountMinor: integer('target_amount_minor'),
    targetDate: text('target_date'),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    syncVersion: integer('sync_version').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    serverUpdatedAt: text('server_updated_at'),
    deletedAt: text('deleted_at'),
  },
  (table) => [
    check(
      'asset_type_fixed_6',
      sql`${table.assetType} IN ('WALLET','BUSINESS_POS','CREDIT_PAYLATER','SAVING_JAR','DEBT_CREDIT','INVESTMENT')`
    ),
    index('idx_assets_scope').on(table.ownerScopeId),
  ]
);

export const categoriesTable = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
    ownerScopeId: text('owner_scope_id').notNull(),
    name: text('name').notNull(),
    kind: text('kind').notNull(),
    iconKey: text('icon_key').notNull(),
    colorToken: text('color_token').notNull(),
    isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    syncVersion: integer('sync_version').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    serverUpdatedAt: text('server_updated_at'),
    deletedAt: text('deleted_at'),
  },
  (table) => [
    check('category_kind_check', sql`${table.kind} IN ('INCOME','EXPENSE')`),
    index('idx_categories_scope').on(table.ownerScopeId),
  ]
);

export const transactionsTable = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    ownerScopeId: text('owner_scope_id').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    txKind: text('tx_kind').notNull(),
    adjustmentDirection: text('adjustment_direction'),
    amountMinor: integer('amount_minor').notNull(),
    currencyCode: text('currency_code').notNull().default('IDR'),
    assetId: text('asset_id')
      .notNull()
      .references(() => assetsTable.id),
    counterpartyAssetId: text('counterparty_asset_id').references(() => assetsTable.id),
    categoryId: text('category_id').references(() => categoriesTable.id),
    note: text('note'),
    occurredAt: text('occurred_at').notNull(),
    reversesTxId: text('reverses_tx_id'),
    status: text('status').notNull().default('POSTED'),
    syncVersion: integer('sync_version').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    serverUpdatedAt: text('server_updated_at'),
  },
  (table) => [
    check('tx_amount_positive', sql`${table.amountMinor} > 0`),
    check(
      'tx_kind_check',
      sql`${table.txKind} IN ('INCOME','EXPENSE','TRANSFER','REVERSAL','ADJUSTMENT')`
    ),
    check('tx_status_check', sql`${table.status} IN ('POSTED','REVERSED')`),
    uniqueIndex('uq_tx_scope_idempotency').on(table.ownerScopeId, table.idempotencyKey),
    index('idx_tx_scope_occurred').on(table.ownerScopeId, table.occurredAt),
    index('idx_tx_asset_occurred').on(table.assetId, table.occurredAt),
    index('idx_tx_category_occurred').on(table.categoryId, table.occurredAt),
  ]
);

export const budgetsTable = sqliteTable(
  'budgets',
  {
    id: text('id').primaryKey(),
    ownerScopeId: text('owner_scope_id').notNull(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categoriesTable.id),
    periodMonth: text('period_month').notNull(),
    limitMinor: integer('limit_minor').notNull(),
    currencyCode: text('currency_code').notNull().default('IDR'),
    rolloverEnabled: integer('rollover_enabled', { mode: 'boolean' }).notNull().default(false),
    syncVersion: integer('sync_version').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    serverUpdatedAt: text('server_updated_at'),
    deletedAt: text('deleted_at'),
  },
  (table) => [index('idx_budgets_scope_month').on(table.ownerScopeId, table.periodMonth)]
);

export const savingJarsTable = sqliteTable('saving_jars', {
  id: text('id').primaryKey(),
  ownerScopeId: text('owner_scope_id').notNull(),
  linkedAssetId: text('linked_asset_id')
    .notNull()
    .references(() => assetsTable.id),
  title: text('title').notNull(),
  targetMinor: integer('target_minor').notNull(),
  currentMinor: integer('current_minor').notNull().default(0),
  deadlineAt: text('deadline_at'),
  status: text('status').notNull().default('ACTIVE'),
  syncVersion: integer('sync_version').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  serverUpdatedAt: text('server_updated_at'),
  deletedAt: text('deleted_at'),
});

export const debtsCreditsTable = sqliteTable('debts_credits', {
  id: text('id').primaryKey(),
  ownerScopeId: text('owner_scope_id').notNull(),
  linkedAssetId: text('linked_asset_id')
    .notNull()
    .references(() => assetsTable.id),
  direction: text('direction').notNull(),
  personName: text('person_name').notNull(),
  principalMinor: integer('principal_minor').notNull(),
  remainingMinor: integer('remaining_minor').notNull(),
  dueAt: text('due_at'),
  status: text('status').notNull().default('OPEN'),
  syncVersion: integer('sync_version').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  serverUpdatedAt: text('server_updated_at'),
  deletedAt: text('deleted_at'),
});

export const paymentSchedulesTable = sqliteTable('payment_schedules', {
  id: text('id').primaryKey(),
  ownerScopeId: text('owner_scope_id').notNull(),
  title: text('title').notNull(),
  assetId: text('asset_id')
    .notNull()
    .references(() => assetsTable.id),
  categoryId: text('category_id').references(() => categoriesTable.id),
  amountMinor: integer('amount_minor').notNull(),
  frequency: text('frequency').notNull(),
  nextDueAt: text('next_due_at').notNull(),
  autoRemind: integer('auto_remind', { mode: 'boolean' }).notNull().default(true),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  syncVersion: integer('sync_version').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  serverUpdatedAt: text('server_updated_at'),
  deletedAt: text('deleted_at'),
});

export const gamificationStateTable = sqliteTable('gamification_state', {
  id: text('id').primaryKey(),
  ownerScopeId: text('owner_scope_id').notNull(),
  xpTotal: integer('xp_total').notNull().default(0),
  level: integer('level').notNull().default(1),
  currentStreakDays: integer('current_streak_days').notNull().default(0),
  lastLogDate: text('last_log_date'),
  unlockedBadgesJson: text('unlocked_badges_json').notNull().default('[]'),
  syncVersion: integer('sync_version').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  serverUpdatedAt: text('server_updated_at'),
  deletedAt: text('deleted_at'),
});

export const syncStateTable = sqliteTable('sync_state', {
  ownerScopeId: text('owner_scope_id').primaryKey(),
  lastServerCursor: text('last_server_cursor'),
  lastSyncedAt: text('last_synced_at'),
});

export const syncOutboxTable = sqliteTable(
  'sync_outbox',
  {
    id: text('id').primaryKey(),
    ownerScopeId: text('owner_scope_id').notNull(),
    entityTable: text('entity_table').notNull(),
    entityId: text('entity_id').notNull(),
    operation: text('operation').notNull(),
    clientBaseVersion: integer('client_base_version').notNull().default(1),
    payloadJson: text('payload_json').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    retryCount: integer('retry_count').notNull().default(0),
    status: text('status').notNull().default('PENDING'),
    lastErrorCode: text('last_error_code'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [uniqueIndex('uq_outbox_idempotency').on(table.idempotencyKey)]
);
