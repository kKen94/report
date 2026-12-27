import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

/** The database the api queries: Drizzle over a pool of connections. */
export type Database = NodePgDatabase & { $client: Pool };

/** What the api needs to open the database. */
export interface DatabaseOptions {
  /** The connection string, `postgres://user:password@host:port/database`: it can hold a password, so it is never logged. */
  url: string;
  /**
   * Called when a connection resting in the pool breaks, for example because Postgres restarted. The pool replaces it
   * on the next query; without this listener the error would stop the process.
   */
  onIdleError: (error: Error) => void;
  /** How long a query waits for Postgres to answer, in milliseconds; only a spec changes it. */
  queryTimeoutMs?: number;
}
