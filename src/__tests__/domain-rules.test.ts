import { InMemoryEventBus } from '../core/events/event-bus';
import { DatabasePort, TransactionContext } from '../core/ports/database.port';
import { AssetEntity, TransactionEntity, isValidAssetType } from '../core/types/domain.types';
import { sentryBeforeSendScrubber } from '../infrastructure/monitoring/sentry-scrubber';
import { AssetsService } from '../modules/assets/assets.service';
import { computeLevelFromXp } from '../modules/gamification/gamification.service';
import { TransactionsService } from '../modules/transactions/transactions.service';

jest.mock('expo-crypto', () => {
  let seq = 0;
  return {
    randomUUID: () => `uuid-${++seq}`,
    digestStringAsync: jest.fn(async () => 'mock-hash'),
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  };
});

function createInMemoryDb(): DatabasePort {
  const assets = new Map<string, AssetEntity>();
  const txs = new Map<string, TransactionEntity>();
  const txCtx = { __brand: 'TransactionContext' } as TransactionContext;

  return {
    runInTransaction: async (fn) => fn(txCtx),
    migrateLocalScopeToUser: async () => {},
    purgeScopeData: async () => {},
    assets: {
      listByScope: async () => Array.from(assets.values()),
      listByType: async (_, type) => Array.from(assets.values()).filter((a) => a.assetType === type),
      findById: async (_, id) => assets.get(id) ?? null,
      upsert: async (asset) => {
        assets.set(asset.id, asset);
      },
      updateCachedBalance: async (_, id, newBalance) => {
        const current = assets.get(id);
        if (current) assets.set(id, { ...current, cachedBalanceMinor: newBalance });
      },
    },
    categories: {
      listByScope: async () => [],
      findById: async () => null,
      upsert: async () => {},
    },
    transactions: {
      listByScope: async () => Array.from(txs.values()),
      findById: async (_, id) => txs.get(id) ?? null,
      findByIdempotencyKey: async (_, key) =>
        Array.from(txs.values()).find((t) => t.idempotencyKey === key) ?? null,
      insertLedger: async (txRecord) => {
        txs.set(txRecord.id, txRecord);
      },
      markReversed: async (_, originalId) => {
        const orig = txs.get(originalId);
        if (orig) txs.set(originalId, { ...orig, status: 'REVERSED' });
      },
      getMonthlySummary: async () => ({ incomeMinor: 0, expenseMinor: 0, byCategory: [] }),
    },
    budgets: { listByMonth: async () => [], upsert: async () => {} },
    savingJars: { listByScope: async () => [], upsert: async () => {} },
    debtsCredits: { listByScope: async () => [], upsert: async () => {} },
    paymentSchedules: { listActive: async () => [], upsert: async () => {} },
    gamification: { getByScope: async () => null, upsert: async () => {} },
  };
}

describe('MONERA Domain & Privacy Rules (DEC-011, DEC-019, DEC-028)', () => {
  it('enforces exactly 6 fixed asset types', async () => {
    expect(isValidAssetType('WALLET')).toBe(true);
    expect(isValidAssetType('CRYPTO_CUSTOM')).toBe(false);

    const db = createInMemoryDb();
    const assetsService = new AssetsService(db, new InMemoryEventBus());

    await expect(
      assetsService.createAsset({
        ownerScopeId: 'local',
        assetType: 'CUSTOM_7TH_TYPE',
        name: 'Forbidden',
      })
    ).rejects.toThrow();
  });

  it('prevents duplicate transactions on repeated idempotencyKey and reverses immutably', async () => {
    const db = createInMemoryDb();
    const bus = new InMemoryEventBus();
    const assetsService = new AssetsService(db, bus);
    const txService = new TransactionsService(db, bus);

    const wallet = await assetsService.createAsset({
      ownerScopeId: 'local',
      assetType: 'WALLET',
      name: 'Tunai',
      initialBalanceMinor: 100000,
    });

    // Retry same idempotencyKey 3 times
    await txService.recordTransaction({
      ownerScopeId: 'local',
      idempotencyKey: 'idem-1',
      txKind: 'EXPENSE',
      amountMinor: 30000,
      assetId: wallet.id,
    });
    await txService.recordTransaction({
      ownerScopeId: 'local',
      idempotencyKey: 'idem-1',
      txKind: 'EXPENSE',
      amountMinor: 30000,
      assetId: wallet.id,
    });
    const tx3 = await txService.recordTransaction({
      ownerScopeId: 'local',
      idempotencyKey: 'idem-1',
      txKind: 'EXPENSE',
      amountMinor: 30000,
      assetId: wallet.id,
    });

    const afterSpend = await db.assets.findById('local', wallet.id);
    expect(afterSpend?.cachedBalanceMinor).toBe(70000);
    expect((await db.transactions.listByScope('local')).length).toBe(1);

    // Immutable reversal restores balance without deleting original row
    await txService.reverseTransaction('local', tx3.id);
    const afterReversal = await db.assets.findById('local', wallet.id);
    expect(afterReversal?.cachedBalanceMinor).toBe(100000);
    expect((await db.transactions.listByScope('local')).length).toBe(2);
    expect((await db.transactions.findById('local', tx3.id))?.status).toBe('REVERSED');
  });

  it('scrubs financial fields and PII in Sentry beforeSend hook', () => {
    const scrubbed = sentryBeforeSendScrubber({
      user: { email: 'user@example.com', ip_address: '127.0.0.1', id: 'u1' },
      extra: { amountMinor: 50000, note: 'Makan siang', walletName: 'BCA' },
      breadcrumbs: [{ category: 'ui.input', message: 'typed 50000' }],
    });

    expect(scrubbed.user?.email).toBeUndefined();
    expect(scrubbed.user?.ip_address).toBeUndefined();
    expect(scrubbed.extra?.amountMinor).toBe('[REDACTED]');
    expect(scrubbed.extra?.note).toBe('[REDACTED]');
    expect(scrubbed.extra?.walletName).toBe('[REDACTED]');
    expect(scrubbed.breadcrumbs?.[0]?.message).toBe('[REDACTED_INPUT]');
  });

  it('computes non-manipulative XP levels cleanly', () => {
    expect(computeLevelFromXp(0)).toBe(1);
    expect(computeLevelFromXp(100)).toBe(2);
    expect(computeLevelFromXp(300)).toBe(3);
  });
});
