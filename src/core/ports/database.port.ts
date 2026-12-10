import {
  AssetEntity,
  AssetType,
  BudgetEntity,
  CategoryEntity,
  CategoryKind,
  DebtCreditEntity,
  GamificationStateEntity,
  OutboxStatus,
  OwnerScopeId,
  PaymentScheduleEntity,
  SavingJarEntity,
  SyncOutboxItem,
  SyncStateEntity,
  TransactionEntity,
} from '../types/domain.types';

export interface TransactionContext {
  // Opaque handle passed within runInTransaction
  readonly __brand: 'TransactionContext';
}

export interface AssetRepository {
  listByScope(scopeId: OwnerScopeId, includeArchived?: boolean): Promise<AssetEntity[]>;
  listByType(scopeId: OwnerScopeId, assetType: AssetType): Promise<AssetEntity[]>;
  findById(scopeId: OwnerScopeId, id: string): Promise<AssetEntity | null>;
  upsert(asset: AssetEntity, tx?: TransactionContext): Promise<void>;
  updateCachedBalance(
    scopeId: OwnerScopeId,
    assetId: string,
    newBalanceMinor: number,
    updatedAt: string,
    tx?: TransactionContext
  ): Promise<void>;
}

export interface CategoryRepository {
  listByScope(scopeId: OwnerScopeId, kind?: CategoryKind): Promise<CategoryEntity[]>;
  findById(scopeId: OwnerScopeId, id: string): Promise<CategoryEntity | null>;
  upsert(category: CategoryEntity, tx?: TransactionContext): Promise<void>;
}

export interface TransactionFilter {
  assetId?: string;
  categoryId?: string;
  monthPrefix?: string; // YYYY-MM
  limit?: number;
  offset?: number;
}

export interface MonthlySummary {
  incomeMinor: number;
  expenseMinor: number;
  byCategory: Array<{ categoryId: string | null; totalMinor: number }>;
}

export interface TransactionRepository {
  listByScope(scopeId: OwnerScopeId, filter?: TransactionFilter): Promise<TransactionEntity[]>;
  findById(scopeId: OwnerScopeId, id: string): Promise<TransactionEntity | null>;
  findByIdempotencyKey(scopeId: OwnerScopeId, key: string): Promise<TransactionEntity | null>;
  insertLedger(txRecord: TransactionEntity, tx?: TransactionContext): Promise<void>;
  markReversed(
    scopeId: OwnerScopeId,
    originalTxId: string,
    updatedAt: string,
    tx?: TransactionContext
  ): Promise<void>;
  getMonthlySummary(scopeId: OwnerScopeId, monthPrefix: string): Promise<MonthlySummary>;
}

export interface BudgetRepository {
  listByMonth(scopeId: OwnerScopeId, periodMonth: string): Promise<BudgetEntity[]>;
  upsert(budget: BudgetEntity, tx?: TransactionContext): Promise<void>;
}

export interface SavingJarRepository {
  listByScope(scopeId: OwnerScopeId): Promise<SavingJarEntity[]>;
  upsert(jar: SavingJarEntity, tx?: TransactionContext): Promise<void>;
}

export interface DebtCreditRepository {
  listByScope(scopeId: OwnerScopeId): Promise<DebtCreditEntity[]>;
  upsert(record: DebtCreditEntity, tx?: TransactionContext): Promise<void>;
}

export interface PaymentScheduleRepository {
  listActive(scopeId: OwnerScopeId): Promise<PaymentScheduleEntity[]>;
  upsert(schedule: PaymentScheduleEntity, tx?: TransactionContext): Promise<void>;
}

export interface GamificationRepository {
  getByScope(scopeId: OwnerScopeId): Promise<GamificationStateEntity | null>;
  upsert(state: GamificationStateEntity, tx?: TransactionContext): Promise<void>;
}

export interface SyncStateRepository {
  get(scopeId: OwnerScopeId): Promise<SyncStateEntity | null>;
  upsert(state: SyncStateEntity, tx?: TransactionContext): Promise<void>;
}

export interface SyncOutboxRepository {
  enqueue(item: SyncOutboxItem, tx?: TransactionContext): Promise<void>;
  listPending(scopeId: OwnerScopeId, limit?: number): Promise<SyncOutboxItem[]>;
  markStatus(
    id: string,
    status: OutboxStatus,
    retryCount: number,
    lastErrorCode: string | null
  ): Promise<void>;
  reassignLocalScope(newScopeId: OwnerScopeId, tx?: TransactionContext): Promise<void>;
}

export interface DatabasePort {
  runInTransaction<T>(fn: (tx: TransactionContext) => Promise<T>): Promise<T>;
  migrateLocalScopeToUser(newScopeId: OwnerScopeId): Promise<void>;
  purgeScopeData(scopeId: OwnerScopeId): Promise<void>;
  assets: AssetRepository;
  categories: CategoryRepository;
  transactions: TransactionRepository;
  budgets: BudgetRepository;
  savingJars: SavingJarRepository;
  debtsCredits: DebtCreditRepository;
  paymentSchedules: PaymentScheduleRepository;
  gamification: GamificationRepository;
  syncState?: SyncStateRepository;
  outbox?: SyncOutboxRepository;
}
