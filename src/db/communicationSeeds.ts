/**
 * The Great Garden School OS - Phase 19A Seed Data
 * Authoritative seed dataset for School Communication, Announcements,
 * Circulars, Emergency Alerts, Direct & Group Messaging, Templates,
 * Delivery Records, and Acknowledgements.
 */

import {
  SchoolAnnouncement,
  SchoolCircular,
  EmergencyAlert,
  MessageThread,
  DirectMessage,
  GroupMessageGroup,
  CommunicationTemplate,
  CommunicationDelivery,
  CommunicationAcknowledgement,
  CommunicationSettings,
} from '../types/communication';

// ============================================================================
// 1. SCHOOL ANNOUNCEMENTS (TGG-ANN-YYYY-NNNNNN)
// ============================================================================

export const SEED_ANNOUNCEMENTS: SchoolAnnouncement[] = [
  {
    id: 'ann_001',
    announcementNumber: 'TGG-ANN-2026-000001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    title: 'Annual STEM & Science Olympiad Exhibition 2026',
    summary: 'Join us for the showcase of student engineering prototypes, robotics simulations, and biotech research projects.',
    body: `### Dear Great Garden Community,

We are delighted to invite all parents, students, and faculty to our **Annual STEM & Science Olympiad Exhibition** on Friday, October 16th, from 09:00 AM to 03:30 PM in the Franklin Science Pavilion.

#### Highlights of the Day:
- **Robotics Arena**: Live autonomous rover demonstrations by Grade 9-11 robotics teams.
- **Biotechnology Wing**: DNA gel electrophoresis and hydroponic vertical farm showcases.
- **Guest Keynote**: Dr. Evelyn Thorne, Senior Scientist at National Research Council.

Please ensure students arrive in full formal uniform. Complimentary refreshments will be served in the Courtyard at 12:30 PM.

Warm regards,  
**Academic Directorate & STEM Faculty**`,
    category: 'EVENTS',
    authorId: 'emp_jenkins_01',
    authorName: 'Dr. Sarah Jenkins',
    authorRole: 'teacher',
    audienceRule: {
      scopeType: 'CAMPUS',
      campusId: 'campus_tgg_main',
      campusName: 'Main Campus',
      targetRoles: ['parent', 'student', 'teacher', 'school_admin'],
    },
    audienceSnapshot: {
      snapshotId: 'snp_ann_001',
      resolvedAt: '2026-10-01T08:00:00Z',
      totalRecipientCount: 640,
      recipientSummaryByRole: { parent: 310, student: 280, teacher: 42, school_admin: 8 },
      recipients: [],
      resolutionPolicy: 'AT_SEND_TIME',
    },
    priority: 'HIGH',
    status: 'PUBLISHED',
    channels: ['IN_APP', 'PUSH', 'EMAIL'],
    publishAt: '2026-10-01T08:00:00Z',
    expiresAt: '2026-10-20T23:59:59Z',
    attachments: [
      {
        id: 'att_ann_01',
        name: 'Science_Olympiad_Event_Schedule_2026.pdf',
        fileType: 'PDF',
        fileSizeBytes: 1245000,
        url: '/documents/communications/Science_Olympiad_Event_Schedule_2026.pdf',
        uploadedAt: '2026-09-30T14:00:00Z',
        uploadedBy: 'Dr. Sarah Jenkins',
      },
    ],
    multilingualVariants: [
      {
        language: 'ur',
        languageName: 'Urdu',
        title: 'سالانہ سائنس اور روبوٹکس نمائش 2026',
        summary: 'طلباء کے انجینئرنگ اور سائنسی پروجیکٹس کی نمائش کے لیے تمام والدین اور اساتذہ مدعو ہیں۔',
        body: 'تمام والدین اور اساتذہ کو مطلع کیا جاتا ہے کہ فرینکلن سائنس پویلین میں سالانہ سائنس نمائش منعقد ہو رہی ہے۔',
        reviewStatus: 'APPROVED',
        reviewedBy: 'Academic Translation Board',
      },
    ],
    requiresAcknowledgement: false,
    allowReplies: true,
    approvalRequired: true,
    approvedBy: 'Marcus Davies (Director of Administration)',
    approvedAt: '2026-09-30T16:30:00Z',
    stats: {
      totalRecipients: 640,
      deliveredCount: 632,
      readCount: 512,
      acknowledgedCount: 0,
      failedCount: 8,
    },
    createdAt: '2026-09-30T12:00:00Z',
    updatedAt: '2026-10-01T08:00:00Z',
  },
  {
    id: 'ann_002',
    announcementNumber: 'TGG-ANN-2026-000002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    title: 'Updated Campus Uniform & Winter Dress Code Policy',
    summary: 'Official revisions to the seasonal blazer, knitwear, and laboratory safety attire guidelines.',
    body: `### Mandatory Uniform Regulations for Academic Year 2026-2027

Following student welfare and administrative review, the Great Garden School Board has ratified the following updates to our student uniform standards, effective October 15th:

1. **Winter Navy Blazers**: Mandatory for Grades 6 through 12 during morning assemblies and official functions.
2. **Footwear Standards**: Plain black leather oxford or derby shoes without visible athletic logos.
3. **Science Laboratory Apparel**: Knee-length cotton lab coats and anti-fog eye protection are required for all senior chemistry and biology practicals.

Parents may acquire certified uniform sets from the School Exchange Store or accredited campus vendors.

**Acknowledgement Required**: All parents and guardians must acknowledge receipt of this policy notice via the portal by October 12th.`,
    category: 'POLICY',
    authorId: 'usr_admin_01',
    authorName: 'Marcus Davies',
    authorRole: 'school_admin',
    audienceRule: {
      scopeType: 'ALL_ORGANIZATION',
      targetRoles: ['parent', 'student', 'teacher'],
    },
    audienceSnapshot: {
      snapshotId: 'snp_ann_002',
      resolvedAt: '2026-09-28T09:00:00Z',
      totalRecipientCount: 1420,
      recipientSummaryByRole: { parent: 720, student: 610, teacher: 90 },
      recipients: [],
      resolutionPolicy: 'AT_SEND_TIME',
    },
    priority: 'HIGH',
    status: 'PUBLISHED',
    channels: ['IN_APP', 'EMAIL', 'PUSH'],
    publishAt: '2026-09-28T09:00:00Z',
    expiresAt: '2026-12-31T23:59:59Z',
    attachments: [
      {
        id: 'att_ann_02',
        name: 'TGG_Official_Uniform_Code_Handbook_2026.pdf',
        fileType: 'PDF',
        fileSizeBytes: 2180000,
        url: '/documents/communications/TGG_Official_Uniform_Code_Handbook_2026.pdf',
        uploadedAt: '2026-09-27T11:00:00Z',
        uploadedBy: 'Marcus Davies',
      },
    ],
    multilingualVariants: [],
    requiresAcknowledgement: true,
    acknowledgementDeadline: '2026-10-12T23:59:59Z',
    allowReplies: false,
    approvalRequired: true,
    approvedBy: 'Dr. Arthur Vance (Principal)',
    approvedAt: '2026-09-28T08:30:00Z',
    stats: {
      totalRecipients: 1420,
      deliveredCount: 1405,
      readCount: 1180,
      acknowledgedCount: 940,
      failedCount: 15,
    },
    createdAt: '2026-09-27T10:00:00Z',
    updatedAt: '2026-09-28T09:00:00Z',
  },
  {
    id: 'ann_003',
    announcementNumber: 'TGG-ANN-2026-000003',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_junior',
    campusName: 'Junior School Campus',
    title: 'Junior Campus Early Childhood Reading Marathon & Book Fair',
    summary: 'A 5-day reading adventure promoting foundational literacy with guest authors and storytelling sessions.',
    body: `We are excited to launch our Junior School Autumn Book Fair next week in the Primary Media Centre. Each classroom will have designated library hours to explore new children's literature, meet illustrators, and participate in reading challenges.`,
    category: 'ACADEMIC',
    authorId: 'emp_fontaine_02',
    authorName: 'Claire Fontaine',
    authorRole: 'teacher',
    audienceRule: {
      scopeType: 'CAMPUS',
      campusId: 'campus_tgg_junior',
      campusName: 'Junior School Campus',
      targetRoles: ['parent', 'teacher'],
    },
    priority: 'NORMAL',
    status: 'PUBLISHED',
    channels: ['IN_APP', 'EMAIL'],
    publishAt: '2026-10-01T10:00:00Z',
    attachments: [],
    multilingualVariants: [],
    requiresAcknowledgement: false,
    allowReplies: true,
    approvalRequired: false,
    stats: {
      totalRecipients: 420,
      deliveredCount: 418,
      readCount: 340,
      acknowledgedCount: 0,
      failedCount: 2,
    },
    createdAt: '2026-10-01T09:00:00Z',
    updatedAt: '2026-10-01T10:00:00Z',
  },
  {
    id: 'ann_004',
    announcementNumber: 'TGG-ANN-2026-000004',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    title: 'North Gate Substation Electrical Maintenance & Temporary Power Shift',
    summary: 'Standby generators will supply science labs and central servers during the planned municipal feeder upgrade.',
    body: `Please note that facilities engineering will perform scheduled preventive maintenance on the North electrical feeder on Saturday, October 10th from 07:00 to 14:00. Standby Cummins 750kVA generator backup is tested and verified.`,
    category: 'FACILITY',
    authorId: 'usr_admin_01',
    authorName: 'Facilities & Maintenance Team',
    authorRole: 'school_admin',
    audienceRule: {
      scopeType: 'CAMPUS',
      campusId: 'campus_tgg_main',
      targetRoles: ['teacher', 'school_admin'],
    },
    priority: 'NORMAL',
    status: 'SCHEDULED',
    channels: ['IN_APP', 'EMAIL'],
    publishAt: '2026-10-08T08:00:00Z',
    attachments: [],
    multilingualVariants: [],
    requiresAcknowledgement: false,
    allowReplies: false,
    approvalRequired: true,
    approvedBy: 'Marcus Davies',
    approvedAt: '2026-10-01T15:00:00Z',
    stats: {
      totalRecipients: 95,
      deliveredCount: 0,
      readCount: 0,
      acknowledgedCount: 0,
      failedCount: 0,
    },
    createdAt: '2026-10-01T14:00:00Z',
    updatedAt: '2026-10-01T15:00:00Z',
  },
  {
    id: 'ann_005',
    announcementNumber: 'TGG-ANN-2026-000005',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    title: 'Term 1 Mid-Term Examination Timetable & Revision Clinics',
    summary: 'Examination schedules, venue allocations, and after-school teacher tutoring sessions published for Grades 9-12.',
    body: `The Academic Directorate has finalized the Term 1 Mid-Term Examination schedule. All students must report to their assigned examination halls 15 minutes before reading time.`,
    category: 'ACADEMIC',
    authorId: 'emp_jenkins_01',
    authorName: 'Dr. Sarah Jenkins',
    authorRole: 'teacher',
    audienceRule: {
      scopeType: 'GRADE',
      campusId: 'campus_tgg_main',
      gradeLevels: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
      targetRoles: ['student', 'parent', 'teacher'],
    },
    priority: 'HIGH',
    status: 'PENDING_APPROVAL',
    channels: ['IN_APP', 'EMAIL', 'PUSH'],
    publishAt: '2026-10-05T08:00:00Z',
    attachments: [],
    multilingualVariants: [],
    requiresAcknowledgement: true,
    allowReplies: false,
    approvalRequired: true,
    stats: {
      totalRecipients: 580,
      deliveredCount: 0,
      readCount: 0,
      acknowledgedCount: 0,
      failedCount: 0,
    },
    createdAt: '2026-10-01T16:00:00Z',
    updatedAt: '2026-10-01T16:00:00Z',
  },
];

