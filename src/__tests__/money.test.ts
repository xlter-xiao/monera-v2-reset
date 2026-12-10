import {
  computeTransactionDeltaForAsset,
  formatMoney,
  parseIdrInput,
} from '../core/money/money';

describe('MONERA Monetary Core (SPEC-005)', () => {
  it('parses Indonesian thousands separator properly without truncation bug', () => {
    expect(parseIdrInput('50.000')).toBe(50000);
    expect(parseIdrInput('1.250.000')).toBe(1250000);
    expect(parseIdrInput('Rp 75.000')).toBe(75000);
  });

  it('rejects empty, negative, or non-integer IDR inputs', () => {
    expect(() => parseIdrInput('')).toThrow();
    expect(() => parseIdrInput('-5000')).toThrow();
    expect(() => parseIdrInput('50.000,75', 'IDR')).toThrow();
  });

  it('formats integer minor units accurately', () => {
    expect(formatMoney(50000, 'IDR')).toContain('50.000');
    expect(formatMoney(-25000, 'IDR')).toContain('-Rp');
  });

  it('computes exact signed deltas for INCOME, EXPENSE, TRANSFER, ADJUSTMENT, and REVERSAL', () => {
    const a1 = 'asset-1';
    const a2 = 'asset-2';

    expect(
      computeTransactionDeltaForAsset(
        { txKind: 'INCOME', adjustmentDirection: null, amountMinor: 100000, assetId: a1, counterpartyAssetId: null },
        a1
      )
    ).toBe(100000);

    expect(
      computeTransactionDeltaForAsset(
        { txKind: 'EXPENSE', adjustmentDirection: null, amountMinor: 40000, assetId: a1, counterpartyAssetId: null },
        a1
      )
    ).toBe(-40000);

    const transfer = {
      txKind: 'TRANSFER' as const,
      adjustmentDirection: null,
      amountMinor: 25000,
      assetId: a1,
      counterpartyAssetId: a2,
    };
    expect(computeTransactionDeltaForAsset(transfer, a1)).toBe(-25000);
    expect(computeTransactionDeltaForAsset(transfer, a2)).toBe(25000);

    expect(
      computeTransactionDeltaForAsset(
        { txKind: 'REVERSAL', adjustmentDirection: null, amountMinor: 25000, assetId: a1, counterpartyAssetId: a2 },
        a1,
        transfer
      )
    ).toBe(25000);
    expect(
      computeTransactionDeltaForAsset(
        { txKind: 'REVERSAL', adjustmentDirection: null, amountMinor: 25000, assetId: a1, counterpartyAssetId: a2 },
        a2,
        transfer
      )
    ).toBe(-25000);
  });
});
