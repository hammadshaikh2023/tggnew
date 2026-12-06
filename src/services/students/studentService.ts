import {
  Student,
  StudentFilterParams,
  PaginatedStudentResult,
  StudentPromotionPayload,
  StudentTransferPayload,
  StudentCertificate,
  StudentDocument,
  StudentImportPreview,
  StudentImportRow,
} from '../../types/student';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';

// Seed mock students spanning multiple campuses, grades, sections, statuses
const INITIAL_STUDENTS: Student[] = [
  {
    id: 'std_001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    admissionNumber: 'TGG-2026-0842',
    rollNumber: '10A-14',
    firstName: 'Lucas',
    middleName: 'Alexander',
    lastName: 'Lawrence',
    preferredName: 'Luke',
    fullName: 'Lucas Lawrence',
    gender: 'Male',
    dateOfBirth: '2010-04-12',
    nationality: 'American',
    religion: 'Non-disclosed',
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    email: 'lucas.lawrence@student.thegreatgarden.edu',
    phone: '+1 (555) 392-1084',
    address: '45 Orchard Hill Lane',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    academicYear: '2026-2027',
    gradeLevel: 'Grade 10',
    classSectionId: 'sec_10a',
    classSectionName: 'Section 10-A (Honors & STEM)',
    admissionDate: '2022-09-01',
    status: 'active',
    previousSchool: 'Greenwood Middle Academy',
    previousGrade: 'Grade 8',
    previousAcademicPercentage: 94,
    guardians: [
      {
        id: 'rel_001',
        studentId: 'std_001',
        guardianId: 'par_001',
        relationship: 'Mother',
        isPrimary: true,
        isEmergencyContact: true,
        canPickup: true,
        guardian: {
          id: 'par_001',
          organizationId: 'org_the_great_garden',
          campusId: 'campus_tgg_main',
          fullName: 'Amanda Lawrence',
          relationship: 'Mother',
          email: 'amanda.lawrence@gmail.com',
          phone: '+1 (555) 392-1084',
          alternatePhone: '+1 (555) 392-1085',
          occupation: 'Biomedical Researcher',
          employer: 'BioHealth Corp',
          address: '45 Orchard Hill Lane',
          city: 'Metropolis',
          state: 'CA',
          postalCode: '90210',
          isPrimary: true,
          isEmergencyContact: true,
          canPickup: true,
          portalAccessEnabled: true,
          createdAt: '2022-08-15T00:00:00Z',
          updatedAt: '2026-08-01T00:00:00Z',
        },
      },
    ],
    medicalProfile: {
      id: 'med_001',
      studentId: 'std_001',
      organizationId: 'org_the_great_garden',
      bloodGroup: 'O+',
      allergies: ['Peanuts (Severe)', 'Penicillin'],
      chronicConditions: ['Mild Asthma'],
      dietaryRestrictions: ['Nut-Free'],
      medications: [
        {
          name: 'Albuterol Inhaler',
          dosage: '2 puffs PRN',
          timing: 'Before PE / Sports',
          administeredAtSchool: true,
        },
      ],
      emergencyInstructions: 'Administer EpiPen auto-injector located in clinic cabinet #4 immediately on anaphylaxis.',
      primaryPhysicianName: 'Dr. Gregory House, MD',
      primaryPhysicianPhone: '+1 (555) 911-0021',
      insuranceProvider: 'BlueShield Premier',
      insurancePolicyNumber: 'BSP-8849201',
      vaccinationRecords: [
        { vaccineName: 'MMR Boost', doseNumber: 2, administeredDate: '2021-08-14', verified: true },
        { vaccineName: 'Tdap', doseNumber: 1, administeredDate: '2022-05-10', verified: true },
      ],
      lastUpdated: '2026-08-10',
      updatedBy: 'Nurse Rachel Adams, RN',
    },
    transport: {
      enrolled: true,
      routeId: 'rt_01',
      routeName: 'Route #4 (North Valley Loop)',
      vehicleNumber: 'CA-BUS-9821',
      pickupStop: 'Orchard Hill & 5th Ave',
      pickupTime: '07:35 AM',
      dropStop: 'Orchard Hill & 5th Ave',
      dropTime: '03:45 PM',
      driverName: 'Captain Samuel Morales',
      driverPhone: '+1 (555) 819-2049',
    },
    hostel: {
      resident: false,
    },
    enrollmentHistory: [
      {
        id: 'enh_01',
        studentId: 'std_001',
        organizationId: 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        academicYear: '2024-2025',
        gradeLevel: 'Grade 9',
        classSectionId: 'sec_09a',
        classSectionName: 'Section 9-A',
        rollNumber: '09A-12',
        startDate: '2024-09-01',
        endDate: '2025-06-15',
        promotionStatus: 'Promoted',
        gpa: 3.9,
        attendanceRate: 98,
        remarks: 'Promoted with Honors.',
      },
      {
        id: 'enh_02',
        studentId: 'std_001',
        organizationId: 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        campusName: 'Main Campus',
        academicYear: '2025-2026',
        gradeLevel: 'Grade 10',
        classSectionId: 'sec_10a',
        classSectionName: 'Section 10-A',
        rollNumber: '10A-14',
        startDate: '2025-09-01',
        promotionStatus: 'In Progress',
        gpa: 3.95,
        attendanceRate: 97.2,
      },
    ],
    documents: [
      {
        id: 'doc_001',
        organizationId: 'org_the_great_garden',
        studentId: 'std_001',
        title: 'Certified Birth Certificate.pdf',
        documentType: 'birth_certificate',
        fileName: 'birth_certificate_lucas_lawrence.pdf',
        fileSize: 1420000,
        mimeType: 'application/pdf',
        uploadedByUserId: 'usr_admissions_01',
        uploadedByUserName: 'Claire Montgomery',
        uploadedAt: '2022-09-01',
        isVerified: true,
        verifiedBy: 'Claire Montgomery',
        verifiedAt: '2022-09-02',
        securityLevel: 'staff_only',
        downloadUrl: '/api/documents/doc_001/download',
      },
    ],
    certificates: [
      {
        id: 'cert_001',
        organizationId: 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        studentId: 'std_001',
        certificateNumber: 'TGG-CERT-2025-0142',
        certificateType: 'bonafide',
        title: 'Bonafide Student Certificate',
        issuedDate: '2025-10-14',
        signatoryName: 'Dr. Evelyn Hawthorne',
        signatoryDesignation: 'Head of Institution / Principal',
        templateTheme: 'gold_crest',
        customRemarks: 'Issued for passport renewal and national science competition entry.',
        verificationQrHash: 'sha256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069',
        issuedByUserId: 'usr_principal_01',
        issuedByUserName: 'Dr. Evelyn Hawthorne',
        status: 'issued',
      },
    ],
    attendanceRate: 97.5,
    feeStatus: 'paid',
    feeBalanceDue: 0,
    gpa: 3.95,
    createdAt: '2022-09-01T00:00:00Z',
    updatedAt: '2026-08-15T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'std_002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    admissionNumber: 'TGG-2026-0843',
    rollNumber: '10A-15',
    firstName: 'Sophia',
    lastName: 'Kowalski',
    fullName: 'Sophia Kowalski',
    gender: 'Female',
    dateOfBirth: '2010-06-22',
    nationality: 'American',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    email: 'sophia.k@student.thegreatgarden.edu',
    phone: '+1 (555) 492-8819',
    address: '12 Blossom Ridge',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    academicYear: '2026-2027',
    gradeLevel: 'Grade 10',
    classSectionId: 'sec_10a',
    classSectionName: 'Section 10-A (Honors & STEM)',
    admissionDate: '2022-09-01',
    status: 'active',
    guardians: [],
    medicalProfile: {
      id: 'med_002',
      studentId: 'std_002',
      organizationId: 'org_the_great_garden',
      bloodGroup: 'A+',
      allergies: [],
      chronicConditions: [],
      dietaryRestrictions: ['Vegetarian'],
      medications: [],
      emergencyInstructions: 'No known chronic medical flags.',
      vaccinationRecords: [],
      lastUpdated: '2026-08-01',
      updatedBy: 'Nurse Rachel Adams, RN',
    },
    transport: { enrolled: false },
    hostel: { resident: false },
    enrollmentHistory: [],
    documents: [],
    certificates: [],
    attendanceRate: 98.8,
    feeStatus: 'partial',
    feeBalanceDue: 450,
    gpa: 4.0,
    createdAt: '2022-09-01T00:00:00Z',
    updatedAt: '2026-08-15T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'std_003',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    admissionNumber: 'TGG-2026-0910',
    rollNumber: '10A-16',
    firstName: 'Zainab',
    lastName: 'Al-Mansoor',
    fullName: 'Zainab Al-Mansoor',
    gender: 'Female',
    dateOfBirth: '2010-09-05',
    nationality: 'Emirati',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    email: 'zainab.mansoor@student.thegreatgarden.edu',
    phone: '+1 (555) 883-9102',
    address: '88 Cedar Crest Court',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    academicYear: '2026-2027',
    gradeLevel: 'Grade 10',
    classSectionId: 'sec_10a',
    classSectionName: 'Section 10-A (Honors & STEM)',
    admissionDate: '2023-09-01',
    status: 'active',
    guardians: [],
    medicalProfile: {
      id: 'med_003',
      studentId: 'std_003',
      organizationId: 'org_the_great_garden',
      bloodGroup: 'B+',
      allergies: ['Dust mites'],
      chronicConditions: [],
      dietaryRestrictions: ['Halal'],
      medications: [],
      emergencyInstructions: 'None.',
      vaccinationRecords: [],
      lastUpdated: '2026-08-01',
      updatedBy: 'Nurse Rachel Adams',
    },
    transport: { enrolled: true, routeId: 'rt_02', routeName: 'Route #2' },
    hostel: { resident: false },
    enrollmentHistory: [],
    documents: [],
    certificates: [],
    attendanceRate: 99.2,
    feeStatus: 'paid',
    feeBalanceDue: 0,
    gpa: 3.88,
    createdAt: '2023-09-01T00:00:00Z',
    updatedAt: '2026-08-15T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'std_004',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    admissionNumber: 'TGG-2025-0711',
    rollNumber: '11B-08',
    firstName: 'Maxim',
    lastName: 'Rostova',
    fullName: 'Maxim Rostova',
    gender: 'Male',
    dateOfBirth: '2009-02-18',
    nationality: 'American',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    email: 'maxim.rostova@student.thegreatgarden.edu',
    phone: '+1 (555) 771-4920',
    address: '104 Pinecrest Way',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    academicYear: '2026-2027',
    gradeLevel: 'Grade 11',
    classSectionId: 'sec_11b',
    classSectionName: 'Section 11-B',
    admissionDate: '2021-09-01',
    status: 'active',
    guardians: [],
    transport: { enrolled: false },
    hostel: { resident: true, hostelBlockName: 'Cedar Hall', roomNumber: 'Room 204' },
    enrollmentHistory: [],
    documents: [],
    certificates: [],
    attendanceRate: 94.0,
    feeStatus: 'paid',
    feeBalanceDue: 0,
    gpa: 3.75,
    createdAt: '2021-09-01T00:00:00Z',
    updatedAt: '2026-08-15T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'std_005',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    admissionNumber: 'TGG-2026-0994',
    rollNumber: 'PENDING-04',
    firstName: 'Chloe',
    lastName: 'Sinclair',
    fullName: 'Chloe Sinclair',
    gender: 'Female',
    dateOfBirth: '2011-11-20',
    nationality: 'Canadian',
    email: 'chloe.sinclair@example.com',
    phone: '+1 (555) 812-4091',
    address: '22 Riverdale Crescent',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    academicYear: '2026-2027',
    gradeLevel: 'Grade 9',
    classSectionId: 'sec_09a',
    classSectionName: 'Section 9-A',
    admissionDate: '2026-08-18',
    status: 'pending',
    guardians: [],
    transport: { enrolled: false },
    hostel: { resident: false },
    enrollmentHistory: [],
    documents: [],
    certificates: [],
    attendanceRate: 0,
    feeStatus: 'waived',
    feeBalanceDue: 0,
    gpa: 0,
    createdAt: '2026-08-18T00:00:00Z',
    updatedAt: '2026-08-18T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'std_006',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    admissionNumber: 'TGG-2020-0402',
    rollNumber: '12A-01',
    firstName: 'Ethan',
    lastName: 'Cooper',
    fullName: 'Ethan Cooper',
    gender: 'Male',
    dateOfBirth: '2008-01-14',
    nationality: 'American',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    address: '77 Crestview Terrace',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    academicYear: '2025-2026',
    gradeLevel: 'Grade 12',
    classSectionId: 'sec_12a',
    classSectionName: 'Section 12-A',
    admissionDate: '2020-09-01',
    status: 'graduated',
    guardians: [],
    transport: { enrolled: false },
    hostel: { resident: false },
    enrollmentHistory: [],
    documents: [],
    certificates: [],
    attendanceRate: 99.4,
    feeStatus: 'paid',
    feeBalanceDue: 0,
    gpa: 4.0,
    createdAt: '2020-09-01T00:00:00Z',
    updatedAt: '2026-06-30T00:00:00Z',
    isArchived: false,
  },
  {
    id: 'std_007',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    admissionNumber: 'TGG-2023-0622',
    rollNumber: '10B-22',
    firstName: 'Hannah',
    lastName: 'Vogel',
    fullName: 'Hannah Vogel',
    gender: 'Female',
    dateOfBirth: '2010-07-11',
    nationality: 'German',
    address: '33 Maplewood Circle',
    city: 'Metropolis',
    state: 'CA',
    country: 'United States',
    postalCode: '90210',
    academicYear: '2025-2026',
    gradeLevel: 'Grade 10',
    classSectionId: 'sec_10b',
    classSectionName: 'Section 10-B',
    admissionDate: '2023-09-01',
    status: 'transferred',
    guardians: [],
    transport: { enrolled: false },
    hostel: { resident: false },
    enrollmentHistory: [],
    documents: [],
    certificates: [],
    attendanceRate: 95.0,
    feeStatus: 'paid',
    feeBalanceDue: 0,
    gpa: 3.82,
    createdAt: '2023-09-01T00:00:00Z',
    updatedAt: '2026-07-10T00:00:00Z',
    isArchived: false,
  },
];

