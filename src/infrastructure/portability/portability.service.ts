import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { ValidationError } from '../../core/errors/domain.errors';
import { DatabasePort } from '../../core/ports/database.port';
import { FilePortabilityPort } from '../../core/ports/platform.ports';
import {
  AssetEntity,
  BudgetEntity,
  CategoryEntity,
  DebtCreditEntity,
  GamificationStateEntity,
  OwnerScopeId,
  PaymentScheduleEntity,
  SavingJarEntity,
  TransactionEntity,
  isValidAssetType,
} from '../../core/types/domain.types';

export interface MoneraBackupV1 {
  schema_version: 'monera.backup.v1';
  exported_at: string;
  app_version: string;
  currency_default: 'IDR';
  payload: {
    assets: AssetEntity[];
    categories: CategoryEntity[];
    transactions: TransactionEntity[];
    budgets: BudgetEntity[];
    saving_jars: SavingJarEntity[];
    debts_credits: DebtCreditEntity[];
    payment_schedules: PaymentScheduleEntity[];
    gamification_state: GamificationStateEntity | null;
  };
  checksum_sha256: string;
}

export async function buildBackupJson(db: DatabasePort, scopeId: OwnerScopeId): Promise<string> {
  const [assets, categories, transactions, budgets, saving_jars, debts_credits, payment_schedules, gamification_state] =
    await Promise.all([
      db.assets.listByScope(scopeId, true),
      db.categories.listByScope(scopeId),
      db.transactions.listByScope(scopeId, { limit: 100_000 }),
      db.budgets.listByMonth(scopeId, ''),
      db.savingJars.listByScope(scopeId),
      db.debtsCredits.listByScope(scopeId),
      db.paymentSchedules.listActive(scopeId),
      db.gamification.getByScope(scopeId),
    ]);

  const payload = {
    assets,
    categories,
    transactions,
    budgets,
    saving_jars,
    debts_credits,
    payment_schedules,
    gamification_state,
  };

  const checksum = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    JSON.stringify(payload)
  );

  const backup: MoneraBackupV1 = {
    schema_version: 'monera.backup.v1',
    exported_at: new Date().toISOString(),
    app_version: '1.0.0',
    currency_default: 'IDR',
    payload,
    checksum_sha256: checksum,
  };

  return JSON.stringify(backup, null, 2);
}

export async function restoreBackupJson(
  db: DatabasePort,
  scopeId: OwnerScopeId,
  rawJson: string
): Promise<void> {
  let parsed: MoneraBackupV1;
  try {
    parsed = JSON.parse(rawJson) as MoneraBackupV1;
  } catch {
    throw new ValidationError('INVALID_BACKUP_JSON', 'File backup JSON tidak valid.', 'portability');
  }

  if (parsed.schema_version !== 'monera.backup.v1' || !parsed.payload || !parsed.checksum_sha256) {
    throw new ValidationError('UNSUPPORTED_BACKUP_SCHEMA', 'Versi skema backup tidak didukung.', 'portability');
  }

  const expectedChecksum = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    JSON.stringify(parsed.payload)
  );
  if (expectedChecksum !== parsed.checksum_sha256) {
    throw new ValidationError('CORRUPT_BACKUP_CHECKSUM', 'Checksum backup tidak cocok.', 'portability');
  }

  for (const asset of parsed.payload.assets) {
    if (!isValidAssetType(asset.assetType)) {
      throw new ValidationError('INVALID_ASSET_TYPE', 'Tipe aset pada backup tidak valid.', 'portability');
    }
  }

  for (const tx of parsed.payload.transactions) {
    if (!Number.isSafeInteger(tx.amountMinor) || tx.amountMinor <= 0) {
      throw new ValidationError('INVALID_TX_AMOUNT', 'Nominal transaksi pada backup tidak valid.', 'portability');
    }
  }

  await db.runInTransaction(async (txCtx) => {
    for (const asset of parsed.payload.assets) {
      await db.assets.upsert({ ...asset, ownerScopeId: scopeId }, txCtx);
    }
    for (const cat of parsed.payload.categories) {
      await db.categories.upsert({ ...cat, ownerScopeId: scopeId }, txCtx);
    }
    for (const txItem of parsed.payload.transactions) {
      await db.transactions.insertLedger({ ...txItem, ownerScopeId: scopeId }, txCtx);
    }
    for (const budget of parsed.payload.budgets) {
      await db.budgets.upsert({ ...budget, ownerScopeId: scopeId }, txCtx);
    }
    for (const jar of parsed.payload.saving_jars) {
      await db.savingJars.upsert({ ...jar, ownerScopeId: scopeId }, txCtx);
    }
    for (const debt of parsed.payload.debts_credits) {
      await db.debtsCredits.upsert({ ...debt, ownerScopeId: scopeId }, txCtx);
    }
    for (const sched of parsed.payload.payment_schedules) {
      await db.paymentSchedules.upsert({ ...sched, ownerScopeId: scopeId }, txCtx);
    }
    if (parsed.payload.gamification_state) {
      await db.gamification.upsert({ ...parsed.payload.gamification_state, ownerScopeId: scopeId }, txCtx);
    }
  });
}

function escapeCsv(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTransactionsCsv(
  transactions: TransactionEntity[],
  assets: AssetEntity[],
  categories: CategoryEntity[]
): string {
  const assetMap = new Map(assets.map((a) => [a.id, a]));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const header =
    'transaction_id,occurred_at,tx_kind,asset_type,asset_name,counterparty_asset_name,category_name,amount_minor,currency_code,status,reverses_tx_id,note';

  const rows = transactions.map((tx) => {
    const asset = assetMap.get(tx.assetId);
    const counterparty = tx.counterpartyAssetId ? assetMap.get(tx.counterpartyAssetId) : undefined;
    const category = tx.categoryId ? catMap.get(tx.categoryId) : undefined;
    return [
      escapeCsv(tx.id),
      escapeCsv(tx.occurredAt),
      escapeCsv(tx.txKind),
      escapeCsv(asset?.assetType ?? ''),
      escapeCsv(asset?.name ?? ''),
      escapeCsv(counterparty?.name ?? ''),
      escapeCsv(category?.name ?? ''),
      escapeCsv(tx.amountMinor),
      escapeCsv(tx.currencyCode),
      escapeCsv(tx.status),
      escapeCsv(tx.reversesTxId ?? ''),
      escapeCsv(tx.note ?? ''),
    ].join(',');
  });

  // UTF-8 BOM for Microsoft Excel Indonesia compatibility
  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}

export class ExpoFilePortabilityAdapter implements FilePortabilityPort {
  async exportTextFile(filename: string, content: string, mimeType: string): Promise<void> {
    if (Platform.OS === 'web') {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const fileUri = `${FileSystem.cacheDirectory ?? ''}${filename}`;
    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    await Sharing.shareAsync(fileUri, { mimeType });
  }

  async pickTextFile(allowedMimeTypes: string[]): Promise<string | null> {
    const res = await DocumentPicker.getDocumentAsync({
      type: allowedMimeTypes,
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return null;

    if (Platform.OS === 'web') {
      const response = await fetch(res.assets[0].uri);
      return response.text();
    }
    return FileSystem.readAsStringAsync(res.assets[0].uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
  }
}
