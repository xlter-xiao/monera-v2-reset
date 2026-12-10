import { SqliteDatabaseAdapter } from './sqlite-database.adapter';

export function createMobileSqliteAdapter(): SqliteDatabaseAdapter {
  return new SqliteDatabaseAdapter('monera.db');
}