// ============================================================================
// 2. SCHOOL CIRCULARS (TGG-CIR-YYYY-NNNNNN)
// ============================================================================

export const SEED_CIRCULARS: SchoolCircular[] = [
  {
    id: 'cir_001',
    circularNumber: 'TGG-CIR-2026-000001',
    referenceCode: 'TGG/CIR/2026/ACAD-019',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    subject: 'Institutional Directives on Digital Academic Integrity & Generative AI Homework Protocol',
    body: `### THE GREAT GARDEN SCHOOL
#### OFFICE OF ACADEMIC AFFAIRS & BOARD OF DIRECTORS
**CIRCULAR NO: TGG/CIR/2026/ACAD-019**  
**DATE OF ISSUE: October 1, 2026**  
**EFFECTIVE DATE: October 15, 2026**

**TARGET AUDIENCE**: All Faculty, Senior Students (Grades 8–12), Parents & Legal Guardians

---

### 1. PURPOSE & PRINCIPLE
The Great Garden School OS upholds intellectual honesty, personal synthesis, and scholarly discipline as paramount values. With the increasing ubiquity of artificial intelligence tools, this circular establishes binding regulations regarding student research, creative assignments, and examination coursework.

### 2. CORE MANDATES
- **Permissible AI Assistance**: Students may utilize AI assistants exclusively for exploratory topic ideation, bibliographic citation discovery, and syntax validation where expressly authorized by the course instructor in the syllabus rubric.
- **Prohibited Conduct**: Submitting uncredited machine-generated prose, mathematical proofs, computer code, or visual essays as one's authentic original work constitutes academic malpractice under School Statute 14.2.
- **Verification Protocols**: The faculty will employ heuristic verification and oral defense sessions for capstone research projects.

### 3. MANDATORY PARENTAL ACKNOWLEDGEMENT
All guardians of enrolled senior students must log in to the Parent Portal and submit electronic acknowledgement of this protocol prior to Friday, October 16, 2026.

---

*Signed for and on behalf of the Academic Directorate,*  
**Dr. Sarah Jenkins**, Chair of Academic Affairs  
**Dr. Arthur Vance**, Principal & Executive Trustee`,
    summary: 'Binding institutional policy on ethical AI research guidelines, original student authorship, and disciplinary protocols.',
    effectiveDate: '2026-10-15',
    issueDate: '2026-10-01',
    issuerName: 'Dr. Sarah Jenkins & Dr. Arthur Vance',
    issuerTitle: 'Academic Affairs Board & Principal',
    approvalStatus: 'APPROVED',
    approvedBy: 'Dr. Arthur Vance',
    approvedAt: '2026-10-01T08:00:00Z',
    audienceRule: {
      scopeType: 'ALL_ORGANIZATION',
      targetRoles: ['parent', 'student', 'teacher'],
    },
    audienceSnapshot: {
      snapshotId: 'snp_cir_001',
      resolvedAt: '2026-10-01T08:30:00Z',
      totalRecipientCount: 1450,
      recipientSummaryByRole: { parent: 730, student: 620, teacher: 100 },
      recipients: [],
      resolutionPolicy: 'AT_SEND_TIME',
    },
    attachments: [
      {
        id: 'att_cir_01',
        name: 'Official_Circular_TGG_CIR_2026_ACAD_019.pdf',
        fileType: 'PDF',
        fileSizeBytes: 1850000,
        url: '/documents/circulars/Official_Circular_TGG_CIR_2026_ACAD_019.pdf',
        uploadedAt: '2026-10-01T08:00:00Z',
        uploadedBy: 'Dr. Sarah Jenkins',
      },
    ],
    requiresAcknowledgement: true,
    acknowledgementDeadline: '2026-10-16T23:59:59Z',
    expiryDate: '2027-06-30',
    status: 'PUBLISHED',
    multilingualVariants: [
      {
        language: 'ur',
        languageName: 'Urdu',
        title: 'اکیڈمک دیانت اور اے آئی کے رہنما اصولوں سے متعلق سرکولر',
        summary: 'طلباء کے تحقیقی کام اور ہوم ورک میں ڈیجیٹل دیانت کے نفاذ کے لیے احکامات۔',
        body: 'تمام والدین اور طلباء کے لیے ضروری ہے کہ وہ اکیڈمک پالیسی کے احکامات کو پڑھ کر تصدیق کریں۔',
        reviewStatus: 'APPROVED',
        reviewedBy: 'Academic Directorate',
      },
    ],
    stats: {
      totalRecipients: 1450,
      acknowledgedCount: 1080,
      pendingCount: 370,
      readCount: 1290,
    },
    createdAt: '2026-10-01T07:30:00Z',
    updatedAt: '2026-10-01T08:30:00Z',
  },
  {
    id: 'cir_002',
    circularNumber: 'TGG-CIR-2026-000002',
    referenceCode: 'TGG/CIR/2026/FIN-008',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    subject: 'Schedule for Term 2 Fee Invoicing, Sibling Rebates, and Electronic Payment Gateway',
    body: `### THE GREAT GARDEN SCHOOL
#### FINANCE & BURSARY OFFICE
**CIRCULAR NO: TGG/CIR/2026/FIN-008**  
**DATE OF ISSUE: September 25, 2026**  
**EFFECTIVE DATE: October 1, 2026**

**TARGET AUDIENCE**: All Fee Payers, Parents & Legal Guardians

---

Please be advised that Term 2 tuition fee schedules are now accessible via the finance tab of the Parent Portal. Sibling discounts for multi-child families have been automatically reconciled with student records.

Fee invoices must be settled by October 25th to avoid late administrative surcharges. Secure payments may be completed through the online portal via credit card, ACH transfer, or mobile payment gateways.

*Office of the Director of Finance*  
**Marcus Davies**, Director of Finance`,
    summary: 'Term 2 fee payment timelines, auto-reconciled sibling discounts, and online payment methods.',
    effectiveDate: '2026-10-01',
    issueDate: '2026-09-25',
    issuerName: 'Marcus Davies',
    issuerTitle: 'Director of Finance & Operations',
    approvalStatus: 'APPROVED',
    approvedBy: 'Marcus Davies',
    approvedAt: '2026-09-25T11:00:00Z',
    audienceRule: {
      scopeType: 'ALL_ORGANIZATION',
      targetRoles: ['parent'],
    },
    attachments: [],
    requiresAcknowledgement: true,
    acknowledgementDeadline: '2026-10-20T23:59:59Z',
    status: 'PUBLISHED',
    multilingualVariants: [],
    stats: {
      totalRecipients: 730,
      acknowledgedCount: 620,
      pendingCount: 110,
      readCount: 690,
    },
    createdAt: '2026-09-25T10:00:00Z',
    updatedAt: '2026-09-25T11:00:00Z',
  },
  {
    id: 'cir_003',
    circularNumber: 'TGG-CIR-2026-000003',
    referenceCode: 'TGG/CIR/2026/OPS-031',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    subject: 'Campus Traffic Circulation, Morning Drop-off Safety, and Student Pick-up RFID Gates',
    body: `To enhance child pedestrian safety during peak morning rush (07:30 - 08:15 AM), private vehicles must utilize the Western Access Lane. Authorized parent RFID windshield passes are required for designated lane entry.`,
    summary: 'New vehicle traffic flow rules and automated RFID gate pass verification for student pick-up.',
    effectiveDate: '2026-10-05',
    issueDate: '2026-09-28',
    issuerName: 'Arthur Vance',
    issuerTitle: 'Director of Estate & Security',
    approvalStatus: 'APPROVED',
    approvedBy: 'Arthur Vance',
    approvedAt: '2026-09-28T14:00:00Z',
    audienceRule: {
      scopeType: 'CAMPUS',
      campusId: 'campus_tgg_main',
      targetRoles: ['parent', 'teacher'],
    },
    attachments: [],
    requiresAcknowledgement: false,
    status: 'PUBLISHED',
    multilingualVariants: [],
    stats: {
      totalRecipients: 680,
      acknowledgedCount: 0,
      pendingCount: 0,
      readCount: 540,
    },
    createdAt: '2026-09-28T12:00:00Z',
    updatedAt: '2026-09-28T14:00:00Z',
  },
];

