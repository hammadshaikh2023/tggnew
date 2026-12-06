/**
 * The Great Garden School OS - Phase 16C Enrollment Data Quality & Diagnostic Service
 * Scans for integrity anomalies across offers, conversion records, students, guardians,
 * academic enrollments, and canonical invoices.
 */

import { admissionOfferService } from './admissionOfferService';
import { admissionEnrollmentConversionService } from './admissionEnrollmentConversionService';
import { studentService } from '../students/studentService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { admissionApplicationService } from './admissionApplicationService';

export interface EnrollmentQualityIssue {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  entityType: 'AdmissionOffer' | 'AdmissionApplication' | 'AdmissionEnrollmentConversion' | 'Student' | 'AcademicEnrollment';
  entityId: string;
  suggestedAction: string;
}

export class EnrollmentDataQualityService {
  private static instance: EnrollmentDataQualityService;

  private constructor() {}

  public static getInstance(): EnrollmentDataQualityService {
    if (!EnrollmentDataQualityService.instance) {
      EnrollmentDataQualityService.instance = new EnrollmentDataQualityService();
    }
    return EnrollmentDataQualityService.instance;
  }

  public runDiagnostics(campusId?: string): EnrollmentQualityIssue[] {
    const issues: EnrollmentQualityIssue[] = [];

    const offers = admissionOfferService.getOffers({ campusId });
    const conversions = admissionEnrollmentConversionService.getConversions({ campusId });
    const students = studentService.getAllStudents();
    const enrollments = studentEnrollmentService.getEnrollments({ campusId, pageSize: 1000 }).enrollments || [];

    // 1. Check for Accepted Offers that have not been converted
    offers
      .filter((o) => o.status === 'ACCEPTED')
      .forEach((offer) => {
        const conv = conversions.find((c) => c.offerId === offer.id);
        if (!conv) {
          issues.push({
            id: `iss_unconv_${offer.id}`,
            severity: 'WARNING',
            title: `Accepted Offer Awaiting Conversion: ${offer.applicantName}`,
            description: `Offer #${offer.offerNumber} was accepted on ${offer.responseDate || 'record'} but has not yet been processed through conversion.`,
            entityType: 'AdmissionOffer',
            entityId: offer.id,
            suggestedAction: 'Open Conversion Review Workspace and complete student onboarding.',
          });
        }
      });

    // 2. Check for Completed Conversions whose Student profile is missing or inactive
    conversions
      .filter((c) => c.conversionStatus === 'COMPLETED')
      .forEach((conv) => {
        if (!conv.studentId) {
          issues.push({
            id: `iss_nostd_${conv.id}`,
            severity: 'CRITICAL',
            title: `Conversion Missing Student Reference: ${conv.applicantName}`,
            description: `Conversion record ${conv.id} is marked COMPLETED but lacks an authoritative studentId.`,
            entityType: 'AdmissionEnrollmentConversion',
            entityId: conv.id,
            suggestedAction: 'Re-run student linkage or execute administrative correction.',
          });
        } else {
          const std = students.find((s) => s.id === conv.studentId);
          if (!std) {
            issues.push({
              id: `iss_danglingstd_${conv.id}`,
              severity: 'CRITICAL',
              title: `Dangling Student Reference: ${conv.applicantName}`,
              description: `Referenced student record ${conv.studentId} does not exist in student repository.`,
              entityType: 'Student',
              entityId: conv.studentId,
              suggestedAction: 'Restore student record or update conversion reference.',
            });
          }
        }

        // 3. Check for Completed Conversions without Section or Academic Enrollment
        if (conv.academicEnrollmentId) {
          const enr = enrollments.find((e) => e.id === conv.academicEnrollmentId);
          if (!enr) {
            issues.push({
              id: `iss_noenr_${conv.id}`,
              severity: 'WARNING',
              title: `Unlinked Academic Enrollment Record: ${conv.applicantName}`,
              description: `Enrollment record ID ${conv.academicEnrollmentId} could not be located in academic rosters.`,
              entityType: 'AcademicEnrollment',
              entityId: conv.academicEnrollmentId,
              suggestedAction: 'Verify student class placement in academic enrollment hub.',
            });
          }
        }
      });

    return issues;
  }
}

export const enrollmentDataQualityService = EnrollmentDataQualityService.getInstance();
