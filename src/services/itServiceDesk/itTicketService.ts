/**
 * The Great Garden School OS - IT Ticket Service
 * Phase 19D: Canonical ticket lifecycle, state machine transitions,
 * SLA due-time calculation, pause/resume, technician work logs,
 * internal/external notes, and cross-module linkages.
 */

import {
  ITTicket,
  ITTicketStatus,
  ITTicketPriority,
  ITTicketType,
  ITTicketImpact,
  ITTicketUrgency,
  TicketNote,
  TicketWorkLog,
  SLAPauseRecord,
} from '../../types/itServiceDesk';
import {
  SEED_IT_TICKETS,
  SEED_SLA_POLICIES,
  SEED_TECHNICIANS,
} from '../../db/itServiceDeskSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_TICKETS = 'tgg_it_tickets_v1';

export class ITTicketService {
  private tickets: ITTicket[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_TICKETS);
      if (stored) {
        this.tickets = JSON.parse(stored);
      } else {
        this.tickets = [...SEED_IT_TICKETS];
        this.saveToStorage();
      }
    } catch {
      this.tickets = [...SEED_IT_TICKETS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(this.tickets));
    } catch {
      // ignore
    }
  }

  public getTickets(
    organizationId: string,
    filters?: {
      campusId?: string;
      status?: ITTicketStatus;
      priority?: ITTicketPriority;
      type?: ITTicketType;
      assignedTechnicianId?: string;
      requesterId?: string;
      search?: string;
    }
  ): ITTicket[] {
    return this.tickets.filter((t) => {
      if (organizationId && t.organizationId !== organizationId) return false;
      if (filters?.campusId && t.campusId !== filters.campusId) return false;
      if (filters?.status && t.status !== filters.status) return false;
      if (filters?.priority && t.priority !== filters.priority) return false;
      if (filters?.type && t.type !== filters.type) return false;
      if (filters?.assignedTechnicianId && t.assignedTechnicianId !== filters.assignedTechnicianId) return false;
      if (filters?.requesterId && t.requesterId !== filters.requesterId) return false;
      if (filters?.search) {
        const query = filters.search.toLowerCase();
        return (
          t.ticketNumber.toLowerCase().includes(query) ||
          t.title.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          t.requesterName.toLowerCase().includes(query) ||
          (t.assetTag && t.assetTag.toLowerCase().includes(query)) ||
          t.location.toLowerCase().includes(query) ||
          (t.assignedTechnicianName && t.assignedTechnicianName.toLowerCase().includes(query))
        );
      }
      return true;
    });
  }

  public getTicketById(id: string): ITTicket | undefined {
    return this.tickets.find((t) => t.id === id || t.ticketNumber === id);
  }

  public calculateSlaDeadlines(priority: ITTicketPriority, createdIso: string): {
    slaPolicyId: string;
    responseDueAt: string;
    resolutionDueAt: string;
  } {
    const policy = SEED_SLA_POLICIES.find((p) => p.priority === priority) || SEED_SLA_POLICIES[3];
    const createdDate = new Date(createdIso);

    const responseDueDate = new Date(createdDate.getTime() + policy.targetResponseHours * 60 * 60 * 1000);
    const resolutionDueDate = new Date(createdDate.getTime() + policy.targetResolutionHours * 60 * 60 * 1000);

    return {
      slaPolicyId: policy.id,
      responseDueAt: responseDueDate.toISOString(),
      resolutionDueAt: resolutionDueDate.toISOString(),
    };
  }

  public createTicket(
    payload: {
      campusId?: string;
      type: ITTicketType;
      category: string;
      subcategory: string;
      title: string;
      description: string;
      priority?: ITTicketPriority;
      impact: ITTicketImpact;
      urgency: ITTicketUrgency;
      service: string;
      assetId?: string;
      assetTag?: string;
      assetName?: string;
      location: string;
      department?: string;
      studentId?: string;
      attachments?: string[];
    },
    session: UserSession
  ): ITTicket {
    const year = new Date().getFullYear();
    const count = this.tickets.length + 1;
    const ticketNumber = `TGG-IT-${year}-${String(count).padStart(6, '0')}`;
    const id = `tkt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    // Determine priority if not specified based on Impact and Urgency matrix
    let calculatedPriority: ITTicketPriority = payload.priority || 'NORMAL';
    if (!payload.priority) {
      if (payload.impact === 'SCHOOL_WIDE' || payload.impact === 'CAMPUS' || payload.urgency === 'CRITICAL') {
        calculatedPriority = 'CRITICAL';
      } else if (payload.impact === 'DEPARTMENT' || payload.urgency === 'HIGH') {
        calculatedPriority = 'HIGH';
      } else if (payload.urgency === 'LOW') {
        calculatedPriority = 'LOW';
      } else {
        calculatedPriority = 'NORMAL';
      }
    }

    const sla = this.calculateSlaDeadlines(calculatedPriority, now);

    const newTicket: ITTicket = {
      id,
      ticketNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      requesterId: session.userId || 'usr-default',
      requesterName: session.fullName || 'Requester',
      requesterEmail: session.email || 'requester@greatgarden.edu',
      requesterRole: session.activeRole || 'teacher',
      studentId: payload.studentId,
      department: payload.department || 'General Administration',
      type: payload.type,
      category: payload.category,
      subcategory: payload.subcategory,
      title: payload.title.trim(),
      description: payload.description.trim(),
      priority: calculatedPriority,
      impact: payload.impact,
      urgency: payload.urgency,
      service: payload.service,
      assetId: payload.assetId,
      assetTag: payload.assetTag,
      assetName: payload.assetName,
      location: payload.location,
      attachments: payload.attachments || [],
      status: 'NEW',
      slaPolicyId: sla.slaPolicyId,
      slaStatus: 'ON_TRACK',
      responseDueAt: sla.responseDueAt,
      resolutionDueAt: sla.resolutionDueAt,
      notes: [],
      workLogs: [],
      createdAt: now,
      updatedAt: now,
    };

    this.tickets.unshift(newTicket);
    this.saveToStorage();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newTicket.id,
      `IT Ticket created: ${ticketNumber} (${payload.title}) [${calculatedPriority}]`
    );

    return newTicket;
  }

  public triageTicket(
    ticketId: string,
    payload: {
      team: string;
      assignedTechnicianId?: string;
      priority?: ITTicketPriority;
      category?: string;
    },
    session: UserSession
  ): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.status = payload.assignedTechnicianId ? 'ASSIGNED' : 'TRIAGED';
    ticket.assignedTeam = payload.team;

    if (payload.assignedTechnicianId) {
      const tech = SEED_TECHNICIANS.find((tc) => tc.id === payload.assignedTechnicianId);
      ticket.assignedTechnicianId = payload.assignedTechnicianId;
      ticket.assignedTechnicianName = tech ? tech.fullName : 'Assigned Technician';
    }

    if (payload.priority && payload.priority !== ticket.priority) {
      ticket.priority = payload.priority;
      const sla = this.calculateSlaDeadlines(payload.priority, ticket.createdAt);
      ticket.responseDueAt = sla.responseDueAt;
      ticket.resolutionDueAt = sla.resolutionDueAt;
    }

    if (payload.category) {
      ticket.category = payload.category;
    }

    if (!ticket.respondedAt) {
      ticket.respondedAt = now;
    }

    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'triage',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} triaged to team "${payload.team}"`
    );

    return ticket;
  }

  public assignTicket(
    ticketId: string,
    technicianId: string,
    session: UserSession
  ): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const tech = SEED_TECHNICIANS.find((tc) => tc.id === technicianId);
    const now = new Date().toISOString();

    ticket.assignedTechnicianId = technicianId;
    ticket.assignedTechnicianName = tech ? tech.fullName : 'Technician';
    if (tech && !ticket.assignedTeam) {
      ticket.assignedTeam = tech.teamName;
    }
    if (ticket.status === 'NEW' || ticket.status === 'TRIAGED') {
      ticket.status = 'ASSIGNED';
    }
    if (!ticket.respondedAt) {
      ticket.respondedAt = now;
    }

    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'assign',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} assigned to ${ticket.assignedTechnicianName}`
    );

    return ticket;
  }

  public startWork(ticketId: string, session: UserSession): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.status = 'IN_PROGRESS';
    if (!ticket.respondedAt) {
      ticket.respondedAt = now;
    }
    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'start',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} marked IN_PROGRESS`
    );

    return ticket;
  }

  public pauseTicket(
    ticketId: string,
    pauseType: 'PENDING_USER' | 'PENDING_VENDOR' | 'ON_HOLD',
    reason: string,
    session: UserSession
  ): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.status = pauseType;
    ticket.slaStatus = 'PAUSED';

    if (!ticket.pauseHistory) {
      ticket.pauseHistory = [];
    }
    ticket.pauseHistory.push({
      pausedAt: now,
      pauseReason: reason,
    });

    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'pause',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} paused [${pauseType}]: ${reason}`
    );

    return ticket;
  }

  public resumeTicket(
    ticketId: string,
    resumeReason: string,
    session: UserSession
  ): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.status = 'IN_PROGRESS';
    ticket.slaStatus = 'ON_TRACK';

    if (ticket.pauseHistory && ticket.pauseHistory.length > 0) {
      const activePause = ticket.pauseHistory[ticket.pauseHistory.length - 1];
      if (!activePause.resumedAt) {
        activePause.resumedAt = now;
        activePause.resumeReason = resumeReason;
      }
    }

    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} resumed: ${resumeReason}`
    );

    return ticket;
  }

  public escalateTicket(
    ticketId: string,
    newPriority: ITTicketPriority,
    escalationReason: string,
    session: UserSession
  ): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.priority = newPriority;

    const sla = this.calculateSlaDeadlines(newPriority, ticket.createdAt);
    ticket.responseDueAt = sla.responseDueAt;
    ticket.resolutionDueAt = sla.resolutionDueAt;

    // Append internal note
    ticket.notes.push({
      id: `note-${Date.now()}`,
      timestamp: now,
      authorId: session.userId || 'usr-lead',
      authorName: session.fullName || 'Escalation Officer',
      authorRole: session.activeRole || 'super_admin',
      content: `[ESCALATION to ${newPriority}]: ${escalationReason}`,
      isInternal: true,
    });

    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'escalate',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} escalated to ${newPriority}: ${escalationReason}`
    );

    return ticket;
  }

  public addNote(
    ticketId: string,
    content: string,
    isInternal: boolean,
    session: UserSession,
    attachments?: string[]
  ): TicketNote {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    const newNote: TicketNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      timestamp: now,
      authorId: session.userId || 'usr',
      authorName: session.fullName || 'User',
      authorRole: session.activeRole || 'staff',
      content: content.trim(),
      isInternal,
      attachments,
    };

    ticket.notes.push(newNote);
    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      ticket.id,
      `Note added to ticket ${ticket.ticketNumber} (${isInternal ? 'Internal' : 'Requester-visible'})`
    );

    return newNote;
  }

  public addWorkLog(
    ticketId: string,
    payload: {
      activity: string;
      durationMinutes: number;
      notes: string;
      partsOrReference?: string;
    },
    session: UserSession
  ): TicketWorkLog {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    const newLog: TicketWorkLog = {
      id: `wl-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      timestamp: now,
      technicianId: session.userId || 'tech',
      technicianName: session.fullName || 'Technician',
      activity: payload.activity,
      durationMinutes: payload.durationMinutes,
      notes: payload.notes,
      partsOrReference: payload.partsOrReference,
    };

    ticket.workLogs.push(newLog);
    ticket.updatedAt = now;
    this.saveToStorage();

    return newLog;
  }

  public resolveTicket(
    ticketId: string,
    payload: {
      resolutionSummary: string;
      resolutionCode: ITTicket['resolutionCode'];
      rootCauseReference?: string;
      knowledgeArticleId?: string;
    },
    session: UserSession
  ): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.status = 'RESOLVED';
    ticket.resolvedAt = now;
    ticket.resolutionSummary = payload.resolutionSummary.trim();
    ticket.resolutionCode = payload.resolutionCode;
    ticket.rootCauseReference = payload.rootCauseReference;
    ticket.knowledgeArticleId = payload.knowledgeArticleId;

    // Check SLA breach
    if (ticket.resolutionDueAt && new Date(now) > new Date(ticket.resolutionDueAt)) {
      ticket.slaStatus = 'BREACHED';
    } else {
      ticket.slaStatus = 'MET';
    }

    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'resolve',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} resolved with code ${payload.resolutionCode}`
    );

    return ticket;
  }

  public closeTicket(ticketId: string, session: UserSession): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.status = 'CLOSED';
    ticket.closedAt = now;
    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'close',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} confirmed closed`
    );

    return ticket;
  }

  public reopenTicket(
    ticketId: string,
    reopenReason: string,
    session: UserSession
  ): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    const now = new Date().toISOString();
    ticket.status = 'REOPENED';
    ticket.reopenedCount = (ticket.reopenedCount || 0) + 1;
    ticket.previousResolutionSummary = ticket.resolutionSummary;
    ticket.resolvedAt = undefined;
    ticket.closedAt = undefined;
    ticket.slaStatus = 'ON_TRACK';

    ticket.notes.push({
      id: `note-${Date.now()}`,
      timestamp: now,
      authorId: session.userId || 'usr',
      authorName: session.fullName || 'Requester',
      authorRole: session.activeRole || 'staff',
      content: `[TICKET REOPENED]: ${reopenReason}`,
      isInternal: false,
    });

    ticket.updatedAt = now;
    this.saveToStorage();

    auditService.logAction(
      session,
      'reopen',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} reopened: ${reopenReason}`
    );

    return ticket;
  }

  public linkMaintenanceWorkOrder(ticketId: string, workOrderId: string, session: UserSession): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    ticket.maintenanceWorkOrderId = workOrderId;
    ticket.updatedAt = new Date().toISOString();
    this.saveToStorage();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} linked to Maintenance Work Order ${workOrderId}`
    );

    return ticket;
  }

  public linkProcurementRequisition(ticketId: string, requisitionId: string, session: UserSession): ITTicket {
    const ticket = this.tickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error(`Ticket not found: ${ticketId}`);

    ticket.procurementRequisitionId = requisitionId;
    ticket.updatedAt = new Date().toISOString();
    this.saveToStorage();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      ticket.id,
      `Ticket ${ticket.ticketNumber} linked to Procurement Requisition ${requisitionId}`
    );

    return ticket;
  }
}

export const itTicketService = new ITTicketService();