// ============================================================================
// 3. EMERGENCY ALERTS (TGG-EMR-YYYY-NNNNNN)
// ============================================================================

export const SEED_EMERGENCY_ALERTS: EmergencyAlert[] = [
  {
    id: 'emr_001',
    alertNumber: 'TGG-EMR-2026-000001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    title: 'Severe Weather Warning: Early Student Dismissal at 01:30 PM',
    message: 'National Weather Service has issued a severe convective storm and flash flood warning for Metropolis County. School buses will depart early at 01:30 PM. All after-school extracurricular sports and tutoring clubs are cancelled for today. Parents picking up children directly should arrive via the East Gate.',
    severity: 'CRITICAL',
    category: 'WEATHER',
    channels: ['IN_APP', 'PUSH', 'SMS', 'EMAIL', 'WHATSAPP'],
    targetAudience: {
      scopeType: 'CAMPUS',
      campusId: 'campus_tgg_main',
      targetRoles: ['parent', 'student', 'teacher', 'school_admin'],
    },
    authorizedBy: 'Dr. Arthur Vance (Principal)',
    authorizedRole: 'principal',
    authorizedAt: '2026-09-22T11:15:00Z',
    dispatchedAt: '2026-09-22T11:18:00Z',
    status: 'STAND_DOWN',
    standDownAt: '2026-09-22T17:00:00Z',
    standDownReason: 'Storm front passed. All students safely unified with guardians or returned home via school transit.',
    standDownBy: 'Dr. Arthur Vance',
    deliveryStats: {
      totalTargeted: 950,
      dispatchedInApp: 950,
      dispatchedPush: 910,
      dispatchedSms: 940,
      dispatchedEmail: 950,
      failures: 4,
    },
    createdAt: '2026-09-22T11:15:00Z',
    updatedAt: '2026-09-22T17:00:00Z',
  },
  {
    id: 'emr_002',
    alertNumber: 'TGG-EMR-2026-000002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    title: 'Water Main Line Rupture: East Wing Classes Relocated to Central Hall',
    message: 'A municipal water supply pipe rupture has temporarily disrupted water service to the East Pavilion classrooms. Facilities teams are repairing the line. Students in Rooms 201-208 have been safely moved to the Central Auditorium and Library. Classes proceed on standard timetable.',
    severity: 'HIGH',
    category: 'FACILITY_SAFETY',
    channels: ['IN_APP', 'PUSH', 'SMS'],
    targetAudience: {
      scopeType: 'CAMPUS',
      campusId: 'campus_tgg_main',
      targetRoles: ['parent', 'teacher'],
    },
    authorizedBy: 'Marcus Davies (Director of Administration)',
    authorizedRole: 'school_admin',
    authorizedAt: '2026-09-29T09:10:00Z',
    dispatchedAt: '2026-09-29T09:12:00Z',
    status: 'DISPATCHED',
    deliveryStats: {
      totalTargeted: 420,
      dispatchedInApp: 420,
      dispatchedPush: 405,
      dispatchedSms: 418,
      dispatchedEmail: 0,
      failures: 2,
    },
    createdAt: '2026-09-29T09:10:00Z',
    updatedAt: '2026-09-29T09:12:00Z',
  },
];

