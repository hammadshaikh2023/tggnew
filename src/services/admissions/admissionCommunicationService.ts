/**
 * The Great Garden School OS - Admissions Communication Log Service
 * Tracks multi-channel touches (email, phone, SMS, in-person) with prospects and applicant families.
 */

import { AdmissionsCommunication, CommunicationChannel } from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { SEED_ADMISSIONS_COMMUNICATIONS } from './admissionsSeedData';

const STORAGE_KEY_COMMUNICATIONS = 'tgg_admission_communications';

class AdmissionCommunicationService {
  private communications: AdmissionsCommunication[] = [];

  constructor() {
    this.loadData();
  }

  private loadData(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_COMMUNICATIONS);
      this.communications = stored ? JSON.parse(stored) : [...SEED_ADMISSIONS_COMMUNICATIONS];
    } catch {
      this.communications = [...SEED_ADMISSIONS_COMMUNICATIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_COMMUNICATIONS, JSON.stringify(this.communications));
    } catch (e) {
      console.warn('Failed to persist admissions communications', e);
    }
  }

  public getCommunications(params?: {
    organizationId?: string;
    campusId?: string;
    applicationId?: string;
    applicantId?: string;
    prospectId?: string;
    channel?: CommunicationChannel;
  }): AdmissionsCommunication[] {
    let result = [...this.communications];

    if (params?.organizationId) {
      result = result.filter((c) => c.organizationId === params.organizationId);
    }
    if (params?.campusId) {
      result = result.filter((c) => c.campusId === params.campusId);
    }
    if (params?.applicationId) {
      result = result.filter((c) => c.applicationId === params.applicationId);
    }
    if (params?.applicantId) {
      result = result.filter((c) => c.applicantId === params.applicantId);
    }
    if (params?.prospectId) {
      result = result.filter((c) => c.prospectId === params.prospectId);
    }
    if (params?.channel) {
      result = result.filter((c) => c.channel === params.channel);
    }

    return result;
  }

  public logCommunication(
    payload: Omit<AdmissionsCommunication, 'id' | 'timestamp'>,
    session?: UserSession | null
  ): AdmissionsCommunication {
    const newComm: AdmissionsCommunication = {
      ...payload,
      id: `comm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };

    this.communications.unshift(newComm);
    this.persist();

    auditService.log(
      getAuditSession(session, 'Admissions Desk'),
      'ADMISSION_COMMUNICATION_LOGGED' as any,
      'AdmissionsCommunication' as any,
      newComm.id,
      newComm.subject,
      newComm,
      null,
      `Logged ${newComm.direction} ${newComm.channel} regarding ${newComm.subject}`
    );

    return newComm;
  }
}

export const admissionCommunicationService = new AdmissionCommunicationService();
