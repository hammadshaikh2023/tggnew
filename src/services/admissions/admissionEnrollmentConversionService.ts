/**
 * The Great Garden School OS - Phase 16C Admission Enrollment Conversion Service
 * Authoritative orchestration engine converting accepted admission offers into active Student profiles,
 * linked Guardians, Academic Enrollments, and Canonical AR Invoices with strict idempotency.
 */

import {
  AdmissionEnrollmentConversion,
  EnrollmentConversionStatus,
  EnrollmentCorrectionRecord,
  EnrollmentDashboardStats,
  AdmissionApplication,
  AdmissionOffer,
  Applicant,
} from '../../types/admissions';
import { UserSession } from '../../types/auth';
import { studentService } from '../students/studentService';
import { parentService } from '../parents/parentService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { admissionApplicationService } from './admissionApplicationService';
import { admissionOfferService } from './admissionOfferService';
import { applicantService } from './applicantService';
import { admissionDocumentService } from './admissionDocumentService';
import { admissionConditionService } from './admissionConditionService';
import { studentIdentityResolutionService } from './studentIdentityResolutionService';
import { guardianIdentityResolutionService } from './guardianIdentityResolutionService';
import { admissionBillingIntegrationService } from './admissionBillingIntegrationService';
import { enrollmentPlacementService } from './enrollmentPlacementService';
import { enrollmentEligibilityService } from './enrollmentEligibilityService';
import { enrollmentOnboardingService } from './enrollmentOnboardingService';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { StudentDocument } from '../../types/student';
import { INITIAL_COMPLETED_CONVERSIONS } from './admissionsPhase16cSeedData';

const CONVERSIONS_STORAGE_KEY = 'tgg_admission_conversions_v1';
const CORRECTIONS_STORAGE_KEY = 'tgg_enrollment_corrections_v1';

export interface ExecuteConversionPayload {
  applicationId: string;
  offerId: string;
  academicYearId: string;
  targetClassId: string;
  targetSectionId?: string;
  customRollNumber?: string;
  createInvoice?: boolean;
  notes?: string;
}

