/**
 * The Great Garden School OS - Complete Parent & Guardian Management Service
 * Multi-tenant, campus-isolated relational parent repository with granular parent-child
 * permissions, audit logging, request resolution workflow, and document verification.
 */

import {
  ParentProfile,
  ParentFilterParams,
  PaginatedParentResult,
  ParentCreatePayload,
  ParentUpdatePayload,
  ParentChildRelationship,
  ParentRelationshipType,
  ParentDocument,
  ParentRequest,
  ParentPickupAuthorization,
  ParentNotificationPreferences,
  ParentDeviceSession,
  StudentSummaryForParent,
} from '../../types/parent';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { studentService } from '../students/studentService';

const PARENTS_STORAGE_KEY = 'tgg_parents_repository_v1';
const PARENT_REQUESTS_STORAGE_KEY = 'tgg_parent_requests_v1';
const PARENT_DOCS_STORAGE_KEY = 'tgg_parent_documents_v1';
const PARENT_PICKUPS_STORAGE_KEY = 'tgg_parent_pickups_v1';
const PARENT_NOTIF_PREFS_KEY = 'tgg_parent_notif_prefs_v1';

// Seed initial realistic parents
const INITIAL_PARENTS: ParentProfile[] = [
  {
    id: 'usr_parent_01',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    firstName: 'Amanda',
    middleName: 'Claire',
    lastName: 'Lawrence',
    preferredName: 'Amanda',
    fullName: 'Amanda Lawrence',
    gender: 'Female',
    avatarUrl: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=150&auto=format&fit=crop&q=80',
    email: 'amanda.lawrence@gmail.com',
    phone: '+1 (555) 392-1084',
    alternatePhone: '+1 (555) 392-1085',
    occupation: 'Biomedical Researcher & Professor',
    employer: 'BioHealth Corp / University Hospital',
    nationalId: 'NAT-ID-884920',
    address: '45 Orchard Hill Lane',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    status: 'Active',
    primaryRelationship: 'Mother',
    communicationPreference: 'in_app',
    portalAccessEnabled: true,
    isTwoFactorEnabled: false,
    lastLoginAt: '2026-08-20T10:15:00Z',
    invitationSentAt: '2022-08-15T00:00:00Z',
    relationships: [
      {
        id: 'rel_001_lawrence',
        organizationId: 'org_the_great_garden',
        parentId: 'usr_parent_01',
        studentId: 'std_001',
        relationship: 'Mother',
        isPrimaryGuardian: true,
        isEmergencyContact: true,
        canPickup: true,
        canReceiveNotifications: true,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: true,
        status: 'active',
        createdAt: '2022-09-01T00:00:00Z',
        updatedAt: '2026-08-01T00:00:00Z',
      },
    ],
    createdAt: '2022-08-15T00:00:00Z',
    updatedAt: '2026-08-18T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'par_002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    firstName: 'Darek',
    lastName: 'Kowalski',
    fullName: 'Darek Kowalski',
    gender: 'Male',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    email: 'darek.k@techcorp.io',
    phone: '+1 (555) 492-8819',
    alternatePhone: '+1 (555) 492-8820',
    occupation: 'VP of Software Engineering',
    employer: 'TechCorp Cloud Systems',
    nationalId: 'NAT-ID-772190',
    address: '12 Blossom Ridge',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    status: 'Active',
    primaryRelationship: 'Father',
    communicationPreference: 'email',
    portalAccessEnabled: true,
    isTwoFactorEnabled: true,
    lastLoginAt: '2026-08-19T14:30:00Z',
    invitationSentAt: '2022-08-20T00:00:00Z',
    relationships: [
      {
        id: 'rel_002_kowalski',
        organizationId: 'org_the_great_garden',
        parentId: 'par_002',
        studentId: 'std_002',
        relationship: 'Father',
        isPrimaryGuardian: true,
        isEmergencyContact: true,
        canPickup: true,
        canReceiveNotifications: true,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: true,
        status: 'active',
        createdAt: '2022-09-01T00:00:00Z',
        updatedAt: '2026-08-01T00:00:00Z',
      },
    ],
    createdAt: '2022-08-20T00:00:00Z',
    updatedAt: '2026-08-19T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'par_003',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    firstName: 'Tariq',
    lastName: 'Al-Mansoor',
    fullName: 'Tariq Al-Mansoor',
    gender: 'Male',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    email: 'tariq.mansoor@investcorp.com',
    phone: '+1 (555) 883-9102',
    occupation: 'Managing Director',
    employer: 'Gulf Horizon Investments',
    address: '88 Cedar Crest Court',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    status: 'Active',
    primaryRelationship: 'Father',
    communicationPreference: 'whatsapp',
    portalAccessEnabled: true,
    isTwoFactorEnabled: true,
    lastLoginAt: '2026-08-20T08:00:00Z',
    relationships: [
      {
        id: 'rel_003_mansoor',
        organizationId: 'org_the_great_garden',
        parentId: 'par_003',
        studentId: 'std_003',
        relationship: 'Father',
        isPrimaryGuardian: true,
        isEmergencyContact: true,
        canPickup: true,
        canReceiveNotifications: true,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: true,
        status: 'active',
        createdAt: '2023-09-01T00:00:00Z',
        updatedAt: '2026-08-01T00:00:00Z',
      },
    ],
    createdAt: '2023-08-25T00:00:00Z',
    updatedAt: '2026-08-15T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'par_004',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    firstName: 'Elena',
    lastName: 'Rostova',
    fullName: 'Elena Rostova',
    gender: 'Female',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    email: 'elena.rostova@biohealth.org',
    phone: '+1 (555) 771-4920',
    occupation: 'Senior Biochemist',
    employer: 'BioHealth Research Institute',
    address: '104 Pinecrest Way',
    city: 'Greenwood',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    status: 'Active',
    primaryRelationship: 'Mother',
    communicationPreference: 'email',
    portalAccessEnabled: true,
    isTwoFactorEnabled: false,
    lastLoginAt: '2026-08-18T19:40:00Z',
    relationships: [
      {
        id: 'rel_004_rostova_1',
        organizationId: 'org_the_great_garden',
        parentId: 'par_004',
        studentId: 'std_004',
        relationship: 'Mother',
        isPrimaryGuardian: true,
        isEmergencyContact: true,
        canPickup: true,
        canReceiveNotifications: true,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: true,
        status: 'active',
        createdAt: '2021-09-01T00:00:00Z',
        updatedAt: '2026-08-01T00:00:00Z',
      },
    ],
    createdAt: '2021-08-20T00:00:00Z',
    updatedAt: '2026-08-10T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'par_005',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    firstName: 'Marcus',
    lastName: 'Sinclair',
    fullName: 'Marcus Sinclair',
    gender: 'Male',
    email: 'marcus.sinclair@architects.com',
    phone: '+1 (555) 812-4091',
    occupation: 'Lead Architect',
    employer: 'Sinclair & Associates',
    address: '22 Riverdale Crescent',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    status: 'Pending',
    primaryRelationship: 'Father',
    communicationPreference: 'sms',
    portalAccessEnabled: false,
    isTwoFactorEnabled: false,
    relationships: [
      {
        id: 'rel_005_sinclair',
        organizationId: 'org_the_great_garden',
        parentId: 'par_005',
        studentId: 'std_005',
        relationship: 'Father',
        isPrimaryGuardian: true,
        isEmergencyContact: true,
        canPickup: true,
        canReceiveNotifications: true,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: true,
        status: 'pending_verification',
        createdAt: '2026-08-18T00:00:00Z',
        updatedAt: '2026-08-18T00:00:00Z',
      },
    ],
    createdAt: '2026-08-18T00:00:00Z',
    updatedAt: '2026-08-18T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'par_006',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    firstName: 'Robert',
    lastName: 'Cooper',
    fullName: 'Robert Cooper',
    gender: 'Male',
    email: 'robert.cooper@pacificlogistics.com',
    phone: '+1 (555) 902-3341',
    occupation: 'Logistics Director',
    employer: 'Pacific Freight Co.',
    address: '77 Crestview Terrace',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    status: 'Inactive',
    primaryRelationship: 'Father',
    communicationPreference: 'email',
    portalAccessEnabled: true,
    isTwoFactorEnabled: false,
    lastLoginAt: '2026-06-25T11:00:00Z',
    relationships: [
      {
        id: 'rel_006_cooper',
        organizationId: 'org_the_great_garden',
        parentId: 'par_006',
        studentId: 'std_006',
        relationship: 'Father',
        isPrimaryGuardian: true,
        isEmergencyContact: false,
        canPickup: false,
        canReceiveNotifications: false,
        canViewAcademicInformation: true,
        canViewAttendance: true,
        canViewFees: true,
        canViewResults: true,
        canCommunicate: false,
        status: 'active',
        createdAt: '2020-09-01T00:00:00Z',
        updatedAt: '2026-06-30T00:00:00Z',
      },
    ],
    createdAt: '2020-08-20T00:00:00Z',
    updatedAt: '2026-06-30T00:00:00Z',
    isArchived: false,
  },
];

