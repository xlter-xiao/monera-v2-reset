import { DomainError } from '../../../core/errors/domain.errors';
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
import { getSupabaseClient, isSupabaseConfigured } from './supabase-client';

function ensureConfigured(): void {
  if (!isSupabaseConfigured()) {
    throw new DomainError(
      'SUPABASE_NOT_CONFIGURED',
      'Konfigurasi Supabase belum diisi pada environment.',
      'supabase'
    );
  }
}

/**
 * Cloud-first DatabasePort adapter for Web companion (DEC-023).
 * Protected by Supabase PostgreSQL RLS (auth.uid() = user_id).
 */
export class SupabaseWebDatabaseAdapter implements DatabasePort {
  async runInTransaction<T>(fn: (tx: TransactionContext) => Promise<T>): Promise<T> {
    return fn({ __brand: 'TransactionContext' });
  }

  async migrateLocalScopeToUser(): Promise<void> {
    // Web is cloud-first; no local SQLite scope migration needed.
  }

  async purgeScopeData(): Promise<void> {
    // Handled via server-side account deletion Edge Function (SPEC-007).
  }

  assets = {
    listByScope: async (scopeId: OwnerScopeId, includeArchived = false): Promise<AssetEntity[]> => {
      ensureConfigured();
      const client = getSupabaseClient();
      let query = client.from('assets').select('*').eq('user_id', scopeId);
      if (!includeArchived) query = query.eq('is_archived', false);
      const { data, error } = await query;
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as AssetEntity[];
    },
    listByType: async (scopeId: OwnerScopeId, assetType: AssetType): Promise<AssetEntity[]> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient()
        .from('assets')
        .select('*')
        .eq('user_id', scopeId)
        .eq('asset_type', assetType)
        .eq('is_archived', false);
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as AssetEntity[];
    },
    findById: async (scopeId: OwnerScopeId, id: string): Promise<AssetEntity | null> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient()
        .from('assets')
        .select('*')
        .eq('user_id', scopeId)
        .eq('id', id)
        .maybeSingle();
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data as AssetEntity | null) ?? null;
    },
    upsert: async (asset: AssetEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient().from('assets').upsert({ ...asset, user_id: asset.ownerScopeId });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
    updateCachedBalance: async (
      scopeId: OwnerScopeId,
      assetId: string,
      newBalanceMinor: number,
      updatedAt: string
    ): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient()
        .from('assets')
        .update({ cached_balance_minor: newBalanceMinor, updated_at: updatedAt })
        .eq('user_id', scopeId)
        .eq('id', assetId);
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
  };

  categories = {
    listByScope: async (scopeId: OwnerScopeId, kind?: CategoryKind): Promise<CategoryEntity[]> => {
      ensureConfigured();
      let query = getSupabaseClient().from('categories').select('*').eq('user_id', scopeId);
      if (kind) query = query.eq('kind', kind);
      const { data, error } = await query;
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as CategoryEntity[];
    },
    findById: async (scopeId: OwnerScopeId, id: string): Promise<CategoryEntity | null> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient()
        .from('categories')
        .select('*')
        .eq('user_id', scopeId)
        .eq('id', id)
        .maybeSingle();
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data as CategoryEntity | null) ?? null;
    },
    upsert: async (category: CategoryEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient()
        .from('categories')
        .upsert({ ...category, user_id: category.ownerScopeId });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
  };

  transactions = {
    listByScope: async (scopeId: OwnerScopeId, filter?: TransactionFilter): Promise<TransactionEntity[]> => {
      ensureConfigured();
      let query = getSupabaseClient()
        .from('transactions')
        .select('*')
        .eq('user_id', scopeId)
        .order('occurred_at', { ascending: false })
        .limit(filter?.limit ?? 100);
      if (filter?.assetId) query = query.eq('asset_id', filter.assetId);
      if (filter?.categoryId) query = query.eq('category_id', filter.categoryId);
      const { data, error } = await query;
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as TransactionEntity[];
    },
    findById: async (scopeId: OwnerScopeId, id: string): Promise<TransactionEntity | null> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient()
        .from('transactions')
        .select('*')
        .eq('user_id', scopeId)
        .eq('id', id)
        .maybeSingle();
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data as TransactionEntity | null) ?? null;
    },
    findByIdempotencyKey: async (scopeId: OwnerScopeId, key: string): Promise<TransactionEntity | null> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient()
        .from('transactions')
        .select('*')
        .eq('user_id', scopeId)
        .eq('idempotency_key', key)
        .maybeSingle();
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data as TransactionEntity | null) ?? null;
    },
    insertLedger: async (txRecord: TransactionEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient()
        .from('transactions')
        .upsert({ ...txRecord, user_id: txRecord.ownerScopeId }, { onConflict: 'user_id,idempotency_key' });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
    markReversed: async (scopeId: OwnerScopeId, originalTxId: string, updatedAt: string): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient()
        .from('transactions')
        .update({ status: 'REVERSED', updated_at: updatedAt })
        .eq('user_id', scopeId)
        .eq('id', originalTxId);
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
    getMonthlySummary: async (scopeId: OwnerScopeId, monthPrefix: string): Promise<MonthlySummary> => {
      const list = await this.transactions.listByScope(scopeId, { monthPrefix, limit: 5000 });
      let incomeMinor = 0;
      let expenseMinor = 0;
      const map = new Map<string | null, number>();
      for (const tx of list) {
        if (tx.status !== 'POSTED' || !tx.occurredAt.startsWith(monthPrefix)) continue;
        if (tx.txKind === 'INCOME') incomeMinor += tx.amountMinor;
        if (tx.txKind === 'EXPENSE') {
          expenseMinor += tx.amountMinor;
          map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amountMinor);
        }
      }
      return {
        incomeMinor,
        expenseMinor,
        byCategory: Array.from(map.entries()).map(([categoryId, totalMinor]) => ({ categoryId, totalMinor })),
      };
    },
  };

  budgets = {
    listByMonth: async (scopeId: OwnerScopeId, periodMonth: string): Promise<BudgetEntity[]> => {
      ensureConfigured();
      let query = getSupabaseClient().from('budgets').select('*').eq('user_id', scopeId);
      if (periodMonth) query = query.eq('period_month', periodMonth);
      const { data, error } = await query;
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as BudgetEntity[];
    },
    upsert: async (budget: BudgetEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient().from('budgets').upsert({ ...budget, user_id: budget.ownerScopeId });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
  };

  savingJars = {
    listByScope: async (scopeId: OwnerScopeId): Promise<SavingJarEntity[]> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient().from('saving_jars').select('*').eq('user_id', scopeId);
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as SavingJarEntity[];
    },
    upsert: async (jar: SavingJarEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient().from('saving_jars').upsert({ ...jar, user_id: jar.ownerScopeId });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
  };

  debtsCredits = {
    listByScope: async (scopeId: OwnerScopeId): Promise<DebtCreditEntity[]> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient().from('debts_credits').select('*').eq('user_id', scopeId);
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as DebtCreditEntity[];
    },
    upsert: async (record: DebtCreditEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient()
        .from('debts_credits')
        .upsert({ ...record, user_id: record.ownerScopeId });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
  };

  paymentSchedules = {
    listActive: async (scopeId: OwnerScopeId): Promise<PaymentScheduleEntity[]> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient()
        .from('payment_schedules')
        .select('*')
        .eq('user_id', scopeId)
        .eq('is_active', true);
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data ?? []) as PaymentScheduleEntity[];
    },
    upsert: async (schedule: PaymentScheduleEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient()
        .from('payment_schedules')
        .upsert({ ...schedule, user_id: schedule.ownerScopeId });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
  };

  gamification = {
    getByScope: async (scopeId: OwnerScopeId): Promise<GamificationStateEntity | null> => {
      ensureConfigured();
      const { data, error } = await getSupabaseClient()
        .from('gamification_state')
        .select('*')
        .eq('user_id', scopeId)
        .maybeSingle();
      if (error) throw new DomainError('SUPABASE_QUERY_ERROR', error.message, 'supabase');
      return (data as GamificationStateEntity | null) ?? null;
    },
    upsert: async (state: GamificationStateEntity): Promise<void> => {
      ensureConfigured();
      const { error } = await getSupabaseClient()
        .from('gamification_state')
        .upsert({ ...state, user_id: state.ownerScopeId });
      if (error) throw new DomainError('SUPABASE_MUTATION_ERROR', error.message, 'supabase');
    },
  };
}
