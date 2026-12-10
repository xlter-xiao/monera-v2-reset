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
  DebtCreditEntity,
  GamificationStateEntity,
  OwnerScopeId,
  PaymentScheduleEntity,
  SavingJarEntity,
  TransactionEntity,
} from '../../../core/types/domain.types';

/**
 * Ephemeral in-memory DatabasePort for Web UI preview when Supabase .env is not configured yet.
 * Never used on Android/iOS (which use expo-sqlite + Drizzle ORM).
 */
export class InMemoryPreviewDatabaseAdapter implements DatabasePort {
  private readonly assetsMap = new Map<string, AssetEntity>();
  private readonly categoriesMap = new Map<string, CategoryEntity>();
  private readonly txMap = new Map<string, TransactionEntity>();
  private readonly budgetsMap = new Map<string, BudgetEntity>();
  private readonly jarsMap = new Map<string, SavingJarEntity>();
  private readonly debtsMap = new Map<string, DebtCreditEntity>();
  private readonly schedulesMap = new Map<string, PaymentScheduleEntity>();
  private readonly gamificationMap = new Map<string, GamificationStateEntity>();
  private readonly txCtx = { __brand: 'TransactionContext' } as TransactionContext;

  constructor() {
    const now = new Date().toISOString();
    const demoWalletId = 'preview-wallet-1';
    this.assetsMap.set(demoWalletId, {
      id: demoWalletId,
      ownerScopeId: 'local',
      assetType: 'WALLET',
      name: 'Dompet Utama (Preview)',
      currencyCode: 'IDR',
      initialBalanceMinor: 2500000,
      cachedBalanceMinor: 2450000,
      creditLimitMinor: null,
      billingDay: null,
      dueDay: null,
      targetAmountMinor: null,
      targetDate: null,
      isArchived: false,
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    });

    this.txMap.set('preview-tx-1', {
      id: 'preview-tx-1',
      ownerScopeId: 'local',
      idempotencyKey: 'preview-idem-1',
      txKind: 'EXPENSE',
      adjustmentDirection: null,
      amountMinor: 50000,
      currencyCode: 'IDR',
      assetId: demoWalletId,
      counterpartyAssetId: null,
      categoryId: null,
      note: 'Kopi & Makan Siang (Demo)',
      occurredAt: now,
      reversesTxId: null,
      status: 'POSTED',
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
    });
  }

  async runInTransaction<T>(fn: (tx: TransactionContext) => Promise<T>): Promise<T> {
    return fn(this.txCtx);
  }

  async migrateLocalScopeToUser(): Promise<void> {}

  async purgeScopeData(scopeId: OwnerScopeId): Promise<void> {
    for (const [k, v] of this.assetsMap) if (v.ownerScopeId === scopeId) this.assetsMap.delete(k);
    for (const [k, v] of this.txMap) if (v.ownerScopeId === scopeId) this.txMap.delete(k);
  }

  assets = {
    listByScope: async (scopeId: OwnerScopeId, includeArchived = false): Promise<AssetEntity[]> =>
      Array.from(this.assetsMap.values()).filter(
        (a) => a.ownerScopeId === scopeId && (includeArchived || !a.isArchived)
      ),
    listByType: async (scopeId: OwnerScopeId, assetType: AssetType): Promise<AssetEntity[]> =>
      Array.from(this.assetsMap.values()).filter(
        (a) => a.ownerScopeId === scopeId && a.assetType === assetType && !a.isArchived
      ),
    findById: async (scopeId: OwnerScopeId, id: string): Promise<AssetEntity | null> => {
      const a = this.assetsMap.get(id);
      return a && a.ownerScopeId === scopeId ? a : null;
    },
    upsert: async (asset: AssetEntity): Promise<void> => {
      this.assetsMap.set(asset.id, asset);
    },
    updateCachedBalance: async (
      scopeId: OwnerScopeId,
      assetId: string,
      newBalanceMinor: number,
      updatedAt: string
    ): Promise<void> => {
      const a = this.assetsMap.get(assetId);
      if (a && a.ownerScopeId === scopeId) {
        this.assetsMap.set(assetId, { ...a, cachedBalanceMinor: newBalanceMinor, updatedAt });
      }
    },
  };

  categories = {
    listByScope: async (scopeId: OwnerScopeId, kind?: CategoryKind): Promise<CategoryEntity[]> =>
      Array.from(this.categoriesMap.values()).filter(
        (c) => c.ownerScopeId === scopeId && (!kind || c.kind === kind)
      ),
    findById: async (scopeId: OwnerScopeId, id: string): Promise<CategoryEntity | null> => {
      const c = this.categoriesMap.get(id);
      return c && c.ownerScopeId === scopeId ? c : null;
    },
    upsert: async (category: CategoryEntity): Promise<void> => {
      this.categoriesMap.set(category.id, category);
    },
  };

