/**
 * The Great Garden School OS - Phase 16C Student Identity Resolution Service
 * Performs duplicate-safe matching of applicants against authoritative student records,
 * returning match candidates with confidence scoring and requiring explicit authorized resolution.
 */

import {
  Applicant,
  StudentMatchCandidate,
  StudentIdentityResolutionResult,
  IdentityResolutionAction,
  StudentMatchConfidence,
} from '../../types/admissions';
import { studentService } from '../students/studentService';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

const RESOLUTIONS_STORAGE_KEY = 'tgg_student_identity_resolutions_v1';

export class StudentIdentityResolutionService {
  private static instance: StudentIdentityResolutionService;
  private resolutions: Record<string, StudentIdentityResolutionResult> = {};
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentIdentityResolutionService {
    if (!StudentIdentityResolutionService.instance) {
      StudentIdentityResolutionService.instance = new StudentIdentityResolutionService();
    }
    return StudentIdentityResolutionService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(RESOLUTIONS_STORAGE_KEY);
      this.resolutions = stored ? JSON.parse(stored) : {
        appl_001: {
          applicantId: 'app_001',
          applicationId: 'appl_001',
          action: 'CONFIRM_NEW_STUDENT',
          confidence: 'NO_MATCH',
          resolutionNotes: 'No conflicting active or historical student profile found. Confirmed as new first-time admission.',
          resolvedByUserId: 'usr_staff_01',
          resolvedByUserName: 'Admissions Officer Jane',
          resolvedAt: '2026-09-12T14:00:00Z',
        },
      };
    } catch {
      this.resolutions = {
        appl_001: {
          applicantId: 'app_001',
          applicationId: 'appl_001',
          action: 'CONFIRM_NEW_STUDENT',
          confidence: 'NO_MATCH',
          resolutionNotes: 'No conflicting active or historical student profile found. Confirmed as new first-time admission.',
          resolvedByUserId: 'usr_staff_01',
          resolvedByUserName: 'Admissions Officer Jane',
          resolvedAt: '2026-09-12T14:00:00Z',
        },
      };
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(RESOLUTIONS_STORAGE_KEY, JSON.stringify(this.resolutions));
    } catch (err) {
      console.warn('Failed to persist student identity resolutions:', err);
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

  /**
   * Search authoritative students for potential duplicate matches of an applicant.
   */
  public findPotentialMatches(applicant: Applicant): StudentMatchCandidate[] {
    const allStudents = studentService.getAllStudents();
    const candidates: StudentMatchCandidate[] = [];

    const appFirstName = (applicant.firstName || '').toLowerCase().trim();
    const appLastName = (applicant.lastName || '').toLowerCase().trim();
    const appFullName = `${appFirstName} ${appLastName}`.trim();
    const appDob = applicant.dateOfBirth ? applicant.dateOfBirth.split('T')[0] : '';
    const primaryG = applicant.guardians?.find((g) => g.isPrimary) || applicant.guardians?.[0];
    const appPhone = (primaryG?.phone || applicant.primaryGuardianPhone || applicant.contactPhone || '').replace(/\D/g, '');
    const appEmail = (primaryG?.email || applicant.primaryGuardianEmail || applicant.contactEmail || '').toLowerCase().trim();

    allStudents.forEach((student) => {
      let score = 0;
      const matchedFields: string[] = [];

      const stdFirstName = (student.firstName || '').toLowerCase().trim();
      const stdLastName = (student.lastName || '').toLowerCase().trim();
      const stdFullName = (student.fullName || `${stdFirstName} ${stdLastName}`).toLowerCase().trim();
      const stdDob = student.dateOfBirth ? student.dateOfBirth.split('T')[0] : '';
      const stdPhone = (student.phone || '').replace(/\D/g, '');
      const stdEmail = (student.email || '').toLowerCase().trim();

      // Check DOB
      const dobMatch = Boolean(appDob && stdDob && appDob === stdDob);
      if (dobMatch) {
        score += 35;
        matchedFields.push('Date of Birth');
      }

      // Check Name
      if (appFullName && stdFullName && appFullName === stdFullName) {
        score += 45;
        matchedFields.push('Full Name Exact Match');
      } else if (appLastName && stdLastName && appLastName === stdLastName && appFirstName && stdFirstName && (appFirstName.includes(stdFirstName) || stdFirstName.includes(appFirstName))) {
        score += 30;
        matchedFields.push('Last Name & First Name Match');
      } else if (appLastName && stdLastName && appLastName === stdLastName) {
        score += 15;
        matchedFields.push('Last Name Match');
      }

      // Check Guardians contact
      let guardianContactMatched = false;
      if (student.guardians && student.guardians.length > 0) {
        for (const g of student.guardians) {
          const gPhone = (g.guardian.phone || '').replace(/\D/g, '');
          const gEmail = (g.guardian.email || '').toLowerCase().trim();
          if (appPhone && gPhone && (appPhone.slice(-7) === gPhone.slice(-7))) {
            score += 25;
            matchedFields.push('Guardian Phone');
            guardianContactMatched = true;
            break;
          }
          if (appEmail && gEmail && appEmail === gEmail) {
            score += 25;
            matchedFields.push('Guardian Email');
            guardianContactMatched = true;
            break;
          }
        }
      }

      if (!guardianContactMatched && appPhone && stdPhone && appPhone.slice(-7) === stdPhone.slice(-7)) {
        score += 20;
        matchedFields.push('Contact Phone');
      }

      if (score >= 30) {
        let confidence: StudentMatchConfidence = 'POSSIBLE_MATCH';
        if (score >= 80) confidence = 'EXACT_MATCH';
        else if (score >= 55) confidence = 'LIKELY_MATCH';

        candidates.push({
          studentId: student.id,
          studentName: student.fullName,
          admissionNumber: student.admissionNumber,
          rollNumber: student.rollNumber,
          dob: student.dateOfBirth,
          gender: student.gender,
          currentGrade: student.gradeLevel || 'Standard',
          campusName: student.campusName,
          matchedFields,
          confidence,
          score: Math.min(100, score),
          notes: `Matched on ${matchedFields.join(', ')}`,
        });
      }
    });

    return candidates.sort((a, b) => b.score - a.score);
  }

  /**
   * Get the recorded resolution for an application / applicant.
   */
  public getResolution(applicationId: string): StudentIdentityResolutionResult | undefined {
    return this.resolutions[applicationId];
  }

  /**
   * Record human resolution decision.
   */
  public recordResolution(
    applicationId: string,
    applicantId: string,
    action: IdentityResolutionAction,
    matchedStudentId?: string,
    resolutionNotes?: string,
    session?: UserSession | null
  ): StudentIdentityResolutionResult {
    let matchedStudentName: string | undefined;
    let matchedAdmissionNumber: string | undefined;
    let confidence: StudentMatchConfidence = 'NO_MATCH';

    if (matchedStudentId) {
      const student = studentService.getStudentById(matchedStudentId);
      if (student) {
        matchedStudentName = student.fullName;
        matchedAdmissionNumber = student.admissionNumber;
        confidence = 'EXACT_MATCH';
      }
    }

    const result: StudentIdentityResolutionResult = {
      applicantId,
      applicationId,
      action,
      matchedStudentId,
      matchedStudentName,
      matchedAdmissionNumber,
      confidence,
      resolutionNotes,
      resolvedByUserId: session?.userId || 'usr_admin',
      resolvedByUserName: session?.fullName || 'Admissions Administrator',
      resolvedAt: new Date().toISOString(),
    };

    this.resolutions[applicationId] = result;
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'Admissions Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'admissions_officer',
      action: 'STUDENT_IDENTITY_RESOLVED',
      entityType: 'AdmissionApplication',
      entityId: applicationId,
      entityName: `Applicant ID: ${applicantId}`,
      changesSummary: `Resolved student identity: ${action} ${matchedStudentName ? `(Matched: ${matchedStudentName})` : '(New Student Confirmed)'}`,
      status: 'SUCCESS',
    });

    return result;
  }
}

export const studentIdentityResolutionService = StudentIdentityResolutionService.getInstance();
