/**
 * The Great Garden School OS - Unified Server Entry Point
 * Phase 22G-F: Express Full-Stack Application with Cloud Run & AI Studio Supervisor Compatibility
 *
 * Runs Express backend APIs under /api/v1/* and mounts Vite dev middleware
 * in development, or serves static production build in production.
 */

import express from 'express';
import { createExpressApp } from './src/backend/app';
import { db } from './src/backend/db/pool';
import { getServerConfig, isPostgresMode } from './src/backend/config/env';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

async function startServer(): Promise<void> {
  const config = getServerConfig();
  const app = createExpressApp();
  const isProd = config.nodeEnv === 'production';
  const port = config.port;

  if (!isProd) {
    // Mount Vite dev server in middleware mode
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve pre-compiled frontend assets (handles both tsx server.ts and bundled dist/server.js)
    const candidateDistPaths = [
      path.resolve(process.cwd(), 'dist'),
      path.resolve(currentDir, 'dist'),
      currentDir,
    ];
    const distPath = candidateDistPaths.find((candidate) =>
      fs.existsSync(path.resolve(candidate, 'index.html'))
    );
    if (distPath) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  const server = app.listen(port, '0.0.0.0', async () => {
    console.log(
      `[TGG School OS] Backend API & UI running on http://0.0.0.0:${port} [Profile: ${config.runtimeProfile}, DB Mode: ${config.databaseMode}]`
    );
    console.log(`  ➜  Local:   http://localhost:${port}/`);
    console.log(`  ➜  Network: http://0.0.0.0:${port}/`);
    console.log(`[TGG School OS] Port resolution: ${config.portResolutionReason}`);

    // Verify database connectivity (fail-closed behavior enforced on /api/v1/health/ready and DB queries)
    if (isPostgresMode()) {
      try {
        const health = await db.checkHealth();
        if (health.connected) {
          console.log(`[TGG School OS] PostgreSQL Connected successfully (${health.latencyMs}ms latency)`);
        } else {
          console.log(
            `[TGG School OS] PostgreSQL mode active (database currently offline; /api/v1/health/ready enforces HTTP 503 fail-closed until PostgreSQL is reachable).`
          );
        }
      } catch {
        console.log(
          `[TGG School OS] PostgreSQL mode active (database readiness pending; /api/v1/health/ready enforces HTTP 503 fail-closed).`
        );
      }
    } else {
      console.log(`[TGG School OS] Operating in DEMO mode (isolated in-memory fixtures).`);
    }
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[TGG School OS Port Conflict]: Port ${port} is already occupied. Ensure no competing processes or proxies are bound to ${port}.`
      );
    } else {
      console.error('[TGG School OS Server Error]:', err);
    }
    process.exit(1);
  });

  const shutdown = async (signal: string) => {
    console.log(`[TGG School OS] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await db.shutdown();
      console.log(`[TGG School OS] Clean shutdown completed.`);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[TGG School OS] Fatal server startup error:', err.message);
  process.exit(1);
});