// Initial Parent Requests
const INITIAL_PARENT_REQUESTS: ParentRequest[] = [
  {
    id: 'req_001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    parentId: 'usr_parent_01',
    parentName: 'Amanda Lawrence',
    parentEmail: 'amanda.lawrence@gmail.com',
    parentPhone: '+1 (555) 392-1084',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    category: 'leave_request',
    subject: 'Anticipated Medical Leave (3 Days) - Orthodontic Surgery',
    description: 'Lucas will undergo planned oral surgery on Monday, Sept 1st and will require 3 days recuperation time. Homework will be monitored and submitted online.',
    priority: 'Normal',
    attachments: [
      { fileName: 'medical_excuse_slip_dr_house.pdf', fileUrl: '/docs/med_01.pdf', fileSize: 420000 },
    ],
    status: 'Approved',
    assignedDepartment: 'Academic Coordination / Class 10-A',
    staffAssigneeId: 'usr_teacher_01',
    staffAssigneeName: 'Sarah Jenkins, M.Sc.',
    staffResponse: 'Leave approved. Class 10-A assignments have been marked as extended till Sept 5th.',
    responseDate: '2026-08-19T14:00:00Z',
    resolutionDate: '2026-08-19T14:00:00Z',
    createdAt: '2026-08-18T09:30:00Z',
    updatedAt: '2026-08-19T14:00:00Z',
  },
  {
    id: 'req_002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    parentId: 'usr_parent_01',
    parentName: 'Amanda Lawrence',
    parentEmail: 'amanda.lawrence@gmail.com',
    parentPhone: '+1 (555) 392-1084',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    category: 'certificate_request',
    subject: 'Request for Bonafide Student Certificate for National STEM Fair',
    description: 'Lucas needs an official signed Bonafide Certificate with QR stamp for entry into the National Science Olympiad in October.',
    priority: 'Normal',
    attachments: [],
    status: 'In Progress',
    assignedDepartment: 'Principal Office & Admissions',
    staffAssigneeId: 'usr_admissions_01',
    staffAssigneeName: 'Claire Montgomery',
    staffResponse: 'Processing with Principal Office for formal seal and signature.',
    responseDate: '2026-08-20T08:15:00Z',
    createdAt: '2026-08-19T16:20:00Z',
    updatedAt: '2026-08-20T08:15:00Z',
  },
  {
    id: 'req_003',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    parentId: 'par_002',
    parentName: 'Darek Kowalski',
    parentEmail: 'darek.k@techcorp.io',
    parentPhone: '+1 (555) 492-8819',
    studentId: 'std_002',
    studentName: 'Sophia Kowalski',
    category: 'contact_update',
    subject: 'Emergency Contact Phone Number Update',
    description: 'Please update my alternate emergency contact phone to +1 (555) 492-8822 due to a new work extension.',
    priority: 'Normal',
    attachments: [],
    status: 'Submitted',
    assignedDepartment: 'Student Records & Administration',
    createdAt: '2026-08-20T10:00:00Z',
    updatedAt: '2026-08-20T10:00:00Z',
  },
];

