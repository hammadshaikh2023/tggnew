/**
 * The Great Garden School OS - Vendor Master & Supplier Management Service
 * Multi-tenant, campus-isolated vendor directory, deterministic duplicate detection,
 * qualification tracking, compliance expiry monitoring, contact & document management,
 * and controlled vendor merging.
 */

import {
  ProcurementVendor,
  VendorStatus,
  VendorType,
  VendorCategory,
  VendorContact,
  VendorDocument,
  VendorQualification,
  VendorDuplicateResult,
  DuplicateMatchLevel,
} from '../../types/procurement';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { SEED_VENDORS } from '../../db/procurementSeeds';

const STORAGE_KEYS = {
  VENDORS: 'tgg_procurement_vendors_v1',
};

class VendorService {
  private vendors: ProcurementVendor[] = [];

  constructor() {
    this.loadState();
  }

  private loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.VENDORS);
      this.vendors = stored ? JSON.parse(stored) : [...SEED_VENDORS];
    } catch {
      this.vendors = [...SEED_VENDORS];
    }
  }

  private saveState() {
    try {
      localStorage.setItem(STORAGE_KEYS.VENDORS, JSON.stringify(this.vendors));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  public getAllVendors(params?: {
    organizationId?: string;
    category?: string;
    status?: string;
    vendorType?: string;
    search?: string;
    includeArchived?: boolean;
    session?: UserSession | null;
  }): ProcurementVendor[] {
    let list = [...this.vendors];

    if (params?.organizationId) {
      list = list.filter((v) => v.organizationId === params.organizationId);
    }
    if (params?.category) {
      list = list.filter((v) => v.category === params.category);
    }
    if (params?.status) {
      list = list.filter((v) => v.status === params.status);
    }
    if (params?.vendorType) {
      list = list.filter((v) => v.vendorType === params.vendorType);
    }
    if (!params?.includeArchived) {
      list = list.filter((v) => v.status !== 'ARCHIVED');
    }
    if (params?.search) {
      const q = params.search.toLowerCase().trim();
      list = list.filter(
        (v) =>
          v.legalName.toLowerCase().includes(q) ||
          v.vendorCode.toLowerCase().includes(q) ||
          (v.tradingName && v.tradingName.toLowerCase().includes(q)) ||
          v.primaryEmail.toLowerCase().includes(q) ||
          (v.taxReference && v.taxReference.toLowerCase().includes(q))
      );
    }

    // Apply field-level privacy masking for users without finance/admin roles
    const isPrivileged =
      params?.session?.activeRole === 'super_admin' ||
      params?.session?.activeRole === 'school_admin' ||
      params?.session?.activeRole === 'accountant';

    return list.map((v) => {
      if (isPrivileged) return v;
      return {
        ...v,
        taxReference: v.taxReference ? '***-MASKED-TAX' : undefined,
        preferredPaymentMethodReference: v.preferredPaymentMethodReference ? 'Confidential Payment Method' : undefined,
      };
    });
  }

  public getVendorById(id: string, session?: UserSession | null): ProcurementVendor | undefined {
    const vendor = this.vendors.find((v) => v.id === id);
    if (!vendor) return undefined;

    const isPrivileged =
      session?.activeRole === 'super_admin' ||
      session?.activeRole === 'school_admin' ||
      session?.activeRole === 'accountant';

    if (isPrivileged) return { ...vendor };

    return {
      ...vendor,
      taxReference: vendor.taxReference ? '***-MASKED-TAX' : undefined,
      preferredPaymentMethodReference: vendor.preferredPaymentMethodReference ? 'Confidential Payment Method' : undefined,
    };
  }

  public getVendorByCode(code: string): ProcurementVendor | undefined {
    return this.vendors.find((v) => v.vendorCode === code);
  }

  // ==========================================================================
  // NUMBERING & CREATION
  // ==========================================================================

  public generateVendorCode(organizationId: string = 'org_the_great_garden'): string {
    const orgVendors = this.vendors.filter((v) => v.organizationId === organizationId);
    let maxNum = 0;
    orgVendors.forEach((v) => {
      const match = v.vendorCode.match(/TGG-VND-(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextSeq = maxNum + 1;
    return `TGG-VND-${String(nextSeq).padStart(6, '0')}`;
  }

  public createVendor(
    payload: {
      organizationId?: string;
      legalName: string;
      tradingName?: string;
      vendorType: VendorType;
      category: VendorCategory;
      status?: VendorStatus;
      taxReference?: string;
      registrationReference?: string;
      billingAddress: string;
      website?: string;
      primaryEmail: string;
      primaryPhone: string;
      notes?: string;
      paymentTermsReference?: string;
      currencyPreference?: string;
      preferredPaymentMethodReference?: string;
      contacts?: Omit<VendorContact, 'id' | 'vendorId'>[];
    },
    session?: UserSession | null
  ): ProcurementVendor {
    const orgId = payload.organizationId || session?.organizationId || 'org_the_great_garden';
    const vendorCode = this.generateVendorCode(orgId);
    const vendorId = `vnd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Build contacts
    const contacts: VendorContact[] = (payload.contacts || []).map((c, idx) => ({
      id: `cnt_${Date.now()}_${idx}`,
      vendorId,
      name: c.name.trim(),
      designation: c.designation.trim(),
      email: c.email.trim().toLowerCase(),
      phone: c.phone.trim(),
      isPrimary: c.isPrimary ?? idx === 0,
      active: c.active ?? true,
    }));

    // If no explicit contact, add default primary contact using vendor email/phone
    if (contacts.length === 0) {
      contacts.push({
        id: `cnt_${Date.now()}_0`,
        vendorId,
        name: payload.legalName,
        designation: 'General Operations',
        email: payload.primaryEmail.trim().toLowerCase(),
        phone: payload.primaryPhone.trim(),
        isPrimary: true,
        active: true,
      });
    }

    const newVendor: ProcurementVendor = {
      id: vendorId,
      organizationId: orgId,
      vendorCode,
      legalName: payload.legalName.trim(),
      tradingName: payload.tradingName?.trim(),
      vendorType: payload.vendorType,
      category: payload.category,
      status: payload.status || 'DRAFT',
      taxReference: payload.taxReference?.trim(),
      registrationReference: payload.registrationReference?.trim(),
      billingAddress: payload.billingAddress.trim(),
      website: payload.website?.trim(),
      primaryEmail: payload.primaryEmail.trim().toLowerCase(),
      primaryPhone: payload.primaryPhone.trim(),
      notes: payload.notes?.trim(),
      paymentTermsReference: payload.paymentTermsReference || 'Net 30 Days',
      currencyPreference: payload.currencyPreference || 'USD',
      preferredPaymentMethodReference: payload.preferredPaymentMethodReference,
      contacts,
      documents: [],
      qualifications: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: session?.userId || 'usr_procurement_officer',
      updatedBy: session?.userId || 'usr_procurement_officer',
    };

    // Check for duplicate vendors
    const duplicateResults = this.detectDuplicates(newVendor);
    const hasExactOrLikely = duplicateResults.some(
      (d) => d.matchLevel === 'EXACT_MATCH' || d.matchLevel === 'LIKELY_MATCH'
    );
    if (hasExactOrLikely) {
      newVendor.isDuplicateFlagged = true;
    }

    this.vendors.unshift(newVendor);
    this.saveState();

    auditService.log({
      action: 'VENDOR_CREATED' as any,
      organizationId: orgId,
      campusId: session?.campusId || 'all_campuses',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'VENDOR' as any,
      entityId: newVendor.id,
      entityName: newVendor.legalName,
      changesSummary: `Registered vendor ${newVendor.vendorCode} (${newVendor.legalName}) with category ${newVendor.category}`,
      details: { vendorCode: newVendor.vendorCode, category: newVendor.category },
      status: 'SUCCESS',
    });

    return newVendor;
  }

  public updateVendor(
    id: string,
    updates: Partial<ProcurementVendor>,
    session?: UserSession | null
  ): ProcurementVendor {
    const index = this.vendors.findIndex((v) => v.id === id);
    if (index === -1) throw new Error(`Vendor ${id} not found.`);

    const existing = this.vendors[index];
    const updated: ProcurementVendor = {
      ...existing,
      ...updates,
      vendorCode: existing.vendorCode, // Immutable
      organizationId: existing.organizationId, // Immutable
      updatedAt: new Date().toISOString(),
      updatedBy: session?.userId || existing.updatedBy,
    };

    this.vendors[index] = updated;
    this.saveState();

    auditService.log({
      action: 'VENDOR_UPDATED' as any,
      organizationId: updated.organizationId,
      campusId: session?.campusId || 'all_campuses',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'VENDOR' as any,
      entityId: updated.id,
      entityName: updated.legalName,
      changesSummary: `Updated profile details for vendor ${updated.vendorCode}`,
      details: updates,
      status: 'SUCCESS',
    });

    return updated;
  }

  // ==========================================================================
  // STATUS TRANSITIONS
  // ==========================================================================

  public transitionStatus(
    id: string,
    newStatus: VendorStatus,
    reason?: string,
    session?: UserSession | null
  ): ProcurementVendor {
    const vendor = this.vendors.find((v) => v.id === id);
    if (!vendor) throw new Error(`Vendor ${id} not found.`);

    // Controlled transitions
    const validTransitions: Record<VendorStatus, VendorStatus[]> = {
      DRAFT: ['PENDING_REVIEW', 'ARCHIVED'],
      PENDING_REVIEW: ['ACTIVE', 'DRAFT', 'REJECTED' as any, 'ARCHIVED'],
      ACTIVE: ['SUSPENDED', 'INACTIVE', 'BLOCKED', 'ARCHIVED'],
      SUSPENDED: ['ACTIVE', 'INACTIVE', 'BLOCKED', 'ARCHIVED'],
      INACTIVE: ['ACTIVE', 'ARCHIVED'],
      BLOCKED: ['PENDING_REVIEW', 'ARCHIVED'],
      ARCHIVED: ['INACTIVE'],
    };

    const allowed = validTransitions[vendor.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new Error(
        `Invalid status transition from ${vendor.status} to ${newStatus}. Allowed transitions: ${allowed.join(', ')}`
      );
    }

    const previousStatus = vendor.status;
    vendor.status = newStatus;
    vendor.updatedAt = new Date().toISOString();
    vendor.updatedBy = session?.userId || vendor.updatedBy;

    this.saveState();

    auditService.log({
      action: 'VENDOR_STATUS_CHANGED' as any,
      organizationId: vendor.organizationId,
      campusId: session?.campusId || 'all_campuses',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'VENDOR' as any,
      entityId: vendor.id,
      entityName: vendor.legalName,
      changesSummary: `Transitioned vendor ${vendor.vendorCode} status from ${previousStatus} to ${newStatus}. Reason: ${reason || 'Operational update'}`,
      details: { previousStatus, newStatus, reason },
      status: 'SUCCESS',
    });

    return vendor;
  }

  // ==========================================================================
  // CONTACTS MANAGEMENT
  // ==========================================================================

  public addContact(
    vendorId: string,
    contactData: Omit<VendorContact, 'id' | 'vendorId'>,
    session?: UserSession | null
  ): VendorContact {
    const vendor = this.vendors.find((v) => v.id === vendorId);
    if (!vendor) throw new Error(`Vendor ${vendorId} not found.`);

    if (contactData.isPrimary) {
      vendor.contacts.forEach((c) => (c.isPrimary = false));
    }

    const newContact: VendorContact = {
      id: `cnt_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      vendorId,
      name: contactData.name.trim(),
      designation: contactData.designation.trim(),
      email: contactData.email.trim().toLowerCase(),
      phone: contactData.phone.trim(),
      isPrimary: contactData.isPrimary ?? false,
      active: contactData.active ?? true,
    };

    vendor.contacts.push(newContact);
    vendor.updatedAt = new Date().toISOString();
    this.saveState();

    return newContact;
  }

  // ==========================================================================
  // DOCUMENTS & QUALIFICATIONS
  // ==========================================================================

  public addDocument(
    vendorId: string,
    docData: Omit<VendorDocument, 'id' | 'vendorId' | 'uploadedAt' | 'uploadedBy'>,
    session?: UserSession | null
  ): VendorDocument {
    const vendor = this.vendors.find((v) => v.id === vendorId);
    if (!vendor) throw new Error(`Vendor ${vendorId} not found.`);

    const newDoc: VendorDocument = {
      id: `vdoc_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      vendorId,
      documentType: docData.documentType,
      title: docData.title.trim(),
      fileName: docData.fileName.trim(),
      fileSize: docData.fileSize,
      mimeType: docData.mimeType,
      fileReference: docData.fileReference || `sec_ref_${Date.now()}`,
      expiryDate: docData.expiryDate,
      isConfidential: docData.isConfidential ?? false,
      uploadedAt: new Date().toISOString(),
      uploadedBy: session?.userId || 'usr_procurement_officer',
    };

    vendor.documents.push(newDoc);
    vendor.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'VENDOR_DOCUMENT_UPLOADED' as any,
      organizationId: vendor.organizationId,
      campusId: session?.campusId || 'all_campuses',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'VENDOR' as any,
      entityId: vendor.id,
      entityName: vendor.legalName,
      changesSummary: `Uploaded compliance document "${newDoc.title}" (${newDoc.documentType}) for vendor ${vendor.vendorCode}`,
      details: { docId: newDoc.id, type: newDoc.documentType, expiry: newDoc.expiryDate },
      status: 'SUCCESS',
    });

    return newDoc;
  }

  public setQualification(
    vendorId: string,
    qualData: {
      qualificationType: any;
      status: any;
      expiryDate?: string;
      remarks?: string;
    },
    session?: UserSession | null
  ): VendorQualification {
    const vendor = this.vendors.find((v) => v.id === vendorId);
    if (!vendor) throw new Error(`Vendor ${vendorId} not found.`);

    const existingIndex = vendor.qualifications.findIndex(
      (q) => q.qualificationType === qualData.qualificationType
    );

    const qual: VendorQualification = {
      id:
        existingIndex >= 0
          ? vendor.qualifications[existingIndex].id
          : `vqlf_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      vendorId,
      qualificationType: qualData.qualificationType,
      status: qualData.status,
      expiryDate: qualData.expiryDate,
      remarks: qualData.remarks,
      verifiedBy: session?.userId || 'usr_head_procurement',
      verifiedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      vendor.qualifications[existingIndex] = qual;
    } else {
      vendor.qualifications.push(qual);
    }

    vendor.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      action: 'VENDOR_QUALIFIED' as any,
      organizationId: vendor.organizationId,
      campusId: session?.campusId || 'all_campuses',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'VENDOR' as any,
      entityId: vendor.id,
      entityName: vendor.legalName,
      changesSummary: `Updated qualification ${qual.qualificationType} to ${qual.status} for ${vendor.vendorCode}`,
      details: qual,
      status: 'SUCCESS',
    });

    return qual;
  }

  // ==========================================================================
  // DETERMINISTIC DUPLICATE DETECTION & RESOLUTION
  // ==========================================================================

  public detectDuplicates(candidate: Partial<ProcurementVendor>): VendorDuplicateResult[] {
    const results: VendorDuplicateResult[] = [];
    const norm = (str?: string) => (str ? str.toLowerCase().replace(/[^a-z0-9]/g, '') : '');

    const candLegal = norm(candidate.legalName);
    const candTrading = norm(candidate.tradingName);
    const candTax = norm(candidate.taxReference);
    const candReg = norm(candidate.registrationReference);
    const candEmail = candidate.primaryEmail?.toLowerCase().trim();
    const candPhone = candidate.primaryPhone?.replace(/[^0-9]/g, '');

    for (const v of this.vendors) {
      if (candidate.id && v.id === candidate.id) continue;
      if (v.status === 'ARCHIVED') continue;

      const vLegal = norm(v.legalName);
      const vTrading = norm(v.tradingName);
      const vTax = norm(v.taxReference);
      const vReg = norm(v.registrationReference);
      const vEmail = v.primaryEmail?.toLowerCase().trim();
      const vPhone = v.primaryPhone?.replace(/[^0-9]/g, '');

      const matchedFields: string[] = [];
      const reasons: string[] = [];
      let matchLevel: DuplicateMatchLevel = 'NO_MATCH';

      // 1. Exact match checks
      if (candTax && vTax && candTax === vTax) {
        matchedFields.push('taxReference');
        reasons.push(`Identical Tax Reference: ${v.taxReference}`);
        matchLevel = 'EXACT_MATCH';
      }
      if (candReg && vReg && candReg === vReg) {
        matchedFields.push('registrationReference');
        reasons.push(`Identical Commercial Registration: ${v.registrationReference}`);
        matchLevel = 'EXACT_MATCH';
      }
      if (candLegal && vLegal && candLegal === vLegal) {
        matchedFields.push('legalName');
        reasons.push(`Normalized Legal Name is identical: "${v.legalName}"`);
        if (matchLevel !== 'EXACT_MATCH') matchLevel = 'EXACT_MATCH';
      }

      // 2. Likely match checks
      if (matchLevel !== 'EXACT_MATCH') {
        if (candEmail && vEmail && candEmail === vEmail) {
          matchedFields.push('primaryEmail');
          reasons.push(`Exact primary email address match: ${v.primaryEmail}`);
          matchLevel = 'LIKELY_MATCH';
        }
        if (candPhone && vPhone && candPhone === vPhone && candPhone.length > 6) {
          matchedFields.push('primaryPhone');
          reasons.push(`Identical telephone number: ${v.primaryPhone}`);
          matchLevel = 'LIKELY_MATCH';
        }
        if (candTrading && vTrading && candTrading === vTrading) {
          matchedFields.push('tradingName');
          reasons.push(`Trading name match: "${v.tradingName}"`);
          if (matchLevel !== 'LIKELY_MATCH') matchLevel = 'LIKELY_MATCH';
        }
      }

      // 3. Possible match checks
      if (matchLevel === 'NO_MATCH') {
        if (candLegal && vLegal && (vLegal.includes(candLegal) || candLegal.includes(vLegal))) {
          matchedFields.push('legalName');
          reasons.push(`Similar business name phrasing`);
          matchLevel = 'POSSIBLE_MATCH';
        }
      }

      if (matchLevel !== 'NO_MATCH') {
        results.push({
          vendorId: candidate.id || 'candidate_new',
          candidateId: v.id,
          candidateName: v.legalName,
          candidateCode: v.vendorCode,
          matchLevel,
          matchedFields,
          reasons,
        });
      }
    }

    return results;
  }

  public resolveDuplicate(
    duplicateVendorId: string,
    survivingVendorId: string,
    action: 'LINK_AND_ARCHIVE' | 'DISMISS_FALSE_ALARM',
    notes: string,
    session?: UserSession | null
  ): void {
    const dup = this.vendors.find((v) => v.id === duplicateVendorId);
    if (!dup) throw new Error(`Duplicate vendor ${duplicateVendorId} not found.`);

    const surviving = this.vendors.find((v) => v.id === survivingVendorId);
    if (action === 'LINK_AND_ARCHIVE' && !surviving) {
      throw new Error(`Surviving vendor ${survivingVendorId} not found.`);
    }

    if (action === 'LINK_AND_ARCHIVE') {
      dup.status = 'ARCHIVED';
      dup.mergedIntoVendorId = survivingVendorId;
      dup.isDuplicateFlagged = false;
      dup.notes = `${dup.notes || ''}\n[MERGED]: Linked into surviving vendor ${surviving?.vendorCode} (${surviving?.legalName}) on ${new Date().toISOString()}. Notes: ${notes}`;
      dup.updatedAt = new Date().toISOString();
      dup.updatedBy = session?.userId || 'usr_procurement_officer';
    } else {
      dup.isDuplicateFlagged = false;
      dup.notes = `${dup.notes || ''}\n[DUPLICATE_DISMISSED]: Duplicate warning reviewed and verified as distinct entity on ${new Date().toISOString()}. Justification: ${notes}`;
      dup.updatedAt = new Date().toISOString();
    }

    this.saveState();

    auditService.log({
      action: 'VENDOR_DUPLICATE_RESOLVED' as any,
      organizationId: dup.organizationId,
      campusId: session?.campusId || 'all_campuses',
      actorId: session?.userId || 'admin',
      actorName: session?.fullName || 'Procurement Officer',
      actorEmail: session?.email,
      actorRole: (session?.activeRole as any) || 'school_admin',
      entityType: 'VENDOR' as any,
      entityId: dup.id,
      entityName: dup.legalName,
      changesSummary: `Resolved duplicate flag on ${dup.vendorCode} via ${action}. Surviving: ${surviving?.vendorCode || 'N/A'}`,
      details: { action, duplicateVendorId, survivingVendorId, notes },
      status: 'SUCCESS',
    });
  }
}

export const vendorService = new VendorService();
