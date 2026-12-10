import { DatabasePort } from '../../../core/ports/database.port';

export type InitializableDatabasePort = DatabasePort & { initialize(): Promise<void> };

export function createMobileSqliteAdapter(): InitializableDatabasePort | null {
  return null;
}