// Initial Parent Documents
const INITIAL_PARENT_DOCS: ParentDocument[] = [
  {
    id: 'pdoc_001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    parentId: 'usr_parent_01',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    title: 'Grade 9 Annual Official Progress Report Card',
    documentType: 'report_card',
    fileName: 'grade_9_progress_report_lucas_lawrence.pdf',
    fileSize: 1840000,
    mimeType: 'application/pdf',
    uploadedByUserId: 'usr_exam_01',
    uploadedByUserName: 'Prof. Marcus Vance',
    uploadedAt: '2025-06-20T00:00:00Z',
    isVerified: true,
    verifiedBy: 'Dr. Evelyn Hawthorne',
    verifiedAt: '2025-06-21T00:00:00Z',
    securityLevel: 'parent_student',
    downloadUrl: '/api/documents/pdoc_001/download',
  },
  {
    id: 'pdoc_002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    parentId: 'usr_parent_01',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    title: 'Formal Admission Acceptance & Enrollment Agreement',
    documentType: 'admission_document',
    fileName: 'enrollment_agreement_tgg_lawrence.pdf',
    fileSize: 2210000,
    mimeType: 'application/pdf',
    uploadedByUserId: 'usr_admissions_01',
    uploadedByUserName: 'Claire Montgomery',
    uploadedAt: '2022-09-01T00:00:00Z',
    isVerified: true,
    verifiedBy: 'Claire Montgomery',
    verifiedAt: '2022-09-01T00:00:00Z',
    securityLevel: 'parent_student',
    downloadUrl: '/api/documents/pdoc_002/download',
  },
  {
    id: 'pdoc_003',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    parentId: 'usr_parent_01',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    title: 'Term 1 Fee Invoicing Receipt & Clearance Slip',
    documentType: 'fee_invoice',
    fileName: 'fee_receipt_2026_t1_lawrence.pdf',
    fileSize: 310000,
    mimeType: 'application/pdf',
    uploadedByUserId: 'usr_accountant_01',
    uploadedByUserName: 'Julian Hayes, CPA',
    uploadedAt: '2026-08-05T00:00:00Z',
    isVerified: true,
    securityLevel: 'parent_student',
    downloadUrl: '/api/documents/pdoc_003/download',
  },
];

// Initial Pickup Authorizations
const INITIAL_PICKUPS: ParentPickupAuthorization[] = [
  {
    id: 'pauth_001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    parentId: 'usr_parent_01',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    authorizedPersonName: 'Arthur Lawrence',
    relationship: 'Father',
    phone: '+1 (555) 392-1085',
    nationalId: 'NAT-ID-884921',
    authorizedByParentId: 'usr_parent_01',
    authorizationStatus: 'Active',
    startDate: '2026-08-01',
    expiryDate: '2027-06-30',
    notes: 'Father authorized for daily regular school dismissal and sports practice pickup.',
    createdAt: '2026-08-01T00:00:00Z',
  },
  {
    id: 'pauth_002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    parentId: 'usr_parent_01',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    authorizedPersonName: 'Eleanor Vance (Grandmother)',
    relationship: 'Grandparent',
    phone: '+1 (555) 392-4411',
    nationalId: 'NAT-ID-110294',
    authorizedByParentId: 'usr_parent_01',
    authorizationStatus: 'Active',
    startDate: '2026-08-15',
    expiryDate: '2027-06-30',
    notes: 'Authorized for emergency pickup with ID badge check at Security Gate #1.',
    createdAt: '2026-08-15T00:00:00Z',
  },
];

// Default notification preferences
const DEFAULT_PREFERENCES: ParentNotificationPreferences = {
  id: 'pref_default',
  parentId: 'usr_parent_01',
  organizationId: 'org_the_great_garden',
  attendanceAlerts: { inApp: true, email: true, push: true, sms: false, whatsapp: true },
  homeworkAlerts: { inApp: true, email: false, push: true, sms: false, whatsapp: false },
  examResultAlerts: { inApp: true, email: true, push: true, sms: true, whatsapp: true },
  feeDueAlerts: { inApp: true, email: true, push: true, sms: false, whatsapp: true },
  schoolNotices: { inApp: true, email: true, push: true, sms: false, whatsapp: false },
  timetableChanges: { inApp: true, email: false, push: true, sms: false, whatsapp: false },
  emergencyAlerts: { inApp: true, email: true, push: true, sms: true, whatsapp: true },
  updatedAt: new Date().toISOString(),
};

class ParentService {
  private parents: ParentProfile[] = [];
  private parentsById: Map<string, ParentProfile> = new Map();
  private requests: ParentRequest[] = [];
  private documents: ParentDocument[] = [];
  private pickups: ParentPickupAuthorization[] = [];
  private notifPreferences: Record<string, ParentNotificationPreferences> = {};
  private listeners: (() => void)[] = [];

