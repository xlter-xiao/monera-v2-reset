import { ValidationError } from '../errors/domain.errors';
import { CurrencyCode, TransactionEntity } from '../types/domain.types';

const MINOR_UNIT_EXPONENT: Record<CurrencyCode, number> = {
  IDR: 0,
  JPY: 0,
  USD: 2,
  SGD: 2,
  EUR: 2,
};

export function getMinorUnitExponent(currency: CurrencyCode = 'IDR'): number {
  return MINOR_UNIT_EXPONENT[currency] ?? 0;
}

/**
 * Parses Indonesian-locale monetary input safely into integer minor units.
 * Example: "50.000" -> 50000 (IDR), "1.250.000" -> 1250000 (IDR).
 */
export function parseIdrInput(raw: string, currency: CurrencyCode = 'IDR'): number {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ValidationError('EMPTY_AMOUNT', 'Nominal tidak boleh kosong.', 'money');
  }

  // Strip currency prefix and whitespace
  const cleaned = trimmed.replace(/^(rp\.?\s*)/i, '').replace(/\s+/g, '');

  if (cleaned.startsWith('-')) {
    throw new ValidationError('NEGATIVE_AMOUNT', 'Nominal harus lebih besar dari nol.', 'money');
  }

  const exponent = getMinorUnitExponent(currency);

  // Indonesian format: '.' as thousands separator, ',' as decimal separator
  if (!/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+(,\d+)?$/.test(cleaned)) {
    throw new ValidationError('INVALID_AMOUNT_FORMAT', 'Format nominal tidak valid.', 'money');
  }

  const withoutThousands = cleaned.replace(/\./g, '');
  const parts = withoutThousands.split(',');
  const integerPart = parts[0] ?? '0';
  const decimalPart = parts[1] ?? '';

  if (exponent === 0) {
    if (decimalPart.length > 0 && Number(decimalPart) !== 0) {
      throw new ValidationError('UNSUPPORTED_DECIMALS', 'Nominal IDR harus bilangan bulat.', 'money');
    }
    const parsed = Number(integerPart);
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new ValidationError('INVALID_AMOUNT_VALUE', 'Nominal tidak valid atau terlalu besar.', 'money');
    }
    return parsed;
  }

  const paddedDecimal = decimalPart.slice(0, exponent).padEnd(exponent, '0');
  const combined = Number(`${integerPart}${paddedDecimal}`);
  if (!Number.isSafeInteger(combined) || combined <= 0) {
    throw new ValidationError('INVALID_AMOUNT_VALUE', 'Nominal tidak valid atau terlalu besar.', 'money');
  }
  return combined;
}

/**
 * Formats integer minor units into display currency string (Indonesian locale by default).
 */
export function formatMoney(amountMinor: number, currency: CurrencyCode = 'IDR'): string {
  const exponent = getMinorUnitExponent(currency);
  const isNegative = amountMinor < 0;
  const absMinor = Math.abs(amountMinor);
  const divisor = Math.pow(10, exponent);
  const majorValue = absMinor / divisor;

  const formattedNumber = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  }).format(majorValue);

  const prefix = currency === 'IDR' ? 'Rp' : `${currency} `;
  return isNegative ? `-${prefix}${formattedNumber}` : `${prefix}${formattedNumber}`;
}

type DeltaTxInput = Pick<
  TransactionEntity,
  'txKind' | 'adjustmentDirection' | 'amountMinor' | 'assetId' | 'counterpartyAssetId'
>;

/**
 * Computes exact signed balance delta for a given assetId per SPEC-005 §2.1.
 */
export function computeTransactionDeltaForAsset(
  tx: DeltaTxInput,
  targetAssetId: string,
  originalTx?: DeltaTxInput
): number {
  switch (tx.txKind) {
    case 'INCOME':
      return tx.assetId === targetAssetId ? tx.amountMinor : 0;
    case 'EXPENSE':
      return tx.assetId === targetAssetId ? -tx.amountMinor : 0;
    case 'TRANSFER': {
      let delta = 0;
      if (tx.assetId === targetAssetId) delta -= tx.amountMinor;
      if (tx.counterpartyAssetId === targetAssetId) delta += tx.amountMinor;
      return delta;
    }
    case 'ADJUSTMENT':
      if (tx.assetId !== targetAssetId) return 0;
      return tx.adjustmentDirection === 'DECREASE' ? -tx.amountMinor : tx.amountMinor;
    case 'REVERSAL':
      if (!originalTx) return 0;
      return -computeTransactionDeltaForAsset(originalTx, targetAssetId);
  }
}