class StudentService {
  private students: Student[] = [...INITIAL_STUDENTS];
  private studentsById: Map<string, Student> = new Map();
  private studentsByAdm: Map<string, Student> = new Map();
  private subscribers: (() => void)[] = [];

  constructor() {
    this.rebuildIndexes();
  }

  public rebuildIndexes(): void {
    this.studentsById.clear();
    this.studentsByAdm.clear();
    for (let i = 0; i < this.students.length; i++) {
      const s = this.students[i];
      this.studentsById.set(s.id, s);
      if (s.admissionNumber) {
        this.studentsByAdm.set(s.admissionNumber.toUpperCase(), s);
      }
    }
  }

  public subscribe(fn: () => void): () => void {
    this.subscribers.push(fn);
    return () => {
      this.subscribers = this.subscribers.filter((s) => s !== fn);
    };
  }

  private notify() {
    this.subscribers.forEach((fn) => fn());
  }

  public getStudents(params: StudentFilterParams = {}, session?: UserSession | null): PaginatedStudentResult {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(Math.max(1, params.pageSize || 10), 100);

    const hasOrgFilter = Boolean(session && session.activeRole !== 'super_admin' && session.organizationId);
    const userOrgId = session?.organizationId;
    const hasUserCampus = Boolean(session && session.activeRole !== 'super_admin' && session.campusId);
    const userCampusId = session?.campusId;

    const statusFilter = params.status && params.status !== 'all' ? params.status : null;
    const campusFilter = params.campusId && params.campusId !== 'all' ? params.campusId : null;
    const gradeFilter = params.gradeLevel && params.gradeLevel !== 'all' ? params.gradeLevel : null;
    const secFilter = params.classSectionId && params.classSectionId !== 'all' ? params.classSectionId : null;
    const feeFilter = params.feeStatus && params.feeStatus !== 'all' ? params.feeStatus : null;
    const transFilter = params.transportStatus && params.transportStatus !== 'all' ? params.transportStatus : null;
    const hostelFilter = params.hostelStatus && params.hostelStatus !== 'all' ? params.hostelStatus : null;
    const q = params.search?.trim().toLowerCase() || null;

    const filtered: Student[] = [];
    for (let i = 0; i < this.students.length; i++) {
      const s = this.students[i];
      if (hasOrgFilter && s.organizationId !== userOrgId) continue;
      if (hasUserCampus && s.campusId && s.campusId !== userCampusId) continue;
      if (statusFilter && s.status !== statusFilter) continue;
      if (campusFilter && s.campusId !== campusFilter) continue;
      if (gradeFilter && s.gradeLevel !== gradeFilter) continue;
      if (secFilter && s.classSectionId !== secFilter) continue;
      if (feeFilter && s.feeStatus !== feeFilter) continue;
      if (transFilter) {
        if (transFilter === 'enrolled' && !s.transport?.enrolled) continue;
        if (transFilter !== 'enrolled' && s.transport?.enrolled) continue;
      }
      if (hostelFilter) {
        if (hostelFilter === 'resident' && !s.hostel?.resident) continue;
        if (hostelFilter !== 'resident' && s.hostel?.resident) continue;
      }
      if (q) {
        const matchesName = s.fullName.toLowerCase().includes(q);
        const matchesAdm = s.admissionNumber.toLowerCase().includes(q);
        const matchesRoll = s.rollNumber.toLowerCase().includes(q);
        const matchesEmail = s.email?.toLowerCase().includes(q);
        const matchesPhone = s.phone?.includes(q);
        const matchesGuardian = s.guardians.some((g) =>
          g.guardian.fullName.toLowerCase().includes(q) || g.guardian.phone.includes(q)
        );
        if (!matchesName && !matchesAdm && !matchesRoll && !matchesEmail && !matchesPhone && !matchesGuardian) {
          continue;
        }
      }
      filtered.push(s);
    }

    // Sorting
    if (params.sortBy) {
      filtered.sort((a, b) => {
        let valA: any = (a as any)[params.sortBy!];
        let valB: any = (b as any)[params.sortBy!];
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();
        if (valA < valB) return params.sortDirection === 'desc' ? 1 : -1;
        if (valA > valB) return params.sortDirection === 'desc' ? -1 : 1;
        return 0;
      });
    }

    const totalCount = filtered.length;
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const paginated = filtered.slice(startIndex, startIndex + pageSize);

    return {
      students: paginated,
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  }

  public getAllStudents(session?: UserSession | null): Student[] {
    let list = [...this.students];
    if (session && session.activeRole !== 'super_admin') {
      if (session.organizationId) {
        list = list.filter((s) => s.organizationId === session.organizationId);
      }
      if (session.campusId) {
        list = list.filter((s) => s.campusId === session.campusId || !s.campusId);
      }
    }
    return list;
  }

  public getStudentById(id: string, session?: UserSession | null): Student | undefined {
    const student = this.studentsById.get(id);
    if (!student) return undefined;
    if (session && session.activeRole !== 'super_admin') {
      if (session.organizationId && student.organizationId !== session.organizationId) {
        return undefined; // Multi-tenant isolation
      }
      if (session.activeRole === 'student') {
        const sid = (session as any).studentId || session.userId;
        if (sid !== student.id) return undefined;
      }
      if (session.activeRole === 'parent') {
        const linked = session.linkedStudentIds || [];
        if (!linked.includes(student.id)) return undefined;
      }
    }
    return student;
  }

  public createStudent(data: Partial<Student>, session?: UserSession | null): Student {
    const orgId = (session && session.activeRole !== 'super_admin')
      ? session.organizationId
      : (data.organizationId || session?.organizationId || 'org_the_great_garden');
    const campusId = (session && session.activeRole !== 'super_admin' && session.campusId)
      ? session.campusId
      : (data.campusId || session?.campusId || 'campus_tgg_main');
    const admissionNo = data.admissionNumber || `TGG-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newStudent: Student = {
      id: `std_${Date.now()}`,
      organizationId: orgId,
      campusId: campusId,
      campusName: data.campusName || 'Main Campus',
      admissionNumber: admissionNo,
      rollNumber: data.rollNumber || `${data.gradeLevel || '10'}-${Math.floor(10 + Math.random() * 90)}`,
      firstName: data.firstName || '',
      middleName: data.middleName || '',
      lastName: data.lastName || '',
      preferredName: data.preferredName || '',
      fullName: `${data.firstName || ''} ${data.lastName || ''}`.trim(),
      gender: data.gender || 'Male',
      dateOfBirth: data.dateOfBirth || '2010-01-01',
      nationality: data.nationality || 'American',
      religion: data.religion || '',
      avatarUrl: data.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      email: data.email || '',
      phone: data.phone || '',
      address: data.address || '',
      city: data.city || 'Metropolis',
      state: data.state || 'CA',
      country: data.country || 'United States',
      postalCode: data.postalCode || '90210',
      academicYear: data.academicYear || '2026-2027',
      gradeLevel: data.gradeLevel || 'Grade 10',
      classSectionId: data.classSectionId || 'sec_10a',
      classSectionName: data.classSectionName || 'Section 10-A',
      admissionDate: data.admissionDate || new Date().toISOString().split('T')[0],
      status: data.status || 'active',
      previousSchool: data.previousSchool,
      previousGrade: data.previousGrade,
      previousAcademicPercentage: data.previousAcademicPercentage,
      guardians: data.guardians || [],
      medicalProfile: data.medicalProfile,
      transport: data.transport,
      hostel: data.hostel,
      enrollmentHistory: [
        {
          id: `enh_${Date.now()}`,
          studentId: `std_${Date.now()}`,
          organizationId: 'org_the_great_garden',
          campusId: data.campusId || 'campus_tgg_main',
          campusName: data.campusName || 'Main Campus',
          academicYear: data.academicYear || '2026-2027',
          gradeLevel: data.gradeLevel || 'Grade 10',
          classSectionId: data.classSectionId || 'sec_10a',
          classSectionName: data.classSectionName || 'Section 10-A',
          rollNumber: data.rollNumber || '10A-01',
          startDate: new Date().toISOString().split('T')[0],
          promotionStatus: 'In Progress',
        },
      ],
      documents: data.documents || [],
      certificates: [],
      attendanceRate: 100,
      feeStatus: 'paid',
      feeBalanceDue: 0,
      gpa: 4.0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isArchived: false,
    };

    this.students.unshift(newStudent);
    this.studentsById.set(newStudent.id, newStudent);
    if (newStudent.admissionNumber) {
      this.studentsByAdm.set(newStudent.admissionNumber.toUpperCase(), newStudent);
    }

    auditService.log({
      organizationId: newStudent.organizationId,
      campusId: newStudent.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_CREATED',
      entityType: 'Student',
      entityId: newStudent.id,
      entityName: newStudent.fullName,
      changesSummary: `New student admission enrolled: ${newStudent.fullName} (${newStudent.admissionNumber})`,
      status: 'SUCCESS',
    });

    this.notify();
    return newStudent;
  }

  public updateStudent(id: string, updates: Partial<Student>, session?: UserSession | null): Student | undefined {
    const idx = this.students.findIndex((s) => s.id === id);
    if (idx === -1) return undefined;

    const current = this.students[idx];
    const updated: Student = {
      ...current,
      ...updates,
      fullName: updates.firstName || updates.lastName ? `${updates.firstName || current.firstName} ${updates.lastName || current.lastName}`.trim() : current.fullName,
      updatedAt: new Date().toISOString(),
    };

    this.students[idx] = updated;
    this.studentsById.set(updated.id, updated);
    if (updated.admissionNumber) {
      this.studentsByAdm.set(updated.admissionNumber.toUpperCase(), updated);
    }

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_UPDATED',
      entityType: 'Student',
      entityId: id,
      entityName: updated.fullName,
      changesSummary: `Updated student demographic and academic profile for ${updated.fullName}`,
      status: 'SUCCESS',
    });

    this.notify();
    return updated;
  }

  public archiveStudent(id: string, reason: string, session?: UserSession | null): boolean {
    const student = this.getStudentById(id);
    if (!student) return false;

    this.updateStudent(id, {
      status: 'archived',
      isArchived: true,
      archivedAt: new Date().toISOString(),
      archivedReason: reason,
    }, session);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_ARCHIVED',
      entityType: 'Student',
      entityId: id,
      entityName: student.fullName,
      changesSummary: `Archived student ${student.fullName} (${student.admissionNumber}). Reason: ${reason}`,
      status: 'WARNING',
    });

    return true;
  }

  public restoreStudent(id: string, session?: UserSession | null): boolean {
    const student = this.getStudentById(id);
    if (!student) return false;

    this.updateStudent(id, {
      status: 'active',
      isArchived: false,
      archivedAt: undefined,
      archivedReason: undefined,
    }, session);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_RESTORED',
      entityType: 'Student',
      entityId: id,
      entityName: student.fullName,
      changesSummary: `Restored archived student ${student.fullName} (${student.admissionNumber}) to active status`,
      status: 'SUCCESS',
    });

    return true;
  }

  public promoteStudents(payload: StudentPromotionPayload, session?: UserSession | null): { promotedCount: number } {
    let count = 0;
    payload.studentIds.forEach((id) => {
      const student = this.getStudentById(id);
      if (!student) return;

      const newHistory = [
        ...student.enrollmentHistory.map((h) => ({
          ...h,
          endDate: h.endDate || new Date().toISOString().split('T')[0],
          promotionStatus: payload.promotionAction as any,
        })),
        {
          id: `enh_${Date.now()}_${id}`,
          studentId: id,
          organizationId: student.organizationId,
          campusId: student.campusId,
          campusName: student.campusName,
          academicYear: payload.targetAcademicYear,
          gradeLevel: payload.targetGradeLevel,
          classSectionId: payload.targetClassSectionId,
          classSectionName: payload.targetClassSectionName,
          rollNumber: `${payload.targetGradeLevel.replace('Grade ', '')}-${Math.floor(10 + Math.random() * 90)}`,
          startDate: payload.effectiveDate,
          promotionStatus: 'In Progress' as const,
        },
      ];

      this.updateStudent(id, {
        academicYear: payload.targetAcademicYear,
        gradeLevel: payload.targetGradeLevel,
        classSectionId: payload.targetClassSectionId,
        classSectionName: payload.targetClassSectionName,
        status: payload.promotionAction === 'Graduate' ? 'graduated' : 'active',
        enrollmentHistory: newHistory,
      }, session);
      count++;
    });

    auditService.log({
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_UPDATED',
      entityType: 'Student',
      entityId: payload.targetClassSectionId,
      changesSummary: `Promoted ${count} students to ${payload.targetGradeLevel} (${payload.targetClassSectionName}) for AY ${payload.targetAcademicYear}`,
      status: 'SUCCESS',
    });

    this.notify();
    return { promotedCount: count };
  }

  public transferStudent(payload: StudentTransferPayload, session?: UserSession | null): StudentCertificate | null {
    const student = this.getStudentById(payload.studentId);
    if (!student) return null;

    let cert: StudentCertificate | null = null;

    if (payload.transferType === 'external_school') {
      if (payload.issueTransferCertificate) {
        cert = this.generateCertificate(
          student.id,
          'transfer_certificate',
          'Official School Transfer Certificate (TC)',
          session?.fullName || 'Dr. Evelyn Hawthorne',
          'Principal & Head of School',
          'gold_crest',
          `Transferred to ${payload.destinationSchoolName || 'External School'}. Conduct: Exemplary.`,
          session
        );
      }

      this.updateStudent(student.id, {
        status: 'transferred',
      }, session);
    } else if (payload.transferType === 'class_section' && payload.targetClassSectionId) {
      this.updateStudent(student.id, {
        classSectionId: payload.targetClassSectionId,
        classSectionName: payload.targetClassSectionName || 'Transferred Section',
      }, session);
    } else if (payload.transferType === 'internal_campus' && payload.targetCampusId) {
      this.updateStudent(student.id, {
        campusId: payload.targetCampusId,
        campusName: payload.targetCampusName || 'Target Campus',
      }, session);
    }

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_UPDATED',
      entityType: 'Student',
      entityId: student.id,
      entityName: student.fullName,
      changesSummary: `Processed transfer (${payload.transferType}) for ${student.fullName}. Reason: ${payload.reason}`,
      status: 'WARNING',
    });

    this.notify();
    return cert;
  }

  public generateCertificate(
    studentId: string,
    type: StudentCertificate['certificateType'],
    title: string,
    signatoryName: string,
    signatoryDesignation: string,
    theme: StudentCertificate['templateTheme'] = 'gold_crest',
    remarks?: string,
    session?: UserSession | null
  ): StudentCertificate {
    const student = this.getStudentById(studentId);
    if (!student) throw new Error('Student not found');

    const certNum = `TGG-CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const cert: StudentCertificate = {
      id: `cert_${Date.now()}`,
      organizationId: student.organizationId,
      campusId: student.campusId,
      studentId: student.id,
      certificateNumber: certNum,
      certificateType: type,
      title: title,
      issuedDate: new Date().toISOString().split('T')[0],
      signatoryName,
      signatoryDesignation,
      templateTheme: theme,
      customRemarks: remarks,
      verificationQrHash: `sha256:${Math.random().toString(36).substring(2)}${Date.now().toString(36)}`,
      issuedByUserId: session?.userId || 'usr_admin',
      issuedByUserName: session?.fullName || 'School Admin',
      status: 'issued',
    };

    const updatedCerts = [cert, ...(student.certificates || [])];
    this.updateStudent(studentId, { certificates: updatedCerts }, session);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'CERTIFICATE_ISSUED',
      entityType: 'Certificate',
      entityId: cert.id,
      entityName: title,
      changesSummary: `Issued ${title} (${certNum}) for student ${student.fullName}`,
      status: 'SUCCESS',
    });

