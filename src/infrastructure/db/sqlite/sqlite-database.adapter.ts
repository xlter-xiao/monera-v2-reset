import { and, desc, eq, like, sql } from 'drizzle-orm';
import { drizzle, ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync, SQLiteDatabase } from 'expo-sqlite';

import {
  DatabasePort,
  MonthlySummary,
  TransactionContext,
  TransactionFilter,
} from '../../../core/ports/database.port';
import {
  AssetEntity,
  AssetType,
  BudgetEntity,
  CategoryEntity,
  CategoryKind,
  CurrencyCode,
  DebtCreditEntity,
  DebtDirection,
  DebtStatus,
  GamificationStateEntity,
  OutboxOperation,
  OutboxStatus,
  OwnerScopeId,
  PaymentScheduleEntity,
  SavingJarEntity,
  SavingJarStatus,
  ScheduleFrequency,
  SyncOutboxItem,
  SyncStateEntity,
  TransactionEntity,
  TxKind,
  TxStatus,
} from '../../../core/types/domain.types';
import { runSqliteMigrations } from './migrations';
import * as schema from './schema';

type DrizzleDb = ExpoSQLiteDatabase<typeof schema>;

function asDb(active: DrizzleDb, tx?: TransactionContext): DrizzleDb {
  return (tx as unknown as DrizzleDb | undefined) ?? active;
}

export class SqliteDatabaseAdapter implements DatabasePort {
  private readonly rawDb: SQLiteDatabase;
  private readonly db: DrizzleDb;

  constructor(dbName = 'monera.db') {
    this.rawDb = openDatabaseSync(dbName);
    this.db = drizzle(this.rawDb, { schema });
  }

  async initialize(): Promise<void> {
    await runSqliteMigrations(this.rawDb);
  }

