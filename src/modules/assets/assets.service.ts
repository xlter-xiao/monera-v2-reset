import * as Crypto from 'expo-crypto';

import { ConflictError, ValidationError } from '../../core/errors/domain.errors';
import { EventBusPort } from '../../core/events/event-bus';
import { DatabasePort } from '../../core/ports/database.port';
import {
  AssetEntity,
  AssetType,
  CurrencyCode,
  OwnerScopeId,
  isValidAssetType,
} from '../../core/types/domain.types';

export interface CreateAssetInput {
  ownerScopeId: OwnerScopeId;
  assetType: string;
  name: string;
  currencyCode?: CurrencyCode;
  initialBalanceMinor?: number;
  creditLimitMinor?: number | null;
  billingDay?: number | null;
  dueDay?: number | null;
  targetAmountMinor?: number | null;
  targetDate?: string | null;
}

export class AssetsService {
  constructor(
    private readonly db: DatabasePort,
    private readonly eventBus: EventBusPort
  ) {}

  async listAssets(scopeId: OwnerScopeId, includeArchived = false): Promise<AssetEntity[]> {
    return this.db.assets.listByScope(scopeId, includeArchived);
  }

  async createAsset(input: CreateAssetInput): Promise<AssetEntity> {
    if (!isValidAssetType(input.assetType)) {
      throw new ValidationError(
        'INVALID_ASSET_TYPE',
        'Jenis aset harus salah satu dari 6 jenis aset resmi MONERA.',
        'assets'
      );
    }

    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new ValidationError('EMPTY_ASSET_NAME', 'Nama aset tidak boleh kosong.', 'assets');
    }

    const initialMinor = input.initialBalanceMinor ?? 0;
    if (!Number.isSafeInteger(initialMinor)) {
      throw new ValidationError('INVALID_BALANCE', 'Saldo awal harus bilangan bulat.', 'assets');
    }

    const now = new Date().toISOString();
    const asset: AssetEntity = {
      id: Crypto.randomUUID(),
      ownerScopeId: input.ownerScopeId,
      assetType: input.assetType as AssetType,
      name: trimmedName,
      currencyCode: input.currencyCode ?? 'IDR',
      initialBalanceMinor: initialMinor,
      cachedBalanceMinor: initialMinor,
      creditLimitMinor: input.creditLimitMinor ?? null,
      billingDay: input.billingDay ?? null,
      dueDay: input.dueDay ?? null,
      targetAmountMinor: input.targetAmountMinor ?? null,
      targetDate: input.targetDate ?? null,
      isArchived: false,
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    };

    await this.db.runInTransaction(async (txCtx) => {
      await this.db.assets.upsert(asset, txCtx);
      if (this.db.outbox) {
        await this.db.outbox.enqueue(
          {
            id: Crypto.randomUUID(),
            ownerScopeId: input.ownerScopeId,
            entityTable: 'assets',
            entityId: asset.id,
            operation: 'UPSERT',
            clientBaseVersion: 1,
            payloadJson: JSON.stringify(asset),
            idempotencyKey: Crypto.randomUUID(),
            retryCount: 0,
            status: input.ownerScopeId === 'local' ? 'LOCAL_ONLY' : 'PENDING',
            lastErrorCode: null,
            createdAt: now,
          },
          txCtx
        );
      }
    });

    this.eventBus.publish({
      type: 'AssetUpdated',
      payload: { assetId: asset.id, assetType: asset.assetType, action: 'CREATED' },
    });

    return asset;
  }

  async archiveAsset(scopeId: OwnerScopeId, assetId: string): Promise<void> {
    const existing = await this.db.assets.findById(scopeId, assetId);
    if (!existing) {
      throw new ConflictError('ASSET_NOT_FOUND', 'Aset tidak ditemukan.', 'assets');
    }

    const now = new Date().toISOString();
    const updated: AssetEntity = {
      ...existing,
      isArchived: true,
      syncVersion: existing.syncVersion + 1,
      updatedAt: now,
    };

    await this.db.assets.upsert(updated);
    this.eventBus.publish({
      type: 'AssetUpdated',
      payload: { assetId: updated.id, assetType: updated.assetType, action: 'ARCHIVED' },
    });
  }
}
