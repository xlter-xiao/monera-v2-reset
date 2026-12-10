import * as Crypto from 'expo-crypto';

import { DatabasePort } from '../../core/ports/database.port';
import { CategoryEntity, CategoryKind, OwnerScopeId } from '../../core/types/domain.types';

const DEFAULT_CATEGORIES: Array<{ name: string; kind: CategoryKind; iconKey: string; colorToken: string }> = [
  { name: 'Makan & Minum', kind: 'EXPENSE', iconKey: 'utensils', colorToken: 'semanticExpense' },
  { name: 'Transportasi', kind: 'EXPENSE', iconKey: 'car', colorToken: 'brandPrimary' },
  { name: 'Belanja', kind: 'EXPENSE', iconKey: 'shopping-bag', colorToken: 'semanticWarning' },
  { name: 'Tagihan & Utilitas', kind: 'EXPENSE', iconKey: 'receipt', colorToken: 'brandPrimaryPressed' },
  { name: 'Gaji', kind: 'INCOME', iconKey: 'briefcase', colorToken: 'semanticIncome' },
  { name: 'Bonus & Lainnya', kind: 'INCOME', iconKey: 'sparkles', colorToken: 'accentGoldCoin' },
];

export class CategoriesService {
  constructor(private readonly db: DatabasePort) {}

  async ensureDefaultCategories(scopeId: OwnerScopeId): Promise<CategoryEntity[]> {
    const existing = await this.db.categories.listByScope(scopeId);
    if (existing.length > 0) return existing;

    const now = new Date().toISOString();
    const created: CategoryEntity[] = DEFAULT_CATEGORIES.map((item, idx) => ({
      id: Crypto.randomUUID(),
      ownerScopeId: scopeId,
      name: item.name,
      kind: item.kind,
      iconKey: item.iconKey,
      colorToken: item.colorToken,
      isSystem: true,
      sortOrder: idx + 1,
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    }));

    await this.db.runInTransaction(async (txCtx) => {
      for (const cat of created) {
        await this.db.categories.upsert(cat, txCtx);
      }
    });

    return created;
  }
}