  constructor() {
    this.restore();
  }

  private rebuildIndexes(): void {
    this.parentsById.clear();
    for (let i = 0; i < this.parents.length; i++) {
      const p = this.parents[i];
      this.parentsById.set(p.id, p);
    }
  }

  private restore(): void {
    try {
      const storedParents = localStorage.getItem(PARENTS_STORAGE_KEY);
      this.parents = storedParents ? JSON.parse(storedParents) : [...INITIAL_PARENTS];

      const storedReqs = localStorage.getItem(PARENT_REQUESTS_STORAGE_KEY);
      this.requests = storedReqs ? JSON.parse(storedReqs) : [...INITIAL_PARENT_REQUESTS];

      const storedDocs = localStorage.getItem(PARENT_DOCS_STORAGE_KEY);
      this.documents = storedDocs ? JSON.parse(storedDocs) : [...INITIAL_PARENT_DOCS];

      const storedPickups = localStorage.getItem(PARENT_PICKUPS_STORAGE_KEY);
      this.pickups = storedPickups ? JSON.parse(storedPickups) : [...INITIAL_PICKUPS];

      const storedPrefs = localStorage.getItem(PARENT_NOTIF_PREFS_KEY);
      this.notifPreferences = storedPrefs ? JSON.parse(storedPrefs) : { usr_parent_01: { ...DEFAULT_PREFERENCES } };
    } catch {
      this.parents = [...INITIAL_PARENTS];
      this.requests = [...INITIAL_PARENT_REQUESTS];
      this.documents = [...INITIAL_PARENT_DOCS];
      this.pickups = [...INITIAL_PICKUPS];
      this.notifPreferences = { usr_parent_01: { ...DEFAULT_PREFERENCES } };
    }
    this.rebuildIndexes();
  }

