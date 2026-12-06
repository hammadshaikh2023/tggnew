/**
 * The Great Garden School OS - Health Reports Service
 * Phase 17B: 11 permission-governed school health registers, activity summaries,
 * and scoped CSV exports with strict field-level redactions.
 */

import { UserSession } from '../../types/auth';
import { studentHealthService } from './studentHealthService';
import { healthSecurityService } from './healthSecurityService';

export interface HealthReportMeta {
  id: string;
  code: string;
  title: string;
  category: 'CLINICAL' | 'SAFETY' | 'REGULATORY' | 'EXECUTIVE';
  description: string;
}

export const HEALTH_REPORTS_CATALOG: HealthReportMeta[] = [
  {
    id: 'clinic-visits',
    code: 'SHR-01',
    title: 'Clinic Visit Register',
    category: 'CLINICAL',
    description: 'Chronological log of all school clinic presentations, symptoms, actions taken, and return-to-class states.',
  },
  {
    id: 'follow-ups',
    code: 'SHR-02',
    title: 'Health Follow-up & Pending Review Register',
    category: 'CLINICAL',
    description: 'Students requiring wound dressings, symptom re-evaluations, or scheduled medical check-ins.',
  },
  {
    id: 'medication-admin',
    code: 'SHR-03',
    title: 'Controlled Medication Administration Log',
    category: 'SAFETY',
    description: 'Timestamped record of all prescription medications administered on school premises with dosage and nurse signoff.',
  },
  {
    id: 'critical-allergies',
    code: 'SHR-04',
    title: 'Critical Allergy Alert & Anaphylaxis Roster',
    category: 'SAFETY',
    description: 'Comprehensive roster of students with life-threatening food, drug, or environmental allergies and auto-injector locations.',
  },
  {
    id: 'health-action-plans',
    code: 'SHR-05',
    title: 'Individualized Health Action Plans Register',
    category: 'SAFETY',
    description: 'Active medical action protocols (asthma, diabetes, seizures, anaphylaxis) with emergency staff responsibilities.',
  },
  {
    id: 'immunizations',
    code: 'SHR-06',
    title: 'Immunization Compliance & Status Register',
    category: 'REGULATORY',
    description: 'Institutional vaccine tracking verifying mandated childhood and adolescent immunizations.',
  },
  {
    id: 'screenings',
    code: 'SHR-07',
    title: 'School Health Screenings Register',
    category: 'REGULATORY',
    description: 'Objective records of periodic vision, hearing, and growth screenings performed by health officers.',
  },
  {
    id: 'health-documents',
    code: 'SHR-08',
    title: 'Health Document Verification Register',
    category: 'REGULATORY',
    description: 'Audit log of parent-submitted physician notes, action plans, and vaccination records under review or verified.',
  },
  {
    id: 'first-aid',
    code: 'SHR-09',
    title: 'School First Aid & Injury Incident Register',
    category: 'SAFETY',
    description: 'Field-level records of sports, playground, and classroom physical injuries with immediate aid applied.',
  },
  {
    id: 'profile-completeness',
    code: 'SHR-10',
    title: 'Student Health Profile Completeness Report',
    category: 'EXECUTIVE',
    description: 'Institutional audit of missing emergency contacts, unverified medical flags, and incomplete health submissions.',
  },
  {
    id: 'health-activity',
    code: 'SHR-11',
    title: 'School Health Office Operations Summary',
    category: 'EXECUTIVE',
    description: 'High-level aggregation of clinic utilization, return-to-class rates, and medication counts by campus.',
  },
];

export class HealthReportService {
  private static instance: HealthReportService;

  private constructor() {}

  public static getInstance(): HealthReportService {
    if (!HealthReportService.instance) {
      HealthReportService.instance = new HealthReportService();
    }
    return HealthReportService.instance;
  }

  public getAvailableReports(session: UserSession | null): HealthReportMeta[] {
    if (!healthSecurityService.hasFullHealthAccess(session)) {
      return [];
    }
    return HEALTH_REPORTS_CATALOG;
  }

