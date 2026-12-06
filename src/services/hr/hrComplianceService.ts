/**
 * The Great Garden School OS - HR Compliance Management Service
 * Automated evaluation of compliance checklists per staff category, department,
 * document verification, training completion, license status, and auditable manual overrides.
 */

import {
  ComplianceRequirement,
  EmployeeComplianceItem,
  EmployeeComplianceProfile,
  ComplianceOverrideInfo,
  ComplianceItemStatus,
} from '../../types/hrIntelligence';
import { StaffCategory } from '../../types/employee';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { employeeService } from './employeeService';
import { hrDocumentService } from './hrDocumentService';
import { hrPerformanceService } from './hrPerformanceService';
import { SEED_COMPLIANCE_REQUIREMENTS } from '../../db/hrIntelligenceSeeds';

const STORAGE_KEYS = {
  REQUIREMENTS: 'tgg_hr_compliance_requirements_v1',
  OVERRIDES: 'tgg_hr_compliance_overrides_v1',
};

interface StoredOverrideRecord extends ComplianceOverrideInfo {
  employeeId: string;
  requirementId: string;
}

class HrComplianceService {
  private requirements: ComplianceRequirement[] = [];
  private overrides: StoredOverrideRecord[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const r = localStorage.getItem(STORAGE_KEYS.REQUIREMENTS);
      this.requirements = r ? JSON.parse(r) : [...SEED_COMPLIANCE_REQUIREMENTS];

      const o = localStorage.getItem(STORAGE_KEYS.OVERRIDES);
      this.overrides = o ? JSON.parse(o) : [];
    } catch (e) {
      console.error('[HrComplianceService] Error loading compliance state:', e);
      this.requirements = [...SEED_COMPLIANCE_REQUIREMENTS];
      this.overrides = [];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.REQUIREMENTS, JSON.stringify(this.requirements));
      localStorage.setItem(STORAGE_KEYS.OVERRIDES, JSON.stringify(this.overrides));
      this.notifyListeners();
    } catch (e) {
      console.error('[HrComplianceService] Error saving state:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('[HrComplianceService] Listener error:', err);
      }
    });
  }

  // ==========================================================================
  // COMPLIANCE REQUIREMENTS
  // ==========================================================================

  public getRequirements(campusId?: string): ComplianceRequirement[] {
    if (!campusId) return [...this.requirements];
    return this.requirements.filter((r) => r.campusId === campusId);
  }

  public getRequirementsForStaff(category: StaffCategory, departmentId?: string): ComplianceRequirement[] {
    return this.requirements.filter((r) => {
      const categoryMatch = r.applicableStaffCategories.includes(category);
      if (!categoryMatch) return false;
      if (r.applicableDepartmentIds && r.applicableDepartmentIds.length > 0) {
        if (!departmentId || !r.applicableDepartmentIds.includes(departmentId)) {
          return false;
        }
      }
      return true;
    });
  }

  public addRequirement(
    payload: Omit<ComplianceRequirement, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): ComplianceRequirement {
    const newReq: ComplianceRequirement = {
      ...payload,
      id: `cr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.requirements.unshift(newReq);
    this.saveState();

    auditService.log({
      organizationId: newReq.organizationId,
      campusId: newReq.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_COMPLIANCE_REQUIREMENT_ADDED',
      entityType: 'ComplianceRequirement',
      entityId: newReq.id,
      entityName: newReq.title,
      changesSummary: `Created compliance requirement [${newReq.title}] for ${newReq.applicableStaffCategories.join(', ')}`,
      status: 'SUCCESS',
    });

    return newReq;
  }

  // ==========================================================================
  // COMPLIANCE PROFILE EVALUATION ENGINE
  // ==========================================================================

  public evaluateEmployeeCompliance(employeeId: string): EmployeeComplianceProfile {
    const emp = employeeService.getEmployeeById(employeeId);
    if (!emp) {
      throw new Error(`Employee with ID ${employeeId} not found.`);
    }

    const applicableRequirements = this.getRequirementsForStaff(emp.staffCategory, emp.departmentId);
    const now = new Date();
    const items: EmployeeComplianceItem[] = [];

    let compliantCount = 0;
    let expiringCount = 0;
    let expiredCount = 0;
    let mandatoryTotal = 0;

    for (const req of applicableRequirements) {
      if (req.isMandatory) mandatoryTotal++;

      // Check active override
      const activeOverride = this.overrides.find(
        (o) => o.employeeId === emp.id && o.requirementId === req.id && new Date(o.validUntil) >= now
      );

      if (activeOverride) {
        items.push({
          requirementId: req.id,
          requirementTitle: req.title,
          category: req.category,
          isMandatory: req.isMandatory,
          status: 'OVERRIDDEN',
          satisfiedByTitle: `Manual Administrative Override (${activeOverride.reason})`,
          overrideInfo: activeOverride,
        });
        compliantCount++;
        continue;
      }

      let status: ComplianceItemStatus = 'INCOMPLETE';
      let satisfiedByTitle: string | undefined;
      let satisfiedByRef: string | undefined;
      let issueDate: string | undefined;
      let expiryDate: string | undefined;
      let daysRemaining: number | undefined;
      let verificationStatus: string | undefined;

      // 1. Check Document / License
      if (req.category === 'DOCUMENT' || req.category === 'LICENSE') {
        const empDocs = hrDocumentService.getDocuments({
          employeeId: emp.id,
          documentTypeId: req.documentTypeId,
        });

        const activeDoc = empDocs.find((d) => d.archiveStatus !== 'ARCHIVED');
        if (activeDoc) {
          satisfiedByRef = activeDoc.id;
          satisfiedByTitle = activeDoc.title;
          issueDate = activeDoc.issuedDate;
          expiryDate = activeDoc.expiryDate;
          verificationStatus = activeDoc.verificationStatus;

          if (activeDoc.verificationStatus === 'VERIFIED') {
            if (activeDoc.expiryDate) {
              const expTime = new Date(activeDoc.expiryDate).getTime();
              daysRemaining = Math.ceil((expTime - now.getTime()) / (1000 * 60 * 60 * 24));

              if (daysRemaining < 0) {
                status = 'EXPIRED';
                expiredCount++;
              } else if (daysRemaining <= 30) {
                status = 'EXPIRING';
                expiringCount++;
              } else {
                status = 'COMPLETE';
                compliantCount++;
              }
            } else {
              status = 'COMPLETE';
              compliantCount++;
            }
          } else if (activeDoc.verificationStatus === 'REJECTED') {
            status = 'REJECTED';
          } else {
            status = 'INCOMPLETE';
          }
        }
      }

      // 2. Check Training Course
      if (req.category === 'TRAINING' && status === 'INCOMPLETE') {
        const trainings = hrPerformanceService.getTrainingRecords(emp.id);
        const match = trainings.find(
          (t) =>
            t.status === 'COMPLETED' &&
            t.isVerified &&
            (t.courseCode === req.requiredTrainingCode || t.category === 'SAFEGUARDING')
        );

        if (match) {
          satisfiedByRef = match.id;
          satisfiedByTitle = match.trainingTitle;
          issueDate = match.completionDate;
          expiryDate = match.expiryDate;
          verificationStatus = 'VERIFIED';

          if (match.expiryDate) {
            const expTime = new Date(match.expiryDate).getTime();
            daysRemaining = Math.ceil((expTime - now.getTime()) / (1000 * 60 * 60 * 24));
            if (daysRemaining < 0) {
              status = 'EXPIRED';
              expiredCount++;
            } else if (daysRemaining <= 30) {
              status = 'EXPIRING';
              expiringCount++;
            } else {
              status = 'COMPLETE';
              compliantCount++;
            }
          } else {
            status = 'COMPLETE';
            compliantCount++;
          }
        }
      }

      // 3. Check Qualifications / Certifications
      if (req.category === 'QUALIFICATION' && status === 'INCOMPLETE') {
        const quals = hrDocumentService.getQualifications(emp.id);
        const verifiedQual = quals.find((q) => q.verificationStatus === 'VERIFIED');
        if (verifiedQual) {
          satisfiedByRef = verifiedQual.id;
          satisfiedByTitle = `${verifiedQual.degreeTitle} (${verifiedQual.institution})`;
          status = 'COMPLETE';
          compliantCount++;
        }
      }

      items.push({
        requirementId: req.id,
        requirementTitle: req.title,
        category: req.category,
        isMandatory: req.isMandatory,
        status,
        satisfiedByReferenceId: satisfiedByRef,
        satisfiedByTitle,
        issueDate,
        expiryDate,
        daysRemaining,
        verificationStatus,
      });
    }

    // Determine overall status
    let overallStatus: 'COMPLIANT' | 'NON_COMPLIANT' | 'ACTION_REQUIRED' = 'COMPLIANT';
    const hasMandatoryDefect = items.some(
      (i) => i.isMandatory && (i.status === 'INCOMPLETE' || i.status === 'EXPIRED' || i.status === 'REJECTED')
    );
    const hasMandatoryExpiring = items.some((i) => i.isMandatory && i.status === 'EXPIRING');

    if (hasMandatoryDefect) {
      overallStatus = 'NON_COMPLIANT';
    } else if (hasMandatoryExpiring) {
      overallStatus = 'ACTION_REQUIRED';
    }

    return {
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullName,
      departmentName: emp.departmentName,
      staffCategory: emp.staffCategory,
      overallStatus,
      items,
      compliantCount,
      totalMandatory: mandatoryTotal,
      expiringCount,
      expiredCount,
    };
  }

  public evaluateAllCompliance(params?: { campusId?: string; departmentId?: string }): EmployeeComplianceProfile[] {
    const allEmployees = employeeService.getAllEmployees();
    let targetEmployees = allEmployees.filter((e) => (e.status || e.employmentStatus) !== 'TERMINATED');

    if (params?.campusId) {
      targetEmployees = targetEmployees.filter((e) => e.campusId === params.campusId);
    }
    if (params?.departmentId) {
      targetEmployees = targetEmployees.filter((e) => e.departmentId === params.departmentId);
    }

    return targetEmployees.map((emp) => this.evaluateEmployeeCompliance(emp.id));
  }

  // ==========================================================================
  // COMPLIANCE OVERRIDES
  // ==========================================================================

  public applyComplianceOverride(
    payload: {
      employeeId: string;
      requirementId: string;
      reason: string;
      evidenceRef?: string;
      validUntil: string;
    },
    session?: UserSession | null
  ): EmployeeComplianceProfile {
    const emp = employeeService.getEmployeeById(payload.employeeId);
    if (!emp) throw new Error(`Employee ${payload.employeeId} not found`);

    const req = this.requirements.find((r) => r.id === payload.requirementId);
    if (!req) throw new Error(`Requirement ${payload.requirementId} not found`);

    // Remove existing override if present
    this.overrides = this.overrides.filter(
      (o) => !(o.employeeId === payload.employeeId && o.requirementId === payload.requirementId)
    );

    const overrideRecord: StoredOverrideRecord = {
      employeeId: payload.employeeId,
      requirementId: payload.requirementId,
      overriddenBy: session?.userId || 'usr_hr_01',
      overriddenByName: session?.fullName || 'HR Administrator',
      reason: payload.reason,
      evidenceRef: payload.evidenceRef,
      overrideDate: new Date().toISOString(),
      validUntil: payload.validUntil,
    };

    this.overrides.push(overrideRecord);
    this.saveState();

    auditService.log({
      organizationId: emp.organizationId,
      campusId: emp.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_COMPLIANCE_OVERRIDE_APPLIED',
      entityType: 'ComplianceRequirement',
      entityId: req.id,
      entityName: `${emp.fullName} - ${req.title}`,
      changesSummary: `Applied administrative override for ${req.title} (${emp.fullName}). Reason: ${payload.reason}. Valid until: ${payload.validUntil}`,
      status: 'SUCCESS',
    });

    return this.evaluateEmployeeCompliance(payload.employeeId);
  }

  public revokeComplianceOverride(
    employeeId: string,
    requirementId: string,
    session?: UserSession | null
  ): EmployeeComplianceProfile {
    this.overrides = this.overrides.filter(
      (o) => !(o.employeeId === employeeId && o.requirementId === requirementId)
    );
    this.saveState();

    auditService.log({
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_COMPLIANCE_OVERRIDE_REVOKED',
      entityType: 'ComplianceRequirement',
      entityId: requirementId,
      entityName: `Override Revocation: ${employeeId}`,
      changesSummary: `Revoked compliance override for employee ${employeeId}, requirement ${requirementId}`,
      status: 'SUCCESS',
    });

    return this.evaluateEmployeeCompliance(employeeId);
  }
}

export const hrComplianceService = new HrComplianceService();