    return cert;
  }

  public uploadDocument(
    studentId: string,
    title: string,
    type: StudentDocument['documentType'],
    file: { name: string; size: number; mimeType: string },
    securityLevel: StudentDocument['securityLevel'] = 'staff_only',
    session?: UserSession | null
  ): StudentDocument {
    const student = this.getStudentById(studentId);
    if (!student) throw new Error('Student not found');

    const doc: StudentDocument = {
      id: `doc_${Date.now()}`,
      organizationId: student.organizationId,
      studentId: student.id,
      title,
      documentType: type,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.mimeType,
      uploadedByUserId: session?.userId || 'usr_staff',
      uploadedByUserName: session?.fullName || 'Staff User',
      uploadedAt: new Date().toISOString().split('T')[0],
      isVerified: true,
      verifiedBy: session?.fullName || 'School Registrar',
      verifiedAt: new Date().toISOString().split('T')[0],
      securityLevel,
      downloadUrl: `/api/documents/vault/${doc_id_placeholder(file.name)}`,
    };

    const updatedDocs = [doc, ...(student.documents || [])];
    this.updateStudent(studentId, { documents: updatedDocs }, session);

    auditService.log({
      organizationId: student.organizationId,
      campusId: student.campusId,
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'DOCUMENT_UPLOADED',
      entityType: 'Document',
      entityId: doc.id,
      entityName: title,
      changesSummary: `Uploaded and verified ${title} (${file.name}) for student ${student.fullName}`,
      status: 'SUCCESS',
    });

    return doc;
  }

  public validateImportData(rows: any[]): StudentImportPreview {
    const existingAdmNumbers = new Set(this.students.map((s) => s.admissionNumber.toUpperCase()));
    const previewRows: StudentImportRow[] = [];
    let validCount = 0;
    let invalidCount = 0;
    let duplicateCount = 0;

    rows.forEach((r, idx) => {
      const errors: string[] = [];
      const isDuplicate = existingAdmNumbers.has((r.admissionNumber || '').toUpperCase());

      if (!r.firstName?.trim()) errors.push('First Name is required');
      if (!r.lastName?.trim()) errors.push('Last Name is required');
      if (!r.admissionNumber?.trim()) errors.push('Admission Number is required');
      if (isDuplicate) errors.push(`Admission number ${r.admissionNumber} already registered`);
      if (!r.gradeLevel?.trim()) errors.push('Grade Level is required');
      if (!r.parentPhone?.trim()) errors.push('Parent phone number is required');

      const isValid = errors.length === 0;
      if (isValid) validCount++;
      else invalidCount++;
      if (isDuplicate) duplicateCount++;

      previewRows.push({
        rowNumber: idx + 1,
        firstName: r.firstName || '',
        lastName: r.lastName || '',
        admissionNumber: r.admissionNumber || '',
        rollNumber: r.rollNumber || `${r.gradeLevel || '10'}-${idx + 1}`,
        gradeLevel: r.gradeLevel || 'Grade 10',
        classSection: r.classSection || 'Section 10-A',
        gender: r.gender || 'Male',
        dateOfBirth: r.dateOfBirth || '2010-01-01',
        parentName: r.parentName || '',
        parentPhone: r.parentPhone || '',
        parentEmail: r.parentEmail || '',
        address: r.address || 'Metropolis, CA',
        campus: r.campus || 'Main Campus',
        isValid,
        errors,
        isDuplicate,
      });
    });

    return {
      totalRows: rows.length,
      validRowsCount: validCount,
      invalidRowsCount: invalidCount,
      duplicateRowsCount: duplicateCount,
      rows: previewRows,
      validationErrors: previewRows.flatMap((p) => p.errors),
    };
  }

  public processImport(preview: StudentImportPreview, session?: UserSession | null): number {
    let imported = 0;
    preview.rows.filter((r) => r.isValid).forEach((r) => {
      this.createStudent({
        firstName: r.firstName,
        lastName: r.lastName,
        admissionNumber: r.admissionNumber,
        rollNumber: r.rollNumber,
        gradeLevel: r.gradeLevel,
        classSectionName: r.classSection,
        gender: r.gender as any,
        dateOfBirth: r.dateOfBirth,
        address: r.address,
        guardians: [
          {
            id: `rel_${Date.now()}_${imported}`,
            studentId: '',
            guardianId: `par_${Date.now()}_${imported}`,
            relationship: 'Father',
            isPrimary: true,
            isEmergencyContact: true,
            canPickup: true,
            guardian: {
              id: `par_${Date.now()}_${imported}`,
              organizationId: 'org_the_great_garden',
              campusId: 'campus_tgg_main',
              fullName: r.parentName,
              relationship: 'Father',
              email: r.parentEmail,
              phone: r.parentPhone,
              address: r.address,
              city: 'Metropolis',
              state: 'CA',
              postalCode: '90210',
              isPrimary: true,
              isEmergencyContact: true,
              canPickup: true,
              portalAccessEnabled: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          },
        ],
      }, session);
      imported++;
    });

    auditService.log({
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      actorId: session?.userId || 'usr_admin',
      actorName: session?.fullName || 'School Admin',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: (session?.activeRole as any) || 'school_admin',
      action: 'STUDENT_CREATED',
      entityType: 'Student',
      entityId: 'batch_import',
      changesSummary: `Bulk imported ${imported} valid student records via CSV/XLSX pipeline`,
      status: 'SUCCESS',
    });

    return imported;
  }
}

function doc_id_placeholder(filename: string): string {
  return filename.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

export const studentService = new StudentService();