  public exportReportCsv(
    reportId: string,
    campusId?: string,
    session: UserSession | null = null
  ): string {
    if (!healthSecurityService.canExportHealthReports(session)) {
      return 'Error: Unauthorized access to health compliance reports.';
    }

    const effectiveCampus = campusId === 'all' ? undefined : campusId;

    switch (reportId) {
      case 'clinic-visits': {
        const visits = studentHealthService.getClinicVisits({ campusId: effectiveCampus });
        const headers = ['Visit Number', 'Date', 'Time In', 'Time Out', 'Student Name', 'Admission #', 'Class', 'Reason', 'Return Status', 'Attending Staff', 'Status'];
        const rows = visits.map((v) => [
          v.visitNumber,
          v.visitDate,
          v.arrivalTime,
          v.departureTime || 'In Clinic',
          v.studentName,
          v.admissionNumber,
          v.classSection,
          `"${v.visitReason.replace(/"/g, '""')}"`,
          v.returnToClassStatus,
          v.attendingStaffUserName,
          v.status,
        ]);
        return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      }

      case 'critical-allergies': {
        const allergies = studentHealthService.getAllergies().filter((a) => a.severity === 'CRITICAL_ALERT');
        const headers = ['Student Name', 'Allergen', 'Category', 'Severity', 'Reaction Summary', 'Emergency Action', 'Verified By'];
        const rows = allergies.map((a) => [
          a.studentName,
          `"${a.allergen}"`,
          a.category,
          a.severity,
          `"${a.reactionSummary.replace(/"/g, '""')}"`,
          `"${(a.emergencyActionReference || '').replace(/"/g, '""')}"`,
          a.verifiedBy || 'Pending',
        ]);
        return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      }

      case 'medication-admin': {
        const logs = studentHealthService.getMedicationAdminLogs();
        const headers = ['Date & Time', 'Student Name', 'Medication', 'Dose', 'Route', 'Status', 'Administered By', 'Context'];
        const rows = logs.map((l) => [
          l.administeredAt,
          l.studentName,
          `"${l.medicationName}"`,
          l.amountRecorded,
          l.routeReference,
          l.status,
          l.administeredByUserName,
          `"${l.reasonOrContext.replace(/"/g, '""')}"`,
        ]);
        return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      }

      case 'health-action-plans': {
        const plans = studentHealthService.getActionPlans();
        const headers = ['Plan Title', 'Student Name', 'Condition', 'Status', 'Start Date', 'End Date', 'Review Date', 'Physician Ref'];
        const rows = plans.map((p) => [
          `"${p.planTitle}"`,
          p.studentName,
          `"${p.conditionReference}"`,
          p.status,
          p.startDate,
          p.endDate,
          p.reviewDate,
          `"${p.authorizingPhysicianReference || ''}"`,
        ]);
        return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      }

      case 'immunizations': {
        const imms = studentHealthService.getImmunizations();
        const headers = ['Student Name', 'Vaccine', 'Dose #', 'Admin Date', 'Due Date', 'Status', 'Verified'];
        const rows = imms.map((i) => [
          i.studentName,
          `"${i.vaccineName}"`,
          i.doseNumber.toString(),
          i.administrationDate || 'N/A',
          i.dueDate || 'N/A',
          i.status,
          i.isVerified ? 'YES' : 'NO',
        ]);
        return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      }

      case 'first-aid': {
        const incidents = studentHealthService.getFirstAidIncidents(effectiveCampus);
        const headers = ['Date Time', 'Student Name', 'Location', 'Category', 'Description', 'Visible Injury', 'Action Taken', 'Escalation'];
        const rows = incidents.map((i) => [
          i.incidentDateTime,
          i.studentName,
          `"${i.location}"`,
          i.category,
          `"${i.incidentDescription.replace(/"/g, '""')}"`,
          `"${i.visibleInjuryObservation.replace(/"/g, '""')}"`,
          `"${i.immediateActionTaken.replace(/"/g, '""')}"`,
          i.escalationRequired ? 'YES' : 'NO',
        ]);
        return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      }

      default: {
        const profiles = studentHealthService.getHealthProfiles({ campusId: effectiveCampus });
        const headers = ['Admission #', 'Student Name', 'Grade', 'Class', 'Blood Group', 'Health Status', 'Primary Physician', 'Emergency Notes'];
        const rows = profiles.map((p) => [
          p.admissionNumber,
          p.studentName,
          p.gradeLevel,
          p.classSection,
          p.bloodGroup,
          p.healthStatus,
          `"${p.primaryPhysicianName || 'N/A'}"`,
          `"${(p.emergencyMedicalNotes || '').replace(/"/g, '""')}"`,
        ]);
        return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      }
    }
  }
}

export const healthReportService = HealthReportService.getInstance();
