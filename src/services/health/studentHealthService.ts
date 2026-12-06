/**
 * The Great Garden School OS - Core Student Health Service
 * Phase 17B: Complete CRUD, state transitions, unique clinic numbering,
 * verification workflows, audit trails, and data persistence for School Health.
 */

import {
  StudentHealthProfile,
  StudentAllergy,
  StudentMedicalCondition,
  StudentMedication,
  MedicationAdministrationLog,
  StudentImmunization,
  StudentHealthScreening,
  SchoolClinicVisit,
  SchoolFirstAidIncident,
  ReturnToSchoolRecord,
  StudentHealthActionPlan,
  StudentHealthDocument,
  StudentHealthAlert,
  HealthEmergencyContact,
  HealthCorrectionRequest,
  HealthDataQualityIssue,
} from '../../types/health';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import {
  SEED_HEALTH_PROFILES,
  SEED_ALLERGIES,
  SEED_CONDITIONS,
  SEED_MEDICATIONS,
  SEED_MEDICATION_ADMIN_LOGS,
  SEED_IMMUNIZATIONS,
  SEED_SCREENINGS,
  SEED_CLINIC_VISITS,
  SEED_FIRST_AID_INCIDENTS,
  SEED_RETURN_RECORDS,
  SEED_ACTION_PLANS,
  SEED_HEALTH_DOCUMENTS,
  SEED_HEALTH_ALERTS,
  SEED_HEALTH_EMERGENCY_CONTACTS,
} from './healthSeedData';
import { healthSecurityService } from './healthSecurityService';

const STORAGE_KEYS = {
  PROFILES: 'tgg_health_profiles_v1',
  ALLERGIES: 'tgg_health_allergies_v1',
  CONDITIONS: 'tgg_health_conditions_v1',
  MEDICATIONS: 'tgg_health_medications_v1',
  ADMIN_LOGS: 'tgg_health_admin_logs_v1',
  IMMUNIZATIONS: 'tgg_health_immunizations_v1',
  SCREENINGS: 'tgg_health_screenings_v1',
  CLINIC_VISITS: 'tgg_health_clinic_visits_v1',
  FIRST_AID: 'tgg_health_first_aid_v1',
  RETURN_RECORDS: 'tgg_health_return_records_v1',
  ACTION_PLANS: 'tgg_health_action_plans_v1',
  DOCUMENTS: 'tgg_health_documents_v1',
  ALERTS: 'tgg_health_alerts_v1',
  CONTACTS: 'tgg_health_contacts_v1',
  CORRECTIONS: 'tgg_health_corrections_v1',
};

export class StudentHealthService {
  private static instance: StudentHealthService;

