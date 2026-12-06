/**
 * The Great Garden School OS - Disaster Recovery, Backup & Business Continuity Types
 * Phase 22E: Full-System & Tenant-Isolated Backup, Restore Invariants, Drills & Runbooks
 */

export type BackupStatus =
  | 'IDLE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'PARTIALLY_COMPLETED'
  | 'FAILED'
  | 'VERIFICATION_FAILED';

export type BackupType = 'FULL' | 'INCREMENTAL' | 'MANUAL' | 'SCHEDULED_DRILL';

export type RecoveryScope = 'FULL_SYSTEM' | 'SINGLE_MODULE' | 'TENANT_ISOLATED';

export type DataStoreType =
  | 'STUDENTS'
  | 'PARENTS'
  | 'ACADEMICS'
  | 'FINANCE'
  | 'INVENTORY'
  | 'PROCUREMENT'
  | 'HR_PAYROLL'
  | 'INTEGRATIONS'
  | 'AUDIT_TRAILS'
  | 'SETTINGS';

export interface StoreBackupResult {
  storeName: DataStoreType;
  recordCount: number;
  checksumSha256: string;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  sizeBytes: number;
  durationMs: number;
  error?: string;
}

export interface BackupRetentionPolicy {
  tier: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  retentionDays: number;
  expiresAt: string;
}

export interface BackupManifest {
  id: string;
  version: '22E.1';
  organizationId: string;
  organizationName: string;
  campusId?: string;
  type: BackupType;
  scope: RecoveryScope;
  initiatedByUserId: string;
  initiatedByUserName: string;
  startedAt: string;
  completedAt?: string;
  status: BackupStatus;
  schemaVersion: string; // e.g. "2026.10"
  stores: Record<DataStoreType, StoreBackupResult>;
  totalRecords: number;
  totalSizeBytes: number;
  manifestChecksum: string;
  encrypted: boolean;
  encryptionAlgorithm: string; // e.g. "AES-256-GCM-SIMULATED"
  isProtectedCopy: boolean; // Protects last known-good backup from retention deletion
  retentionPolicy: BackupRetentionPolicy;
  piiScrubbed: boolean;
  storageLocationRef: string; // Non-secret safe URI pointer e.g. "vault://tgg-backups/enc_..."
  failureReason?: string;
}

export interface BackupPayload {
  manifest: BackupManifest;
  data: Record<DataStoreType, any[]>;
}

export type RestoreTargetEnvironment =
  | 'ISOLATED_STAGING_SANDBOX'
  | 'PRODUCTION_CUTOVER';

export interface RestoreValidationCheck {
  id: string;
  name: string;
  category: 'INTEGRITY' | 'TENANT_ISOLATION' | 'FINANCIAL_ACCURACY' | 'IDEMPOTENCY' | 'SCHEMA';
  passed: boolean;
  message: string;
  details?: Record<string, any>;
}

export interface RestoreOperationResult {
  restoreJobId: string;
  backupId: string;
  targetEnvironment: RestoreTargetEnvironment;
  status: 'SUCCESS' | 'FAILED' | 'BLOCKED_BY_VALIDATION';
  validationChecks: RestoreValidationCheck[];
  restoredRecordCounts: Record<DataStoreType, number>;
  reconciledInvariants: {
    moneyPrecisionPreserved: boolean;
    referentialIntegrityValid: boolean;
    idempotencyPreserved: boolean;
    tenantIsolationStrict: boolean;
  };
  startedAt: string;
  completedAt: string;
  durationMs: number;
  executedBy: string;
  approvalReference?: string;
  reportSummary: string;
}

export interface RecoveryDrillReport {
  drillId: string;
  scenarioId: string;
  scenarioName: string;
  sourceBackupId: string;
  startedAt: string;
  completedAt: string;
  measuredDurationMs: number;
  rpoTargetSeconds: number;
  rpoAchievedSeconds: number;
  rtoTargetSeconds: number;
  rtoAchievedSeconds: number;
  passed: boolean;
  validationStepsExecuted: number;
  findings: string[];
}

export interface BusinessContinuityRunbook {
  scenarioId: string;
  title: string;
  category: 'DATA_CORRUPTION' | 'INFRASTRUCTURE_OUTAGE' | 'SECURITY_INCIDENT' | 'SCHOOL_OPERATIONS';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  detectionEvidence: string[];
  containmentSteps: string[];
  requiredApprovals: string[];
  affectedServices: string[];
  recoverySteps: string[];
  validationTests: string[];
  rollbackConditions: string[];
  criteriaForResuming: string[];
}

export interface RecoveryObjectiveTier {
  tier: number;
  name: string;
  description: string;
  scopeModules: string[];
  proposedRpoSeconds: number; // Recovery Point Objective (data freshness)
  proposedRtoSeconds: number; // Recovery Time Objective (downtime target)
  status: 'PROPOSAL_PENDING_APPROVAL' | 'INFRASTRUCTURE_CONSTRAINED';
}
