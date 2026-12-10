/**
 * Six fixed official MONERA asset types (DEC-011).
 * Custom asset types outside these 6 are strictly forbidden.
 */
export const ASSET_TYPES = [
  'WALLET',
  'BUSINESS_POS',
  'CREDIT_PAYLATER',
  'SAVING_JAR',
  'DEBT_CREDIT',
  'INVESTMENT',
] as const;

export type AssetType = (typeof ASSET_TYPES)[number];

export function isValidAssetType(value: string): value is AssetType {
  return (ASSET_TYPES as readonly string[]).includes(value);
}

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  WALLET: 'Dompet',
  BUSINESS_POS: 'Bisnis & POS',
  CREDIT_PAYLATER: 'Kartu Kredit & PayLater',
  SAVING_JAR: 'Saving Jar',
  DEBT_CREDIT: 'Utang Piutang',
  INVESTMENT: 'Aset Investasi',
};

export type CurrencyCode = 'IDR' | 'USD' | 'SGD' | 'EUR' | 'JPY';
export type OwnerScopeId = 'local' | string;

export type TxKind = 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'REVERSAL' | 'ADJUSTMENT';
export type AdjustmentDirection = 'INCREASE' | 'DECREASE';
export type TxStatus = 'POSTED' | 'REVERSED';
export type CategoryKind = 'INCOME' | 'EXPENSE';

export type SavingJarStatus = 'ACTIVE' | 'COMPLETED' | 'PAUSED';
export type DebtDirection = 'PAYABLE_UTANG' | 'RECEIVABLE_PIUTANG';
export type DebtStatus = 'OPEN' | 'PARTIAL' | 'SETTLED';
export type ScheduleFrequency = 'ONCE' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface BaseEntity {
  id: string;
  ownerScopeId: OwnerScopeId;
  syncVersion: number;
  createdAt: string;
  updatedAt: string;
  serverUpdatedAt: string | null;
  deletedAt: string | null;
}

export interface AssetEntity extends BaseEntity {
  assetType: AssetType;
  name: string;
  currencyCode: CurrencyCode;
  initialBalanceMinor: number;
  cachedBalanceMinor: number;
  creditLimitMinor: number | null;
  billingDay: number | null;
  dueDay: number | null;
  targetAmountMinor: number | null;
  targetDate: string | null;
  isArchived: boolean;
}

export interface CategoryEntity extends BaseEntity {
  name: string;
  kind: CategoryKind;
  iconKey: string;
  colorToken: string;
  isSystem: boolean;
  sortOrder: number;
}

export interface TransactionEntity {
  id: string;
  ownerScopeId: OwnerScopeId;
  idempotencyKey: string;
  txKind: TxKind;
  adjustmentDirection: AdjustmentDirection | null;
  amountMinor: number;
  currencyCode: CurrencyCode;
  assetId: string;
  counterpartyAssetId: string | null;
  categoryId: string | null;
  note: string | null;
  occurredAt: string;
  reversesTxId: string | null;
  status: TxStatus;
  syncVersion: number;
  createdAt: string;
  updatedAt: string;
  serverUpdatedAt: string | null;
}

export interface BudgetEntity extends BaseEntity {
  categoryId: string;
  periodMonth: string; // YYYY-MM
  limitMinor: number;
  currencyCode: CurrencyCode;
  rolloverEnabled: boolean;
}

export interface SavingJarEntity extends BaseEntity {
  linkedAssetId: string;
  title: string;
  targetMinor: number;
  currentMinor: number;
  deadlineAt: string | null;
  status: SavingJarStatus;
}

export interface DebtCreditEntity extends BaseEntity {
  linkedAssetId: string;
  direction: DebtDirection;
  personName: string;
  principalMinor: number;
  remainingMinor: number;
  dueAt: string | null;
  status: DebtStatus;
}

export interface PaymentScheduleEntity extends BaseEntity {
  title: string;
  assetId: string;
  categoryId: string | null;
  amountMinor: number;
  frequency: ScheduleFrequency;
  nextDueAt: string;
  autoRemind: boolean;
  isActive: boolean;
}

export interface GamificationStateEntity extends BaseEntity {
  xpTotal: number;
  level: number;
  currentStreakDays: number;
  lastLogDate: string | null;
  unlockedBadgesJson: string;
}

export interface SyncStateEntity {
  ownerScopeId: OwnerScopeId;
  lastServerCursor: string | null;
  lastSyncedAt: string | null;
}

export type OutboxStatus = 'LOCAL_ONLY' | 'PENDING' | 'FAILED_RETRYABLE' | 'SYNCED' | 'DEAD_LETTER';
export type OutboxOperation = 'UPSERT' | 'INSERT_LEDGER';

export interface SyncOutboxItem {
  id: string;
  ownerScopeId: OwnerScopeId;
  entityTable: string;
  entityId: string;
  operation: OutboxOperation;
  clientBaseVersion: number;
  payloadJson: string;
  idempotencyKey: string;
  retryCount: number;
  status: OutboxStatus;
  lastErrorCode: string | null;
  createdAt: string;
}
