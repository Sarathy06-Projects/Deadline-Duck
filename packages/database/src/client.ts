import { Pool } from '@neondatabase/serverless';
import { sql } from 'drizzle-orm';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

export type Database = NeonDatabase<typeof schema>;
export type DatabaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

interface DbSingleton {
  pool: Pool | null;
  db: Database | null;
  connectionString: string | null;
}

const globalForDb = globalThis as typeof globalThis & {
  __deadlineDuckDb?: DbSingleton;
};

function getSingletonState(): DbSingleton {
  if (!globalForDb.__deadlineDuckDb) {
    globalForDb.__deadlineDuckDb = {
      pool: null,
      db: null,
      connectionString: null,
    };
  }
  return globalForDb.__deadlineDuckDb;
}

function resolveDatabaseUrl(explicitUrl?: string): string {
  const url = explicitUrl ?? process.env.DATABASE_URL;
  if (!url || url.trim().length === 0) {
    throw new Error(
      'DATABASE_URL environment variable is not set. Configure a Neon Serverless PostgreSQL connection string.',
    );
  }
  return url;
}

/**
 * Returns a module/global-cached Neon Pool instance so serverless warm
 * invocations reuse pooled connections rather than opening a connection per request.
 */
export function getPool(connectionString?: string): Pool {
  const url = resolveDatabaseUrl(connectionString);
  const state = getSingletonState();

  if (state.pool && state.connectionString === url) {
    return state.pool;
  }

  const pool = new Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  state.pool = pool;
  state.connectionString = url;
  state.db = null;

  return pool;
}

/**
 * Returns the Drizzle ORM instance backed by the pooled Neon Serverless driver.
 */
export function getDb(connectionString?: string): Database {
  const state = getSingletonState();
  const pool = getPool(connectionString);

  if (state.db) {
    return state.db;
  }

  const db = drizzle(pool, { schema });
  state.db = db;
  return db;
}

/**
 * Executes a callback inside an ACID PostgreSQL transaction.
 */
export async function withTransaction<T>(
  fn: (tx: DatabaseTransaction) => Promise<T>,
  connectionString?: string,
): Promise<T> {
  const db = getDb(connectionString);
  return db.transaction(fn);
}

/**
 * Verifies database reachability and measures round-trip latency.
 */
export async function checkDatabaseHealth(
  connectionString?: string,
): Promise<{ connected: boolean; latencyMs?: number }> {
  if (!connectionString && (!process.env.DATABASE_URL || process.env.DATABASE_URL.trim() === '')) {
    return { connected: false };
  }

  const startedAt = Date.now();
  try {
    const db = getDb(connectionString);
    await db.execute(sql`SELECT 1`);
    return {
      connected: true,
      latencyMs: Date.now() - startedAt,
    };
  } catch {
    return { connected: false };
  }
}

/**
 * Gracefully drains the cached connection pool (useful for CLI scripts and tests).
 */
export async function closePool(): Promise<void> {
  const state = getSingletonState();
  if (state.pool) {
    await state.pool.end();
    state.pool = null;
    state.db = null;
    state.connectionString = null;
  }
}