  transactions = {
    listByScope: async (scopeId: OwnerScopeId, filter?: TransactionFilter): Promise<TransactionEntity[]> =>
      Array.from(this.txMap.values())
        .filter((t) => {
          if (t.ownerScopeId !== scopeId) return false;
          if (filter?.assetId && t.assetId !== filter.assetId) return false;
          if (filter?.categoryId && t.categoryId !== filter.categoryId) return false;
          if (filter?.monthPrefix && !t.occurredAt.startsWith(filter.monthPrefix)) return false;
          return true;
        })
        .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
    findById: async (scopeId: OwnerScopeId, id: string): Promise<TransactionEntity | null> => {
      const t = this.txMap.get(id);
      return t && t.ownerScopeId === scopeId ? t : null;
    },
    findByIdempotencyKey: async (scopeId: OwnerScopeId, key: string): Promise<TransactionEntity | null> =>
      Array.from(this.txMap.values()).find(
        (t) => t.ownerScopeId === scopeId && t.idempotencyKey === key
      ) ?? null,
    insertLedger: async (txRecord: TransactionEntity): Promise<void> => {
      this.txMap.set(txRecord.id, txRecord);
    },
    markReversed: async (scopeId: OwnerScopeId, originalTxId: string, updatedAt: string): Promise<void> => {
      const t = this.txMap.get(originalTxId);
      if (t && t.ownerScopeId === scopeId) {
        this.txMap.set(originalTxId, { ...t, status: 'REVERSED', updatedAt });
      }
    },
    getMonthlySummary: async (scopeId: OwnerScopeId, monthPrefix: string): Promise<MonthlySummary> => {
      let incomeMinor = 0;
      let expenseMinor = 0;
      const byCat = new Map<string | null, number>();
      for (const tx of this.txMap.values()) {
        if (tx.ownerScopeId !== scopeId || tx.status !== 'POSTED' || !tx.occurredAt.startsWith(monthPrefix)) {
          continue;
        }
        if (tx.txKind === 'INCOME') incomeMinor += tx.amountMinor;
        if (tx.txKind === 'EXPENSE') {
          expenseMinor += tx.amountMinor;
          byCat.set(tx.categoryId, (byCat.get(tx.categoryId) ?? 0) + tx.amountMinor);
        }
      }
      return {
        incomeMinor,
        expenseMinor,
        byCategory: Array.from(byCat.entries()).map(([categoryId, totalMinor]) => ({ categoryId, totalMinor })),
      };
    },
  };

  budgets = {
    listByMonth: async (scopeId: OwnerScopeId, periodMonth: string): Promise<BudgetEntity[]> =>
      Array.from(this.budgetsMap.values()).filter(
        (b) => b.ownerScopeId === scopeId && (!periodMonth || b.periodMonth === periodMonth)
      ),
    upsert: async (budget: BudgetEntity): Promise<void> => {
      this.budgetsMap.set(budget.id, budget);
    },
  };

  savingJars = {
    listByScope: async (scopeId: OwnerScopeId): Promise<SavingJarEntity[]> =>
      Array.from(this.jarsMap.values()).filter((j) => j.ownerScopeId === scopeId),
    upsert: async (jar: SavingJarEntity): Promise<void> => {
      this.jarsMap.set(jar.id, jar);
    },
  };

  debtsCredits = {
    listByScope: async (scopeId: OwnerScopeId): Promise<DebtCreditEntity[]> =>
      Array.from(this.debtsMap.values()).filter((d) => d.ownerScopeId === scopeId),
    upsert: async (record: DebtCreditEntity): Promise<void> => {
      this.debtsMap.set(record.id, record);
    },
  };

  paymentSchedules = {
    listActive: async (scopeId: OwnerScopeId): Promise<PaymentScheduleEntity[]> =>
      Array.from(this.schedulesMap.values()).filter((s) => s.ownerScopeId === scopeId && s.isActive),
    upsert: async (schedule: PaymentScheduleEntity): Promise<void> => {
      this.schedulesMap.set(schedule.id, schedule);
    },
  };

  gamification = {
    getByScope: async (scopeId: OwnerScopeId): Promise<GamificationStateEntity | null> =>
      this.gamificationMap.get(scopeId) ?? null,
    upsert: async (state: GamificationStateEntity): Promise<void> => {
      this.gamificationMap.set(state.ownerScopeId, state);
    },
  };
}