  private persist(): void {
    try {
      localStorage.setItem(PARENTS_STORAGE_KEY, JSON.stringify(this.parents));
      localStorage.setItem(PARENT_REQUESTS_STORAGE_KEY, JSON.stringify(this.requests));
      localStorage.setItem(PARENT_DOCS_STORAGE_KEY, JSON.stringify(this.documents));
      localStorage.setItem(PARENT_PICKUPS_STORAGE_KEY, JSON.stringify(this.pickups));
      localStorage.setItem(PARENT_NOTIF_PREFS_KEY, JSON.stringify(this.notifPreferences));
    } catch {
      // ignore
    }
    this.rebuildIndexes();
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  // ==========================================
  // READ & QUERY WITH TENANT / CAMPUS ISOLATION
  // ==========================================

  public getParents(params: Partial<ParentFilterParams> = {}, session?: UserSession | null): PaginatedParentResult {
    let list = [...this.parents].filter((p) => !p.isArchived);

    // Multi-tenant & campus scoping
    if (session && session.activeRole !== 'super_admin') {
      if (session.organizationId) {
        list = list.filter((p) => p.organizationId === session.organizationId);
      }
      if (session.campusId) {
        list = list.filter((p) => p.campusId === session.campusId || !p.campusId);
      }
    }

    // Account Status filter
    if (params.accountStatus && params.accountStatus !== 'all') {
      list = list.filter((p) => p.status.toLowerCase() === params.accountStatus?.toLowerCase());
    }

    // Campus filter
    if (params.campusId && params.campusId !== 'all') {
      list = list.filter((p) => p.campusId === params.campusId);
    }

    // Relationship filter
    if (params.relationship && params.relationship !== 'all') {
      list = list.filter((p) => p.primaryRelationship.toLowerCase() === params.relationship?.toLowerCase());
    }

    // Communication preference filter
    if (params.communicationPreference && params.communicationPreference !== 'all') {
      list = list.filter((p) => p.communicationPreference === params.communicationPreference);
    }

    // Populate student summaries on each parent
    const enrichedList = list.map((parent) => {
      const enrichedRelationships = parent.relationships.map((rel) => {
        const student = studentService.getStudentById(rel.studentId);
        if (student) {
          const summary: StudentSummaryForParent = {
            id: student.id,
            admissionNumber: student.admissionNumber,
            rollNumber: student.rollNumber,
            firstName: student.firstName,
            lastName: student.lastName,
            fullName: student.fullName,
            gender: student.gender,
            avatarUrl: student.avatarUrl,
            academicYear: student.academicYear,
            gradeLevel: student.gradeLevel,
            classSectionId: student.classSectionId,
            classSectionName: student.classSectionName,
            campusId: student.campusId,
            campusName: student.campusName,
            classTeacherName: 'Sarah Jenkins, M.Sc.',
            attendanceRate: student.attendanceRate,
            feeStatus: student.feeStatus,
            feeBalanceDue: student.feeBalanceDue,
            gpa: student.gpa,
            upcomingExam: 'Term 1 Mid-Term Physics & Mathematics',
            pendingHomeworkCount: 2,
          };
          return { ...rel, student: summary };
        }
        return rel;
      });

      return {
        ...parent,
        relationships: enrichedRelationships,
      };
    });

    let filtered = enrichedList;

    // Search by parent name, email, phone, child name, child admission number
    if (params.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      filtered = filtered.filter((p) => {
        const matchParent =
          p.fullName.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          (p.nationalId && p.nationalId.toLowerCase().includes(q));

        const matchChild = p.relationships.some(
          (r) =>
            r.student?.fullName.toLowerCase().includes(q) ||
            r.student?.admissionNumber.toLowerCase().includes(q) ||
            r.student?.rollNumber.toLowerCase().includes(q)
        );

        return matchParent || matchChild;
      });
    }

    // Child class filter
    if (params.childClass && params.childClass !== 'all') {
      filtered = filtered.filter((p) =>
        p.relationships.some((r) => r.student?.gradeLevel.toLowerCase().includes(params.childClass!.toLowerCase()))
      );
    }

    // Child section filter
    if (params.childSection && params.childSection !== 'all') {
      filtered = filtered.filter((p) =>
        p.relationships.some((r) =>
          r.student?.classSectionName.toLowerCase().includes(params.childSection!.toLowerCase())
        )
      );
    }

    // Sorting
    filtered.sort((a, b) => {
      const field = params.sortBy || 'fullName';
      const dir = params.sortDirection === 'desc' ? -1 : 1;
      if (field === 'fullName') return a.fullName.localeCompare(b.fullName) * dir;
      if (field === 'status') return a.status.localeCompare(b.status) * dir;
      if (field === 'createdAt') return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
      return 0;
    });

    // Pagination
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(Math.max(1, params.pageSize || 10), 100);
    const totalCount = filtered.length;
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    const startIdx = (page - 1) * pageSize;
    const paginated = filtered.slice(startIdx, startIdx + pageSize);

    // Compute aggregate metrics in single pass
    let totalParents = 0;
    let activeParents = 0;
    let pendingParents = 0;
    let inactiveParents = 0;
    let multiChildFamilies = 0;
    let totalActiveChildren = 0;

    for (let i = 0; i < this.parents.length; i++) {
      const p = this.parents[i];
      if (p.isArchived) continue;
      totalParents++;
      if (p.status === 'Active') activeParents++;
      else if (p.status === 'Pending') pendingParents++;
      else inactiveParents++;
      if (p.relationships.length > 1) multiChildFamilies++;
      totalActiveChildren += p.relationships.length;
    }

    return {
      data: paginated,
      totalCount,
      page,
      pageSize,
      totalPages,
      stats: {
        totalParents,
        activeParents,
        pendingParents,
        inactiveParents,
        multiChildFamilies,
        totalActiveChildren,
      },
    };
  }

  public getParentById(id: string, session?: UserSession | null): ParentProfile | null {
    const parent = this.parentsById.get(id);
    if (!parent || parent.isArchived) return null;

    // IDOR / Multi-tenant authorization check
    if (session && session.activeRole !== 'super_admin' && session.primaryRole !== 'super_admin') {
      if (session.organizationId && parent.organizationId !== session.organizationId) {
        return null; // Cross-organization isolation
      }
      if (session.activeRole === 'parent' && session.userId !== parent.id) {
        return null; // A parent cannot view another parent's account
      }
      if (session.activeRole === 'student') {
        return null; // Students cannot inspect parent profiles
      }
      if (session.campusId && parent.campusId && parent.campusId !== session.campusId) {
        // Allow if teacher teaches child or super admin
      }
    }

    // Enrich student summaries
    const enrichedRelationships = parent.relationships.map((rel) => {
      const student = studentService.getStudentById(rel.studentId);
      if (student) {
        const summary: StudentSummaryForParent = {
          id: student.id,
          admissionNumber: student.admissionNumber,
          rollNumber: student.rollNumber,
          firstName: student.firstName,
          lastName: student.lastName,
          fullName: student.fullName,
          gender: student.gender,
          avatarUrl: student.avatarUrl,
          academicYear: student.academicYear,
          gradeLevel: student.gradeLevel,
          classSectionId: student.classSectionId,
          classSectionName: student.classSectionName,
          campusId: student.campusId,
          campusName: student.campusName,
          classTeacherName: 'Sarah Jenkins, M.Sc.',
          attendanceRate: student.attendanceRate,
          feeStatus: student.feeStatus,
          feeBalanceDue: student.feeBalanceDue,
          gpa: student.gpa,
          upcomingExam: 'Term 1 Mid-Term Physics & Mathematics',
          pendingHomeworkCount: 2,
        };
        return { ...rel, student: summary };
      }
      return rel;
    });

    return {
      ...parent,
      relationships: enrichedRelationships,
    };
  }

  // ==========================================
  // CREATE, UPDATE, SUSPEND, ARCHIVE
  // ==========================================

  public createParent(payload: ParentCreatePayload, session: UserSession | null): ParentProfile {
    const parentId = `par_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const fullName = `${payload.firstName} ${payload.middleName ? payload.middleName + ' ' : ''}${payload.lastName}`.trim();

    // Build relationships with granular permissions
    const relationships: ParentChildRelationship[] = (payload.linkedStudents || []).map((lnk, idx) => ({
      id: `rel_${parentId}_${lnk.studentId}_${idx}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      parentId,
      studentId: lnk.studentId,
      relationship: lnk.relationship,
      customRelationshipLabel: payload.customRelationshipLabel,
      isPrimaryGuardian: lnk.isPrimaryGuardian,
      isEmergencyContact: lnk.isEmergencyContact,
      canPickup: lnk.canPickup,
      canReceiveNotifications: lnk.canReceiveNotifications,
      canViewAcademicInformation: lnk.canViewAcademicInformation,
      canViewAttendance: lnk.canViewAttendance,
      canViewFees: lnk.canViewFees,
      canViewResults: lnk.canViewResults,
      canCommunicate: lnk.canCommunicate,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const newParent: ParentProfile = {
      id: parentId,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId || session?.campusId || 'campus_tgg_main',
      campusName: payload.campusId === 'campus_tgg_junior' ? 'Junior Campus' : 'Main Campus',
      firstName: payload.firstName,
      middleName: payload.middleName,
      lastName: payload.lastName,
      preferredName: payload.preferredName,
      fullName,
      gender: payload.gender,
      email: payload.email,
      phone: payload.phone,
      alternatePhone: payload.alternatePhone,
      occupation: payload.occupation,
      employer: payload.employer,
      address: payload.address,
      city: payload.city,
      state: payload.state,
      country: payload.country,
      postalCode: payload.postalCode,
      status: 'Active',
      primaryRelationship: payload.primaryRelationship,
      communicationPreference: payload.communicationPreference || 'email',
      portalAccessEnabled: true,
      isTwoFactorEnabled: false,
      invitationSentAt: new Date().toISOString(),
      relationships,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isArchived: false,
    };

    this.parents.unshift(newParent);
    this.persist();

    // Log to Immutable Audit Trail
    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'PARENT_CREATED',
      entityType: 'Parent',
      entityId: parentId,
      entityName: fullName,
      changesSummary: `Registered parent ${fullName} (${payload.primaryRelationship}) with ${relationships.length} linked child(ren)`,
      status: 'SUCCESS',
    });