// ============================================================================
// 4. DIRECT & GROUP MESSAGE THREADS
// ============================================================================

export const SEED_MESSAGE_THREADS: MessageThread[] = [
  {
    id: 'th_001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    threadType: 'DIRECT',
    participantIds: ['tch_001', 'usr_parent_01'],
    participants: [
      {
        id: 'tch_001',
        name: 'Dr. Sarah Jenkins',
        role: 'teacher',
        avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
      },
      {
        id: 'usr_parent_01',
        name: 'Amanda Lawrence',
        role: 'parent',
        avatarUrl: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=100&auto=format&fit=crop&q=80',
      },
    ],
    studentContext: {
      studentId: 'stu_10a_001',
      studentName: 'Zainab Lawrence',
      gradeClass: 'Grade 10-A',
    },
    lastMessageSnippet: 'Thank you Dr. Jenkins, Zainab has completed the optical prism calculations for Friday.',
    lastMessageAt: '2026-10-01T14:32:00Z',
    lastMessageSenderId: 'usr_parent_01',
    unreadCountByUser: {
      tch_001: 0,
      usr_parent_01: 0,
    },
    isMutedByUser: {},
    isArchivedByUser: {},
    status: 'ACTIVE',
    createdAt: '2026-09-15T09:00:00Z',
    updatedAt: '2026-10-01T14:32:00Z',
  },
  {
    id: 'th_002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    threadType: 'DIRECT',
    participantIds: ['usr_admin_01', 'usr_parent_01'],
    participants: [
      {
        id: 'usr_admin_01',
        name: 'Marcus Davies',
        role: 'school_admin',
        avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
      },
      {
        id: 'usr_parent_01',
        name: 'Amanda Lawrence',
        role: 'parent',
        avatarUrl: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=100&auto=format&fit=crop&q=80',
      },
    ],
    studentContext: {
      studentId: 'stu_10a_001',
      studentName: 'Zainab Lawrence',
      gradeClass: 'Grade 10-A',
    },
    lastMessageSnippet: 'Your sibling tuition fee waiver has been approved and credited to your account.',
    lastMessageAt: '2026-09-29T11:20:00Z',
    lastMessageSenderId: 'usr_admin_01',
    unreadCountByUser: {
      usr_admin_01: 0,
      usr_parent_01: 0,
    },
    isMutedByUser: {},
    isArchivedByUser: {},
    status: 'ACTIVE',
    createdAt: '2026-09-28T10:00:00Z',
    updatedAt: '2026-09-29T11:20:00Z',
  },
  {
    id: 'th_003',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    threadType: 'GROUP',
    title: 'Grade 10 STEM Faculty & Lab Coordinators',
    groupId: 'grp_001',
    participantIds: ['tch_001', 'tch_004', 'usr_admin_01'],
    participants: [
      { id: 'tch_001', name: 'Dr. Sarah Jenkins', role: 'teacher' },
      { id: 'tch_004', name: 'David Alvarez', role: 'teacher' },
      { id: 'usr_admin_01', name: 'Marcus Davies', role: 'school_admin' },
    ],
    lastMessageSnippet: 'David: The 3D printing build plate calibration is verified for tomorrow morning class.',
    lastMessageAt: '2026-10-01T16:15:00Z',
    lastMessageSenderId: 'tch_004',
    unreadCountByUser: {
      tch_001: 1,
      tch_004: 0,
      usr_admin_01: 0,
    },
    isMutedByUser: {},
    isArchivedByUser: {},
    status: 'ACTIVE',
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-10-01T16:15:00Z',
  },
];

