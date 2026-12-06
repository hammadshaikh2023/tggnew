/**
 * The Great Garden School OS - IT Incident & Outage Service
 * Phase 19D: Incident Command System for technology outages,
 * Major Incident triggers, timeline event logging, planned maintenance,
 * and internal Service Status Board state management.
 */

import {
  ITIncident,
  ITIncidentStatus,
  IncidentTimelineEvent,
  ITMajorIncidentDetails,
  ITOutage,
  ITOutageStatus,
  ITServiceStatus,
  ITServiceSystemStatus,
  ITTicketImpact,
} from '../../types/itServiceDesk';
import {
  SEED_IT_INCIDENTS,
  SEED_IT_OUTAGES,
  SEED_SERVICE_STATUSES,
} from '../../db/itServiceDeskSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_INCIDENTS = 'tgg_it_incidents_v1';
const STORAGE_KEY_OUTAGES = 'tgg_it_outages_v1';
const STORAGE_KEY_SERVICE_STATUS = 'tgg_it_service_status_v1';

export class ITIncidentOutageService {
  private incidents: ITIncident[] = [];
  private outages: ITOutage[] = [];
  private serviceStatuses: ITServiceStatus[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedInc = localStorage.getItem(STORAGE_KEY_INCIDENTS);
      if (storedInc) {
        this.incidents = JSON.parse(storedInc);
      } else {
        this.incidents = [...SEED_IT_INCIDENTS];
        this.saveIncidents();
      }

      const storedOut = localStorage.getItem(STORAGE_KEY_OUTAGES);
      if (storedOut) {
        this.outages = JSON.parse(storedOut);
      } else {
        this.outages = [...SEED_IT_OUTAGES];
        this.saveOutages();
      }

      const storedStat = localStorage.getItem(STORAGE_KEY_SERVICE_STATUS);
      if (storedStat) {
        this.serviceStatuses = JSON.parse(storedStat);
      } else {
        this.serviceStatuses = [...SEED_SERVICE_STATUSES];
        this.saveStatuses();
      }
    } catch {
      this.incidents = [...SEED_IT_INCIDENTS];
      this.outages = [...SEED_IT_OUTAGES];
      this.serviceStatuses = [...SEED_SERVICE_STATUSES];
    }
  }

  private saveIncidents(): void {
    try {
      localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(this.incidents));
    } catch {
      // ignore
    }
  }

  private saveOutages(): void {
    try {
      localStorage.setItem(STORAGE_KEY_OUTAGES, JSON.stringify(this.outages));
    } catch {
      // ignore
    }
  }

  private saveStatuses(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SERVICE_STATUS, JSON.stringify(this.serviceStatuses));
    } catch {
      // ignore
    }
  }

  // ==========================================================================
  // INCIDENT MANAGEMENT
  // ==========================================================================

  public getIncidents(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: ITIncidentStatus;
      severity?: ITIncident['severity'];
      isMajorIncident?: boolean;
      search?: string;
    }
  ): ITIncident[] {
    return this.incidents.filter((inc) => {
      if (organizationId && inc.organizationId !== organizationId) return false;
      if (filters?.campusId && inc.campusId !== filters.campusId) return false;
      if (filters?.status && inc.status !== filters.status) return false;
      if (filters?.severity && inc.severity !== filters.severity) return false;
      if (filters?.isMajorIncident !== undefined) {
        const isMajor = !!inc.majorIncidentDetails?.isMajorIncident;
        if (isMajor !== filters.isMajorIncident) return false;
      }
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          inc.incidentNumber.toLowerCase().includes(query) ||
          inc.title.toLowerCase().includes(query) ||
          inc.description.toLowerCase().includes(query) ||
          inc.affectedService.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }

  public getIncidentById(id: string): ITIncident | undefined {
    return this.incidents.find((i) => i.id === id || i.incidentNumber === id);
  }

  public createIncident(
    payload: {
      campusId?: string;
      title: string;
      description: string;
      affectedService: string;
      severity: ITIncident['severity'];
      impact: ITTicketImpact;
      location?: string;
      assetId?: string;
      networkSegment?: string;
      vendorName?: string;
      isMajorIncident?: boolean;
      incidentCommander?: string;
      technicalLead?: string;
      communicationsLead?: string;
    },
    session: UserSession
  ): ITIncident {
    const year = new Date().getFullYear();
    const count = this.incidents.length + 1;
    const incidentNumber = `TGG-INC-${year}-${String(count).padStart(6, '0')}`;
    const id = `inc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    let majorDetails: ITMajorIncidentDetails | undefined;
    if (payload.isMajorIncident || payload.severity === 'SEV_1') {
      majorDetails = {
        isMajorIncident: true,
        incidentCommander: payload.incidentCommander || session.fullName || 'Incident Commander',
        technicalLead: payload.technicalLead || 'Senior Network Engineer',
        communicationsLead: payload.communicationsLead || 'Comms Officer',
        conferenceBridgeOrRoom: 'Emergency Ops Room / IT Command Line',
        impactedUserCountEstimated: payload.impact === 'SCHOOL_WIDE' ? 1400 : 350,
      };
    }

    const initialTimelineEvent: IncidentTimelineEvent = {
      id: `tl-${Date.now()}`,
      timestamp: now,
      authorName: session.fullName || 'IT Staff',
      description: `Incident logged: ${payload.title} (${payload.severity})`,
      statusChange: 'REPORTED',
    };

    const newIncident: ITIncident = {
      id,
      incidentNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      title: payload.title.trim(),
      description: payload.description.trim(),
      affectedService: payload.affectedService,
      status: 'ACTIVE',
      severity: payload.severity,
      impact: payload.impact,
      location: payload.location,
      assetId: payload.assetId,
      networkSegment: payload.networkSegment,
      vendorName: payload.vendorName,
      reportedBy: session.fullName || 'IT Lead',
      reportedAt: now,
      majorIncidentDetails: majorDetails,
      timeline: [initialTimelineEvent],
      linkedTicketIds: [],
      createdAt: now,
      updatedAt: now,
    };

    this.incidents.unshift(newIncident);
    this.saveIncidents();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newIncident.id,
      `IT Incident declared: ${incidentNumber} (${payload.title}) [${payload.severity}]`
    );

    return newIncident;
  }

  public addTimelineEvent(
    incidentId: string,
    description: string,
    actionTaken: string | undefined,
    statusChange: ITIncidentStatus | undefined,
    session: UserSession
  ): IncidentTimelineEvent {
    const incident = this.incidents.find((i) => i.id === incidentId);
    if (!incident) throw new Error(`Incident not found: ${incidentId}`);

    const now = new Date().toISOString();
    const event: IncidentTimelineEvent = {
      id: `tl-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      timestamp: now,
      authorName: session.fullName || 'Staff',
      description,
      actionTaken,
      statusChange,
    };

    incident.timeline.unshift(event);
    if (statusChange) {
      incident.status = statusChange;
      if (statusChange === 'RESOLVED') {
        incident.resolvedAt = now;
      } else if (statusChange === 'CLOSED') {
        incident.closedAt = now;
      }
    }
    incident.updatedAt = now;
    this.saveIncidents();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      incident.id,
      `Timeline update on ${incident.incidentNumber}: ${description}`
    );

    return event;
  }

  public resolveIncident(
    incidentId: string,
    payload: {
      resolutionNotes: string;
      workaroundApplied?: string;
      postIncidentReviewSummary?: string;
      lessonsLearned?: string[];
    },
    session: UserSession
  ): ITIncident {
    const incident = this.incidents.find((i) => i.id === incidentId);
    if (!incident) throw new Error(`Incident not found: ${incidentId}`);

    const now = new Date().toISOString();
    incident.status = 'RESOLVED';
    incident.resolvedAt = now;
    incident.resolutionNotes = payload.resolutionNotes;
    incident.workaroundApplied = payload.workaroundApplied;

    if (incident.majorIncidentDetails && payload.postIncidentReviewSummary) {
      incident.majorIncidentDetails.postIncidentReviewSummary = payload.postIncidentReviewSummary;
      incident.majorIncidentDetails.lessonsLearned = payload.lessonsLearned || [];
    }

    incident.timeline.unshift({
      id: `tl-${Date.now()}`,
      timestamp: now,
      authorName: session.fullName || 'Incident Commander',
      description: `Incident Resolved: ${payload.resolutionNotes}`,
      statusChange: 'RESOLVED',
    });

    incident.updatedAt = now;
    this.saveIncidents();

    auditService.logAction(
      session,
      'resolve',
      'it_service_desk',
      incident.id,
      `IT Incident ${incident.incidentNumber} marked RESOLVED`
    );

    return incident;
  }

  // ==========================================================================
  // OUTAGE MANAGEMENT & MAINTENANCE WINDOWS
  // ==========================================================================

  public getOutages(organizationId: string, campusId?: string): ITOutage[] {
    return this.outages.filter((o) => {
      if (organizationId && o.organizationId !== organizationId) return false;
      if (campusId && o.campusId !== campusId) return false;
      return true;
    });
  }

  public declareOutage(
    payload: {
      campusId?: string;
      service: string;
      affectedZones: string[];
      causeCategory: ITOutage['causeCategory'];
      estimatedRestoration: string;
      publicSummary: string;
      technicalDetails?: string;
      incidentReferenceId?: string;
      isPlannedMaintenance?: boolean;
      maintenanceOwner?: string;
    },
    session: UserSession
  ): ITOutage {
    const year = new Date().getFullYear();
    const count = this.outages.length + 1;
    const outageNumber = `TGG-OUT-${year}-${String(count).padStart(6, '0')}`;
    const id = `out-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newOutage: ITOutage = {
      id,
      outageNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      service: payload.service,
      affectedZones: payload.affectedZones,
      status: payload.isPlannedMaintenance ? 'PLANNED' : 'ACTIVE',
      causeCategory: payload.causeCategory,
      startTime: now,
      estimatedRestoration: payload.estimatedRestoration,
      publicSummary: payload.publicSummary.trim(),
      technicalDetails: payload.technicalDetails,
      incidentReferenceId: payload.incidentReferenceId,
      isPlannedMaintenance: !!payload.isPlannedMaintenance,
      maintenanceOwner: payload.maintenanceOwner,
      createdAt: now,
      updatedAt: now,
    };

    this.outages.unshift(newOutage);
    this.saveOutages();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newOutage.id,
      `IT Outage declared: ${outageNumber} on service "${payload.service}"`
    );

    return newOutage;
  }

  public resolveOutage(outageId: string, session: UserSession): ITOutage {
    const outage = this.outages.find((o) => o.id === outageId);
    if (!outage) throw new Error(`Outage not found: ${outageId}`);

    const now = new Date().toISOString();
    outage.status = 'RESOLVED';
    outage.actualRestoration = now;
    outage.updatedAt = now;
    this.saveOutages();

    auditService.logAction(
      session,
      'resolve',
      'it_service_desk',
      outage.id,
      `IT Outage ${outage.outageNumber} marked RESOLVED`
    );

    return outage;
  }

  // ==========================================================================
  // SERVICE STATUS DASHBOARD
  // ==========================================================================

  public getServiceStatuses(): ITServiceStatus[] {
    return this.serviceStatuses;
  }

  public updateServiceStatus(
    serviceKey: ITServiceStatus['serviceKey'],
    newStatus: ITServiceSystemStatus,
    message: string,
    estimatedRestoration: string | undefined,
    session: UserSession
  ): ITServiceStatus {
    const service = this.serviceStatuses.find((s) => s.serviceKey === serviceKey);
    if (!service) throw new Error(`Service key not found: ${serviceKey}`);

    const now = new Date().toISOString();
    service.status = newStatus;
    service.message = message;
    service.estimatedRestoration = estimatedRestoration;
    service.lastUpdated = now;

    this.saveStatuses();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      service.id,
      `System status for "${service.serviceName}" changed to ${newStatus}`
    );

    return service;
  }
}

export const itIncidentOutageService = new ITIncidentOutageService();