  private profiles: StudentHealthProfile[] = [];
  private allergies: StudentAllergy[] = [];
  private conditions: StudentMedicalCondition[] = [];
  private medications: StudentMedication[] = [];
  private adminLogs: MedicationAdministrationLog[] = [];
  private immunizations: StudentImmunization[] = [];
  private screenings: StudentHealthScreening[] = [];
  private clinicVisits: SchoolClinicVisit[] = [];
  private firstAidIncidents: SchoolFirstAidIncident[] = [];
  private returnRecords: ReturnToSchoolRecord[] = [];
  private actionPlans: StudentHealthActionPlan[] = [];
  private documents: StudentHealthDocument[] = [];
  private alerts: StudentHealthAlert[] = [];
  private contacts: HealthEmergencyContact[] = [];
  private corrections: HealthCorrectionRequest[] = [];

  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): StudentHealthService {
    if (!StudentHealthService.instance) {
      StudentHealthService.instance = new StudentHealthService();
    }
    return StudentHealthService.instance;
  }

  private loadFromStorage(): void {
    try {
      this.profiles = this.getStored(STORAGE_KEYS.PROFILES, SEED_HEALTH_PROFILES);
      this.allergies = this.getStored(STORAGE_KEYS.ALLERGIES, SEED_ALLERGIES);
      this.conditions = this.getStored(STORAGE_KEYS.CONDITIONS, SEED_CONDITIONS);
      this.medications = this.getStored(STORAGE_KEYS.MEDICATIONS, SEED_MEDICATIONS);
      this.adminLogs = this.getStored(STORAGE_KEYS.ADMIN_LOGS, SEED_MEDICATION_ADMIN_LOGS);
      this.immunizations = this.getStored(STORAGE_KEYS.IMMUNIZATIONS, SEED_IMMUNIZATIONS);
      this.screenings = this.getStored(STORAGE_KEYS.SCREENINGS, SEED_SCREENINGS);
      this.clinicVisits = this.getStored(STORAGE_KEYS.CLINIC_VISITS, SEED_CLINIC_VISITS);
      this.firstAidIncidents = this.getStored(STORAGE_KEYS.FIRST_AID, SEED_FIRST_AID_INCIDENTS);
      this.returnRecords = this.getStored(STORAGE_KEYS.RETURN_RECORDS, SEED_RETURN_RECORDS);
      this.actionPlans = this.getStored(STORAGE_KEYS.ACTION_PLANS, SEED_ACTION_PLANS);
      this.documents = this.getStored(STORAGE_KEYS.DOCUMENTS, SEED_HEALTH_DOCUMENTS);
      this.alerts = this.getStored(STORAGE_KEYS.ALERTS, SEED_HEALTH_ALERTS);
      this.contacts = this.getStored(STORAGE_KEYS.CONTACTS, SEED_HEALTH_EMERGENCY_CONTACTS);
      this.corrections = this.getStored(STORAGE_KEYS.CORRECTIONS, []);
    } catch {
      this.seedFallback();
    }
  }

  private getStored<T>(key: string, seed: T[]): T[] {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return [...seed];
    }
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [...seed];
    } catch {
      return [...seed];
    }
  }

  private seedFallback(): void {
    this.profiles = [...SEED_HEALTH_PROFILES];
    this.allergies = [...SEED_ALLERGIES];
    this.conditions = [...SEED_CONDITIONS];
    this.medications = [...SEED_MEDICATIONS];
    this.adminLogs = [...SEED_MEDICATION_ADMIN_LOGS];
    this.immunizations = [...SEED_IMMUNIZATIONS];
    this.screenings = [...SEED_SCREENINGS];
    this.clinicVisits = [...SEED_CLINIC_VISITS];
    this.firstAidIncidents = [...SEED_FIRST_AID_INCIDENTS];
    this.returnRecords = [...SEED_RETURN_RECORDS];
    this.actionPlans = [...SEED_ACTION_PLANS];
    this.documents = [...SEED_HEALTH_DOCUMENTS];
    this.alerts = [...SEED_HEALTH_ALERTS];
    this.contacts = [...SEED_HEALTH_EMERGENCY_CONTACTS];
    this.corrections = [];
  }

  private persistAll(): void {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      this.notify();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(this.profiles));
      localStorage.setItem(STORAGE_KEYS.ALLERGIES, JSON.stringify(this.allergies));
      localStorage.setItem(STORAGE_KEYS.CONDITIONS, JSON.stringify(this.conditions));
      localStorage.setItem(STORAGE_KEYS.MEDICATIONS, JSON.stringify(this.medications));
      localStorage.setItem(STORAGE_KEYS.ADMIN_LOGS, JSON.stringify(this.adminLogs));
      localStorage.setItem(STORAGE_KEYS.IMMUNIZATIONS, JSON.stringify(this.immunizations));
      localStorage.setItem(STORAGE_KEYS.SCREENINGS, JSON.stringify(this.screenings));
      localStorage.setItem(STORAGE_KEYS.CLINIC_VISITS, JSON.stringify(this.clinicVisits));
      localStorage.setItem(STORAGE_KEYS.FIRST_AID, JSON.stringify(this.firstAidIncidents));
      localStorage.setItem(STORAGE_KEYS.RETURN_RECORDS, JSON.stringify(this.returnRecords));
      localStorage.setItem(STORAGE_KEYS.ACTION_PLANS, JSON.stringify(this.actionPlans));
      localStorage.setItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(this.documents));
      localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(this.alerts));
      localStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(this.contacts));
      localStorage.setItem(STORAGE_KEYS.CORRECTIONS, JSON.stringify(this.corrections));
    } catch (e) {
      console.warn('Failed to persist health records:', e);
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
  // Deterministic Number Generators
  // ==========================================
  public generateClinicVisitNumber(year = new Date().getFullYear()): string {
    const prefix = `TGG-CLINIC-${year}-`;
    const yearVisits = this.clinicVisits.filter((v) => v.visitNumber.startsWith(prefix));
    let maxSeq = 10;
    yearVisits.forEach((v) => {
      const seq = parseInt(v.visitNumber.replace(prefix, ''), 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    });
    return `${prefix}${(maxSeq + 1).toString().padStart(6, '0')}`;
  }

  // ==========================================
  // Health Profiles
  // ==========================================
  public getHealthProfiles(
    params?: {
      organizationId?: string;
      campusId?: string;
      studentId?: string;
      status?: string;
    },
    session?: UserSession | null
  ): StudentHealthProfile[] {
    let result = [...this.profiles];

    // Tenant isolation
    if (session && session.activeRole !== 'super_admin') {
      if (session.organizationId) {
        result = result.filter((p) => p.organizationId === session.organizationId);
      }
      if (session.campusId && !['school_admin', 'director'].includes(session.activeRole)) {
        result = result.filter((p) => p.campusId === session.campusId);
      }
    }

    if (params?.organizationId) {
      result = result.filter((p) => p.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      result = result.filter((p) => p.campusId === params.campusId);
    }
    if (params?.studentId) {
      result = result.filter((p) => p.studentId === params.studentId);
    }
    if (params?.status && params.status !== 'ALL') {
      result = result.filter((p) => p.healthStatus === params.status);
    }
    return result;
  }

  public getProfileByStudentId(studentId: string, session?: UserSession | null): StudentHealthProfile | undefined {
    const profile = this.profiles.find((p) => p.studentId === studentId);
    if (!profile) return undefined;

    // Enforce tenant and object authorization
    if (session && session.activeRole !== 'super_admin') {
      if (session.organizationId && profile.organizationId !== session.organizationId) {
        return undefined; // Cross-organization boundary isolation
      }
      if (session.activeRole === 'student') {
        const sid = (session as any).studentId || session.userId;
        if (sid !== studentId) return undefined;
      }
      if (session.activeRole === 'parent') {
        const linked = session.linkedStudentIds || [];
        if (!linked.includes(studentId)) return undefined;
      }
    }

    return profile;
  }

  public saveHealthProfile(
    profile: Omit<StudentHealthProfile, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentHealthProfile {
    const existing = this.profiles.find((p) => p.studentId === profile.studentId);
    const now = new Date().toISOString();

    if (existing) {
      const updated: StudentHealthProfile = {
        ...existing,
        ...profile,
        updatedAt: now,
      };
      this.profiles = this.profiles.map((p) => (p.id === existing.id ? updated : p));
      this.persistAll();

      if (session) {
        auditService.log(
          session,
          'STUDENT_UPDATED' as any,
          'Student' as any,
          updated.studentId,
          `Student Health Profile for ${updated.studentName}`,
          updated,
          existing,
          `Updated student health profile for ${updated.studentName}`
        );
      }
      return updated;
    }

    const newProfile: StudentHealthProfile = {
      ...profile,
      id: `shp_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.profiles.push(newProfile);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_CREATED' as any,
        'Student' as any,
        newProfile.studentId,
        `Student Health Profile for ${newProfile.studentName}`,
        newProfile,
        null,
        `Initialized student health profile for ${newProfile.studentName}`
      );
    }
    return newProfile;
  }

  // ==========================================
  // Allergies
  // ==========================================
  public getAllergies(studentId?: string): StudentAllergy[] {
    if (!studentId) return [...this.allergies];
    return this.allergies.filter((a) => a.studentId === studentId);
  }

  public recordAllergy(
    allergy: Omit<StudentAllergy, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentAllergy {
    const now = new Date().toISOString();
    const newAllergy: StudentAllergy = {
      ...allergy,
      id: `alg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    this.allergies.unshift(newAllergy);

    // If critical alert, automatically register in StudentHealthAlert
    if (allergy.severity === 'CRITICAL_ALERT') {
      this.alerts.unshift({
        id: `hal_${Date.now()}`,
        organizationId: allergy.organizationId,
        campusId: allergy.campusId,
        studentId: allergy.studentId,
        studentName: allergy.studentName,
        admissionNumber: 'TGG-STUDENT',
        classSection: 'Classroom',
        alertType: 'CRITICAL_ALLERGY',
        severity: 'CRITICAL',
        title: `Critical Allergy Alert: ${allergy.allergen}`,
        description: allergy.reactionSummary,
        actionRequired: allergy.emergencyActionReference || 'Immediate notification to School Health Office.',
        isResolved: false,
        entityReferenceId: newAllergy.id,
        createdAt: now,
      });

      notificationService.broadcast({
        title: `CRITICAL ALLERGY LOGGED: ${allergy.studentName}`,
        message: `A critical allergy alert for "${allergy.allergen}" was authorized. Review safe action plan on portal.`,
        priority: 'urgent',
        category: 'emergency',
        campusId: allergy.campusId,
      });
    }

    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        allergy.studentId,
        `Allergy Record: ${allergy.allergen}`,
        newAllergy,
        null,
        `Logged ${allergy.severity} allergy for ${allergy.studentName}`
      );
    }
    return newAllergy;
  }

  // ==========================================
  // Medical Conditions
  // ==========================================
  public getConditions(studentId?: string): StudentMedicalCondition[] {
    if (!studentId) return [...this.conditions];
    return this.conditions.filter((c) => c.studentId === studentId);
  }

  public recordCondition(
    condition: Omit<StudentMedicalCondition, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentMedicalCondition {
    const now = new Date().toISOString();
    const newCondition: StudentMedicalCondition = {
      ...condition,
      id: `cnd_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.conditions.unshift(newCondition);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        condition.studentId,
        `Medical Condition: ${condition.conditionName}`,
        newCondition,
        null,
        `Recorded health condition ${condition.conditionName} for ${condition.studentName}`
      );
    }
    return newCondition;
  }

  // ==========================================
  // Medications & Administration
  // ==========================================
  public getMedications(studentId?: string): StudentMedication[] {
    if (!studentId) return [...this.medications];
    return this.medications.filter((m) => m.studentId === studentId);
  }

  public recordMedication(
    med: Omit<StudentMedication, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentMedication {
    const now = new Date().toISOString();
    const newMed: StudentMedication = {
      ...med,
      id: `med_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.medications.unshift(newMed);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        med.studentId,
        `Medication Authorization: ${med.medicationName}`,
        newMed,
        null,
        `Authorized medication ${med.medicationName} for ${med.studentName}`
      );
    }
    return newMed;
  }

  public getMedicationAdminLogs(studentId?: string): MedicationAdministrationLog[] {
    if (!studentId) return [...this.adminLogs];
    return this.adminLogs.filter((a) => a.studentId === studentId);
  }

  public recordMedicationAdministration(
    log: Omit<MedicationAdministrationLog, 'id' | 'createdAt'>,
    session: UserSession | null
  ): MedicationAdministrationLog {
    const now = new Date().toISOString();
    const newLog: MedicationAdministrationLog = {
      ...log,
      id: `mal_${Date.now()}`,
      createdAt: now,
    };
    this.adminLogs.unshift(newLog);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        log.studentId,
        `Medication Administration: ${log.medicationName}`,
        newLog,
        null,
        `Administered ${log.amountRecorded} of ${log.medicationName} to ${log.studentName}`
      );
    }
    return newLog;
  }

  // ==========================================
  // Immunizations
  // ==========================================
  public getImmunizations(studentId?: string): StudentImmunization[] {
    if (!studentId) return [...this.immunizations];
    return this.immunizations.filter((i) => i.studentId === studentId);
  }

  public recordImmunization(
    imm: Omit<StudentImmunization, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentImmunization {
    const now = new Date().toISOString();
    const newImm: StudentImmunization = {
      ...imm,
      id: `imm_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.immunizations.unshift(newImm);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        imm.studentId,
        `Immunization: ${imm.vaccineName}`,
        newImm,
        null,
        `Recorded dose #${imm.doseNumber} ${imm.vaccineName} for ${imm.studentName}`
      );
    }
    return newImm;
  }

  // ==========================================
  // Screenings
  // ==========================================
  public getScreenings(studentId?: string): StudentHealthScreening[] {
    if (!studentId) return [...this.screenings];
    return this.screenings.filter((s) => s.studentId === studentId);
  }

  public recordScreening(
    screening: Omit<StudentHealthScreening, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentHealthScreening {
    const now = new Date().toISOString();
    const newScreening: StudentHealthScreening = {
      ...screening,
      id: `scr_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.screenings.unshift(newScreening);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        screening.studentId,
        `Health Screening: ${screening.screeningType}`,
        newScreening,
        null,
        `Conducted ${screening.screeningType} screening for ${screening.studentName}`
      );
    }
    return newScreening;
  }

  // ==========================================
  // Clinic Visits & Queue
  // ==========================================
  public getClinicVisits(filter?: {
    organizationId?: string;
    campusId?: string;
    studentId?: string;
    status?: string;
    date?: string;
  }): SchoolClinicVisit[] {
    let result = [...this.clinicVisits];
    if (filter?.organizationId) {
      result = result.filter((v) => v.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((v) => v.campusId === filter.campusId);
    }
    if (filter?.studentId) {
      result = result.filter((v) => v.studentId === filter.studentId);
    }
    if (filter?.status && filter.status !== 'ALL') {
      result = result.filter((v) => v.status === filter.status);
    }
    if (filter?.date) {
      result = result.filter((v) => v.visitDate === filter.date);
    }
    return result;
  }

  public recordClinicVisit(
    visit: Omit<SchoolClinicVisit, 'id' | 'visitNumber' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): SchoolClinicVisit {
    const now = new Date().toISOString();
    const visitNumber = this.generateClinicVisitNumber();
    const newVisit: SchoolClinicVisit = {
      ...visit,
      id: `clv_${Date.now()}`,
      visitNumber,
      createdAt: now,
      updatedAt: now,
    };
    this.clinicVisits.unshift(newVisit);

    // If follow-up required, record an alert
    if (visit.followUpRequired && visit.followUpDate) {
      this.alerts.unshift({
        id: `hal_${Date.now()}`,
        organizationId: visit.organizationId,
        campusId: visit.campusId,
        studentId: visit.studentId,
        studentName: visit.studentName,
        admissionNumber: visit.admissionNumber,
        classSection: visit.classSection,
        alertType: 'FOLLOW_UP_OVERDUE',
        severity: 'MEDIUM',
        title: `Clinic Follow-up Scheduled: ${visit.studentName}`,
        description: visit.followUpNotes || visit.visitReason,
        actionRequired: 'Assess student condition upon return.',
        isResolved: false,
        dueDate: visit.followUpDate,
        entityReferenceId: newVisit.id,
        createdAt: now,
      });
    }

    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        visit.studentId,
        `Clinic Visit #${visitNumber}`,
        newVisit,
        null,
        `Logged clinic visit #${visitNumber} for ${visit.studentName} (${visit.visitReason})`
      );
    }
    return newVisit;
  }

  public updateClinicVisitStatus(
    id: string,
    status: SchoolClinicVisit['status'],
    departureTime?: string,
    returnStatus?: SchoolClinicVisit['returnToClassStatus'],
    session?: UserSession | null
  ): void {
    const target = this.clinicVisits.find((v) => v.id === id);
    if (!target) return;

    const previous = { ...target };
    target.status = status;
    if (departureTime) target.departureTime = departureTime;
    if (returnStatus) target.returnToClassStatus = returnStatus;
    target.updatedAt = new Date().toISOString();

    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        target.studentId,
        `Clinic Visit #${target.visitNumber}`,
        target,
        previous,
        `Transitioned clinic visit #${target.visitNumber} to status ${status}`
      );
    }
  }

  // ==========================================
  // First Aid Incidents
  // ==========================================
  public getFirstAidIncidents(campusId?: string): SchoolFirstAidIncident[] {
    let result = [...this.firstAidIncidents];
    if (campusId && campusId !== 'all') {
      result = result.filter((i) => i.campusId === campusId);
    }
    return result;
  }

  public recordFirstAidIncident(
    incident: Omit<SchoolFirstAidIncident, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): SchoolFirstAidIncident {
    const now = new Date().toISOString();
    const newIncident: SchoolFirstAidIncident = {
      ...incident,
      id: `fai_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.firstAidIncidents.unshift(newIncident);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        incident.studentId,
        `First Aid Incident: ${incident.category}`,
        newIncident,
        null,
        `Recorded first aid incident for ${incident.studentName} at ${incident.location}`
      );
    }
    return newIncident;
  }

  // ==========================================
  // Return to School Records
  // ==========================================
  public getReturnRecords(studentId?: string): ReturnToSchoolRecord[] {
    if (!studentId) return [...this.returnRecords];
    return this.returnRecords.filter((r) => r.studentId === studentId);
  }

  public recordReturnToSchool(
    record: Omit<ReturnToSchoolRecord, 'id' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): ReturnToSchoolRecord {
    const now = new Date().toISOString();
    const newRecord: ReturnToSchoolRecord = {
      ...record,
      id: `rts_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.returnRecords.unshift(newRecord);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        record.studentId,
        `Return to School Clearance: ${record.studentName}`,
        newRecord,
        null,
        `Logged return to school clearance for ${record.studentName}`
      );
    }
    return newRecord;
  }

  // ==========================================
  // Health Action Plans
  // ==========================================
  public getActionPlans(studentId?: string): StudentHealthActionPlan[] {
    if (!studentId) return [...this.actionPlans];
    return this.actionPlans.filter((p) => p.studentId === studentId);
  }

  public recordActionPlan(
    plan: Omit<StudentHealthActionPlan, 'id' | 'version' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentHealthActionPlan {
    const now = new Date().toISOString();
    const newPlan: StudentHealthActionPlan = {
      ...plan,
      id: `hap_${Date.now()}`,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.actionPlans.unshift(newPlan);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        plan.studentId,
        `Health Action Plan: ${plan.planTitle}`,
        newPlan,
        null,
        `Created individualized health action plan for ${plan.studentName}`
      );
    }
    return newPlan;
  }

  // ==========================================
  // Health Documents & Verification
  // ==========================================
  public getHealthDocuments(studentId?: string): StudentHealthDocument[] {
    if (!studentId) return [...this.documents];
    return this.documents.filter((d) => d.studentId === studentId);
  }

  public uploadHealthDocument(
    doc: Omit<StudentHealthDocument, 'id' | 'version' | 'createdAt' | 'updatedAt'>,
    session: UserSession | null
  ): StudentHealthDocument {
    const now = new Date().toISOString();
    const newDoc: StudentHealthDocument = {
      ...doc,
      id: `hdoc_${Date.now()}`,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.documents.unshift(newDoc);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'DOCUMENT_UPLOADED' as any,
        'Student' as any,
        doc.studentId,
        `Health Document: ${doc.title}`,
        newDoc,
        null,
        `Uploaded confidential health document "${doc.title}" for ${doc.studentName}`
      );
    }
    return newDoc;
  }

  public verifyHealthDocument(
    docId: string,
    status: 'VERIFIED' | 'REJECTED' | 'RESUBMISSION_REQUIRED',
    notes: string,
    session: UserSession | null
  ): void {
    const target = this.documents.find((d) => d.id === docId);
    if (!target) return;

    target.verificationStatus = status;
    target.verificationNotes = notes;
    target.verifiedByUserId = session?.userId;
    target.verifiedByUserName = session?.fullName;
    target.verifiedAt = new Date().toISOString();
    target.updatedAt = new Date().toISOString();

    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'DOCUMENT_UPLOADED' as any,
        'Student' as any,
        target.studentId,
        `Verified Health Document: ${target.title}`,
        target,
        null,
        `Verification outcome for "${target.title}": ${status}`
      );
    }
  }

  // ==========================================
  // Alerts
  // ==========================================
  public getHealthAlerts(filter?: {
    organizationId?: string;
    campusId?: string;
    studentId?: string;
    resolved?: boolean;
  }): StudentHealthAlert[] {
    let result = [...this.alerts];
    if (filter?.organizationId) {
      result = result.filter((a) => a.organizationId === filter.organizationId);
    }
    if (filter?.campusId && filter.campusId !== 'all') {
      result = result.filter((a) => a.campusId === filter.campusId);
    }
    if (filter?.studentId) {
      result = result.filter((a) => a.studentId === filter.studentId);
    }
    if (filter?.resolved !== undefined) {
      result = result.filter((a) => a.isResolved === filter.resolved);
    }
    return result;
  }

  public resolveAlert(alertId: string, session: UserSession | null): void {
    const target = this.alerts.find((a) => a.id === alertId);
    if (!target) return;

    target.isResolved = true;
    target.resolvedAt = new Date().toISOString();
    target.resolvedByUserId = session?.userId;
    target.resolvedByUserName = session?.fullName;

    this.persistAll();
  }

  // ==========================================
  // Emergency Contacts
  // ==========================================
  public getEmergencyContacts(studentId: string): HealthEmergencyContact[] {
    return this.contacts.filter((c) => c.studentId === studentId);
  }

  public saveEmergencyContact(
    contact: Omit<HealthEmergencyContact, 'id'>,
    session: UserSession | null
  ): HealthEmergencyContact {
    const newContact: HealthEmergencyContact = {
      ...contact,
      id: `emc_${Date.now()}`,
    };
    this.contacts.push(newContact);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'PARENT_CREATED' as any,
        'Parent' as any,
        newContact.id,
        `Emergency Contact: ${contact.name}`,
        newContact,
        null,
        `Added emergency health contact ${contact.name} for student ${contact.studentId}`
      );
    }
    return newContact;
  }

  // ==========================================
  // Historical Corrections Workflow
  // ==========================================
  public getCorrectionRequests(): HealthCorrectionRequest[] {
    return [...this.corrections];
  }

  public requestCorrection(
    req: Omit<HealthCorrectionRequest, 'id' | 'status' | 'createdAt'>,
    session: UserSession | null
  ): HealthCorrectionRequest {
    const newReq: HealthCorrectionRequest = {
      ...req,
      id: `cor_${Date.now()}`,
      status: 'PENDING_REVIEW',
      createdAt: new Date().toISOString(),
    };
    this.corrections.unshift(newReq);
    this.persistAll();

    if (session) {
      auditService.log(
        session,
        'STUDENT_UPDATED' as any,
        'Student' as any,
        req.studentId,
        `Health Correction Request #${newReq.id}`,
        newReq,
        null,
        `Submitted health correction request for ${req.studentName} on ${req.recordType}`
      );
    }
    return newReq;
  }

  public reviewCorrection(
    id: string,
    status: 'APPROVED' | 'REJECTED',
    notes: string,
    session: UserSession | null
  ): void {
    const target = this.corrections.find((c) => c.id === id);
    if (!target) return;

    target.status = status;
    target.reviewNotes = notes;
    target.reviewedByUserId = session?.userId;
    target.reviewedByUserName = session?.fullName;
    target.reviewedAt = new Date().toISOString();

    this.persistAll();
  }

  // ==========================================
  // Data Quality Diagnostics Engine
  // ==========================================
  public scanHealthDataIntegrity(
    organizationId?: string,
    campusId?: string
  ): HealthDataQualityIssue[] {
    const issues: HealthDataQualityIssue[] = [];
    const profiles = this.getHealthProfiles({ organizationId, campusId });

    profiles.forEach((p) => {
      // Check 1: Missing emergency contact
      const contacts = this.getEmergencyContacts(p.studentId);
      if (contacts.length === 0) {
        issues.push({
          id: `dq_emc_${p.id}`,
          code: 'HDQ-001',
          title: 'Missing Emergency Medical Contact',
          severity: 'HIGH',
          studentId: p.studentId,
          studentName: p.studentName,
          category: 'CONTACTS',
          description: `Student ${p.studentName} does not have an active authorized emergency contact on record.`,
          suggestedAction: 'Link guardian emergency contact via Parent Portal or Student Profile.',
          detectedAt: new Date().toISOString(),
        });
      }

      // Check 2: Unverified critical allergy
      const allergies = this.getAllergies(p.studentId);
      allergies.forEach((a) => {
        if (a.severity === 'CRITICAL_ALERT' && !a.verifiedBy) {
          issues.push({
            id: `dq_alg_${a.id}`,
            code: 'HDQ-002',
            title: 'Unverified Critical Allergy Alert',
            severity: 'CRITICAL',
            studentId: p.studentId,
            studentName: p.studentName,
            category: 'ALLERGIES',
            description: `Critical allergy "${a.allergen}" recorded without clinical staff signoff.`,
            suggestedAction: 'School Nurse must review allergist documentation and verify record.',
            detectedAt: new Date().toISOString(),
          });
        }
      });

      // Check 3: Medication authorization without document reference
      const meds = this.getMedications(p.studentId);
      meds.forEach((m) => {
        if (m.requiresNurseAdmin && !m.prescribingAuthorizingReference) {
          issues.push({
            id: `dq_med_${m.id}`,
            code: 'HDQ-003',
            title: 'Medication Lacking Prescription Reference',
            severity: 'HIGH',
            studentId: p.studentId,
            studentName: p.studentName,
            category: 'MEDICATIONS',
            description: `Medication "${m.medicationName}" lacks physician authorizing order.`,
            suggestedAction: 'Upload signed physician medication order before administration.',
            detectedAt: new Date().toISOString(),
          });
        }
      });
    });

    return issues;
  }
}

export const studentHealthService = StudentHealthService.getInstance();