export const SEED_DIRECT_MESSAGES: DirectMessage[] = [
  {
    id: 'msg_001',
    threadId: 'th_001',
    organizationId: 'org_the_great_garden',
    senderId: 'tch_001',
    senderName: 'Dr. Sarah Jenkins',
    senderRole: 'teacher',
    recipientId: 'usr_parent_01',
    body: 'Good morning Mrs. Lawrence. Just wanted to commend Zainab on her outstanding physics lab demonstration yesterday. She exhibited extraordinary analytical precision with the laser wavelength data.',
    attachments: [],
    sentAt: '2026-10-01T11:00:00Z',
    deliveredAt: '2026-10-01T11:01:00Z',
    readAt: '2026-10-01T11:45:00Z',
    status: 'READ',
  },
  {
    id: 'msg_002',
    threadId: 'th_001',
    organizationId: 'org_the_great_garden',
    senderId: 'usr_parent_01',
    senderName: 'Amanda Lawrence',
    senderRole: 'parent',
    recipientId: 'tch_001',
    body: 'Thank you Dr. Jenkins! Zainab was thrilled with the experiment. She spent the evening reviewing the error propagation equations. We truly appreciate your encouragement and mentorship.',
    attachments: [],
    sentAt: '2026-10-01T12:15:00Z',
    deliveredAt: '2026-10-01T12:16:00Z',
    readAt: '2026-10-01T13:00:00Z',
    status: 'READ',
  },
  {
    id: 'msg_003',
    threadId: 'th_001',
    organizationId: 'org_the_great_garden',
    senderId: 'usr_parent_01',
    senderName: 'Amanda Lawrence',
    senderRole: 'parent',
    recipientId: 'tch_001',
    body: 'Thank you Dr. Jenkins, Zainab has completed the optical prism calculations for Friday.',
    attachments: [],
    sentAt: '2026-10-01T14:32:00Z',
    deliveredAt: '2026-10-01T14:33:00Z',
    readAt: '2026-10-01T14:40:00Z',
    status: 'READ',
  },
];

