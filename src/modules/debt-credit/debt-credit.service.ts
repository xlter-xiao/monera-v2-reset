import * as Crypto from 'expo-crypto';

import { EventBusPort } from '../../core/events/event-bus';
import { DatabasePort } from '../../core/ports/database.port';
import { DebtCreditEntity, DebtDirection, OwnerScopeId } from '../../core/types/domain.types';
import { TransactionsService } from '../transactions/transactions.service';

export class DebtCreditService {
  constructor(
    private readonly db: DatabasePort,
    private readonly txService: TransactionsService,
    private readonly eventBus: EventBusPort
  ) {}

  async createRecord(
    scopeId: OwnerScopeId,
    linkedAssetId: string,
    direction: DebtDirection,
    personName: string,
    principalMinor: number,
    dueAt?: string | null
  ): Promise<DebtCreditEntity> {
    const now = new Date().toISOString();
    const record: DebtCreditEntity = {
      id: Crypto.randomUUID(),
      ownerScopeId: scopeId,
      linkedAssetId,
      direction,
      personName: personName.trim(),
      principalMinor,
      remainingMinor: principalMinor,
      dueAt: dueAt ?? null,
      status: 'OPEN',
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    };
    await this.db.debtsCredits.upsert(record);
    return record;
  }

  async recordInstallment(
    scopeId: OwnerScopeId,
    record: DebtCreditEntity,
    walletAssetId: string,
    amountMinor: number
  ): Promise<DebtCreditEntity> {
    await this.txService.recordTransaction({
      ownerScopeId: scopeId,
      txKind: record.direction === 'PAYABLE_UTANG' ? 'EXPENSE' : 'INCOME',
      amountMinor,
      assetId: walletAssetId,
      note: `${record.direction === 'PAYABLE_UTANG' ? 'Bayar Utang' : 'Terima Piutang'}: ${record.personName}`,
    });

    const nextRemaining = Math.max(0, record.remainingMinor - amountMinor);
    const fullyPaid = nextRemaining === 0;
    const updated: DebtCreditEntity = {
      ...record,
      remainingMinor: nextRemaining,
      status: fullyPaid ? 'SETTLED' : 'PARTIAL',
      syncVersion: record.syncVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    await this.db.debtsCredits.upsert(updated);

    this.eventBus.publish({
      type: 'DebtSettled',
      payload: { recordId: record.id, assetType: 'DEBT_CREDIT', fullyPaid },
    });
    return updated;
  }
}
