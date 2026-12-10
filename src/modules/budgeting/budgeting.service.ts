import * as Crypto from 'expo-crypto';

import { ValidationError } from '../../core/errors/domain.errors';
import { DatabasePort } from '../../core/ports/database.port';
import { BudgetEntity, OwnerScopeId } from '../../core/types/domain.types';

export interface BudgetProgress {
  budget: BudgetEntity;
  spentMinor: number;
  status: 'SAFE' | 'WARNING' | 'EXCEEDED';
}

export class BudgetingService {
  constructor(private readonly db: DatabasePort) {}

  async setMonthlyBudget(
    scopeId: OwnerScopeId,
    categoryId: string,
    periodMonth: string,
    limitMinor: number
  ): Promise<BudgetEntity> {
    if (!Number.isSafeInteger(limitMinor) || limitMinor <= 0) {
      throw new ValidationError('INVALID_BUDGET_LIMIT', 'Batas anggaran harus lebih dari nol.', 'budgeting');
    }
    const now = new Date().toISOString();
    const budget: BudgetEntity = {
      id: Crypto.randomUUID(),
      ownerScopeId: scopeId,
      categoryId,
      periodMonth,
      limitMinor,
      currencyCode: 'IDR',
      rolloverEnabled: false,
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    };
    await this.db.budgets.upsert(budget);
    return budget;
  }

  async getMonthlyProgress(scopeId: OwnerScopeId, periodMonth: string): Promise<BudgetProgress[]> {
    const [budgets, summary] = await Promise.all([
      this.db.budgets.listByMonth(scopeId, periodMonth),
      this.db.transactions.getMonthlySummary(scopeId, periodMonth),
    ]);
    const spentMap = new Map(summary.byCategory.map((c) => [c.categoryId, c.totalMinor]));
    return budgets.map((budget) => {
      const spentMinor = spentMap.get(budget.categoryId) ?? 0;
      const ratio = spentMinor / budget.limitMinor;
      const status = ratio >= 1 ? 'EXCEEDED' : ratio >= 0.75 ? 'WARNING' : 'SAFE';
      return { budget, spentMinor, status };
    });
  }
}