export const SEED_GROUP_MESSAGE_GROUPS: GroupMessageGroup[] = [
  {
    id: 'grp_001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Grade 10 STEM Faculty & Lab Coordinators',
    description: 'Internal teacher collaboration group for curriculum scheduling and science lab practicals.',
    groupType: 'DEPARTMENT',
    ownerId: 'tch_001',
    ownerName: 'Dr. Sarah Jenkins',
    participantIds: ['tch_001', 'tch_004', 'usr_admin_01'],
    moderatorIds: ['tch_001'],
    isLockedForReplies: false,
    createdAt: '2026-09-01T08:00:00Z',
    status: 'ACTIVE',
  },
  {
    id: 'grp_002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Main Campus Parent-Teacher Association (PTA) Council',
    description: 'Executive committee for campus community events, fundraisers and sports tournaments.',
    groupType: 'PARENT',
    ownerId: 'usr_admin_01',
    ownerName: 'Marcus Davies',
    participantIds: ['usr_admin_01', 'usr_parent_01', 'tch_001'],
    moderatorIds: ['usr_admin_01'],
    isLockedForReplies: false,
    createdAt: '2026-08-20T10:00:00Z',
    status: 'ACTIVE',
  },
];

// ============================================================================
// 5. REUSABLE COMMUNICATION TEMPLATES
// ============================================================================

