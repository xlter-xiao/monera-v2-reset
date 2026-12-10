import * as Crypto from 'expo-crypto';

import { EventBusPort } from '../../core/events/event-bus';
import { DatabasePort } from '../../core/ports/database.port';
import { OwnerScopeId, SavingJarEntity } from '../../core/types/domain.types';
import { TransactionsService } from '../transactions/transactions.service';

export class SavingJarService {
  constructor(
    private readonly db: DatabasePort,
    private readonly txService: TransactionsService,
    private readonly eventBus: EventBusPort
  ) {}

  async createJar(
    scopeId: OwnerScopeId,
    linkedAssetId: string,
    title: string,
    targetMinor: number,
    deadlineAt?: string | null
  ): Promise<SavingJarEntity> {
    const now = new Date().toISOString();
    const jar: SavingJarEntity = {
      id: Crypto.randomUUID(),
      ownerScopeId: scopeId,
      linkedAssetId,
      title: title.trim(),
      targetMinor,
      currentMinor: 0,
      deadlineAt: deadlineAt ?? null,
      status: 'ACTIVE',
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    };
    await this.db.savingJars.upsert(jar);
    return jar;
  }

  async contribute(
    scopeId: OwnerScopeId,
    jar: SavingJarEntity,
    fromWalletAssetId: string,
    amountMinor: number
  ): Promise<SavingJarEntity> {
    await this.txService.recordTransaction({
      ownerScopeId: scopeId,
      txKind: 'TRANSFER',
      amountMinor,
      assetId: fromWalletAssetId,
      counterpartyAssetId: jar.linkedAssetId,
      note: `Setoran Saving Jar: ${jar.title}`,
    });

    const nextAmount = jar.currentMinor + amountMinor;
    const completed = nextAmount >= jar.targetMinor;
    const updated: SavingJarEntity = {
      ...jar,
      currentMinor: nextAmount,
      status: completed ? 'COMPLETED' : jar.status,
      syncVersion: jar.syncVersion + 1,
      updatedAt: new Date().toISOString(),
    };

    await this.db.savingJars.upsert(updated);
    this.eventBus.publish({
      type: 'GoalContributed',
      payload: { jarId: jar.id, assetId: jar.linkedAssetId, completed },
    });
    return updated;
  }
}
