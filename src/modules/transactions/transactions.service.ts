import * as Crypto from 'expo-crypto';

import { ConflictError, NotFoundError, ValidationError } from '../../core/errors/domain.errors';
import { EventBusPort } from '../../core/events/event-bus';
import { computeTransactionDeltaForAsset } from '../../core/money/money';
import { DatabasePort } from '../../core/ports/database.port';
import {
  AdjustmentDirection,
  CurrencyCode,
  OwnerScopeId,
  TransactionEntity,
  TxKind,
} from '../../core/types/domain.types';

export interface RecordTransactionInput {
  ownerScopeId: OwnerScopeId;
  idempotencyKey?: string;
  txKind: Exclude<TxKind, 'REVERSAL'>;
  adjustmentDirection?: AdjustmentDirection | null;
  amountMinor: number;
  currencyCode?: CurrencyCode;
  assetId: string;
  counterpartyAssetId?: string | null;
  categoryId?: string | null;
  note?: string | null;
  occurredAt?: string;
}

export class TransactionsService {
  constructor(
    private readonly db: DatabasePort,
    private readonly eventBus: EventBusPort
  ) {}

  async recordTransaction(input: RecordTransactionInput): Promise<TransactionEntity> {
    if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) {
      throw new ValidationError('INVALID_TX_AMOUNT', 'Nominal transaksi wajib bilangan bulat positif.', 'transactions');
    }

    if (input.txKind === 'TRANSFER') {
      if (!input.counterpartyAssetId || input.counterpartyAssetId === input.assetId) {
        throw new ValidationError(
          'INVALID_TRANSFER_TARGET',
          'Transfer memerlukan aset tujuan yang berbeda dari aset asal.',
          'transactions'
        );
      }
    }

    if (input.txKind === 'ADJUSTMENT' && !input.adjustmentDirection) {
      throw new ValidationError(
        'MISSING_ADJUSTMENT_DIRECTION',
        'Penyesuaian saldo wajib menentukan arah INCREASE atau DECREASE.',
        'transactions'
      );
    }

    const idempotencyKey = input.idempotencyKey ?? Crypto.randomUUID();
    const existing = await this.db.transactions.findByIdempotencyKey(input.ownerScopeId, idempotencyKey);
    if (existing) {
      return existing; // Idempotent return: zero duplicates
    }

    const primaryAsset = await this.db.assets.findById(input.ownerScopeId, input.assetId);
    if (!primaryAsset) {
      throw new NotFoundError('ASSET_NOT_FOUND', 'Aset asal tidak ditemukan.', 'transactions');
    }

    const counterpartyAsset = input.counterpartyAssetId
      ? await this.db.assets.findById(input.ownerScopeId, input.counterpartyAssetId)
      : null;
    if (input.txKind === 'TRANSFER' && !counterpartyAsset) {
      throw new NotFoundError('COUNTERPARTY_NOT_FOUND', 'Aset tujuan tidak ditemukan.', 'transactions');
    }

    const now = new Date().toISOString();
    const txRecord: TransactionEntity = {
      id: Crypto.randomUUID(),
      ownerScopeId: input.ownerScopeId,
      idempotencyKey,
      txKind: input.txKind,
      adjustmentDirection: input.txKind === 'ADJUSTMENT' ? (input.adjustmentDirection ?? 'INCREASE') : null,
      amountMinor: input.amountMinor,
      currencyCode: input.currencyCode ?? primaryAsset.currencyCode,
      assetId: input.assetId,
      counterpartyAssetId: input.txKind === 'TRANSFER' ? (input.counterpartyAssetId ?? null) : null,
      categoryId: input.categoryId ?? null,
      note: input.note?.trim() || null,
      occurredAt: input.occurredAt ?? now,
      reversesTxId: null,
      status: 'POSTED',
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
    };