export const SEED_COMMUNICATION_TEMPLATES: CommunicationTemplate[] = [
  {
    id: 'tpl_001',
    organizationId: 'org_the_great_garden',
    code: 'ABSENCE_UNEXCUSED',
    name: 'Unexcused Morning Student Absence Alert',
    category: 'ABSENCE_NOTICE',
    subjectTemplate: 'Attendance Alert: {{studentName}} absent from {{className}} on {{eventDate}}',
    bodyTemplate: 'Dear {{parentName}}, our morning roll-call records indicate that {{studentName}} was not present during home-room attendance today at {{campusName}}. If this absence is planned, please submit an absence excuse note through the Parent Portal.',
    defaultPriority: 'HIGH',
    defaultChannels: ['IN_APP', 'PUSH', 'SMS'],
    allowedVariables: ['studentName', 'parentName', 'className', 'eventDate', 'campusName'],
    multilingualSupported: true,
    createdAt: '2026-01-15T00:00:00Z',
    updatedAt: '2026-01-15T00:00:00Z',
  },
  {
    id: 'tpl_002',
    organizationId: 'org_the_great_garden',
    code: 'WEATHER_CAMPUS_CLOSURE',
    name: 'Severe Weather / Emergency Campus Closure Notice',
    category: 'SCHOOL_CLOSURE',
    subjectTemplate: 'URGENT: {{schoolName}} {{campusName}} Campus Closed on {{eventDate}}',
    bodyTemplate: 'Due to severe weather and local municipal flood advisories, {{campusName}} will remain closed for all students and instructional faculty on {{eventDate}}. Remote digital coursework will be uploaded to the learning portal by 09:00 AM.',
    defaultPriority: 'EMERGENCY',
    defaultChannels: ['IN_APP', 'PUSH', 'SMS', 'EMAIL'],
    allowedVariables: ['schoolName', 'campusName', 'eventDate'],
    multilingualSupported: true,
    createdAt: '2026-01-15T00:00:00Z',
    updatedAt: '2026-01-15T00:00:00Z',
  },
  {
    id: 'tpl_003',
    organizationId: 'org_the_great_garden',
    code: 'PTA_MEETING_INVITE',
    name: 'Term Academic Progress Conference Invitation',
    category: 'PARENT_MEETING',
    subjectTemplate: 'Parent-Teacher Conference Scheduled for {{studentName}} on {{eventDate}}',
    bodyTemplate: 'Dear {{parentName}}, you are invited to discuss {{studentName}}\'s academic development and term performance with {{className}} teachers on {{eventDate}} at {{meetingTime}}. Please confirm your appointment slot in the portal.',
    defaultPriority: 'NORMAL',
    defaultChannels: ['IN_APP', 'EMAIL'],
    allowedVariables: ['parentName', 'studentName', 'className', 'eventDate', 'meetingTime'],
    multilingualSupported: false,
    createdAt: '2026-02-10T00:00:00Z',
    updatedAt: '2026-02-10T00:00:00Z',
  },
  {
    id: 'tpl_004',
    organizationId: 'org_the_great_garden',
    code: 'TRANSPORT_DELAY',
    name: 'School Transit Vehicle Mechanical Delay Alert',
    category: 'TRANSPORT_DISRUPTION',
    subjectTemplate: 'Transit Update: Route {{sectionName}} Experiencing {{meetingTime}} Delay',
    bodyTemplate: 'Attention Parents: School bus serving Route {{sectionName}} is delayed by approximately {{meetingTime}} due to traffic diversion. Students remain safe under vehicle supervisor care.',
    defaultPriority: 'URGENT',
    defaultChannels: ['IN_APP', 'PUSH', 'SMS'],
    allowedVariables: ['sectionName', 'meetingTime'],
    multilingualSupported: true,
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
  },
];

// ============================================================================
// 6. COMMUNICATION DELIVERIES & ACKNOWLEDGEMENTS
// ============================================================================

