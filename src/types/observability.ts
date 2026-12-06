/**
 * The Great Garden School OS - System Observability & Release Readiness Types
 * Phase 22F: Production Readiness, Health Checks, Telemetry Boundaries & Release Verdict
 */

export type SubsystemStatus = 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'INITIALIZING';

export type ReleaseVerdict = 'GO' | 'CONDITIONAL_GO' | 'NO_GO';

export type InfrastructureLayer = 
  | 'CLIENT_PRESENTATION'
  | 'SESSION_RBAC_AUTHORIZATION'
  | 'CANONICAL_DOMAIN_SERVICES'
  | 'PERSISTENCE_STORAGE'
  | 'CRYPTOGRAPHIC_SECRETS'
  | 'BACKGROUND_ASYNC_JOBS'
  | 'OBJECT_STORAGE'
  | 'DISASTER_RECOVERY';

export interface SubsystemHealth {
  id: string;
  name: string;
  status: SubsystemStatus;
  latencyMs: number;
  recordCount: number;
  lastChecked: string;
  details: string;
  tier: 'TIER_1_CRITICAL' | 'TIER_2_CORE' | 'TIER_3_SUPPORTING';
}

export interface MemoryMetrics {
  usedJsHeapSize?: number;
  totalJsHeapSize?: number;
  jsHeapSizeLimit?: number;
  isAvailable: boolean;
  source: 'browser_performance' | 'process_memory' | 'unavailable';
}

export interface ArchitectureGapItem {
  id: string;
  subsystem: string;
  currentCapability: string;
  productionRequirement: string;
  riskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  recommendedCloudService: string;
  isBlockerForMultiTenantProduction: boolean;
}

export interface ReadinessChecklistItem {
  id: string;
  category: 'SECURITY' | 'TENANT_ISOLATION' | 'FINANCE' | 'PERFORMANCE' | 'DISASTER_RECOVERY' | 'DEPLOYMENT';
  title: string;
  description: string;
  status: 'VERIFIED' | 'CONDITIONAL' | 'BLOCKED';
  evidence: string;
}

export interface SystemHealthReport {
  timestamp: string;
  uptimeSeconds: number;
  overallStatus: SubsystemStatus;
  releaseVerdict: ReleaseVerdict;
  activeOrganization: string;
  activeCampus: string;
  version: string;
  environment: 'development' | 'staging' | 'production';
  subsystems: SubsystemHealth[];
  memory: MemoryMetrics;
  storage: {
    localStorageAvailable: boolean;
    indexedDbAvailable: boolean;
    inMemoryStoresActive: number;
    totalTrackedRecords: number;
  };
  totalTestsPassing: number;
  architectureGaps: ArchitectureGapItem[];
  checklist: ReadinessChecklistItem[];
  recommendationSummary: string;
}