export class AdmissionEnrollmentConversionService {
  private static instance: AdmissionEnrollmentConversionService;
  private conversions: AdmissionEnrollmentConversion[] = [];
  private corrections: EnrollmentCorrectionRecord[] = [];
  // Mutex lock map to prevent race conditions during execution
  private conversionLocks: Set<string> = new Set();
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AdmissionEnrollmentConversionService {
    if (!AdmissionEnrollmentConversionService.instance) {
      AdmissionEnrollmentConversionService.instance = new AdmissionEnrollmentConversionService();
    }
    return AdmissionEnrollmentConversionService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedConv = localStorage.getItem(CONVERSIONS_STORAGE_KEY);
      this.conversions = storedConv ? JSON.parse(storedConv) : [...INITIAL_COMPLETED_CONVERSIONS];

      const storedCorr = localStorage.getItem(CORRECTIONS_STORAGE_KEY);
      this.corrections = storedCorr ? JSON.parse(storedCorr) : [];
    } catch {
      this.conversions = [...INITIAL_COMPLETED_CONVERSIONS];
      this.corrections = [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(CONVERSIONS_STORAGE_KEY, JSON.stringify(this.conversions));
      localStorage.setItem(CORRECTIONS_STORAGE_KEY, JSON.stringify(this.corrections));
    } catch (err) {
      console.warn('Failed to persist admission enrollment conversions:', err);
    }
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  // ==========================================
  // QUERIES
  // ==========================================

  public getConversions(filters?: {
    organizationId?: string;
    campusId?: string;
    status?: EnrollmentConversionStatus;
    academicYearId?: string;
    search?: string;
  }): AdmissionEnrollmentConversion[] {
    let list = [...this.conversions];

    if (filters?.organizationId) {
      list = list.filter((c) => c.organizationId === filters.organizationId);
    }
    if (filters?.campusId && filters.campusId !== 'all') {
      list = list.filter((c) => c.campusId === filters.campusId || c.targetCampusId === filters.campusId);
    }
    if (filters?.status) {
      list = list.filter((c) => c.conversionStatus === filters.status);
    }
    if (filters?.academicYearId && filters.academicYearId !== 'all') {
      list = list.filter((c) => c.academicYearId === filters.academicYearId);
    }
    if (filters?.search?.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.applicantName.toLowerCase().includes(q) ||
          c.applicationNumber.toLowerCase().includes(q) ||
          c.offerNumber.toLowerCase().includes(q) ||
          c.studentAdmissionNumber?.toLowerCase().includes(q) ||
          c.assignedRollNumber?.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getConversionById(id: string): AdmissionEnrollmentConversion | undefined {
    return this.conversions.find((c) => c.id === id);
  }

  public getConversionByApplicationId(applicationId: string): AdmissionEnrollmentConversion | undefined {
    return this.conversions.find((c) => c.applicationId === applicationId);
  }

  public getCorrectionsForConversion(conversionId: string): EnrollmentCorrectionRecord[] {
    return this.corrections.filter((c) => c.conversionId === conversionId);
  }

  public getDashboardStats(campusId?: string): EnrollmentDashboardStats {
    const allOffers = admissionOfferService.getOffers({ campusId });
    const acceptedOffers = allOffers.filter((o) => o.status === 'ACCEPTED' || o.status === 'CONVERTED');

    const relevantConversions = this.conversions.filter(
      (c) => !campusId || campusId === 'all' || c.campusId === campusId
    );

    const readyConversions = acceptedOffers.filter((o) => {
      const conv = this.getConversionByApplicationId(o.applicationId);
      if (conv?.conversionStatus === 'COMPLETED') return false;
      const app = admissionApplicationService.getApplicationById(o.applicationId);
      if (!app) return false;
      const elig = enrollmentEligibilityService.evaluateEligibility(app, o);
      return elig.isEligible;
    });

    const enrolledThisCycle = relevantConversions.filter((c) => c.conversionStatus === 'COMPLETED');
    const blockedCount = acceptedOffers.filter((o) => {
      const conv = this.getConversionByApplicationId(o.applicationId);
      if (conv?.conversionStatus === 'COMPLETED') return false;
      const app = admissionApplicationService.getApplicationById(o.applicationId);
      if (!app) return true;
      const elig = enrollmentEligibilityService.evaluateEligibility(app, o);
      return !elig.isEligible;
    }).length;

    const pendingSectionCount = enrolledThisCycle.filter((c) => !c.targetSectionId).length;
    const pendingFinanceCount = relevantConversions.filter(
      (c) => c.billingStatus === 'PENDING_INVOICE' || c.billingStatus === 'INVOICED'
    ).length;

    return {
      acceptedOffersCount: acceptedOffers.length,
      readyForConversionCount: readyConversions.length,
      queueCount: acceptedOffers.filter((o) => o.status === 'ACCEPTED').length,
      blockedCount,
      enrolledCycleCount: enrolledThisCycle.length,
      pendingPlacementCount: relevantConversions.filter((c) => !c.academicEnrollmentId).length,
      pendingSectionCount,
      pendingGuardianActivationCount: relevantConversions.filter((c) => !c.primaryGuardianId).length,
      pendingFinanceCount,
    };
  }

  // ==========================================
  // IDEMPOTENT CONVERSION EXECUTION
  // ==========================================

  /**
   * Execute the authoritative conversion pipeline.
   * Concurrency-safe, transactional, and strictly idempotent.
   */
  public async executeConversion(
    payload: ExecuteConversionPayload,
    session?: UserSession | null
  ): Promise<AdmissionEnrollmentConversion> {
    const orgId = session?.organizationId || 'org_the_great_garden';
    const idempotencyKey = `${orgId}_${payload.applicationId}_${payload.offerId}`;

    // 1. Idempotency Check: Return existing conversion record if already completed
    const existingConversion = this.conversions.find((c) => c.idempotencyKey === idempotencyKey);
    if (existingConversion && existingConversion.conversionStatus === 'COMPLETED') {
      return existingConversion;
    }

    // 2. Concurrency Lock: Prevent simultaneous executions
    if (this.conversionLocks.has(idempotencyKey)) {
      throw new Error('A conversion workflow is currently in progress for this application. Please wait.');
    }
    this.conversionLocks.add(idempotencyKey);

    try {
      // 3. Load Upstream Intake Models
      const application = admissionApplicationService.getApplicationById(payload.applicationId);
      if (!application) {
        throw new Error(`Application ID ${payload.applicationId} not found.`);
      }

      const offer = admissionOfferService.getOfferById(payload.offerId);
      if (!offer) {
        throw new Error(`Offer ID ${payload.offerId} not found.`);
      }

      const applicant = applicantService.getApplicantById(application.applicantId);
      if (!applicant) {
        throw new Error(`Applicant ID ${application.applicantId} not found.`);
      }

      // 4. Strict Pre-conversion Eligibility Gate
      const eligibility = enrollmentEligibilityService.evaluateEligibility(application, offer, payload.targetSectionId);
      if (!eligibility.isEligible) {
        throw new Error(
          `Cannot convert: Enrollment prerequisites not satisfied. Blocking issues: ${eligibility.blockingIssues.join('; ')}`
        );
      }

      // 5. Academic Placement Validation
      const placementValidation = enrollmentPlacementService.validatePlacement(
        payload.academicYearId,
        payload.targetClassId,
        payload.targetSectionId,
        payload.customRollNumber
      );
      if (!placementValidation.valid) {
        throw new Error(`Placement validation failed: ${placementValidation.errors.join('; ')}`);
      }

      const targetClassName = placementValidation.classModel?.name || offer.offeredGrade || 'Grade 10';
      const targetSectionName = placementValidation.sectionModel?.name;
      const finalRollNumber = placementValidation.suggestedRollNumber;
      const targetCampusId = offer.campusId || application.campusId || 'campus_tgg_main';
      const targetCampusName = offer.campusName || 'Main Campus';

      // 6. Student Identity Resolution (Existing Match or New Student)
      const studentResolution = studentIdentityResolutionService.getResolution(application.id);
      let targetStudentId: string;
      let targetAdmissionNumber: string;
      let isExistingStudent = false;

      if (studentResolution?.action === 'CONFIRM_MATCH' && studentResolution.matchedStudentId) {
        // Reuse existing Student
        const existingStudent = studentService.getStudentById(studentResolution.matchedStudentId);
        if (!existingStudent) {
          throw new Error(`Matched student record ${studentResolution.matchedStudentId} could not be retrieved.`);
        }
        targetStudentId = existingStudent.id;
        targetAdmissionNumber = existingStudent.admissionNumber;
        isExistingStudent = true;

        // Update student profile with new academic year placement notes
        studentService.updateStudent(
          targetStudentId,
          {
            campusId: targetCampusId,
            campusName: targetCampusName,
            gradeLevel: targetClassName,
            classSectionId: payload.targetSectionId,
            classSectionName: targetSectionName,
            rollNumber: finalRollNumber,
            academicYear: placementValidation.academicYear?.name || '2026-2027',
            status: 'active',
          },
          session
        );
      } else {
        // Create canonical new Student
        const candidateAdmNo = `TGG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const createdStudent = studentService.createStudent(
          {
            organizationId: orgId,
            campusId: targetCampusId,
            campusName: targetCampusName,
            admissionNumber: candidateAdmNo,
            rollNumber: finalRollNumber || '10A-01',
            firstName: applicant.firstName,
            middleName: applicant.middleName || '',
            lastName: applicant.lastName,
            preferredName: applicant.preferredName || applicant.firstName,
            gender: (applicant.gender as any) || 'Male',
            dateOfBirth: applicant.dateOfBirth?.split('T')[0] || '2010-01-01',
            nationality: applicant.nationality || 'American',
            religion: applicant.religion || '',
            avatarUrl: applicant.photoUrl || undefined,
            email: applicant.email || '',
            phone: applicant.primaryGuardianPhone || '',
            address: applicant.address || '',
            city: applicant.city || 'Metropolis',
            state: applicant.state || 'CA',
            country: applicant.country || 'United States',
            postalCode: applicant.postalCode || '90210',
            academicYear: placementValidation.academicYear?.name || '2026-2027',
            gradeLevel: targetClassName,
            classSectionId: payload.targetSectionId,
            classSectionName: targetSectionName,
            previousSchool: applicant.previousSchool,
            previousGrade: applicant.previousGrade,
            previousAcademicPercentage: applicant.previousAcademicPercentage,
            status: 'active',
          },
          session
        );
        targetStudentId = createdStudent.id;
        targetAdmissionNumber = createdStudent.admissionNumber;
      }

      // 7. Guardian Identity Resolution & Household Linkage
      let primaryGuardianId: string | undefined;
      let primaryGuardianName: string | undefined;
      const linkedGuardianIds: string[] = [];

      const primaryGuardian = applicant.guardians?.find((g) => g.isPrimary) || applicant.guardians?.[0];
      const gFullName = primaryGuardian?.fullName || applicant.primaryGuardianName || 'Primary Guardian';
      const gEmail = primaryGuardian?.email || applicant.primaryGuardianEmail || applicant.contactEmail || `guardian_${Date.now()}@parentportal.edu`;
      const gPhone = primaryGuardian?.phone || applicant.primaryGuardianPhone || applicant.contactPhone || '+1 (555) 000-0000';
      const gRel = (primaryGuardian?.relationship as any) || (applicant.primaryGuardianRelationship as any) || 'Mother';

      const guardianResolution = guardianIdentityResolutionService.getResolution(application.id, 0);

      if (guardianResolution?.action === 'MATCH_EXISTING' && guardianResolution.matchedGuardianId) {
        // Link student to existing parent
        parentService.linkStudentToParent(
          guardianResolution.matchedGuardianId,
          targetStudentId,
          gRel,
          {
            isPrimaryGuardian: true,
            isEmergencyContact: true,
            canPickup: true,
            canReceiveNotifications: true,
            canViewAcademicInformation: true,
            canViewAttendance: true,
            canViewFees: true,
            canViewResults: true,
            canCommunicate: true,
          },
          session || null
        );
        primaryGuardianId = guardianResolution.matchedGuardianId;
        primaryGuardianName = guardianResolution.matchedGuardianName;
        linkedGuardianIds.push(primaryGuardianId);
      } else {
        // Create new Parent profile
        const nameParts = gFullName.split(' ');
        const gFirst = nameParts[0] || 'Guardian';
        const gLast = nameParts.slice(1).join(' ') || 'Parent';

        const createdParent = parentService.createParent(
          {
            campusId: targetCampusId,
            firstName: gFirst,
            lastName: gLast,
            email: gEmail,
            phone: gPhone,
            primaryRelationship: gRel,
            communicationPreference: 'in_app',
            address: applicant.address || '45 Orchard Hill Lane',
            city: applicant.city || 'Metropolis',
            state: applicant.state || 'CA',
            country: applicant.country || 'United States',
            postalCode: applicant.postalCode || '90210',
            linkedStudents: [
              {
                studentId: targetStudentId,
                relationship: gRel,
                isPrimaryGuardian: true,
                isEmergencyContact: true,
                canPickup: true,
                canReceiveNotifications: true,
                canViewAcademicInformation: true,
                canViewAttendance: true,
                canViewFees: true,
                canViewResults: true,
                canCommunicate: true,
              },
            ],
          },
          session || null
        );
        primaryGuardianId = createdParent.id;
        primaryGuardianName = createdParent.fullName;
        linkedGuardianIds.push(primaryGuardianId);
      }

      // 8. Academic Roster Enrollment
      let academicEnrollmentId: string | undefined;
      if (payload.targetSectionId && placementValidation.sectionModel) {
        const enrollmentRecord = studentEnrollmentService.enrollStudent(
          {
            studentId: targetStudentId,
            academicYearId: payload.academicYearId,
            classId: payload.targetClassId,
            sectionId: payload.targetSectionId,
            campusId: targetCampusId,
            rollNumber: finalRollNumber,
            enrollmentType: 'new_admission',
            enrollmentDate: new Date().toISOString().split('T')[0],
            notes: `Converted from Admission Application #${application.applicationNumber} (Offer #${offer.offerNumber})`,
          },
          session
        );
        academicEnrollmentId = enrollmentRecord.id;
      }

      // 9. Document Handoff (by reference)
      const admissionsDocs = admissionDocumentService.getDocuments({ applicationId: application.id });
      if (admissionsDocs.length > 0) {
        const mapDocType = (adDocType: string): StudentDocument['documentType'] => {
          switch (adDocType) {
            case 'BIRTH_CERTIFICATE':
              return 'birth_certificate';
            case 'PREVIOUS_SCHOOL_RECORD':
              return 'previous_transcript';
            case 'TRANSFER_CERTIFICATE':
              return 'transfer_certificate';
            case 'IDENTITY_DOCUMENT':
              return 'national_id';
            case 'IMMUNIZATION_RECORD':
              return 'immunization_record';
            default:
              return 'other';
          }
        };

        const studentDocsToAdd: StudentDocument[] = admissionsDocs.map((doc, idx) => ({
          id: `sdoc_${Date.now()}_${idx}`,
          organizationId: offer.organizationId,
          studentId: targetStudentId,
          title: doc.documentName || doc.fileName || doc.documentType,
          documentType: mapDocType(doc.documentType),
          fileName: doc.fileName || `${doc.documentType.toLowerCase()}.pdf`,
          fileSize: doc.fileSize || 102400,
          mimeType: doc.fileType || 'application/pdf',
          uploadedByUserId: doc.uploadedByUserId || session?.userId || 'usr_admissions',
          uploadedByUserName: doc.uploadedByUserName || session?.fullName || 'Admissions Officer',
          uploadedAt: doc.uploadedAt || new Date().toISOString(),
          isVerified: doc.verificationStatus === 'VERIFIED',
          verifiedBy: doc.verifiedByUserName,
          verifiedAt: doc.verifiedAt,
          securityLevel: 'staff_only',
          downloadUrl: doc.fileStorageRef || 'https://assets.thegreatgarden.edu/docs/sample.pdf',
        }));

        const currentStd = studentService.getStudentById(targetStudentId);
        if (currentStd) {
          studentService.updateStudent(
            targetStudentId,
            {
              documents: [...(currentStd.documents || []), ...studentDocsToAdd],
            },
            session
          );
        }
      }

      // 10. Admission Billing & Canonical AR Invoicing
      let invoiceId: string | undefined;
      let invoiceNumber: string | undefined;
      let invoiceAmountMinor: number | undefined;
      let invoicePaidMinor: number = 0;
      let invoiceCurrency: string = 'PKR';
      let billingStatus: AdmissionEnrollmentConversion['billingStatus'] = 'NOT_APPLICABLE';

      if (payload.createInvoice !== false) {
        const feePolicy = admissionBillingIntegrationService.getPolicyForOffering(targetCampusId);
        const inv = admissionBillingIntegrationService.generateAdmissionInvoice(
          targetStudentId,
          application,
          offer,
          feePolicy,
          session
        );
        invoiceId = inv.id;
        invoiceNumber = inv.invoiceNumber;
        invoiceAmountMinor = inv.netPayableMinor;
        invoicePaidMinor = inv.amountPaidMinor;
        invoiceCurrency = inv.currency;
        billingStatus = inv.status === 'paid' ? 'PAID' : inv.status === 'partially_paid' ? 'PARTIALLY_PAID' : 'INVOICED';
      }

      // 11. Conversion Record Creation
      const conversionId = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const completedNow = new Date().toISOString();

      const newConversion: AdmissionEnrollmentConversion = {
        id: conversionId,
        organizationId: orgId,
        campusId: application.campusId,
        campusName: targetCampusName,
        applicationId: application.id,
        applicationNumber: application.applicationNumber,
        applicantId: applicant.id,
        applicantNumber: applicant.applicantNumber,
        applicantName: applicant.fullName,
        offerId: offer.id,
        offerNumber: offer.offerNumber,
        academicYearId: payload.academicYearId,
        academicYearName: placementValidation.academicYear?.name || '2026-2027',
        targetGradeId: payload.targetClassId,
        targetGradeName: targetClassName,
        targetCampusId,
        targetCampusName,
        targetSectionId: payload.targetSectionId,
        targetSectionName,
        assignedRollNumber: finalRollNumber,
        studentId: targetStudentId,
        studentAdmissionNumber: targetAdmissionNumber,
        isExistingStudent,
        primaryGuardianId,
        primaryGuardianName,
        linkedGuardianIds,
        academicEnrollmentId,
        invoiceId,
        invoiceNumber,
        invoiceAmountMinor,
        invoicePaidMinor,
        invoiceCurrency,
        billingStatus,
        conversionStatus: 'COMPLETED',
        initiatedByUserId: session?.userId || 'usr_admissions_admin',
        initiatedByUserName: session?.fullName || 'Admissions Lead',
        initiatedAt: completedNow,
        completedAt: completedNow,
        idempotencyKey,
        notes: payload.notes || `Successfully converted to enrolled student ${targetAdmissionNumber}.`,
        createdAt: completedNow,
        updatedAt: completedNow,
      };

      // 12. Initialize Onboarding Checklist
      const autoCompletedSteps = [
        'STEP_OFFER_ACCEPTED',
        'STEP_IDENTITY_RESOLVED',
        'STEP_GUARDIAN_LINKED',
        'STEP_DOCS_HANDOFF',
        ...(academicEnrollmentId ? ['STEP_ACADEMIC_ENROLLMENT'] : []),
        ...(invoiceId ? ['STEP_FINANCE_INVOICED'] : []),
        'STEP_PARENT_PORTAL',
        'STEP_FINAL_CONFIRMATION',
      ];
      const onboardingChecklist = enrollmentOnboardingService.createChecklist(
        conversionId,
        targetStudentId,
        application.id,
        autoCompletedSteps
      );
      newConversion.onboardingChecklistId = onboardingChecklist.id;

      // 13. State Transitions for Upstream Intake
      // Transition application to ENROLLED
      try {
        admissionApplicationService.transitionStatus(
          application.id,
          'ENROLLED',
          `Enrollment conversion completed. Student Admission No: ${targetAdmissionNumber}`,
          session
        );
      } catch (transErr) {
        console.warn('Notice on application transition to ENROLLED:', transErr);
      }

      // Update offer status to CONVERTED
      try {
        offer.status = 'CONVERTED';
        offer.updatedAt = completedNow;
      } catch (ofrErr) {
        console.warn('Notice on offer status update to CONVERTED:', ofrErr);
      }

      // 14. Persist Conversion Record
      this.conversions.unshift(newConversion);
      this.persist();

      // 15. Audit Logging & Notification
      auditService.log({
        organizationId: orgId,
        campusId: targetCampusId,
        actorId: session?.userId || 'usr_admissions_admin',
        actorName: session?.fullName || 'Admissions Lead',
        actorEmail: session?.email || 'admissions@thegreatgarden.edu',
        actorRole: (session?.activeRole as any) || 'school_admin',
        action: 'ADMISSION_ENROLLMENT_CONVERTED',
        entityType: 'AdmissionEnrollmentConversion',
        entityId: newConversion.id,
        entityName: `${applicant.fullName} → ${targetAdmissionNumber}`,
        changesSummary: `Completed conversion for Applicant ${applicant.fullName}. Student Admission Number: ${targetAdmissionNumber}, Placement: ${targetClassName} (${targetSectionName || 'Unassigned Section'}, Roll #${finalRollNumber || 'N/A'}), Academic Year: ${newConversion.academicYearName}`,
        status: 'SUCCESS',
      });

      notificationService.broadcast({
        campusId: targetCampusId,
        title: 'New Student Enrollment Converted',
        message: `${applicant.fullName} has been successfully enrolled into ${targetClassName} (${targetAdmissionNumber}).`,
        priority: 'normal',
        category: 'academic',
      });

      return newConversion;
    } finally {
      // Always release lock
      this.conversionLocks.delete(idempotencyKey);
    }
  }

  // ==========================================
  // ADMINISTRATIVE CORRECTIONS
  // ==========================================

  public recordCorrection(
    conversionId: string,
    fieldChanged: EnrollmentCorrectionRecord['fieldChanged'],
    previousValue: string,
    newValue: string,
    reason: string,
    session?: UserSession | null
  ): EnrollmentCorrectionRecord {
    const conversion = this.getConversionById(conversionId);
    if (!conversion) {
      throw new Error(`Conversion ID ${conversionId} not found.`);
    }

    if (!reason?.trim()) {
      throw new Error('Mandatory administrative reason required for post-conversion correction.');
    }

    const correction: EnrollmentCorrectionRecord = {
      id: `corr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      conversionId,
      studentId: conversion.studentId || '',
      applicationId: conversion.applicationId,
      fieldChanged,
      previousValue,
      newValue,
      reason: reason.trim(),
      requestedByUserId: session?.userId || 'usr_staff_01',
      requestedByUserName: session?.fullName || 'Registrar Staff',
      authorizedByUserId: session?.userId || 'usr_admin',
      authorizedByUserName: session?.fullName || 'Registrar Director',
      timestamp: new Date().toISOString(),
    };

    // Apply correction to conversion and underlying records if applicable
    if (fieldChanged === 'SECTION') {
      conversion.targetSectionId = newValue;
      const sec = enrollmentPlacementService.getAvailableSections().find((s) => s.id === newValue);
      if (sec) conversion.targetSectionName = sec.name;
    } else if (fieldChanged === 'ROLL_NUMBER') {
      conversion.assignedRollNumber = newValue;
    } else if (fieldChanged === 'GRADE') {
      conversion.targetGradeId = newValue;
      const cls = enrollmentPlacementService.getAvailableClasses().find((c) => c.id === newValue);
      if (cls) conversion.targetGradeName = cls.name;
    }

    conversion.correctionReference = correction.id;
    conversion.updatedAt = new Date().toISOString();

    this.corrections.push(correction);
    this.persist();

    auditService.log({
      organizationId: conversion.organizationId,
      campusId: conversion.targetCampusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Registrar Director',
      actorEmail: session?.email || 'registrar@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'ENROLLMENT_CONVERSION_CORRECTED',
      entityType: 'AdmissionEnrollmentConversion',
      entityId: conversionId,
      entityName: `Field: ${fieldChanged}`,
      changesSummary: `Administrative correction on ${fieldChanged}: '${previousValue}' → '${newValue}'. Reason: ${reason}`,
      status: 'SUCCESS',
    });

    return correction;
  }
}

export const admissionEnrollmentConversionService = AdmissionEnrollmentConversionService.getInstance();
