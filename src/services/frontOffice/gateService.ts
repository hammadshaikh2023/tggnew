/**
 * The Great Garden School OS - Gate & Campus Perimeter Entry Service
 * Phase 19B: Gate operations, security guard assignments, and real-time
 * entry/exit logging across vehicular and pedestrian checkpoints.
 */

import { CampusGate, GateEntryLog, GateOperationalStatus, GateDirection } from '../../types/frontOffice';
import { SEED_CAMPUS_GATES, SEED_GATE_LOGS } from '../../db/frontOfficeSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_GATES = 'tgg_front_office_gates_v1';
const STORAGE_KEY_LOGS = 'tgg_front_office_gate_logs_v1';

export class GateService {
  private gates: CampusGate[] = [];
  private logs: GateEntryLog[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedGates = localStorage.getItem(STORAGE_KEY_GATES);
      if (storedGates) {
        this.gates = JSON.parse(storedGates);
      } else {
        this.gates = [...SEED_CAMPUS_GATES];
        this.saveGatesToStorage();
      }

      const storedLogs = localStorage.getItem(STORAGE_KEY_LOGS);
      if (storedLogs) {
        this.logs = JSON.parse(storedLogs);
      } else {
        this.logs = [...SEED_GATE_LOGS];
        this.saveLogsToStorage();
      }
    } catch {
      this.gates = [...SEED_CAMPUS_GATES];
      this.logs = [...SEED_GATE_LOGS];
    }
  }

  private saveGatesToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_GATES, JSON.stringify(this.gates));
    } catch {
      // ignore
    }
  }

  private saveLogsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(this.logs));
    } catch {
      // ignore
    }
  }

  public getGates(organizationId: string, campusId?: string): CampusGate[] {
    let result = this.gates.filter((g) => g.organizationId === organizationId);
    if (campusId && campusId !== 'ALL') {
      result = result.filter((g) => g.campusId === campusId);
    }
    return result;
  }

  public getGateById(organizationId: string, id: string): CampusGate | undefined {
    return this.gates.find((g) => g.id === id && g.organizationId === organizationId);
  }

  public updateGateStatus(
    id: string,
    status: GateOperationalStatus,
    assignedOfficerName?: string,
    session?: UserSession
  ): CampusGate | null {
    const index = this.gates.findIndex((g) => g.id === id);
    if (index === -1) return null;

    const existing = this.gates[index];
    const updated: CampusGate = {
      ...existing,
      status,
      assignedOfficerName: assignedOfficerName ?? existing.assignedOfficerName,
    };

    this.gates[index] = updated;
    this.saveGatesToStorage();

    if (session) {
      auditService.logAction(
        session,
        'manage',
        'front_office',
        id,
        `Updated gate ${updated.name} status to ${status} (Officer: ${updated.assignedOfficerName || 'None'})`,
        { organizationId: session.organizationId, campusId: updated.campusId }
      );
    }

    return updated;
  }

  public getGateLogs(
    organizationId: string,
    filters?: {
      campusId?: string;
      gateId?: string;
      entityType?: string;
      direction?: GateDirection;
      date?: string;
      searchQuery?: string;
    }
  ): GateEntryLog[] {
    let result = this.logs.filter((l) => l.organizationId === organizationId);

    if (filters) {
      if (filters.campusId && filters.campusId !== 'ALL') {
        result = result.filter((l) => l.campusId === filters.campusId);
      }
      if (filters.gateId && filters.gateId !== 'ALL') {
        result = result.filter((l) => l.gateId === filters.gateId);
      }
      if (filters.entityType && filters.entityType !== 'ALL') {
        result = result.filter((l) => l.entityType === filters.entityType);
      }
      if (filters.direction) {
        result = result.filter((l) => l.direction === filters.direction);
      }
      if (filters.date) {
        result = result.filter((l) => l.timestamp.startsWith(filters.date!));
      }
      if (filters.searchQuery && filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase().trim();
        result = result.filter(
          (l) =>
            l.entityName.toLowerCase().includes(query) ||
            l.referenceNumber.toLowerCase().includes(query) ||
            l.officerName.toLowerCase().includes(query) ||
            (l.vehiclePlate && l.vehiclePlate.toLowerCase().includes(query)) ||
            (l.notes && l.notes.toLowerCase().includes(query))
        );
      }
    }

    return result.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  public logGateActivity(
    data: {
      organizationId: string;
      campusId: string;
      gateId: string;
      gateName: string;
      officerId: string;
      officerName: string;
      entityType: 'VISITOR' | 'STUDENT_RELEASE' | 'STAFF' | 'VENDOR' | 'DELIVERY' | 'OFFICIAL_GUEST';
      entityId: string;
      entityName: string;
      direction: GateDirection;
      referenceNumber: string;
      vehiclePlate?: string;
      notes?: string;
    },
    session?: UserSession
  ): GateEntryLog {
    const newLog: GateEntryLog = {
      id: `gtl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      organizationId: data.organizationId,
      campusId: data.campusId,
      timestamp: new Date().toISOString(),
      gateId: data.gateId,
      gateName: data.gateName,
      officerId: data.officerId,
      officerName: data.officerName,
      entityType: data.entityType,
      entityId: data.entityId,
      entityName: data.entityName,
      direction: data.direction,
      referenceNumber: data.referenceNumber,
      vehiclePlate: data.vehiclePlate,
      notes: data.notes,
    };

    this.logs.unshift(newLog);
    this.saveLogsToStorage();

    if (session) {
      auditService.logAction(
        session,
        'create',
        'front_office',
        newLog.id,
        `Gate Log: ${data.direction} for ${data.entityName} at ${data.gateName} (${data.referenceNumber})`,
        { organizationId: data.organizationId, campusId: data.campusId }
      );
    }

    return newLog;
  }
}

export const gateService = new GateService();
