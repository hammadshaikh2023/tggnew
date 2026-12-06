/**
 * The Great Garden School OS - Database Migration Runner
 * Phase 22G: Deterministic, Version-Controlled SQL Schema Migrations
 *
 * Server-side only. Reads, validates, and executes version-controlled migrations
 * with transactional safety and cryptographic checksum verification.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { db } from './pool';

export interface MigrationRecord {
  id: string;
  migrationName: string;
  checksum: string;
  executedAt: string;
}

export interface MigrationResult {
  success: boolean;
  executedCount: number;
  executedMigrations: string[];
  alreadyApplied: string[];
  totalAvailable: number;
  error?: string;
}

class MigrationRunner {
  private static instance: MigrationRunner;

  private constructor() {}

  public static getInstance(): MigrationRunner {
    if (!MigrationRunner.instance) {
      MigrationRunner.instance = new MigrationRunner();
    }
    return MigrationRunner.instance;
  }

  private computeChecksum(content: string): string {
    return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
  }

  private async ensureMigrationTable(): Promise<void> {
    await db.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id VARCHAR(128) PRIMARY KEY,
        migration_name VARCHAR(255) NOT NULL,
        checksum VARCHAR(64) NOT NULL,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
  }

  public async getAppliedMigrations(): Promise<MigrationRecord[]> {
    if (!db.isConfigured()) return [];
    try {
      await this.ensureMigrationTable();
      const res = await db.query<any>(
        'SELECT id, migration_name as "migrationName", checksum, executed_at as "executedAt" FROM schema_migrations ORDER BY id ASC'
      );
      return res.rows;
    } catch {
      return [];
    }
  }

  /**
   * Discovers and executes pending migrations in deterministic order
   */
  public async runPendingMigrations(migrationsDir?: string): Promise<MigrationResult> {
    if (!db.isConfigured()) {
      return {
        success: false,
        executedCount: 0,
        executedMigrations: [],
        alreadyApplied: [],
        totalAvailable: 0,
        error: 'DATABASE_NOT_CONFIGURED: PostgreSQL database pool is offline',
      };
    }

    const metaDir =
      typeof (import.meta as any)?.dirname === 'string'
        ? ((import.meta as any).dirname as string)
        : undefined;
    const candidateDirs = migrationsDir
      ? [migrationsDir]
      : [
          ...(metaDir ? [path.resolve(metaDir, 'migrations')] : []),
          ...(typeof __dirname !== 'undefined' ? [path.resolve(__dirname, 'migrations')] : []),
          path.resolve(process.cwd(), 'src/backend/db/migrations'),
        ];
    const dir = candidateDirs.find((d) => fs.existsSync(d)) || candidateDirs[0];
    if (!fs.existsSync(dir)) {
      return {
        success: false,
        executedCount: 0,
        executedMigrations: [],
        alreadyApplied: [],
        totalAvailable: 0,
        error: `Migrations directory does not exist: ${dir}`,
      };
    }

    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort(); // Deterministic alphabetical order

    await this.ensureMigrationTable();
    const applied = await this.getAppliedMigrations();
    const appliedMap = new Map(applied.map((m) => [m.id, m]));

    const executedMigrations: string[] = [];
    const alreadyApplied: string[] = [];

    for (const file of files) {
      const migrationId = path.basename(file, '.sql');
      const filePath = path.join(dir, file);
      const sqlContent = fs.readFileSync(filePath, 'utf8');
      const checksum = this.computeChecksum(sqlContent);

      if (appliedMap.has(migrationId)) {
        const existing = appliedMap.get(migrationId)!;
        if (existing.checksum !== checksum) {
          console.warn(
            `[Migration Warning]: Migration ${migrationId} has checksum mismatch (applied: ${existing.checksum}, current: ${checksum})`
          );
        }
        alreadyApplied.push(migrationId);
        continue;
      }

      // Execute pending migration inside transaction
      try {
        await db.withTransaction(async (client) => {
          await client.query(sqlContent);
          await client.query(
            'INSERT INTO schema_migrations (id, migration_name, checksum) VALUES ($1, $2, $3)',
            [migrationId, file, checksum]
          );
        });
        executedMigrations.push(migrationId);
        console.log(`[Database Migration]: Successfully executed ${file}`);
      } catch (err: any) {
        console.error(`[Database Migration Error]: Failed on ${file}:`, err.message);
        return {
          success: false,
          executedCount: executedMigrations.length,
          executedMigrations,
          alreadyApplied,
          totalAvailable: files.length,
          error: `Migration ${file} failed: ${err.message}`,
        };
      }
    }

    return {
      success: true,
      executedCount: executedMigrations.length,
      executedMigrations,
      alreadyApplied,
      totalAvailable: files.length,
    };
  }
}

export const migrationRunner = MigrationRunner.getInstance();
