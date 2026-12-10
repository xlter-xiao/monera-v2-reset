import { EventBusPort } from '../../core/events/event-bus';
import { DatabasePort } from '../../core/ports/database.port';
import { OwnerScopeId } from '../../core/types/domain.types';
import { getSupabaseClient, isSupabaseConfigured } from '../db/supabase/supabase-client';
import { logger } from '../monitoring/logger';

const MAX_RETRIES = 5;

export interface PushMutationResult {
  idempotency_key: string;
  status: 'APPLIED' | 'ALREADY_APPLIED' | 'CONFLICT_SERVER_WON' | 'REJECTED';
  error_code?: string;
}

export class OutboxSyncEngine {
  constructor(
    private readonly db: DatabasePort,
    private readonly eventBus: EventBusPort
  ) {}

  async syncNow(scopeId: OwnerScopeId): Promise<{ pushed: number; pulled: number; conflicts: number }> {
    if (scopeId === 'local' || !isSupabaseConfigured() || !this.db.outbox || !this.db.syncState) {
      return { pushed: 0, pulled: 0, conflicts: 0 };
    }

    const client = getSupabaseClient();
    const pending = await this.db.outbox.listPending(scopeId, 50);
    let pushed = 0;
    let conflicts = 0;

    if (pending.length > 0) {
      const mutations = pending.map((item) => ({
        idempotency_key: item.idempotencyKey,
        entity_table: item.entityTable,
        entity_id: item.entityId,
        operation: item.operation,
        client_base_version: item.clientBaseVersion,
        payload: JSON.parse(item.payloadJson) as Record<string, unknown>,
      }));

      const { data, error } = await client.rpc('sync_push_mutations', { mutations });
      if (error) {
        for (const item of pending) {
          const nextRetry = item.retryCount + 1;
          await this.db.outbox.markStatus(
            item.id,
            nextRetry >= MAX_RETRIES ? 'DEAD_LETTER' : 'FAILED_RETRYABLE',
            nextRetry,
            'SYNC_RPC_ERROR'
          );
        }
        logger.error(error, { moduleName: 'sync', errorCode: 'SYNC_PUSH_FAILED' });
        throw error;
      }

      const results = (data ?? []) as PushMutationResult[];
      const resultMap = new Map(results.map((r) => [r.idempotency_key, r]));

      for (const item of pending) {
        const res = resultMap.get(item.idempotencyKey);
        if (!res) continue;
        if (res.status === 'APPLIED' || res.status === 'ALREADY_APPLIED') {
          await this.db.outbox.markStatus(item.id, 'SYNCED', item.retryCount, null);
          pushed += 1;
        } else if (res.status === 'CONFLICT_SERVER_WON') {
          await this.db.outbox.markStatus(item.id, 'SYNCED', item.retryCount, 'CONFLICT_SERVER_WON');
          conflicts += 1;
        } else {
          await this.db.outbox.markStatus(
            item.id,
            'DEAD_LETTER',
            item.retryCount + 1,
            res.error_code ?? 'REJECTED'
          );
        }
      }
    }

    const state = await this.db.syncState.get(scopeId);
    const { data: pullData, error: pullError } = await client.rpc('sync_pull_delta', {
      since_cursor: state?.lastServerCursor ?? '1970-01-01T00:00:00.000Z',
    });

    if (pullError) {
      logger.error(pullError, { moduleName: 'sync', errorCode: 'SYNC_PULL_FAILED' });
      throw pullError;
    }

    const pulled = Array.isArray((pullData as { changes?: unknown[] } | null)?.changes)
      ? ((pullData as { changes: unknown[] }).changes.length)
      : 0;
    const nextCursor = (pullData as { next_cursor?: string } | null)?.next_cursor ?? new Date().toISOString();
    const syncedAt = new Date().toISOString();

    await this.db.syncState.upsert({
      ownerScopeId: scopeId,
      lastServerCursor: nextCursor,
      lastSyncedAt: syncedAt,
    });

    this.eventBus.publish({
      type: 'SyncCompleted',
      payload: {
        pushedCount: pushed,
        pulledCount: pulled,
        conflictCount: conflicts,
        syncedAt,
      },
    });

    return { pushed, pulled, conflicts };
  }
}
