import { AssetType, OwnerScopeId, TxKind } from '../types/domain.types';

export type StructuredDomainEvent =
  | {
      type: 'TransactionRecorded';
      payload: {
        transactionId: string;
        txKind: TxKind;
        assetType: AssetType;
        assetId: string;
        categoryId: string | null;
        occurredAt: string;
      };
    }
  | {
      type: 'TransactionReversed';
      payload: {
        originalTxId: string;
        reversalTxId: string;
        assetId: string;
      };
    }
  | {
      type: 'AssetUpdated';
      payload: {
        assetId: string;
        assetType: AssetType;
        action: 'CREATED' | 'UPDATED' | 'ARCHIVED';
      };
    }
  | {
      type: 'GoalContributed';
      payload: {
        jarId: string;
        assetId: string;
        completed: boolean;
      };
    }
  | {
      type: 'DebtSettled';
      payload: {
        recordId: string;
        assetType: AssetType;
        fullyPaid: boolean;
      };
    }
  | {
      type: 'SyncCompleted';
      payload: {
        pushedCount: number;
        pulledCount: number;
        conflictCount: number;
        syncedAt: string;
      };
    }
  | {
      type: 'SessionScopeChanged';
      payload: {
        previousScope: OwnerScopeId;
        newScope: OwnerScopeId;
      };
    };

export type DomainEventType = StructuredDomainEvent['type'];
export type DomainEventHandler<T extends DomainEventType = DomainEventType> = (
  event: Extract<StructuredDomainEvent, { type: T }>
) => void;

export interface EventBusPort {
  publish(event: StructuredDomainEvent): void;
  subscribe<T extends DomainEventType>(eventType: T, handler: DomainEventHandler<T>): () => void;
  clear(): void;
}

export class InMemoryEventBus implements EventBusPort {
  private readonly listeners = new Map<DomainEventType, Set<DomainEventHandler<never>>>();

  publish(event: StructuredDomainEvent): void {
    const handlers = this.listeners.get(event.type);
    if (!handlers) return;
    for (const handler of handlers) {
      (handler as (e: StructuredDomainEvent) => void)(event);
    }
  }

  subscribe<T extends DomainEventType>(eventType: T, handler: DomainEventHandler<T>): () => void {
    let set = this.listeners.get(eventType);
    if (!set) {
      set = new Set();
      this.listeners.set(eventType, set);
    }
    set.add(handler as unknown as DomainEventHandler<never>);
    return () => {
      set?.delete(handler as unknown as DomainEventHandler<never>);
    };
  }

  clear(): void {
    this.listeners.clear();
  }
}
