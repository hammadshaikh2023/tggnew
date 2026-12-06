/**
 * The Great Garden School OS - Safety Incident Service
 * Phase 19C: Incident Command System (ICS), real-time emergency incidents,
 * status escalations, timeline logs, and campus safety state management.
 */

import {
  EmergencyIncident,
  IncidentStatus,
  IncidentSeverity,
  EmergencyIncidentType,
  IncidentTimelineEvent,
  IncidentCommandAssignment,
  IncidentCommandRole,
  CampusSafetyStatus,
  CampusSafetyState,
} from '../../types/safety';
import {
  SEED_EMERGENCY_INCIDENTS,
  SEED_CAMPUS_SAFETY_STATE,
} from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_INCIDENTS = 'tgg_safety_incidents_v1';
const STORAGE_KEY_CAMPUS_STATE = 'tgg_safety_campus_state_v1';

export class SafetyIncidentService {
  private incidents: EmergencyIncident[] = [];
  private campusState: CampusSafetyState = { ...SEED_CAMPUS_SAFETY_STATE };

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedIncidents = localStorage.getItem(STORAGE_KEY_INCIDENTS);
      if (storedIncidents) {
        this.incidents = JSON.parse(storedIncidents);
      } else {
        this.incidents = [...SEED_EMERGENCY_INCIDENTS];
        this.saveIncidentsToStorage();
      }

