/**
 * The Great Garden School OS - System Health & Readiness Routes
 * Phase 22G-F: Liveness, Truthful Readiness & Redacted Diagnostics
 */

import { Router, Request, Response } from 'express';
import { db } from '../db/pool';
import { migrationRunner } from '../db/migrationRunner';
import { getServerConfig, isPostgresMode, isDemoMode } from '../config/env';
import { requireAuth, requireRole } from '../middleware/authMiddleware';

const router = Router();
const startTime = Date.now();

/**
 * GET /api/v1/health
 * Liveness Probe: Fast probe reporting if HTTP process is alive
 */
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
  res.status(200).json({
    status: 'alive',
    service: 'The Great Garden School OS - Backend API',
    uptimeSeconds,
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/v1/health/ready
 * Readiness Probe: Checks whether required dependencies for the active mode are ready
 */
router.get('/ready', async (_req: Request, res: Response): Promise<void> => {
  const config = getServerConfig();
  const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);

  if (isPostgresMode()) {
    const dbHealth = await db.checkHealth();
    if (!dbHealth.connected) {
      // In postgres mode, unready database MUST return 503 Service Unavailable!
      res.status(503).json({
        status: 'not_ready',
        databaseMode: 'postgres',
        database: {
          connected: false,
          configured: dbHealth.configured,
          error: dbHealth.error || 'Database connection offline',
        },
        uptimeSeconds,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    res.status(200).json({
      status: 'ready',
      databaseMode: 'postgres',
      database: {
        connected: true,
        configured: true,
        latencyMs: dbHealth.latencyMs,
      },
      uptimeSeconds,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // DEMO Mode readiness: Truthfully reported as demo mode
  res.status(200).json({
    status: 'ready',
    databaseMode: 'demo',
    note: 'DEMO MODE: Running with isolated in-memory test fixtures. No production database durability.',
    database: {
      connected: false,
      configured: false,
      mode: 'demo_memory_store',
    },
    uptimeSeconds,
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/v1/health/diagnostics
 * Internal Diagnostics: Redacted operational metrics (Gated to Super Admin or local dev)
 */
router.get('/diagnostics', requireAuth, requireRole('super_admin'), async (_req: Request, res: Response): Promise<void> => {
  const config = getServerConfig();
  const dbHealth = await db.checkHealth();
  const memory = process.memoryUsage();

  res.json({
    service: 'The Great Garden School OS',
    version: '22G-F.1.0',
    environment: config.nodeEnv,
    databaseMode: config.databaseMode,
    runtimeProfile: config.runtimeProfile,
    boundPort: config.port,
    portResolutionReason: config.portResolutionReason,
    database: {
      provider: 'PostgreSQL',
      configured: dbHealth.configured,
      connected: dbHealth.connected,
      latencyMs: dbHealth.latencyMs,
      totalConnections: dbHealth.totalConnections ?? 0,
      idleConnections: dbHealth.idleConnections ?? 0,
      activeConnections: dbHealth.activeConnections ?? 0,
      // Redacted error (no credentials leaked)
      error: dbHealth.error ? dbHealth.error.replace(/:\/\/.*@/, '://[REDACTED]@') : undefined,
    },
    system: {
      nodeVersion: process.version,
      rssMemoryMb: Math.round(memory.rss / (1024 * 1024)),
      heapUsedMb: Math.round(memory.heapUsed / (1024 * 1024)),
      heapTotalMb: Math.round(memory.heapTotal / (1024 * 1024)),
    },
  });
});

/**
 * GET /api/v1/health/migrations
 * Check migration status and history
 */
router.get('/migrations', async (_req: Request, res: Response): Promise<void> => {
  try {
    const applied = await migrationRunner.getAppliedMigrations();
    res.json({
      success: true,
      databaseMode: getServerConfig().databaseMode,
      databaseConfigured: db.isConfigured(),
      appliedCount: applied.length,
      appliedMigrations: applied,
    });
  } catch (err: any) {
    res.status(500).json({ error: { code: 'MIGRATIONS_QUERY_FAILED', message: err.message } });
  }
});

/**
 * POST /api/v1/health/migrate
 * Execute pending database migrations (Restricted to Super Admin)
 */
router.post(
  '/migrate',
  requireAuth,
  requireRole('super_admin'),
  async (_req: Request, res: Response): Promise<void> => {
    try {
      const result = await migrationRunner.runPendingMigrations();
      if (!result.success) {
        res.status(500).json({
          success: false,
          error: { code: 'MIGRATION_EXECUTION_FAILED', message: result.error },
        });
        return;
      }

      res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'MIGRATION_ERROR', message: err.message } });
    }
  }
);

export default router;
