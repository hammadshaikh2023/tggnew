/**
 * The Great Garden School OS - PostgreSQL Connection Pool Manager
 * Phase 22G-F: Durable Relational Persistence Foundation & Fail-Closed Connection Pool
 *
 * Server-side only. Handles connection pooling, health checks, parameterized
 * queries, transactional blocks, and graceful shutdown.
 */

import pg from 'pg';
import { getServerConfig } from '../config/env';
import { DatabaseUnavailableError } from '../errors/databaseErrors';

const { Pool } = pg;

export interface DatabaseHealthStatus {
  configured: boolean;
  connected: boolean;
  latencyMs: number;
  activeConnections?: number;
  idleConnections?: number;
  totalConnections?: number;
  error?: string;
}

class DatabasePoolManager {
  private static instance: DatabasePoolManager;
  private pool: pg.Pool | null = null;

  private constructor() {
    this.initPool();
  }

  public static getInstance(): DatabasePoolManager {
    if (!DatabasePoolManager.instance) {
      DatabasePoolManager.instance = new DatabasePoolManager();
    }
    return DatabasePoolManager.instance;
  }

  private initPool(): void {
    const config = getServerConfig();
    if (!config.databaseUrl) {
      return;
    }

    try {
      this.pool = new Pool({
        connectionString: config.databaseUrl,
        ssl: config.databaseSsl
          ? {
              rejectUnauthorized: config.databaseRejectUnauthorized,
            }
          : false,
        min: config.databasePoolMin,
        max: config.databasePoolMax,
        connectionTimeoutMillis: 5000,
        idleTimeoutMillis: 30000,
      });

      this.pool.on('error', (err: Error) => {
        // Redact any potential credentials from error messages
        const sanitized = err.message.replace(/:\/\/.*@/, '://[REDACTED]@');
        console.error('[PostgreSQL Pool Error]: Unexpected client error', sanitized);
      });
    } catch (err: any) {
      const sanitized = (err.message || '').replace(/:\/\/.*@/, '://[REDACTED]@');
      console.warn('[PostgreSQL Pool Init Warning]: Failed to initialize pool:', sanitized);
      this.pool = null;
    }
  }

  public getPool(): pg.Pool | null {
    return this.pool;
  }

  public isConfigured(): boolean {
    return !!this.pool;
  }

  /**
   * Health probe executing actual SQL ping against database
   */
  public async checkHealth(): Promise<DatabaseHealthStatus> {
    if (!this.pool) {
      return {
        configured: false,
        connected: false,
        latencyMs: 0,
        error: 'DATABASE_URL environment variable is not configured',
      };
    }

    const t0 = performance.now();
    try {
      const client = await this.pool.connect();
      try {
        const res = await client.query('SELECT 1 as ping, NOW() as current_time');
        const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
        return {
          configured: true,
          connected: res.rows.length > 0 && res.rows[0].ping === 1,
          latencyMs,
          totalConnections: this.pool.totalCount,
          idleConnections: this.pool.idleCount,
          activeConnections: this.pool.waitingCount,
        };
      } finally {
        client.release();
      }
    } catch (err: any) {
      const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
      const sanitized = (err.message || 'Failed to connect to PostgreSQL instance').replace(
        /:\/\/.*@/,
        '://[REDACTED]@'
      );
      return {
        configured: true,
        connected: false,
        latencyMs,
        error: sanitized,
      };
    }
  }

  /**
   * Executes a parameterized query using the pool with fail-closed semantics
   */
  public async query<T = any>(text: string, params: any[] = []): Promise<pg.QueryResult<T>> {
    if (!this.pool) {
      throw new DatabaseUnavailableError('DATABASE_NOT_CONFIGURED: PostgreSQL database pool is not available.');
    }
    try {
      return await this.pool.query<T>(text, params);
    } catch (err: any) {
      if (
        err.code === 'ECONNREFUSED' ||
        err.code === 'ETIMEDOUT' ||
        err.code === 'ENOTFOUND' ||
        err.code === '57P01' ||
        err.message?.includes('connect ECONNREFUSED')
      ) {
        throw new DatabaseUnavailableError(`PostgreSQL connection failed: ${err.message}`);
      }
      throw err;
    }
  }

  /**
   * Executes a callback within a managed transaction (BEGIN ... COMMIT ... ROLLBACK)
   */
  public async withTransaction<T>(
    callback: (client: pg.PoolClient) => Promise<T>
  ): Promise<T> {
    if (!this.pool) {
      throw new DatabaseUnavailableError('DATABASE_NOT_CONFIGURED: PostgreSQL database pool is not available.');
    }

    let client: pg.PoolClient;
    try {
      client = await this.pool.connect();
    } catch (err: any) {
      throw new DatabaseUnavailableError(`Failed to acquire transaction client: ${err.message}`);
    }

    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rbError: any) {
        console.error('[PostgreSQL Transaction]: Rollback error:', rbError.message);
      }
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Graceful pool termination
   */
  public async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  public async shutdown(): Promise<void> {
    return this.close();
  }
}

export const db = DatabasePoolManager.getInstance();
