import { QueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';

import { InMemoryEventBus } from '../core/events/event-bus';
import { DatabasePort } from '../core/ports/database.port';
import { createMobileSqliteAdapter } from './db/sqlite/sqlite-adapter-loader';
import { InMemoryPreviewDatabaseAdapter } from './db/supabase/in-memory-preview.adapter';
import { isSupabaseConfigured } from './db/supabase/supabase-client';
import { SupabaseWebDatabaseAdapter } from './db/supabase/supabase-web.adapter';
import { ExpoFilePortabilityAdapter } from './portability/portability.service';
import { ExpoSecureStorageAdapter, PinBiometricLockAdapter } from './security/secure-lock';
import { OutboxSyncEngine } from './sync/outbox-sync.engine';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
    },
  },
});

export const eventBus = new InMemoryEventBus();
export const secureStorage = new ExpoSecureStorageAdapter();
export const authLock = new PinBiometricLockAdapter(secureStorage);
export const filePortability = new ExpoFilePortabilityAdapter();

const sqliteAdapter = Platform.OS === 'web' ? null : createMobileSqliteAdapter();
const webAdapter =
  Platform.OS === 'web'
    ? isSupabaseConfigured()
      ? new SupabaseWebDatabaseAdapter()
      : new InMemoryPreviewDatabaseAdapter()
    : null;

export const databasePort: DatabasePort = (sqliteAdapter ?? webAdapter) as DatabasePort;
export const syncEngine = new OutboxSyncEngine(databasePort, eventBus);

let initialized = false;

export async function initializeAppInfrastructure(): Promise<void> {
  if (initialized) return;
  if (sqliteAdapter) {
    await sqliteAdapter.initialize();
  }

  // Clear all cached financial queries whenever user scope changes (SPEC-003)
  eventBus.subscribe('SessionScopeChanged', () => {
    queryClient.clear();
  });

  eventBus.subscribe('TransactionRecorded', () => {
    void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    void queryClient.invalidateQueries({ queryKey: ['assets'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['budgets'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
  });

  eventBus.subscribe('TransactionReversed', () => {
    void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    void queryClient.invalidateQueries({ queryKey: ['assets'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['budgets'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
  });

  eventBus.subscribe('AssetUpdated', () => {
    void queryClient.invalidateQueries({ queryKey: ['assets'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  });

  eventBus.subscribe('SyncCompleted', () => {
    void queryClient.invalidateQueries();
  });

  initialized = true;
}
