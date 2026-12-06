/**
 * The Great Garden School OS - Backend Security & Sanitization Middleware
 * Phase 22G: Security Headers, Correlation IDs, CORS & Rate Limiting
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { getServerConfig } from '../config/env';

/**
 * Attaches unique request correlation ID (X-Request-Id)
 */
export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const reqId = (req.headers['x-request-id'] as string) || `req_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  req.correlationId = reqId;
  res.setHeader('X-Request-Id', reqId);
  next();
}

/**
 * Standard Security Headers with Environment-Specific Frame Protection (Clickjacking defense)
 */
export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  const config = getServerConfig();
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Staging / Production: Strict clickjacking defense
  if (config.nodeEnv === 'production' || config.nodeEnv === 'staging') {
    res.setHeader('Content-Security-Policy', `frame-ancestors ${config.frameAncestors};`);
    if (config.frameAncestors === "'none'") {
      res.setHeader('X-Frame-Options', 'DENY');
    } else if (config.frameAncestors.includes("'self'")) {
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    }
  } else {
    // Development / AI Studio: Narrow CSP frame-ancestors permitting AI Studio embedding without conflicting X-Frame-Options
    res.setHeader('Content-Security-Policy', `frame-ancestors ${config.frameAncestors};`);
  }

  next();
}

/**
 * CORS handling
 */
export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const config = getServerConfig();
  const origin = req.headers.origin;

  if (origin && (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Request-Id'
    );
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}

/**
 * Sliding Window In-Memory Rate Limiter
 */
interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  const config = getServerConfig();
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown_ip';
  const now = Date.now();

  const record = rateLimitStore.get(clientIp);

  if (!record || now > record.resetAt) {
    rateLimitStore.set(clientIp, {
      count: 1,
      resetAt: now + config.rateLimitWindowMs,
    });
    next();
    return;
  }

  record.count += 1;
  if (record.count > config.rateLimitMaxRequests) {
    const retryAfter = Math.ceil((record.resetAt - now) / 1000);
    res.setHeader('Retry-After', retryAfter.toString());
    res.status(429).json({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please retry later.',
        retryAfterSeconds: retryAfter,
      },
    });
    return;
  }

  next();
}

/**
 * Dedicated Rate Limiter for Authentication & Login Endpoints
 */
const loginRateLimitStore = new Map<string, RateLimitRecord>();

export function loginRateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  const config = getServerConfig();
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown_ip';
  const now = Date.now();

  const record = loginRateLimitStore.get(clientIp);

  if (!record || now > record.resetAt) {
    loginRateLimitStore.set(clientIp, {
      count: 1,
      resetAt: now + config.loginRateLimitWindowMs,
    });
    next();
    return;
  }

  record.count += 1;
  if (record.count > config.loginRateLimitMax) {
    const retryAfter = Math.ceil((record.resetAt - now) / 1000);
    res.setHeader('Retry-After', retryAfter.toString());
    res.status(429).json({
      error: {
        code: 'LOGIN_RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts. Please wait before retrying.',
        retryAfterSeconds: retryAfter,
      },
    });
    return;
  }

  next();
}
