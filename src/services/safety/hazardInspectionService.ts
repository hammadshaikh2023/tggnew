/**
 * The Great Garden School OS - Safety Hazard & Inspection Service
 * Phase 19C: Campus hazard registers, risk mitigation tracking, periodic safety inspections,
 * equipment compliance audits, and OSHA/NFPA checklist certifications.
 */

import {
  SafetyHazard,
  HazardStatus,
  SafetyHazardCategory,
  IncidentSeverity,
  SafetyInspection,
  SafetyInspectionType,
  InspectionResult,
} from '../../types/safety';
import {
  SEED_SAFETY_HAZARDS,
  SEED_SAFETY_INSPECTIONS,
} from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_HAZARDS = 'tgg_safety_hazards_v1';
const STORAGE_KEY_INSPECTIONS = 'tgg_safety_inspections_v1';

export class HazardInspectionService {
  private hazards: SafetyHazard[] = [];
  private inspections: SafetyInspection[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedHazards = localStorage.getItem(STORAGE_KEY_HAZARDS);
      if (storedHazards) {
        this.hazards = JSON.parse(storedHazards);
      } else {
        this.hazards = [...SEED_SAFETY_HAZARDS];
        this.saveHazardsToStorage();
      }

      const storedInspections = localStorage.getItem(STORAGE_KEY_INSPECTIONS);
      if (storedInspections) {
        this.inspections = JSON.parse(storedInspections);
      } else {
        this.inspections = [...SEED_SAFETY_INSPECTIONS];
        this.saveInspectionsToStorage();
      }
    } catch {
      this.hazards = [...SEED_SAFETY_HAZARDS];
      this.inspections = [...SEED_SAFETY_INSPECTIONS];
    }
  }

  private saveHazardsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_HAZARDS, JSON.stringify(this.hazards));
    } catch {
      // ignore
    }
  }

  private saveInspectionsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_INSPECTIONS, JSON.stringify(this.inspections));
    } catch {
      // ignore
    }
  }

  // ==========================================
  // HAZARDS REGISTER
  // ==========================================

  public getHazards(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: HazardStatus;
      category?: SafetyHazardCategory;
      severity?: IncidentSeverity;
      search?: string;
    }
  ): SafetyHazard[] {
    return this.hazards.filter((h) => {
      if (organizationId && h.organizationId !== organizationId) return false;
      if (filters?.campusId && h.campusId !== filters.campusId) return false;
      if (filters?.status && h.status !== filters.status) return false;
      if (filters?.category && h.category !== filters.category) return false;
      if (filters?.severity && h.severity !== filters.severity) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          h.hazardNumber.toLowerCase().includes(query) ||
          h.description.toLowerCase().includes(query) ||
          h.building.toLowerCase().includes(query) ||
          h.category.toLowerCase().includes(query) ||
          (h.ownerName && h.ownerName.toLowerCase().includes(query))
        );
      }
      return true;
    });
  }

  public getHazardById(id: string): SafetyHazard | undefined {
    return this.hazards.find((h) => h.id === id);
  }

  public reportHazard(
    payload: {
      campusId: string;
      building: string;
      room?: string;
      category: SafetyHazardCategory;
      severity: IncidentSeverity;
      description: string;
      ownerName: string;
      targetResolutionDate: string;
      correctiveAction?: string;
    },
    session: UserSession
  ): SafetyHazard {
    const year = new Date().getFullYear();
    const sequence = String(this.hazards.length + 1).padStart(6, '0');
    const hazardNumber = `TGG-HAZ-${year}-${sequence}`;
    const id = `haz-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newHazard: SafetyHazard = {
      id,
      hazardNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      building: payload.building,
      room: payload.room,
      category: payload.category,
      severity: payload.severity,
      description: payload.description,
      reportedDate: now.split('T')[0],
      reportedBy: session.name || session.email || 'Safety Admin',
      status: 'OPEN',
      ownerName: payload.ownerName || 'Facilities Team',
      targetResolutionDate: payload.targetResolutionDate,
      correctiveAction: payload.correctiveAction,
      createdAt: now,
      updatedAt: now,
    };

    this.hazards.unshift(newHazard);
    this.saveHazardsToStorage();

    auditService.logAction(
      session,
      'create',
      'safety',
      newHazard.id,
      `Safety Hazard logged: ${hazardNumber} (${payload.category}) - Severity: ${payload.severity}`
    );

    return newHazard;
  }

  public updateHazardStatus(
    hazardId: string,
    newStatus: HazardStatus,
    notes: string,
    session: UserSession
  ): SafetyHazard {
    const hazard = this.hazards.find((h) => h.id === hazardId);
    if (!hazard) throw new Error(`Hazard not found: ${hazardId}`);

    const now = new Date().toISOString();
    hazard.status = newStatus;
    hazard.updatedAt = now;

    if (newStatus === 'MITIGATED' || newStatus === 'CLOSED') {
      hazard.closedDate = now.split('T')[0];
      hazard.resolutionNotes = notes;
    }

    this.saveHazardsToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      hazard.id,
      `Hazard ${hazard.hazardNumber} status changed to ${newStatus}`
    );

    return hazard;
  }

  // ==========================================
  // SAFETY INSPECTIONS
  // ==========================================

  public getInspections(
    organizationId: string,
    filters?: {
      campusId?: string;
      type?: SafetyInspectionType;
      result?: InspectionResult;
      search?: string;
    }
  ): SafetyInspection[] {
    return this.inspections.filter((insp) => {
      if (organizationId && insp.organizationId !== organizationId) return false;
      if (filters?.campusId && insp.campusId !== filters.campusId) return false;
      if (filters?.type && insp.inspectionType !== filters.type) return false;
      if (filters?.result && insp.result !== filters.result) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          insp.inspectionNumber.toLowerCase().includes(query) ||
          insp.inspectionType.toLowerCase().includes(query) ||
          insp.findings.toLowerCase().includes(query) ||
          insp.inspectorName.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }

  public getInspectionById(id: string): SafetyInspection | undefined {
    return this.inspections.find((i) => i.id === id);
  }

  public recordInspection(
    payload: {
      campusId: string;
      type: SafetyInspectionType;
      inspectorName: string;
      inspectorRole: string;
      result: InspectionResult;
      findings: string;
      deficienciesCount: number;
      nextInspectionDate: string;
    },
    session: UserSession
  ): SafetyInspection {
    const year = new Date().getFullYear();
    const sequence = String(this.inspections.length + 1).padStart(6, '0');
    const inspectionNumber = `TGG-INS-${year}-${sequence}`;
    const id = `insp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newInspection: SafetyInspection = {
      id,
      inspectionNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      inspectionType: payload.type,
      scheduledDate: now.split('T')[0],
      conductedDate: now.split('T')[0],
      inspectorName: payload.inspectorName || session.name || 'Safety Inspector',
      inspectorRole: payload.inspectorRole || 'Certified Campus Safety Specialist',
      result: payload.result,
      findings: payload.findings,
      deficienciesCount: payload.deficienciesCount,
      linkedAssetIds: [],
      nextInspectionDate: payload.nextInspectionDate,
      status: 'COMPLETED',
      createdAt: now,
      updatedAt: now,
    };

    this.inspections.unshift(newInspection);
    this.saveInspectionsToStorage();

    auditService.logAction(
      session,
      'create',
      'safety',
      newInspection.id,
      `Safety Inspection certified: ${inspectionNumber} (${payload.type}) - Result: ${payload.result}`
    );

    return newInspection;
  }
}

export const hazardInspectionService = new HazardInspectionService();