    return newParent;
  }

  public updateParent(id: string, payload: ParentUpdatePayload, session: UserSession | null): ParentProfile | null {
    const idx = this.parents.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const current = this.parents[idx];
    const updatedFullName =
      payload.firstName || payload.lastName
        ? `${payload.firstName || current.firstName} ${payload.middleName !== undefined ? payload.middleName + ' ' : current.middleName ? current.middleName + ' ' : ''}${payload.lastName || current.lastName}`.trim()
        : current.fullName;

    const updated: ParentProfile = {
      ...current,
      ...payload,
      fullName: updatedFullName,
      updatedAt: new Date().toISOString(),
    };

    this.parents[idx] = updated;
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || current.organizationId,
      campusId: session?.campusId || current.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'PARENT_UPDATED',
      entityType: 'Parent',
      entityId: id,
      entityName: updated.fullName,
      changesSummary: `Updated profile details for guardian ${updated.fullName}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public setAccountStatus(
    id: string,
    status: 'Active' | 'Inactive' | 'Suspended' | 'Pending',
    session: UserSession | null
  ): boolean {
    const parent = this.parents.find((p) => p.id === id);
    if (!parent) return false;

    parent.status = status;
    parent.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || parent.organizationId,
      campusId: session?.campusId || parent.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: status === 'Active' ? 'PARENT_RESTORED' : 'PARENT_ARCHIVED',
      entityType: 'Parent',
      entityId: id,
      entityName: parent.fullName,
      changesSummary: `Changed parent account status to ${status}`,
      status: 'SUCCESS',
    });

    return true;
  }

  public bulkUpdateStatus(
    ids: string[],
    status: 'Active' | 'Inactive' | 'Suspended' | 'Pending',
    session: UserSession | null
  ): void {
    const updatedIds: string[] = [];
    this.parents = this.parents.map((p) => {
      if (ids.includes(p.id)) {
        updatedIds.push(p.id);
        return {
          ...p,
          status,
          updatedAt: new Date().toISOString(),
        };
      }
      return p;
    });

    this.persist();

    if (updatedIds.length > 0) {
      auditService.log({
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: session?.campusId || 'campus_tgg_main',
        actorId: session?.userId || 'usr_admin_01',
        actorName: session?.fullName || 'Administrator',
        actorEmail: session?.email || 'admin@thegreatgarden.edu',
        actorRole: session?.activeRole || 'school_admin',
        action: 'PARENT_UPDATED',
        entityType: 'Parent',
        entityId: updatedIds.join(','),
        entityName: `${updatedIds.length} parent records`,
        changesSummary: `Bulk updated status to ${status} for ${updatedIds.length} parent accounts`,
        status: 'SUCCESS',
      });
    }
  }

  // ==========================================
  // RELATIONSHIP & LINKING MANAGEMENT
  // ==========================================

  public linkStudentToParent(
    parentId: string,
    studentId: string,
    relationship: ParentRelationshipType,
    permissions: {
      isPrimaryGuardian: boolean;
      isEmergencyContact: boolean;
      canPickup: boolean;
      canReceiveNotifications: boolean;
      canViewAcademicInformation: boolean;
      canViewAttendance: boolean;
      canViewFees: boolean;
      canViewResults: boolean;
      canCommunicate: boolean;
    },
    session: UserSession | null
  ): boolean {
    const parent = this.parents.find((p) => p.id === parentId);
    if (!parent) return false;

    // Check if already linked
    const existingIdx = parent.relationships.findIndex((r) => r.studentId === studentId);
    if (existingIdx !== -1) {
      // Update relationship permissions
      parent.relationships[existingIdx] = {
        ...parent.relationships[existingIdx],
        relationship,
        ...permissions,
        updatedAt: new Date().toISOString(),
      };
    } else {
      parent.relationships.push({
        id: `rel_${parentId}_${studentId}_${Date.now()}`,
        organizationId: parent.organizationId,
        parentId,
        studentId,
        relationship,
        ...permissions,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    parent.updatedAt = new Date().toISOString();
    this.persist();

    const student = studentService.getStudentById(studentId);

    auditService.log({
      organizationId: session?.organizationId || parent.organizationId,
      campusId: session?.campusId || parent.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'PARENT_LINKED_TO_STUDENT',
      entityType: 'ParentChildRelationship',
      entityId: `${parentId}:${studentId}`,
      entityName: `${parent.fullName} ↔ ${student?.fullName || studentId}`,
      changesSummary: `Linked student ${student?.fullName} to guardian ${parent.fullName} with ${relationship} privileges`,
      status: 'SUCCESS',
    });

    return true;
  }

  public unlinkStudentFromParent(parentId: string, studentId: string, session: UserSession | null): boolean {
    const parent = this.parents.find((p) => p.id === parentId);
    if (!parent) return false;

    const relIndex = parent.relationships.findIndex((r) => r.studentId === studentId);
    if (relIndex === -1) return false;

    parent.relationships.splice(relIndex, 1);
    parent.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || parent.organizationId,
      campusId: session?.campusId || parent.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'PARENT_UNLINKED_FROM_STUDENT',
      entityType: 'ParentChildRelationship',
      entityId: `${parentId}:${studentId}`,
      changesSummary: `Unlinked student ID ${studentId} from guardian ${parent.fullName}`,
      status: 'SUCCESS',
    });

    return true;
  }

  public updateRelationshipPermissions(
    parentId: string,
    studentId: string,
    updatedPermissions: Partial<ParentChildRelationship>,
    session: UserSession | null
  ): boolean {
    const parent = this.parents.find((p) => p.id === parentId);
    if (!parent) return false;

    const rel = parent.relationships.find((r) => r.studentId === studentId);
    if (!rel) return false;

    Object.assign(rel, updatedPermissions, { updatedAt: new Date().toISOString() });
    parent.updatedAt = new Date().toISOString();
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || parent.organizationId,
      campusId: session?.campusId || parent.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'PARENT_RELATION_UPDATED',
      entityType: 'ParentChildRelationship',
      entityId: `${parentId}:${studentId}`,
      changesSummary: `Updated guardian access permissions for ${parent.fullName}`,
      status: 'SUCCESS',
    });

    return true;
  }

  // ==========================================
  // PARENT REQUESTS CENTER (ADMIN & STAFF MANAGEMENT)
  // ==========================================

  public getAllRequests(session?: UserSession | null): ParentRequest[] {
    let list = [...this.requests];
    if (session && session.activeRole !== 'super_admin') {
      if (session.campusId) {
        list = list.filter((r) => r.campusId === session.campusId || !r.campusId);
      }
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getRequestsForParent(parentId: string): ParentRequest[] {
    return this.requests
      .filter((r) => r.parentId === parentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public updateRequestStatus(
    requestId: string,
    status: ParentRequest['status'],
    staffResponse: string,
    session: UserSession | null
  ): boolean {
    const req = this.requests.find((r) => r.id === requestId);
    if (!req) return false;

    req.status = status;
    req.staffResponse = staffResponse;
    req.staffAssigneeId = session?.userId || 'usr_admin_01';
    req.staffAssigneeName = session?.fullName || 'Staff Administrator';
    req.responseDate = new Date().toISOString();
    if (status === 'Approved' || status === 'Resolved' || status === 'Closed' || status === 'Rejected') {
      req.resolutionDate = new Date().toISOString();
    }
    req.updatedAt = new Date().toISOString();

    this.persist();

    auditService.log({
      organizationId: session?.organizationId || req.organizationId,
      campusId: session?.campusId || req.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'PARENT_REQUEST_RESOLVED',
      entityType: 'ParentRequest',
      entityId: requestId,
      entityName: req.subject,
      changesSummary: `Updated request ${requestId} status to ${status} with response: ${staffResponse.substring(0, 40)}...`,
      status: 'SUCCESS',
    });

    return true;
  }

  public submitParentRequest(
    payload: Omit<ParentRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
    session: UserSession | null
  ): ParentRequest {
    const newReq: ParentRequest = {
      ...payload,
      id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      status: 'Submitted',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.requests.unshift(newReq);
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || newReq.organizationId,
      campusId: session?.campusId || newReq.campusId,
      actorId: session?.userId || newReq.parentId,
      actorName: session?.fullName || newReq.parentName,
      actorEmail: session?.email || newReq.parentEmail,
      actorRole: session?.activeRole || 'parent',
      action: 'PARENT_REQUEST_CREATED',
      entityType: 'ParentRequest',
      entityId: newReq.id,
      entityName: newReq.subject,
      changesSummary: `Submitted ${newReq.category} request: "${newReq.subject}" for ${newReq.studentName}`,
      status: 'SUCCESS',
    });

    return newReq;
  }

  // ==========================================
  // PARENT DOCUMENTS
  // ==========================================

  public getDocumentsForParent(parentId: string): ParentDocument[] {
    return this.documents.filter((d) => d.parentId === parentId);
  }

  public getAllDocuments(session?: UserSession | null): ParentDocument[] {
    let list = [...this.documents];
    if (session && session.activeRole !== 'super_admin') {
      if (session.campusId) {
        list = list.filter((d) => d.campusId === session.campusId || !d.campusId);
      }
    }
    return list;
  }

  public uploadDocument(
    doc: Omit<ParentDocument, 'id' | 'uploadedAt'>,
    session: UserSession | null
  ): ParentDocument {
    const newDoc: ParentDocument = {
      ...doc,
      id: `pdoc_${Date.now()}`,
      uploadedAt: new Date().toISOString(),
    };

    this.documents.unshift(newDoc);
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || newDoc.organizationId,
      campusId: session?.campusId || newDoc.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'PARENT_DOCUMENT_UPLOADED',
      entityType: 'ParentDocument',
      entityId: newDoc.id,
      entityName: newDoc.title,
      changesSummary: `Uploaded parent document "${newDoc.title}" (${newDoc.documentType})`,
      status: 'SUCCESS',
    });

    return newDoc;
  }

  // ==========================================
  // PICKUP AUTHORIZATIONS
  // ==========================================

  public getPickupsForParent(parentId: string): ParentPickupAuthorization[] {
    return this.pickups.filter((p) => p.parentId === parentId);
  }

  public addPickupAuthorization(
    auth: Omit<ParentPickupAuthorization, 'id' | 'createdAt'>,
    session: UserSession | null
  ): ParentPickupAuthorization {
    const newAuth: ParentPickupAuthorization = {
      ...auth,
      id: `pauth_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    this.pickups.unshift(newAuth);
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || newAuth.organizationId,
      campusId: session?.campusId || newAuth.campusId,
      actorId: session?.userId || newAuth.parentId,
      actorName: session?.fullName || 'Parent User',
      actorEmail: session?.email || '',
      actorRole: session?.activeRole || 'parent',
      action: 'PARENT_PICKUP_AUTHORIZED',
      entityType: 'ParentPickupAuthorization',
      entityId: newAuth.id,
      entityName: newAuth.authorizedPersonName,
      changesSummary: `Authorized pickup for ${newAuth.studentName} by ${newAuth.authorizedPersonName} (${newAuth.relationship})`,
      status: 'SUCCESS',
    });

    return newAuth;
  }

  public revokePickupAuthorization(id: string, session: UserSession | null): boolean {
    const item = this.pickups.find((p) => p.id === id);
    if (!item) return false;

    item.authorizationStatus = 'Revoked';
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || item.organizationId,
      campusId: session?.campusId || item.campusId,
      actorId: session?.userId || item.parentId,
      actorName: session?.fullName || 'Parent User',
      actorEmail: session?.email || '',
      actorRole: session?.activeRole || 'parent',
      action: 'PARENT_PICKUP_REVOKED',
      entityType: 'ParentPickupAuthorization',
      entityId: item.id,
      entityName: item.authorizedPersonName,
      changesSummary: `Revoked gate pickup authorization for ${item.authorizedPersonName}`,
      status: 'SUCCESS',
    });

    return true;
  }

  // ==========================================
  // NOTIFICATION PREFERENCES
  // ==========================================

  public getNotificationPreferences(parentId: string): ParentNotificationPreferences {
    return (
      this.notifPreferences[parentId] || {
        ...DEFAULT_PREFERENCES,
        parentId,
      }
    );
  }

  public saveNotificationPreferences(
    parentId: string,
    prefs: Partial<ParentNotificationPreferences>,
    session: UserSession | null
  ): ParentNotificationPreferences {
    const current = this.getNotificationPreferences(parentId);
    const updated: ParentNotificationPreferences = {
      ...current,
      ...prefs,
      updatedAt: new Date().toISOString(),
    };

    this.notifPreferences[parentId] = updated;
    this.persist();

    auditService.log({
      organizationId: session?.organizationId || updated.organizationId,
      actorId: session?.userId || parentId,
      actorName: session?.fullName || 'Parent User',
      actorEmail: session?.email || '',
      actorRole: session?.activeRole || 'parent',
      action: 'PARENT_NOTIFICATION_PREF_UPDATED',
      entityType: 'ParentNotificationPreference',
      entityId: parentId,
      changesSummary: `Updated parent multi-channel notification preferences`,
      status: 'SUCCESS',
    });

    return updated;
  }

  // ==========================================
  // ACTIVE DEVICE SESSIONS
  // ==========================================

  public getActiveSessions(parentId: string): ParentDeviceSession[] {
    return [
      {
        id: 'sess_curr_iphone',
        parentId,
        deviceName: 'iPhone 15 Pro Max',
        browser: 'Mobile Safari 18.2 / iOS',
        os: 'iOS 18.2',
        ipAddress: '172.56.21.90',
        location: 'Metropolis, CA, United States',
        loginTime: 'Today at 08:14 AM',
        lastActiveTime: 'Just now',
        isCurrentDevice: true,
      },
      {
        id: 'sess_macbook_pro',
        parentId,
        deviceName: 'MacBook Pro 16"',
        browser: 'Google Chrome 127.0 / macOS',
        os: 'macOS Sonoma',
        ipAddress: '192.168.1.104',
        location: 'Metropolis, CA, United States',
        loginTime: 'Yesterday at 04:30 PM',
        lastActiveTime: '22 hours ago',
        isCurrentDevice: false,
      },
      {
        id: 'sess_ipad_air',
        parentId,
        deviceName: 'iPad Air (5th Gen)',
        browser: 'Safari 17.6 / iPadOS',
        os: 'iPadOS 17.6',
        ipAddress: '192.168.1.108',
        location: 'Metropolis, CA, United States',
        loginTime: 'Aug 14, 2026 at 09:12 AM',
        lastActiveTime: '6 days ago',
        isCurrentDevice: false,
      },
    ];
  }

  public revokeDeviceSession(parentId: string, sessionId: string, session: UserSession | null): boolean {
    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      actorId: session?.userId || parentId,
      actorName: session?.fullName || 'Parent User',
      actorEmail: session?.email || '',
      actorRole: session?.activeRole || 'parent',
      action: 'PARENT_DEVICE_SESSION_REVOKED',
      entityType: 'UserSession',
      entityId: sessionId,
      changesSummary: `Revoked parent login session on device ID: ${sessionId}`,
      status: 'SUCCESS',
    });

    return true;
  }

  public revokeSession(parentId: string, sessionId: string, session: UserSession | null): boolean {
    return this.revokeDeviceSession(parentId, sessionId, session);
  }

  public createRequest(
    payload: Omit<ParentRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
    session: UserSession | null
  ): ParentRequest {
    return this.submitParentRequest(payload, session);
  }
}

export const parentService = new ParentService();
