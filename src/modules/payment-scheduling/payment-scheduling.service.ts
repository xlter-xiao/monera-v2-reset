import * as Crypto from 'expo-crypto';

import { DatabasePort } from '../../core/ports/database.port';
import { OwnerScopeId, PaymentScheduleEntity, ScheduleFrequency } from '../../core/types/domain.types';
import { TransactionsService } from '../transactions/transactions.service';

export class PaymentSchedulingService {
  constructor(
    private readonly db: DatabasePort,
    private readonly txService: TransactionsService
  ) {}

  async createSchedule(
    scopeId: OwnerScopeId,
    title: string,
    assetId: string,
    amountMinor: number,
    frequency: ScheduleFrequency,
    nextDueAt: string,
    categoryId?: string | null
  ): Promise<PaymentScheduleEntity> {
    const now = new Date().toISOString();
    const schedule: PaymentScheduleEntity = {
      id: Crypto.randomUUID(),
      ownerScopeId: scopeId,
      title: title.trim(),
      assetId,
      categoryId: categoryId ?? null,
      amountMinor,
      frequency,
      nextDueAt,
      autoRemind: true,
      isActive: true,
      syncVersion: 1,
      createdAt: now,
      updatedAt: now,
      serverUpdatedAt: null,
      deletedAt: null,
    };
    await this.db.paymentSchedules.upsert(schedule);
    return schedule;
  }

  async paySchedule(scopeId: OwnerScopeId, schedule: PaymentScheduleEntity): Promise<void> {
    await this.txService.recordTransaction({
      ownerScopeId: scopeId,
      txKind: 'EXPENSE',
      amountMinor: schedule.amountMinor,
      assetId: schedule.assetId,
      categoryId: schedule.categoryId,
      note: `Tagihan: ${schedule.title}`,
    });

    const nextDate = new Date(schedule.nextDueAt);
    if (schedule.frequency === 'WEEKLY') nextDate.setDate(nextDate.getDate() + 7);
    if (schedule.frequency === 'MONTHLY') nextDate.setMonth(nextDate.getMonth() + 1);
    if (schedule.frequency === 'YEARLY') nextDate.setFullYear(nextDate.getFullYear() + 1);

    await this.db.paymentSchedules.upsert({
      ...schedule,
      isActive: schedule.frequency === 'ONCE' ? false : schedule.isActive,
      nextDueAt: nextDate.toISOString(),
      syncVersion: schedule.syncVersion + 1,
      updatedAt: new Date().toISOString(),
    });
  }
}