      const storedState = localStorage.getItem(STORAGE_KEY_CAMPUS_STATE);
      if (storedState) {
        this.campusState = JSON.parse(storedState);
      } else {
        this.campusState = { ...SEED_CAMPUS_SAFETY_STATE };
        this.saveCampusStateToStorage();
      }
    } catch {
      this.incidents = [...SEED_EMERGENCY_INCIDENTS];
      this.campusState = { ...SEED_CAMPUS_SAFETY_STATE };
    }
  }

  private saveIncidentsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(this.incidents));
    } catch {
      // ignore storage quota error
    }
  }

  private saveCampusStateToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CAMPUS_STATE, JSON.stringify(this.campusState));
    } catch {
      // ignore storage quota error
    }
  }

  // ==========================================
  // CAMPUS SAFETY STATE
  // ==========================================

  public getCampusSafetyState(organizationId?: string, campusId?: string): CampusSafetyState {
    return { ...this.campusState };
  }

  public updateCampusSafetyStatus(
    newStatus: CampusSafetyStatus,
    notes: string,
    session: UserSession,
    activeIncidentId?: string,
    activeIncidentNumber?: string
  ): CampusSafetyState {
    const previousStatus = this.campusState.currentStatus;
    this.campusState = {
      ...this.campusState,
      currentStatus: newStatus,
      activeIncidentId: activeIncidentId ?? (newStatus === 'NORMAL' ? undefined : this.campusState.activeIncidentId),
      activeIncidentNumber: activeIncidentNumber ?? (newStatus === 'NORMAL' ? undefined : this.campusState.activeIncidentNumber),
      incidentCommanderName: newStatus === 'NORMAL' ? undefined : (session.name || 'Safety Director'),
      lastUpdated: new Date().toISOString(),
      updatedBy: session.name || session.email || 'Safety Admin',
      operationalNotes: notes,
    };
    this.saveCampusStateToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      'campus-status',
      `Campus safety status updated from ${previousStatus} to ${newStatus}. Notes: ${notes}`
    );

    return { ...this.campusState };
  }

  // ==========================================
  // INCIDENTS CRUD & LIFECYCLE
  // ==========================================

  public getIncidents(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: IncidentStatus;
      severity?: IncidentSeverity;
      type?: EmergencyIncidentType;
      search?: string;
    }
  ): EmergencyIncident[] {
    return this.incidents.filter((inc) => {
      if (organizationId && inc.organizationId !== organizationId) return false;
      if (filters?.campusId && inc.campusId !== filters.campusId) return false;
      if (filters?.status && inc.status !== filters.status) return false;
      if (filters?.severity && inc.severity !== filters.severity) return false;
      if (filters?.type && inc.incidentType !== filters.type) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          inc.incidentNumber.toLowerCase().includes(query) ||
          inc.title.toLowerCase().includes(query) ||
          inc.location.toLowerCase().includes(query) ||
          inc.incidentType.toLowerCase().includes(query) ||
          (inc.incidentCommander.name && inc.incidentCommander.name.toLowerCase().includes(query))
        );
      }
      return true;
    });
  }

  public getIncidentById(id: string): EmergencyIncident | undefined {
    return this.incidents.find((i) => i.id === id);
  }

  public getActiveIncident(organizationId?: string): EmergencyIncident | undefined {
    return this.incidents.find(
      (i) => i.status === 'ACTIVE' || i.status === 'ASSESSING' || i.status === 'REPORTED'
    );
  }

  public createIncident(
    payload: {
      campusId: string;
      title: string;
      type: EmergencyIncidentType;
      severity: IncidentSeverity;
      locationDescription: string;
      buildingId?: string;
      zoneId?: string;
      commanderId?: string;
      commanderName?: string;
      commanderPhone?: string;
      initialObservations?: string;
      immediateActionsTaken?: string[];
      responseTeamsDeployed?: string[];
    },
    session: UserSession
  ): EmergencyIncident {
    const year = new Date().getFullYear();
    const sequence = String(this.incidents.length + 1).padStart(6, '0');
    const incidentNumber = `TGG-EMR-${year}-${sequence}`;
    const id = `inc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const commander = {
      employeeId: payload.commanderId || session.userId,
      name: payload.commanderName || session.name || 'Safety Director',
      phone: payload.commanderPhone || '+1 (555) 900-1111',
      title: 'Incident Commander',
    };

    const initialTimeline: IncidentTimelineEvent[] = [
      {
        id: `tl-${Date.now()}-1`,
        incidentId: id,
        timestamp: now,
        actorName: session.name || session.email || 'Safety Admin',
        actorRole: session.role || 'Safety Director',
        eventType: 'REPORTED',
        location: payload.locationDescription,
        notes: `Emergency incident reported: ${payload.title}. Initial observations: ${payload.initialObservations || 'Perimeter alert active.'}`,
      },
      {
        id: `tl-${Date.now()}-2`,
        incidentId: id,
        timestamp: now,
        actorName: session.name || 'System',
        actorRole: 'System',
        eventType: 'COMMANDER_ASSIGNED',
        location: 'Command Post',
        notes: `Lead Incident Commander assigned: ${commander.name} (${commander.phone})`,
      },
    ];

    const commandAssignments: IncidentCommandAssignment[] = [
      {
        role: 'INCIDENT_COMMANDER',
        employeeId: commander.employeeId,
        employeeName: commander.name,
        title: commander.title,
        phone: commander.phone,
        radioChannel: 'CH-1',
        assignedAt: now,
        isLead: true,
      },
    ];

    const newIncident: EmergencyIncident = {
      id,
      incidentNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      incidentType: payload.type,
      title: payload.title,
      description: payload.initialObservations || payload.title,
      location: payload.locationDescription,
      reportedAt: now,
      reportedBy: session.name || session.email || 'Safety Admin',
      reportedByRole: session.role || 'Safety Officer',
      reporterPhone: '+1 (555) 019-2831',
      severity: payload.severity,
      status: 'ACTIVE',
      incidentCommander: commander,
      commandAssignments,
      affectedZones: payload.zoneId ? [payload.zoneId] : ['zone-1', 'zone-2'],
      assemblyPoints: ['ap-1', 'ap-2'],
      responseTeamIds: ['tm-1', 'tm-2'],
      communicationStatus: 'BROADCAST_SENT',
      startedAt: now,
      timeline: initialTimeline,
      createdAt: now,
      updatedAt: now,
    };

    this.incidents.unshift(newIncident);
    this.saveIncidentsToStorage();

    // Auto-update campus status if critical or high
    if (payload.severity === 'CRITICAL' || payload.severity === 'HIGH') {
      this.updateCampusSafetyStatus(
        'INCIDENT_ACTIVE',
        `Incident ${incidentNumber} activated: ${payload.title}`,
        session,
        id,
        incidentNumber
      );
    }

    auditService.logAction(
      session,
      'create',
      'safety',
      newIncident.id,
      `Emergency incident created: ${incidentNumber} (${payload.type} - ${payload.severity})`
    );

    return newIncident;
  }

  public updateIncidentStatus(
    incidentId: string,
    newStatus: IncidentStatus,
    notes: string,
    session: UserSession
  ): EmergencyIncident {
    const incident = this.incidents.find((i) => i.id === incidentId);
    if (!incident) throw new Error(`Incident not found: ${incidentId}`);

    const oldStatus = incident.status;
    const now = new Date().toISOString();
    incident.status = newStatus;
    incident.updatedAt = now;

    if (newStatus === 'CONTAINED') {
      incident.containedAt = now;
    } else if (newStatus === 'RESOLVED') {
      incident.resolvedAt = now;
    } else if (newStatus === 'CLOSED') {
      incident.closedAt = now;
    }

    const eventType: IncidentTimelineEvent['eventType'] =
      newStatus === 'CONTAINED'
        ? 'HAZARD_CONTAINED'
        : newStatus === 'RESOLVED'
        ? 'INCIDENT_RESOLVED'
        : newStatus === 'CLOSED'
        ? 'INCIDENT_CLOSED'
        : 'ASSESSMENT_STARTED';

    incident.timeline.unshift({
      id: `tl-${Date.now()}`,
      incidentId: incident.id,
      timestamp: now,
      actorName: session.name || 'Safety Officer',
      actorRole: session.role || 'Safety Admin',
      eventType,
      location: incident.location,
      notes: notes || `Operational status updated from ${oldStatus} to ${newStatus}`,
    });

    this.saveIncidentsToStorage();

    // Check if any other active incidents exist; if resolving/closing, prompt campus to recovery/normal
    if (newStatus === 'RESOLVED' || newStatus === 'CLOSED') {
      const remainingActive = this.incidents.some(
        (i) => (i.status === 'ACTIVE' || i.status === 'ASSESSING') && i.id !== incidentId
      );
      if (!remainingActive && this.campusState.currentStatus === 'INCIDENT_ACTIVE') {
        this.updateCampusSafetyStatus(
          newStatus === 'RESOLVED' ? 'RECOVERY' : 'NORMAL',
          `Incident ${incident.incidentNumber} marked as ${newStatus}. All immediate threats cleared.`,
          session
        );
      }
    }

    auditService.logAction(
      session,
      'update',
      'safety',
      incident.id,
      `Incident ${incident.incidentNumber} status changed: ${oldStatus} -> ${newStatus}`
    );

    return incident;
  }

  public updateIncidentSeverity(
    incidentId: string,
    severity: IncidentSeverity,
    notes: string,
    session: UserSession
  ): EmergencyIncident {
    const incident = this.incidents.find((i) => i.id === incidentId);
    if (!incident) throw new Error(`Incident not found: ${incidentId}`);

    const oldSeverity = incident.severity;
    const now = new Date().toISOString();
    incident.severity = severity;
    incident.updatedAt = now;

    incident.timeline.unshift({
      id: `tl-${Date.now()}`,
      incidentId: incident.id,
      timestamp: now,
      actorName: session.name || 'Safety Officer',
      actorRole: session.role || 'Safety Admin',
      eventType: 'ASSESSMENT_STARTED',
      location: incident.location,
      notes: `Severity escalated from ${oldSeverity} to ${severity}: ${notes}`,
    });

    this.saveIncidentsToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      incident.id,
      `Incident ${incident.incidentNumber} severity changed from ${oldSeverity} to ${severity}`
    );

    return incident;
  }

  public addTimelineEvent(
    incidentId: string,
    event: {
      eventType: IncidentTimelineEvent['eventType'];
      notes: string;
      location?: string;
    },
    session: UserSession
  ): EmergencyIncident {
    const incident = this.incidents.find((i) => i.id === incidentId);
    if (!incident) throw new Error(`Incident not found: ${incidentId}`);

    const now = new Date().toISOString();
    const newEvent: IncidentTimelineEvent = {
      id: `tl-${Date.now()}`,
      incidentId,
      timestamp: now,
      actorName: session.name || 'Safety Officer',
      actorRole: session.role || 'Safety Admin',
      eventType: event.eventType,
      location: event.location || incident.location,
      notes: event.notes,
    };

    incident.timeline.unshift(newEvent);
    incident.updatedAt = now;
    this.saveIncidentsToStorage();

    return incident;
  }

  public assignCommandRole(
    incidentId: string,
    assignment: {
      role: IncidentCommandRole;
      employeeId: string;
      employeeName: string;
      title: string;
      phone: string;
      radioChannel?: string;
      isLead?: boolean;
    },
    session: UserSession
  ): EmergencyIncident {
    const incident = this.incidents.find((i) => i.id === incidentId);
    if (!incident) throw new Error(`Incident not found: ${incidentId}`);

    const now = new Date().toISOString();
    if (assignment.isLead) {
      incident.commandAssignments = incident.commandAssignments.filter(
        (a) => a.role !== assignment.role
      );
      if (assignment.role === 'INCIDENT_COMMANDER') {
        incident.incidentCommander = {
          employeeId: assignment.employeeId,
          name: assignment.employeeName,
          phone: assignment.phone,
          title: assignment.title,
        };
      }
    }

    const newAssignment: IncidentCommandAssignment = {
      role: assignment.role,
      employeeId: assignment.employeeId,
      employeeName: assignment.employeeName,
      title: assignment.title,
      phone: assignment.phone,
      radioChannel: assignment.radioChannel || 'CH-1',
      assignedAt: now,
      isLead: assignment.isLead ?? false,
    };

    incident.commandAssignments.push(newAssignment);
    incident.updatedAt = now;

    incident.timeline.unshift({
      id: `tl-${Date.now()}`,
      incidentId,
      timestamp: now,
      actorName: session.name || 'Safety Officer',
      actorRole: session.role || 'Safety Admin',
      eventType: 'COMMANDER_ASSIGNED',
      location: 'Incident Command Post',
      notes: `${assignment.employeeName} (${assignment.title}) assigned to ${assignment.role} [Radio: ${assignment.radioChannel || 'CH-1'}]`,
    });

    this.saveIncidentsToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      incident.id,
      `Command role ${assignment.role} assigned to ${assignment.employeeName} in incident ${incident.incidentNumber}`
    );

    return incident;
  }
}

export const safetyIncidentService = new SafetyIncidentService();