    await this.db.runInTransaction(async (txCtx) => {
      await this.db.transactions.insertLedger(txRecord, txCtx);

      const primaryDelta = computeTransactionDeltaForAsset(txRecord, primaryAsset.id);
      await this.db.assets.updateCachedBalance(
        input.ownerScopeId,
        primaryAsset.id,
        primaryAsset.cachedBalanceMinor + primaryDelta,
        now,
        txCtx
      );

      if (counterpartyAsset) {
        const cpDelta = computeTransactionDeltaForAsset(txRecord, counterpartyAsset.id);
        await this.db.assets.updateCachedBalance(
          input.ownerScopeId,
          counterpartyAsset.id,
          counterpartyAsset.cachedBalanceMinor + cpDelta,
          now,
          txCtx
        );
      }

      if (this.db.outbox) {
        await this.db.outbox.enqueue(
          {
            id: Crypto.randomUUID(),
            ownerScopeId: input.ownerScopeId,
            entityTable: 'transactions',
            entityId: txRecord.id,
            operation: 'INSERT_LEDGER',
            clientBaseVersion: 1,
            payloadJson: JSON.stringify(txRecord),
            idempotencyKey,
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
      type: 'TransactionRecorded',
      payload: {
        transactionId: txRecord.id,
        txKind: txRecord.txKind,
        assetType: primaryAsset.assetType,
        assetId: primaryAsset.id,
        categoryId: txRecord.categoryId,
        occurredAt: txRecord.occurredAt,
      },
    });

    return txRecord;
  }

  /**
   * Immutable reversal (DEC-019, DEC-025): never deletes or mutates amount of original transaction.
   */
  async reverseTransaction(scopeId: OwnerScopeId, originalTxId: string, reasonNote?: string): Promise<TransactionEntity> {
    const original = await this.db.transactions.findById(scopeId, originalTxId);
    if (!original) {
      throw new NotFoundError('TX_NOT_FOUND', 'Transaksi tidak ditemukan.', 'transactions');
    }
    if (original.status === 'REVERSED' || original.txKind === 'REVERSAL') {
      throw new ConflictError('TX_ALREADY_REVERSED', 'Transaksi sudah dibatalkan sebelumnya.', 'transactions');
    }

    const primaryAsset = await this.db.assets.findById(scopeId, original.assetId);
    if (!primaryAsset) {
      throw new NotFoundError('ASSET_NOT_FOUND', 'Aset transaksi tidak ditemukan.', 'transactions');
    }
    const counterpartyAsset = original.counterpartyAssetId
      ? await this.db.assets.findById(scopeId, original.counterpartyAssetId)
      : null;

    const now = new Date().toISOString();
    const idempotencyKey = `rev_${original.id}`;
    const reversalRecord: TransactionEntity = {
      id: Crypto.randomUUID(),
      ownerScopeId: scopeId,
      idempotencyKey,
      txKind: 'REVERSAL',
      adjustmentDirection: null,
      amountMinor: original.amountMinor,
      currencyCode: original.currencyCode,
      assetId: original.assetId,
      counterpartyAssetId: original.counterpartyAssetId,
      categoryId: original.categoryId,
      note: reasonNote?.trim() || 'Pembatalan transaksi',
      occurredAt: now,
      reversesTxId: original.id,
      status: 'POSTED',
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
    };

    await this.db.runInTransaction(async (txCtx) => {
      await this.db.transactions.markReversed(scopeId, original.id, now, txCtx);
      await this.db.transactions.insertLedger(reversalRecord, txCtx);

      const primaryDelta = computeTransactionDeltaForAsset(reversalRecord, primaryAsset.id, original);
      await this.db.assets.updateCachedBalance(
        scopeId,
        primaryAsset.id,
        primaryAsset.cachedBalanceMinor + primaryDelta,
        now,
        txCtx
      );

      if (counterpartyAsset) {
        const cpDelta = computeTransactionDeltaForAsset(reversalRecord, counterpartyAsset.id, original);
        await this.db.assets.updateCachedBalance(
          scopeId,
          counterpartyAsset.id,
          counterpartyAsset.cachedBalanceMinor + cpDelta,
          now,
          txCtx
        );
      }

      if (this.db.outbox) {
        await this.db.outbox.enqueue(
          {
            id: Crypto.randomUUID(),
            ownerScopeId: scopeId,
            entityTable: 'transactions',
            entityId: reversalRecord.id,
            operation: 'INSERT_LEDGER',
            clientBaseVersion: 1,
            payloadJson: JSON.stringify(reversalRecord),
            idempotencyKey,
            retryCount: 0,
            status: scopeId === 'local' ? 'LOCAL_ONLY' : 'PENDING',
            lastErrorCode: null,
            createdAt: now,
          },
          txCtx
        );
      }
    });

    this.eventBus.publish({
      type: 'TransactionReversed',
      payload: {
        originalTxId: original.id,
        reversalTxId: reversalRecord.id,
        assetId: primaryAsset.id,
      },
    });

    return reversalRecord;
  }
}
