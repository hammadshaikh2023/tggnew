/**
 * The Great Garden School OS - Express Application Setup
 * Phase 22G: Unified Server-Side SaaS Routing, Middleware & Security
 */

import express, { Request, Response, NextFunction } from 'express';
import {
  correlationIdMiddleware,
  securityHeadersMiddleware,
  corsMiddleware,
  rateLimitMiddleware,
} from './middleware/securityMiddleware';
import { authenticate } from './middleware/authMiddleware';

import authRoutes from './routes/authRoutes';
import studentRoutes from './routes/studentRoutes';
import parentRoutes from './routes/parentRoutes';
import auditRoutes from './routes/auditRoutes';
import healthRoutes from './routes/healthRoutes';

import { getServerConfig } from './config/env';

export function createExpressApp(): express.Application {
  const app = express();
  const config = getServerConfig();

  // Audit trust proxy configuration: Only trust validated upstream proxies
  // (loopback for AI Studio Nginx supervisor, 1 hop for Cloud Run container ingress, false for direct)
  try {
    app.set('trust proxy', config.trustProxy);
  } catch (err: any) {
    const safeFallback =
      config.runtimeProfile === 'cloud_run'
        ? 1
        : config.runtimeProfile === 'aistudio_supervisor'
          ? 'loopback'
          : false;
    console.log(
      `[TGG School OS] Invalid trust proxy value rejected by Express (${err?.message || 'unknown error'}); falling back to ${String(safeFallback)}.`
    );
    app.set('trust proxy', safeFallback);
  }

  // Basic middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Security & Observability middleware
  app.use(correlationIdMiddleware);
  app.use(securityHeadersMiddleware);
  app.use(corsMiddleware);
  app.use('/api', rateLimitMiddleware);

  // Authentication extraction (API routes only)
  app.use('/api', authenticate);

  // API v1 Routes
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/students', studentRoutes);
  app.use('/api/v1/parents', parentRoutes);
  app.use('/api/v1/audit', auditRoutes);
  app.use('/api/v1/health', healthRoutes);

  // Catch-all for undefined API routes
  app.use('/api/*', (req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: 'API_ENDPOINT_NOT_FOUND',
        message: `Endpoint ${req.method} ${req.originalUrl} does not exist.`,
        correlationId: req.correlationId,
      },
    });
  });

  // Global Error Handler
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    console.error(`[Server Error] [${req.correlationId}]:`, err);
    res.status(err.status || 500).json({
      error: {
        code: err.code || 'INTERNAL_SERVER_ERROR',
        message: err.message || 'An unexpected error occurred on the server.',
        correlationId: req.correlationId,
      },
    });
  });

  return app;
}

export const app = createExpressApp();