  async runInTransaction<T>(fn: (tx: TransactionContext) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => fn(tx as unknown as TransactionContext));
  }

  async migrateLocalScopeToUser(newScopeId: OwnerScopeId): Promise<void> {
    await this.runInTransaction(async (txCtx) => {
      const conn = asDb(this.db, txCtx);
      await conn
        .update(schema.assetsTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.assetsTable.ownerScopeId, 'local'));
      await conn
        .update(schema.categoriesTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.categoriesTable.ownerScopeId, 'local'));
      await conn
        .update(schema.transactionsTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.transactionsTable.ownerScopeId, 'local'));
      await conn
        .update(schema.budgetsTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.budgetsTable.ownerScopeId, 'local'));
      await conn
        .update(schema.savingJarsTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.savingJarsTable.ownerScopeId, 'local'));
      await conn
        .update(schema.debtsCreditsTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.debtsCreditsTable.ownerScopeId, 'local'));
      await conn
        .update(schema.paymentSchedulesTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.paymentSchedulesTable.ownerScopeId, 'local'));
      await conn
        .update(schema.gamificationStateTable)
        .set({ ownerScopeId: newScopeId })
        .where(eq(schema.gamificationStateTable.ownerScopeId, 'local'));
      await this.outbox.reassignLocalScope(newScopeId, txCtx);
    });
  }

  async purgeScopeData(scopeId: OwnerScopeId): Promise<void> {
    await this.runInTransaction(async (txCtx) => {
      const conn = asDb(this.db, txCtx);
      await conn.delete(schema.syncOutboxTable).where(eq(schema.syncOutboxTable.ownerScopeId, scopeId));
      await conn.delete(schema.syncStateTable).where(eq(schema.syncStateTable.ownerScopeId, scopeId));
      await conn
        .delete(schema.gamificationStateTable)
        .where(eq(schema.gamificationStateTable.ownerScopeId, scopeId));
      await conn
        .delete(schema.paymentSchedulesTable)
        .where(eq(schema.paymentSchedulesTable.ownerScopeId, scopeId));
      await conn.delete(schema.debtsCreditsTable).where(eq(schema.debtsCreditsTable.ownerScopeId, scopeId));
      await conn.delete(schema.savingJarsTable).where(eq(schema.savingJarsTable.ownerScopeId, scopeId));
      await conn.delete(schema.budgetsTable).where(eq(schema.budgetsTable.ownerScopeId, scopeId));
      await conn.delete(schema.transactionsTable).where(eq(schema.transactionsTable.ownerScopeId, scopeId));
      await conn.delete(schema.categoriesTable).where(eq(schema.categoriesTable.ownerScopeId, scopeId));
      await conn.delete(schema.assetsTable).where(eq(schema.assetsTable.ownerScopeId, scopeId));
    });
  }

  assets = {
    listByScope: async (scopeId: OwnerScopeId, includeArchived = false): Promise<AssetEntity[]> => {
      const cond = includeArchived
        ? eq(schema.assetsTable.ownerScopeId, scopeId)
        : and(eq(schema.assetsTable.ownerScopeId, scopeId), eq(schema.assetsTable.isArchived, false));
      const rows = await this.db.select().from(schema.assetsTable).where(cond);
      return rows.map(mapAssetRow);
    },
    listByType: async (scopeId: OwnerScopeId, assetType: AssetType): Promise<AssetEntity[]> => {
      const rows = await this.db
        .select()
        .from(schema.assetsTable)
        .where(
          and(
            eq(schema.assetsTable.ownerScopeId, scopeId),
            eq(schema.assetsTable.assetType, assetType),
            eq(schema.assetsTable.isArchived, false)
          )
        );
      return rows.map(mapAssetRow);
    },
    findById: async (scopeId: OwnerScopeId, id: string): Promise<AssetEntity | null> => {
      const rows = await this.db
        .select()
        .from(schema.assetsTable)
        .where(and(eq(schema.assetsTable.ownerScopeId, scopeId), eq(schema.assetsTable.id, id)))
        .limit(1);
      return rows[0] ? mapAssetRow(rows[0]) : null;
    },
    upsert: async (asset: AssetEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.assetsTable)
        .values({
          id: asset.id,
          ownerScopeId: asset.ownerScopeId,
          assetType: asset.assetType,
          name: asset.name,
          currencyCode: asset.currencyCode,
          initialBalanceMinor: asset.initialBalanceMinor,
          cachedBalanceMinor: asset.cachedBalanceMinor,
          creditLimitMinor: asset.creditLimitMinor,
          billingDay: asset.billingDay,
          dueDay: asset.dueDay,
          targetAmountMinor: asset.targetAmountMinor,
          targetDate: asset.targetDate,
          isArchived: asset.isArchived,
          syncVersion: asset.syncVersion,
          createdAt: asset.createdAt,
          updatedAt: asset.updatedAt,
          serverUpdatedAt: asset.serverUpdatedAt,
          deletedAt: asset.deletedAt,
        })
        .onConflictDoUpdate({
          target: schema.assetsTable.id,
          set: {
            name: asset.name,
            cachedBalanceMinor: asset.cachedBalanceMinor,
            creditLimitMinor: asset.creditLimitMinor,
            billingDay: asset.billingDay,
            dueDay: asset.dueDay,
            targetAmountMinor: asset.targetAmountMinor,
            targetDate: asset.targetDate,
            isArchived: asset.isArchived,
            syncVersion: asset.syncVersion,
            updatedAt: asset.updatedAt,
            serverUpdatedAt: asset.serverUpdatedAt,
            deletedAt: asset.deletedAt,
          },
        });
    },
    updateCachedBalance: async (
      scopeId: OwnerScopeId,
      assetId: string,
      newBalanceMinor: number,
      updatedAt: string,
      tx?: TransactionContext
    ): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .update(schema.assetsTable)
        .set({ cachedBalanceMinor: newBalanceMinor, updatedAt })
        .where(and(eq(schema.assetsTable.ownerScopeId, scopeId), eq(schema.assetsTable.id, assetId)));
    },
  };

  categories = {
    listByScope: async (scopeId: OwnerScopeId, kind?: CategoryKind): Promise<CategoryEntity[]> => {
      const cond = kind
        ? and(eq(schema.categoriesTable.ownerScopeId, scopeId), eq(schema.categoriesTable.kind, kind))
        : eq(schema.categoriesTable.ownerScopeId, scopeId);
      const rows = await this.db.select().from(schema.categoriesTable).where(cond);
      return rows.map((r) => ({
        ...r,
        kind: r.kind as CategoryKind,
      }));
    },
    findById: async (scopeId: OwnerScopeId, id: string): Promise<CategoryEntity | null> => {
      const rows = await this.db
        .select()
        .from(schema.categoriesTable)
        .where(and(eq(schema.categoriesTable.ownerScopeId, scopeId), eq(schema.categoriesTable.id, id)))
        .limit(1);
      return rows[0] ? { ...rows[0], kind: rows[0].kind as CategoryKind } : null;
    },
    upsert: async (category: CategoryEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.categoriesTable)
        .values(category)
        .onConflictDoUpdate({
          target: schema.categoriesTable.id,
          set: {
            name: category.name,
            iconKey: category.iconKey,
            colorToken: category.colorToken,
            sortOrder: category.sortOrder,
            syncVersion: category.syncVersion,
            updatedAt: category.updatedAt,
            deletedAt: category.deletedAt,
          },
        });
    },
  };

  transactions = {
    listByScope: async (
      scopeId: OwnerScopeId,
      filter?: TransactionFilter
    ): Promise<TransactionEntity[]> => {
      const conditions = [eq(schema.transactionsTable.ownerScopeId, scopeId)];
      if (filter?.assetId) conditions.push(eq(schema.transactionsTable.assetId, filter.assetId));
      if (filter?.categoryId) conditions.push(eq(schema.transactionsTable.categoryId, filter.categoryId));
      if (filter?.monthPrefix) {
        conditions.push(like(schema.transactionsTable.occurredAt, `${filter.monthPrefix}%`));
      }
      const rows = await this.db
        .select()
        .from(schema.transactionsTable)
        .where(and(...conditions))
        .orderBy(desc(schema.transactionsTable.occurredAt))
        .limit(filter?.limit ?? 100)
        .offset(filter?.offset ?? 0);
      return rows.map(mapTxRow);
    },
    findById: async (scopeId: OwnerScopeId, id: string): Promise<TransactionEntity | null> => {
      const rows = await this.db
        .select()
        .from(schema.transactionsTable)
        .where(and(eq(schema.transactionsTable.ownerScopeId, scopeId), eq(schema.transactionsTable.id, id)))
        .limit(1);
      return rows[0] ? mapTxRow(rows[0]) : null;
    },
    findByIdempotencyKey: async (
      scopeId: OwnerScopeId,
      key: string
    ): Promise<TransactionEntity | null> => {
      const rows = await this.db
        .select()
        .from(schema.transactionsTable)
        .where(
          and(
            eq(schema.transactionsTable.ownerScopeId, scopeId),
            eq(schema.transactionsTable.idempotencyKey, key)
          )
        )
        .limit(1);
      return rows[0] ? mapTxRow(rows[0]) : null;
    },
    insertLedger: async (txRecord: TransactionEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.transactionsTable)
        .values(txRecord)
        .onConflictDoNothing({ target: [schema.transactionsTable.ownerScopeId, schema.transactionsTable.idempotencyKey] });
    },
    markReversed: async (
      scopeId: OwnerScopeId,
      originalTxId: string,
      updatedAt: string,
      tx?: TransactionContext
    ): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .update(schema.transactionsTable)
        .set({ status: 'REVERSED', updatedAt })
        .where(
          and(
            eq(schema.transactionsTable.ownerScopeId, scopeId),
            eq(schema.transactionsTable.id, originalTxId)
          )
        );
    },
    getMonthlySummary: async (scopeId: OwnerScopeId, monthPrefix: string): Promise<MonthlySummary> => {
      const rows = await this.db
        .select({
          txKind: schema.transactionsTable.txKind,
          categoryId: schema.transactionsTable.categoryId,
          total: sql<number>`COALESCE(SUM(${schema.transactionsTable.amountMinor}), 0)`,
        })
        .from(schema.transactionsTable)
        .where(
          and(
            eq(schema.transactionsTable.ownerScopeId, scopeId),
            eq(schema.transactionsTable.status, 'POSTED'),
            like(schema.transactionsTable.occurredAt, `${monthPrefix}%`)
          )
        )
        .groupBy(schema.transactionsTable.txKind, schema.transactionsTable.categoryId);

      let incomeMinor = 0;
      let expenseMinor = 0;
      const byCategoryMap = new Map<string | null, number>();

      for (const row of rows) {
        if (row.txKind === 'INCOME') {
          incomeMinor += Number(row.total);
        } else if (row.txKind === 'EXPENSE') {
          const amt = Number(row.total);
          expenseMinor += amt;
          byCategoryMap.set(row.categoryId, (byCategoryMap.get(row.categoryId) ?? 0) + amt);
        }
      }

      return {
        incomeMinor,
        expenseMinor,
        byCategory: Array.from(byCategoryMap.entries()).map(([categoryId, totalMinor]) => ({
          categoryId,
          totalMinor,
        })),
      };
    },
  };

  budgets = {
    listByMonth: async (scopeId: OwnerScopeId, periodMonth: string): Promise<BudgetEntity[]> => {
      const cond = periodMonth
        ? and(
            eq(schema.budgetsTable.ownerScopeId, scopeId),
            eq(schema.budgetsTable.periodMonth, periodMonth)
          )
        : eq(schema.budgetsTable.ownerScopeId, scopeId);
      const rows = await this.db.select().from(schema.budgetsTable).where(cond);
      return rows.map((r) => ({ ...r, currencyCode: r.currencyCode as CurrencyCode }));
    },
    upsert: async (budget: BudgetEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.budgetsTable)
        .values(budget)
        .onConflictDoUpdate({
          target: schema.budgetsTable.id,
          set: {
            limitMinor: budget.limitMinor,
            rolloverEnabled: budget.rolloverEnabled,
            syncVersion: budget.syncVersion,
            updatedAt: budget.updatedAt,
            deletedAt: budget.deletedAt,
          },
        });
    },
  };

  savingJars = {
    listByScope: async (scopeId: OwnerScopeId): Promise<SavingJarEntity[]> => {
      const rows = await this.db
        .select()
        .from(schema.savingJarsTable)
        .where(eq(schema.savingJarsTable.ownerScopeId, scopeId));
      return rows.map((r) => ({ ...r, status: r.status as SavingJarStatus }));
    },
    upsert: async (jar: SavingJarEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.savingJarsTable)
        .values(jar)
        .onConflictDoUpdate({
          target: schema.savingJarsTable.id,
          set: {
            title: jar.title,
            targetMinor: jar.targetMinor,
            currentMinor: jar.currentMinor,
            deadlineAt: jar.deadlineAt,
            status: jar.status,
            syncVersion: jar.syncVersion,
            updatedAt: jar.updatedAt,
            deletedAt: jar.deletedAt,
          },
        });
    },
  };

  debtsCredits = {
    listByScope: async (scopeId: OwnerScopeId): Promise<DebtCreditEntity[]> => {
      const rows = await this.db
        .select()
        .from(schema.debtsCreditsTable)
        .where(eq(schema.debtsCreditsTable.ownerScopeId, scopeId));
      return rows.map((r) => ({
        ...r,
        direction: r.direction as DebtDirection,
        status: r.status as DebtStatus,
      }));
    },
    upsert: async (record: DebtCreditEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.debtsCreditsTable)
        .values(record)
        .onConflictDoUpdate({
          target: schema.debtsCreditsTable.id,
          set: {
            remainingMinor: record.remainingMinor,
            status: record.status,
            dueAt: record.dueAt,
            syncVersion: record.syncVersion,
            updatedAt: record.updatedAt,
            deletedAt: record.deletedAt,
          },
        });
    },
  };

  paymentSchedules = {
    listActive: async (scopeId: OwnerScopeId): Promise<PaymentScheduleEntity[]> => {
      const rows = await this.db
        .select()
        .from(schema.paymentSchedulesTable)
        .where(
          and(
            eq(schema.paymentSchedulesTable.ownerScopeId, scopeId),
            eq(schema.paymentSchedulesTable.isActive, true)
          )
        );
      return rows.map((r) => ({ ...r, frequency: r.frequency as ScheduleFrequency }));
    },
    upsert: async (schedule: PaymentScheduleEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.paymentSchedulesTable)
        .values(schedule)
        .onConflictDoUpdate({
          target: schema.paymentSchedulesTable.id,
          set: {
            title: schedule.title,
            amountMinor: schedule.amountMinor,
            nextDueAt: schedule.nextDueAt,
            isActive: schedule.isActive,
            syncVersion: schedule.syncVersion,
            updatedAt: schedule.updatedAt,
            deletedAt: schedule.deletedAt,
          },
        });
    },
  };

  gamification = {
    getByScope: async (scopeId: OwnerScopeId): Promise<GamificationStateEntity | null> => {
      const rows = await this.db
        .select()
        .from(schema.gamificationStateTable)
        .where(eq(schema.gamificationStateTable.ownerScopeId, scopeId))
        .limit(1);
      return rows[0] ?? null;
    },
    upsert: async (state: GamificationStateEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.gamificationStateTable)
        .values(state)
        .onConflictDoUpdate({
          target: schema.gamificationStateTable.id,
          set: {
            xpTotal: state.xpTotal,
            level: state.level,
            currentStreakDays: state.currentStreakDays,
            lastLogDate: state.lastLogDate,
            unlockedBadgesJson: state.unlockedBadgesJson,
            syncVersion: state.syncVersion,
            updatedAt: state.updatedAt,
          },
        });
    },
  };

  syncState = {
    get: async (scopeId: OwnerScopeId): Promise<SyncStateEntity | null> => {
      const rows = await this.db
        .select()
        .from(schema.syncStateTable)
        .where(eq(schema.syncStateTable.ownerScopeId, scopeId))
        .limit(1);
      return rows[0] ?? null;
    },
    upsert: async (state: SyncStateEntity, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .insert(schema.syncStateTable)
        .values(state)
        .onConflictDoUpdate({
          target: schema.syncStateTable.ownerScopeId,
          set: {
            lastServerCursor: state.lastServerCursor,
            lastSyncedAt: state.lastSyncedAt,
          },
        });
    },
  };

  outbox = {
    enqueue: async (item: SyncOutboxItem, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn.insert(schema.syncOutboxTable).values(item).onConflictDoNothing();
    },
    listPending: async (scopeId: OwnerScopeId, limit = 50): Promise<SyncOutboxItem[]> => {
      const rows = await this.db
        .select()
        .from(schema.syncOutboxTable)
        .where(
          and(
            eq(schema.syncOutboxTable.ownerScopeId, scopeId),
            sql`${schema.syncOutboxTable.status} IN ('PENDING','FAILED_RETRYABLE')`
          )
        )
        .limit(limit);
      return rows.map((r) => ({
        ...r,
        operation: r.operation as OutboxOperation,
        status: r.status as OutboxStatus,
      }));
    },
    markStatus: async (
      id: string,
      status: OutboxStatus,
      retryCount: number,
      lastErrorCode: string | null
    ): Promise<void> => {
      await this.db
        .update(schema.syncOutboxTable)
        .set({ status, retryCount, lastErrorCode })
        .where(eq(schema.syncOutboxTable.id, id));
    },
    reassignLocalScope: async (newScopeId: OwnerScopeId, tx?: TransactionContext): Promise<void> => {
      const conn = asDb(this.db, tx);
      await conn
        .update(schema.syncOutboxTable)
        .set({ ownerScopeId: newScopeId, status: 'PENDING' })
        .where(eq(schema.syncOutboxTable.ownerScopeId, 'local'));
    },
  };
}

function mapAssetRow(row: typeof schema.assetsTable.$inferSelect): AssetEntity {
  return {
    ...row,
    assetType: row.assetType as AssetType,
    currencyCode: row.currencyCode as CurrencyCode,
  };
}

function mapTxRow(row: typeof schema.transactionsTable.$inferSelect): TransactionEntity {
  return {
    ...row,
    txKind: row.txKind as TxKind,
    adjustmentDirection: row.adjustmentDirection as TransactionEntity['adjustmentDirection'],
    currencyCode: row.currencyCode as CurrencyCode,
    status: row.status as TxStatus,
  };
}
