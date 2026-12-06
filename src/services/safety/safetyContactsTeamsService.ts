/**
 * The Great Garden School OS - Emergency Contacts & Response Teams Service
 * Phase 19C: 24/7 emergency dispatch directories, first-responder coordination,
 * campus response teams, certified marshals, and incident call trees.
 */

import {
  EmergencyContact,
  EmergencyResponseTeam,
} from '../../types/safety';
import {
  SEED_EMERGENCY_CONTACTS,
  SEED_RESPONSE_TEAMS,
} from '../../db/safetySeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_CONTACTS = 'tgg_safety_contacts_v1';
const STORAGE_KEY_TEAMS = 'tgg_safety_teams_v1';

export class SafetyContactsTeamsService {
  private contacts: EmergencyContact[] = [];
  private teams: EmergencyResponseTeam[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedContacts = localStorage.getItem(STORAGE_KEY_CONTACTS);
      if (storedContacts) {
        this.contacts = JSON.parse(storedContacts);
      } else {
        this.contacts = [...SEED_EMERGENCY_CONTACTS];
        this.saveContactsToStorage();
      }

      const storedTeams = localStorage.getItem(STORAGE_KEY_TEAMS);
      if (storedTeams) {
        this.teams = JSON.parse(storedTeams);
      } else {
        this.teams = [...SEED_RESPONSE_TEAMS];
        this.saveTeamsToStorage();
      }
    } catch {
      this.contacts = [...SEED_EMERGENCY_CONTACTS];
      this.teams = [...SEED_RESPONSE_TEAMS];
    }
  }

  private saveContactsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(this.contacts));
    } catch {
      // ignore
    }
  }

  private saveTeamsToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY_TEAMS, JSON.stringify(this.teams));
    } catch {
      // ignore
    }
  }

  // ==========================================
  // CONTACTS
  // ==========================================

  public getContacts(organizationId: string, campusId?: string): EmergencyContact[] {
    return this.contacts.filter((c) => {
      if (organizationId && c.organizationId !== organizationId) return false;
      if (campusId && c.campusId !== campusId) return false;
      return true;
    });
  }

  public createContact(
    payload: Omit<EmergencyContact, 'id'>,
    session: UserSession
  ): EmergencyContact {
    const id = `cnt-${Date.now()}`;
    const newContact: EmergencyContact = {
      ...payload,
      id,
    };

    this.contacts.unshift(newContact);
    this.saveContactsToStorage();

    auditService.logAction(
      session,
      'create',
      'safety',
      newContact.id,
      `Emergency contact registered: ${newContact.name} (${newContact.contactType})`
    );

    return newContact;
  }

  // ==========================================
  // RESPONSE TEAMS
  // ==========================================

  public getTeams(organizationId: string, campusId?: string): EmergencyResponseTeam[] {
    return this.teams.filter((t) => {
      if (organizationId && t.organizationId !== organizationId) return false;
      if (campusId && t.campusId !== campusId) return false;
      return true;
    });
  }

  public updateTeamStatus(
    teamId: string,
    status: EmergencyResponseTeam['status'],
    session: UserSession
  ): EmergencyResponseTeam {
    const team = this.teams.find((t) => t.id === teamId);
    if (!team) throw new Error(`Team not found: ${teamId}`);

    team.status = status;
    this.saveTeamsToStorage();

    auditService.logAction(
      session,
      'update',
      'safety',
      team.id,
      `Response Team ${team.name} status updated to ${status}`
    );

    return team;
  }
}

export const safetyContactsTeamsService = new SafetyContactsTeamsService();
