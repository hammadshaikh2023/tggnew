-- ==============================================================================
-- The Great Garden School OS - Migration 003: Durable Audit Trail Schema
-- Phase 22G: Immutable Server-Side Audit Logs for Security & Compliance
-- ==============================================================================

CREATE TABLE IF NOT EXISTS audit_events (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  campus_id VARCHAR(64) REFERENCES campuses(id) ON DELETE SET NULL,
  actor_id VARCHAR(64) NOT NULL,
  actor_role VARCHAR(64) NOT NULL,
  actor_name VARCHAR(255) NOT NULL,
  action VARCHAR(64) NOT NULL,
  module VARCHAR(64) NOT NULL,
  resource VARCHAR(64) NOT NULL,
  target_id VARCHAR(128),
  target_label VARCHAR(255),
  details JSONB,
  status VARCHAR(32) NOT NULL DEFAULT 'SUCCESS', -- 'SUCCESS', 'FAILURE', 'WARNING'
  ip_address VARCHAR(45),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_org_timestamp ON audit_events(organization_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_events(organization_id, actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_module_action ON audit_events(organization_id, module, action);
