/**
 * The Great Garden School OS - Admission Offer Service
 * Offer lifecycle, unique sequential offer numbering, conditions, expiry, extension, and acceptance.
 */

import {
  AdmissionOffer,
  OfferStatus,
  AdmissionApplication,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { getAuditSession } from './admissionsAuditHelper';
import { admissionsNumberingService } from './admissionsNumberingService';
import { admissionApplicationService } from './admissionApplicationService';
import { admissionCommunicationService } from './admissionCommunicationService';
import { INITIAL_PHASE16C_OFFERS } from './admissionsPhase16cSeedData';

const STORAGE_KEY = 'tgg_admissions_offers';

class AdmissionOfferService {
  private offers: AdmissionOffer[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadFromStorage();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('AdmissionOfferService listener error', err);
      }
    });
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.offers = JSON.parse(stored);
      } else {
        this.offers = [...INITIAL_PHASE16C_OFFERS];
      }
    } catch {
      this.offers = [...INITIAL_PHASE16C_OFFERS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.offers));
    } catch (e) {
      console.warn('Failed to persist admission offers', e);
    }
    this.notify();
  }

  public getOffers(filter?: {
    organizationId?: string;
    campusId?: string;
    cycleId?: string;
    offeringId?: string;
    status?: OfferStatus;
    applicationId?: string;
  }): AdmissionOffer[] {
    return this.offers.filter((o) => {
      if (filter?.organizationId && o.organizationId !== filter.organizationId) return false;
      if (filter?.campusId && o.campusId !== filter.campusId && o.campusId !== 'all') return false;
      if (filter?.cycleId && o.cycleId !== filter.cycleId) return false;
      if (filter?.offeringId && o.offeringId !== filter.offeringId) return false;
      if (filter?.status && o.status !== filter.status) return false;
      if (filter?.applicationId && o.applicationId !== filter.applicationId) return false;
      return true;
    });
  }

  public getOfferById(id: string): AdmissionOffer | undefined {
    return this.offers.find((o) => o.id === id);
  }

  public getOfferForApplication(applicationId: string): AdmissionOffer | undefined {
    return this.offers.find((o) => o.applicationId === applicationId);
  }

  public issueOffer(
    application: AdmissionApplication,
    params: {
      expiryDays?: number;
      conditions: string[];
      notes?: string;
    },
    session?: UserSession | null
  ): AdmissionOffer {
    const existing = this.offers.find((o) => o.applicationId === application.id);
    if (existing && existing.status !== 'CANCELLED' && existing.status !== 'WITHDRAWN') {
      throw new Error(`An offer (${existing.offerNumber}) has already been issued for this application.`);
    }

    const offerNumber = admissionsNumberingService.generateOfferNumber(
      application.organizationId,
      new Date().getFullYear().toString()
    );

    const issueDate = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(issueDate.getDate() + (params.expiryDays || 14)); // default 14 days window

    const offer: AdmissionOffer = {
      id: `ofr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: application.organizationId,
      campusId: application.campusId,
      campusName: application.campusName,
      cycleId: application.admissionCycleId,
      offeringId: application.admissionOfferingId,
      offeringName: application.offeringDisplayName,
      applicationId: application.id,
      applicantId: application.applicantId,
      applicantName: application.applicantName,
      offerNumber,
      issueDate: issueDate.toISOString().split('T')[0],
      expiryDate: expiryDate.toISOString().split('T')[0],
      status: 'ISSUED',
      conditions: params.conditions,
      offeredGrade: application.gradeLevelName,
      offeredCampus: application.campusName,
      issuedByUserId: session?.userId || 'user_adm_officer',
      issuedByUserName: session?.fullName || 'Admissions Officer',
      notes: params.notes,
      extensionHistory: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.offers.push(offer);
    this.persist();

    // Transition application status
    admissionApplicationService.transitionStatus(
      application.id,
      'OFFERED',
      `Formal Admission Offer ${offer.offerNumber} issued. Expiry: ${offer.expiryDate}`,
      session
    );

    // Log communication timeline entry
    admissionCommunicationService.logCommunication({
      organizationId: application.organizationId,
      campusId: application.campusId,
      applicationId: application.id,
      applicationNumber: application.applicationNumber,
      applicantId: application.applicantId,
      applicantName: application.applicantName,
      channel: 'PORTAL',
      direction: 'OUTBOUND',
      subject: `Admission Offer Issued (${offer.offerNumber})`,
      summary: `Formal offer letter issued for ${offer.offeredGrade} at ${offer.offeredCampus}. Response deadline: ${offer.expiryDate}.`,
      staffUserId: offer.issuedByUserId,
      staffUserName: offer.issuedByUserName,
    }, session);

    auditService.log(
      getAuditSession(session, offer.issuedByUserName, offer.issuedByUserId),
      'ADMISSION_OFFER_ISSUED' as any,
      'AdmissionOffer' as any,
      offer.id,
      `${offer.offerNumber} -> ${offer.applicantName}`,
      {
        offerNumber: offer.offerNumber,
        expiryDate: offer.expiryDate,
        offeredGrade: offer.offeredGrade,
      }
    );

    return offer;
  }

  /**
   * Applicant / Guardian responds to the offer (Accept or Decline).
   * Strictly authenticated; no public anonymous links.
   */
  public respondToOffer(
    offerId: string,
    action: 'ACCEPTED' | 'DECLINED',
    params: {
      relationship: string;
      declineReason?: string;
    },
    session?: UserSession | null
  ): AdmissionOffer {
    const offer = this.offers.find((o) => o.id === offerId);
    if (!offer) throw new Error(`Offer ${offerId} not found.`);

    if (offer.status !== 'ISSUED' && offer.status !== 'VIEWED') {
      throw new Error(`Offer cannot be responded to because its status is ${offer.status}.`);
    }

    // Check expiry
    const today = new Date().toISOString().split('T')[0];
    if (offer.expiryDate < today) {
      offer.status = 'EXPIRED';
      this.persist();
      throw new Error(`This admission offer expired on ${offer.expiryDate}. Please contact admissions for an extension.`);
    }

    offer.status = action;
    offer.responseDate = new Date().toISOString();
    offer.respondedByUserId = session?.userId || 'user_parent_auth';
    offer.respondedByUserName = session?.fullName || 'Authenticated Guardian';
    offer.respondedRelationship = params.relationship;
    offer.declineReason = params.declineReason;
    offer.updatedAt = new Date().toISOString();

    this.persist();

    // Update application state machine
    const appStatus = action === 'ACCEPTED' ? 'OFFER_ACCEPTED' : 'OFFER_DECLINED';
    admissionApplicationService.transitionStatus(
      offer.applicationId,
      appStatus,
      `Offer ${action.toLowerCase()} by ${offer.respondedByUserName} (${params.relationship})`,
      session
    );

    // Log communication timeline entry
    admissionCommunicationService.logCommunication({
      organizationId: offer.organizationId,
      campusId: offer.campusId,
      applicationId: offer.applicationId,
      applicantId: offer.applicantId,
      applicantName: offer.applicantName,
      channel: 'PORTAL',
      direction: 'INBOUND',
      subject: `Offer ${action} by Family`,
      summary: `Family confirmed ${action.toLowerCase()} of offer ${offer.offerNumber}. Responded by: ${offer.respondedByUserName} (${params.relationship}).`,
      staffUserId: offer.respondedByUserId,
      staffUserName: offer.respondedByUserName,
    }, session);

    auditService.log(
      getAuditSession(session, offer.respondedByUserName, offer.respondedByUserId),
      action === 'ACCEPTED' ? ('ADMISSION_OFFER_ACCEPTED' as any) : ('ADMISSION_OFFER_DECLINED' as any),
      'AdmissionOffer' as any,
      offer.id,
      `${offer.offerNumber} ${action}`,
      {
        responder: offer.respondedByUserName,
        relationship: params.relationship,
        declineReason: params.declineReason,
      }
    );

    return offer;
  }

  public acceptOffer(
    offerId: string,
    responderName: string,
    relationship: string,
    session?: UserSession | null
  ): AdmissionOffer {
    return this.respondToOffer(
      offerId,
      'ACCEPTED',
      { relationship },
      session ? { ...session, fullName: responderName } : undefined
    );
  }

  public declineOffer(
    offerId: string,
    responderName: string,
    relationship: string,
    declineReason?: string,
    session?: UserSession | null
  ): AdmissionOffer {
    return this.respondToOffer(
      offerId,
      'DECLINED',
      { relationship, declineReason },
      session ? { ...session, fullName: responderName } : undefined
    );
  }

  /**
   * Extend offer expiration date with administrative justification.
   */
  public extendOffer(
    offerId: string,
    newExpiryDate: string,
    reason: string,
    session?: UserSession | null
  ): AdmissionOffer {
    const offer = this.offers.find((o) => o.id === offerId);
    if (!offer) throw new Error(`Offer ${offerId} not found.`);

    const prevExpiry = offer.expiryDate;
    offer.expiryDate = newExpiryDate;
    if (offer.status === 'EXPIRED') {
      offer.status = 'ISSUED';
    }

    offer.extensionHistory = offer.extensionHistory || [];
    offer.extensionHistory.push({
      previousExpiry: prevExpiry,
      newExpiry: newExpiryDate,
      extendedBy: session?.fullName || 'Admissions Administrator',
      reason,
      timestamp: new Date().toISOString(),
    });

    offer.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log(
      getAuditSession(session),
      'ADMISSION_OFFER_EXTENDED' as any,
      'AdmissionOffer' as any,
      offer.id,
      offer.offerNumber,
      {
        previousExpiry: prevExpiry,
        newExpiry: newExpiryDate,
        reason,
      }
    );

    return offer;
  }

  /**
   * Withdraw an offer with explicit justification.
   */
  public withdrawOffer(
    offerId: string,
    reason: string,
    session?: UserSession | null
  ): AdmissionOffer {
    const offer = this.offers.find((o) => o.id === offerId);
    if (!offer) throw new Error(`Offer ${offerId} not found.`);

    offer.status = 'WITHDRAWN';
    offer.withdrawalReason = reason;
    offer.updatedAt = new Date().toISOString();
    this.persist();

    admissionApplicationService.transitionStatus(
      offer.applicationId,
      'WITHDRAWN',
      `Admission offer withdrawn: ${reason}`,
      session
    );

    auditService.log(
      getAuditSession(session),
      'ADMISSION_OFFER_WITHDRAWN' as any,
      'AdmissionOffer' as any,
      offer.id,
      offer.offerNumber,
      { reason }
    );

    return offer;
  }

  public seedOffers(seedList: AdmissionOffer[]): void {
    if (this.offers.length === 0) {
      this.offers = [...seedList];
      this.persist();
    }
  }
}

export const admissionOfferService = new AdmissionOfferService();