export const SEED_DELIVERIES: CommunicationDelivery[] = [
  {
    id: 'del_001',
    idempotencyKey: 'ann_001_usr_parent_01_IN_APP',
    communicationId: 'ann_001',
    communicationNumber: 'TGG-ANN-2026-000001',
    communicationType: 'ANNOUNCEMENT',
    organizationId: 'org_the_great_garden',
    recipientId: 'usr_parent_01',
    recipientName: 'Amanda Lawrence',
    recipientRole: 'parent',
    channel: 'IN_APP',
    state: 'READ',
    queuedAt: '2026-10-01T08:00:00Z',
    sentAt: '2026-10-01T08:00:05Z',
    deliveredAt: '2026-10-01T08:00:10Z',
    openedAt: '2026-10-01T08:45:00Z',
    readAt: '2026-10-01T08:45:00Z',
    retryCount: 0,
  },
  {
    id: 'del_002',
    idempotencyKey: 'ann_001_usr_parent_01_EMAIL',
    communicationId: 'ann_001',
    communicationNumber: 'TGG-ANN-2026-000001',
    communicationType: 'ANNOUNCEMENT',
    organizationId: 'org_the_great_garden',
    recipientId: 'usr_parent_01',
    recipientName: 'Amanda Lawrence',
    recipientRole: 'parent',
    channel: 'EMAIL',
    state: 'DELIVERED',
    queuedAt: '2026-10-01T08:00:00Z',
    sentAt: '2026-10-01T08:00:20Z',
    deliveredAt: '2026-10-01T08:00:45Z',
    providerReference: 'SES-MSG-992184',
    retryCount: 0,
  },
  {
    id: 'del_003',
    idempotencyKey: 'cir_001_usr_parent_01_IN_APP',
    communicationId: 'cir_001',
    communicationNumber: 'TGG-CIR-2026-000001',
    communicationType: 'CIRCULAR',
    organizationId: 'org_the_great_garden',
    recipientId: 'usr_parent_01',
    recipientName: 'Amanda Lawrence',
    recipientRole: 'parent',
    channel: 'IN_APP',
    state: 'READ',
    queuedAt: '2026-10-01T08:30:00Z',
    sentAt: '2026-10-01T08:30:02Z',
    deliveredAt: '2026-10-01T08:30:05Z',
    openedAt: '2026-10-01T09:15:00Z',
    readAt: '2026-10-01T09:15:00Z',
    retryCount: 0,
  },
  {
    id: 'del_004',
    idempotencyKey: 'emr_001_usr_parent_01_SMS',
    communicationId: 'emr_001',
    communicationNumber: 'TGG-EMR-2026-000001',
    communicationType: 'EMERGENCY_ALERT',
    organizationId: 'org_the_great_garden',
    recipientId: 'usr_parent_01',
    recipientName: 'Amanda Lawrence',
    recipientRole: 'parent',
    channel: 'SMS',
    state: 'DELIVERED',
    queuedAt: '2026-09-22T11:15:00Z',
    sentAt: '2026-09-22T11:15:10Z',
    deliveredAt: '2026-09-22T11:15:25Z',
    providerReference: 'TWILIO-SM-88194',
    retryCount: 0,
  },
];

export const SEED_ACKNOWLEDGEMENTS: CommunicationAcknowledgement[] = [
  {
    id: 'ack_001',
    communicationId: 'cir_001',
    communicationNumber: 'TGG-CIR-2026-000001',
    communicationTitle: 'Institutional Directives on Digital Academic Integrity & Generative AI Homework Protocol',
    communicationType: 'CIRCULAR',
    organizationId: 'org_the_great_garden',
    recipientId: 'usr_parent_01',
    recipientName: 'Amanda Lawrence',
    recipientRole: 'parent',
    studentName: 'Zainab Lawrence',
    isRequired: true,
    isAcknowledged: true,
    acknowledgedAt: '2026-10-01T09:20:00Z',
    acknowledgedBy: 'Amanda Lawrence (Mother)',
    responseNote: 'Reviewed and discussed with Zainab. We fully support original inquiry and scholarly ethics.',
    dueDate: '2026-10-16T23:59:59Z',
    isOverdue: false,
    reminderSentCount: 0,
  },
  {
    id: 'ack_002',
    communicationId: 'ann_002',
    communicationNumber: 'TGG-ANN-2026-000002',
    communicationTitle: 'Updated Campus Uniform & Winter Dress Code Policy',
    communicationType: 'ANNOUNCEMENT',
    organizationId: 'org_the_great_garden',
    recipientId: 'usr_parent_01',
    recipientName: 'Amanda Lawrence',
    recipientRole: 'parent',
    studentName: 'Zainab Lawrence',
    isRequired: true,
    isAcknowledged: true,
    acknowledgedAt: '2026-09-28T14:10:00Z',
    acknowledgedBy: 'Amanda Lawrence',
    dueDate: '2026-10-12T23:59:59Z',
    isOverdue: false,
    reminderSentCount: 0,
  },
];

// ============================================================================
// 7. INSTITUTIONAL COMMUNICATION SETTINGS
// ============================================================================

export const SEED_COMMUNICATION_SETTINGS: CommunicationSettings = {
  organizationId: 'org_the_great_garden',
  requireApprovalForSchoolWide: true,
  requireDualApprovalForEmergency: false,
  minimumAudienceForApproval: 500,
  rateLimitPerUserPerHour: 20,
  broadcastHourlyCap: 5000,
  enableSmsChannel: true,
  enableWhatsAppChannel: true,
  enableEmailChannel: true,
  retentionDaysDirectMessages: 365,
  retentionDaysAnnouncements: 1095, // 3 years
  defaultSendTimeAudienceResolution: true,
  allowedLanguages: ['en', 'ur', 'ar'],
  updatedAt: '2026-01-01T00:00:00Z',
  updatedBy: 'System Administrator',
};
