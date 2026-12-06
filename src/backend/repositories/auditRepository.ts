/**
 * The Great Garden School OS - Audit Repository
 * Phase 22G-F: Durable Relational Audit Trail Persistence & Fail-Closed Modes
 */

import { AuditLogEntry, AuditFilterParams } from '../../types/audit';
import { db } from '../db/pool';
import { isPostgresMode } from '../config/env';
import { DatabaseUnavailableError, TenantIsolationViolationError } from '../errors/databaseErrors';
import { auditService } from '../../services/audit/auditService';

export interface BackendAuditEvent {
  organizationId: string;
  campusId?: string;
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  actorEmail?: string;
  action?: string;
  module?: string;
  resource?: string;
  targetId?: string;
  targetLabel?: string;
  details?: Record<string, any>;
  status?: 'SUCCESS' | 'FAILURE' | 'WARNING';
  ipAddress?: string;
  critical?: boolean;
}

export interface BackendAuditFilterParams extends Partial<AuditFilterParams> {
  module?: string;
  resource?: string;
}

export class AuditRepository {
  private static instance: AuditRepository;

  private constructor() {}

  public static getInstance(): AuditRepository {
    if (!AuditRepository.instance) {
      AuditRepository.instance = new AuditRepository();
    }
    return AuditRepository.instance;
  }

  public async recordEvent(event: BackendAuditEvent): Promise<void> {
    if (!event.organizationId) {
      throw new TenantIsolationViolationError('organizationId is required for audit event');
    }

    if (!isPostgresMode()) {
      auditService.log({
        organizationId: event.organizationId,
        campusId: event.campusId,
        actorId: event.actorId || 'system',
        actorName: event.actorName || 'System Service',
        actorRole: (event.actorRole as any) || 'system_admin',
        action: (event.action as any) || 'CUSTOM_EVENT',
        entityType: (event.module as any) || 'SYSTEM_SETTINGS',
        entityId: event.targetId || 'unknown',
        entityName: event.targetLabel || 'Audit Event',
        details: event.details || {},
        status: event.status === 'FAILURE' ? 'FAILURE' : 'SUCCESS',
      });
      return;
    }

    if (!db.isConfigured()) {
      const msg = 'POSTGRES_MODE_UNAVAILABLE: Cannot record audit event without active PostgreSQL connection.';
      console.error(`[CRITICAL AUDIT FAILURE]: ${msg}`);
      if (event.critical) {
        throw new DatabaseUnavailableError(msg);
      }
      return;
    }

    const id = `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const query = `
      INSERT INTO audit_events (
        id, organization_id, campus_id, actor_id, actor_role, actor_name,
        action, module, resource, target_id, target_label, details, status, ip_address
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    `;

    const values = [
      id,
      event.organizationId,
      event.campusId || null,
      event.actorId || 'unknown_actor',
      event.actorRole || 'system',
      event.actorName || 'System',
      event.action || 'MODIFY',
      event.module || 'SYSTEM',
      event.resource || 'SYSTEM',
      event.targetId || null,
      event.targetLabel || null,
      event.details ? JSON.stringify(event.details) : null,
      event.status || 'SUCCESS',
      event.ipAddress || null,
    ];

    try {
      await db.query(query, values);
    } catch (err: any) {
      console.error('[Audit Repository Error]: Failed to write audit event:', err.message);
      if (event.critical) {
        throw new DatabaseUnavailableError(`Failed to persist critical audit record: ${err.message}`);
      }
    }
  }

  public async getEvents(
    params: BackendAuditFilterParams = {},
    organizationId: string
  ): Promise<any[]> {
    if (!organizationId) {
      throw new TenantIsolationViolationError('organizationId is required for audit event query');
    }

    if (!isPostgresMode()) {
      return auditService.getLogs(params);
    }

    if (!db.isConfigured()) {
      throw new DatabaseUnavailableError('POSTGRES_MODE_UNAVAILABLE: PostgreSQL database pool is offline.');
    }

    const conditions: string[] = ['organization_id = $1'];
    const values: any[] = [organizationId];
    let paramIndex = 2;

    if (params.campusId && params.campusId !== 'all') {
      conditions.push(`campus_id = $${paramIndex}`);
      values.push(params.campusId);
      paramIndex++;
    }

    const query = `
      SELECT id, organization_id as "organizationId", campus_id as "campusId",
             actor_id as "actorId", actor_role as "actorRole", actor_name as "actorName",
             action, module, resource, target_id as "targetId", target_label as "targetLabel",
             details, status, ip_address as "ipAddress", timestamp
      FROM audit_events
      WHERE ${conditions.join(' AND ')}
      ORDER BY timestamp DESC
      LIMIT 100
    `;

    const res = await db.query(query, values);
    return res.rows;
  }
}

export const auditRepository = AuditRepository.getInstance();
