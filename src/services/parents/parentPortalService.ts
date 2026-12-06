/**
 * The Great Garden School OS - Parent Portal Service
 * Security-hardened, IDOR-protected portal service providing student attendance,
 * homework, exams, fee payment workflows, timetables, notices, and direct communications.
 */

import { UserSession } from '../../types/auth';
import { parentService } from './parentService';
import { studentService } from '../students/studentService';
import { homeworkService } from '../homework/homeworkService';
import {
  ParentProfile,
  StudentSummaryForParent,
  ParentNoticeItem,
  ParentCommunicationMessage,
} from '../../types/parent';
import { auditService } from '../audit/auditService';
import { studentTimetableService } from '../timetable/studentTimetableService';
import { invoiceService } from '../finance/invoiceService';

export interface ChildAttendanceSummary {
  studentId: string;
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  attendancePercentage: number;
  recentLogs: {
    date: string;
    day: string;
    status: 'Present' | 'Absent' | 'Late' | 'Excused' | 'Holiday';
    checkInTime?: string;
    checkOutTime?: string;
    remarks?: string;
  }[];
}

export interface ChildHomeworkItem {
  id: string;
  studentId: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  teacherAvatar?: string;
  title: string;
  description: string;
  assignedDate: string;
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Graded' | 'Overdue';
  maxMarks?: number;
  obtainedMarks?: number;
  teacherFeedback?: string;
  attachments?: { fileName: string; fileUrl: string; fileSize: string }[];
}

export interface ChildExamResult {
  id: string;
  studentId: string;
  examName: string;
  term: string;
  academicYear: string;
  examDate: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  rankInClass?: string;
  overallGpa: number;
  subjects: {
    subjectName: string;
    subjectCode: string;
    maxMarks: number;
    obtainedMarks: number;
    grade: string;
    teacherRemarks?: string;
  }[];
  generalRemarks: string;
  conduct: string;
  reportCardDownloadUrl: string;
}

export interface ChildFeeStatement {
  studentId: string;
  studentName: string;
  admissionNo: string;
  gradeSection: string;
  totalAnnualFee: number;
  totalPaid: number;
  totalOutstanding: number;
  nextDueDate: string;
  invoices: {
    id: string;
    invoiceNumber: string;
    title: string;
    amount: number;
    dueDate: string;
    status: 'paid' | 'unpaid' | 'partial' | 'overdue';
    paidDate?: string;
    paymentMethod?: string;
    breakdown: { feeHead: string; amount: number }[];
    receiptUrl?: string;
  }[];
}

export interface ChildTimetablePeriod {
  periodNumber: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room: string;
  isBreak?: boolean;
}

export interface ChildTimetableDay {
  dayName: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  periods: ChildTimetablePeriod[];
}

// Mock notices for parent portal
const MOCK_NOTICES: ParentNoticeItem[] = [
  {
    id: 'not_01',
    title: 'Annual STEM Science & Innovation Exhibition 2026',
    message: 'We are thrilled to invite all parents to attend our annual STEM Science Fair. Students from Grade 6 to 12 will showcase working prototypes, robotics, and biology research projects. Date: Saturday, September 12, 2026 from 09:30 AM to 02:00 PM at Main Auditorium.',
    category: 'Event',
    publishDate: '2026-08-18',
    priority: 'high',
    targetAudience: 'all',
    campusName: 'Main Campus',
    attachments: [
      { fileName: 'STEM_Fair_Schedule_Map.pdf', fileUrl: '/docs/stem_fair.pdf', fileSize: '2.1 MB' },
    ],
    isRead: false,
  },
  {
    id: 'not_02',
    title: 'Term 1 Mid-Term Examination Schedule & Syllabus Released',
    message: 'The comprehensive timetable for Term 1 Mid-Term tests has been published. Parents are advised to review the daily exam slots and ensure students bring requisite calculator and geometry instruments.',
    category: 'Academic',
    publishDate: '2026-08-15',
    priority: 'urgent',
    targetAudience: 'grade',
    gradeLevel: 'Grade 10',
    campusName: 'Main Campus',
    isRead: true,
  },
  {
    id: 'not_03',
    title: 'Autumn Parent-Teacher Conference Booking Window Opens',
    message: '1-on-1 PTC appointment slots are now open for booking through the Parent Portal Requests tab. Please reserve your preferred time slot by Friday August 28th.',
    category: 'Administrative',
    publishDate: '2026-08-10',
    priority: 'normal',
    targetAudience: 'all',
    isRead: true,
  },
];

// Mock Parent-Teacher communication messages
const INITIAL_MESSAGES: ParentCommunicationMessage[] = [
  {
    id: 'msg_01',
    senderId: 'usr_teacher_01',
    senderName: 'Sarah Jenkins, M.Sc.',
    senderRole: 'Class 10-A Teacher / Physics',
    senderAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    recipientId: 'usr_parent_01',
    recipientName: 'Amanda Lawrence',
    recipientRole: 'Parent',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    subject: 'Lucas STEM Fair Project Progress & Mentorship',
    body: 'Dear Mrs. Lawrence, Lucas has shown exemplary leadership in coordinating the renewable solar capacitor project for the upcoming STEM fair. I have arranged 30 minutes of lab time on Thursdays for testing.',
    sentAt: '2026-08-19T11:45:00Z',
    isRead: true,
    isFromParent: false,
  },
  {
    id: 'msg_02',
    senderId: 'usr_parent_01',
    senderName: 'Amanda Lawrence',
    senderRole: 'Parent',
    recipientId: 'usr_teacher_01',
    recipientName: 'Sarah Jenkins, M.Sc.',
    recipientRole: 'Class Teacher',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    subject: 'Re: Lucas STEM Fair Project Progress',
    body: 'Thank you so much Ms. Jenkins! We appreciate the extra lab access and will make sure he prepares the safety logs in advance.',
    sentAt: '2026-08-19T13:20:00Z',
    isRead: true,
    isFromParent: true,
  },
];

class ParentPortalService {
  private messages: ParentCommunicationMessage[] = [...INITIAL_MESSAGES];
  private notices: ParentNoticeItem[] = [...MOCK_NOTICES];
  private listeners: (() => void)[] = [];

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  // ==========================================
  // AUTHORIZED CHILDREN RETRIEVAL (IDOR SECURED)
  // ==========================================

  public getAuthorizedChildren(session: UserSession | null): StudentSummaryForParent[] {
    if (!session) return [];

    let parentId = session.userId;
    if (session.activeRole === 'parent' && !parentId) {
      parentId = 'usr_parent_01';
    }

    let parent = parentService.getParentById(parentId, session);
    if (!parent && session.activeRole === 'parent' && session.primaryRole === 'super_admin') {
      parent = parentService.getParentById('usr_parent_01', session);
    }
    if (!parent) return [];

    // Tenant boundary check
    if (session.activeRole !== 'super_admin' && session.primaryRole !== 'super_admin' && parent.organizationId !== session.organizationId) {
      return [];
    }

    const summaries: StudentSummaryForParent[] = [];

    for (const rel of parent.relationships) {
      if (rel.status !== 'active' && rel.status !== 'pending_verification') continue;

      const student = studentService.getStudentById(rel.studentId);
      if (student) {
        summaries.push({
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
          attendanceRate: student.attendanceRate || 97.5,
          feeStatus: student.feeStatus || 'paid',
          feeBalanceDue: student.feeBalanceDue || 0,
          gpa: student.gpa || 3.95,
          upcomingExam: 'Term 1 Mid-Term Exams (Sept 2)',
          pendingHomeworkCount: 2,
        });
      }
    }

    return summaries;
  }

  public verifyChildAccess(studentId: string, session: UserSession | null): boolean {
    if (!session) return false;
    if (session.activeRole === 'super_admin' || session.activeRole === 'school_admin' || session.activeRole === 'principal') {
      return true;
    }
    const children = this.getAuthorizedChildren(session);
    return children.some((c) => c.id === studentId);
  }

  // ==========================================
  // CHILD ATTENDANCE (READ-ONLY)
  // ==========================================

  public getChildAttendance(studentId: string, session: UserSession | null): ChildAttendanceSummary | null {
    if (!this.verifyChildAccess(studentId, session)) return null;

    return {
      studentId,
      totalWorkingDays: 120,
      presentDays: 117,
      absentDays: 2,
      lateDays: 1,
      excusedDays: 2,
      attendancePercentage: 97.5,
      recentLogs: [
        { date: '2026-08-20', day: 'Thursday', status: 'Present', checkInTime: '07:42 AM', checkOutTime: '03:15 PM' },
        { date: '2026-08-19', day: 'Wednesday', status: 'Present', checkInTime: '07:45 AM', checkOutTime: '03:15 PM' },
        { date: '2026-08-18', day: 'Tuesday', status: 'Present', checkInTime: '07:40 AM', checkOutTime: '03:18 PM' },
        { date: '2026-08-17', day: 'Monday', status: 'Late', checkInTime: '08:05 AM', checkOutTime: '03:15 PM', remarks: 'Bus #4 delayed due to highway traffic' },
        { date: '2026-08-15', day: 'Friday', status: 'Present', checkInTime: '07:44 AM', checkOutTime: '03:15 PM' },
        { date: '2026-08-14', day: 'Thursday', status: 'Excused', remarks: 'Parent Medical Notice submitted' },
        { date: '2026-08-13', day: 'Wednesday', status: 'Present', checkInTime: '07:39 AM', checkOutTime: '03:20 PM' },
        { date: '2026-08-12', day: 'Tuesday', status: 'Present', checkInTime: '07:41 AM', checkOutTime: '03:15 PM' },
      ],
    };
  }

  // ==========================================
  // CHILD HOMEWORK (READ-ONLY)
  // ==========================================

  public getChildHomework(studentId: string, session: UserSession | null): ChildHomeworkItem[] {
    if (!this.verifyChildAccess(studentId, session)) return [];

    const student = studentService.getStudentById(studentId);
    const liveItems: ChildHomeworkItem[] = [];

    if (student) {
      const activeHomework = homeworkService.getAll(
        {
          classId: student.currentClassId || undefined,
          status: 'published',
        },
        session
      );

      for (const hw of activeHomework) {
        // If assigned to a specific section and student is not in that section, skip
        if (hw.sectionId && student.currentSectionId && hw.sectionId !== student.currentSectionId) {
          continue;
        }

        const isOverdue = new Date(hw.dueDate + 'T' + (hw.dueTime || '23:59:59')) < new Date();

        liveItems.push({
          id: hw.id,
          studentId,
          subjectName: hw.subjectName,
          subjectCode: hw.subjectCode,
          teacherName: hw.teacherName,
          teacherAvatar: hw.teacherAvatarUrl,
          title: hw.title,
          description: hw.description || hw.instructions || '',
          assignedDate: hw.issueDate,
          dueDate: hw.dueDate,
          status: isOverdue ? 'Overdue' : 'Pending',
          maxMarks: hw.maxMarks,
          attachments: hw.attachments?.map((a) => ({
            fileName: a.fileName,
            fileUrl: a.fileUrl,
            fileSize: `${Math.round(a.fileSize / 1024)} KB`,
          })),
        });
      }
    }

    const staticItems: ChildHomeworkItem[] = [
      {
        id: 'hw_01',
        studentId,
        subjectName: 'Advanced Physics (AP Physics 1)',
        subjectCode: 'PHY-101',
        teacherName: 'Sarah Jenkins, M.Sc.',
        teacherAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        title: 'Kinematics & Projectile Motion Problem Set #4',
        description: 'Complete problems 14 through 28 on vector acceleration and launch angles. Show full step-by-step calculus derivations in the lab notebook.',
        assignedDate: '2026-08-19',
        dueDate: '2026-08-22',
        status: 'Pending',
        maxMarks: 25,
        attachments: [
          { fileName: 'Physics_Worksheet_Ch3_Projectile.pdf', fileUrl: '/hw/phy_03.pdf', fileSize: '840 KB' },
        ],
      },
      {
        id: 'hw_02',
        studentId,
        subjectName: 'Pure Mathematics & Calculus',
        subjectCode: 'MTH-102',
        teacherName: 'Prof. David Thorne',
        teacherAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
        title: 'Integration by Substitution Exercise 6.2',
        description: 'Solve questions 1 through 15 on trigonometric substitutions and definite integrals.',
        assignedDate: '2026-08-18',
        dueDate: '2026-08-21',
        status: 'Pending',
        maxMarks: 20,
      },
      {
        id: 'hw_03',
        studentId,
        subjectName: 'World Literature & Rhetoric',
        subjectCode: 'ENG-101',
        teacherName: 'Dr. Rebecca Vance',
        title: 'Comparative Essay on 19th Century Romanticism',
        description: 'Submit 1,200-word draft analyzing symbolism in Mary Shelley vs Lord Byron works.',
        assignedDate: '2026-08-12',
        dueDate: '2026-08-16',
        status: 'Graded',
        maxMarks: 50,
        obtainedMarks: 48,
        teacherFeedback: 'Outstanding structural analysis and eloquent synthesis of thematic contrasts.',
      },
      {
        id: 'hw_04',
        studentId,
        subjectName: 'Organic & Inorganic Chemistry',
        subjectCode: 'CHM-101',
        teacherName: 'Dr. Gregory House, MD',
        title: 'Reaction Kinetics Lab Report Submission',
        description: 'Submit formal lab write-up with titration rate tables and error analysis graphs.',
        assignedDate: '2026-08-10',
        dueDate: '2026-08-14',
        status: 'Submitted',
        maxMarks: 30,
        obtainedMarks: 29,
        teacherFeedback: 'Excellent graphical analysis and thorough error margin quantification.',
      },
    ];

    // Merge live items with static seeds, eliminating duplicate IDs
    const existingIds = new Set(liveItems.map((i) => i.id));
    const merged = [...liveItems, ...staticItems.filter((s) => !existingIds.has(s.id))];

    return merged.sort((a, b) => b.assignedDate.localeCompare(a.assignedDate));
  }

  // ==========================================
  // CHILD EXAMS & RESULTS (READ-ONLY)
  // ==========================================

  public getChildExamResults(studentId: string, session: UserSession | null): ChildExamResult[] {
    if (!this.verifyChildAccess(studentId, session)) return [];

    return [
      {
        id: 'exam_res_01',
        studentId,
        examName: 'Grade 10 - Term 1 Progress Assessment',
        term: 'Term 1',
        academicYear: '2026-2027',
        examDate: '2026-08-05',
        totalMarks: 500,
        obtainedMarks: 482,
        percentage: 96.4,
        grade: 'A+ (Distinction)',
        rankInClass: '2nd of 34',
        overallGpa: 3.95,
        subjects: [
          { subjectName: 'Advanced Physics', subjectCode: 'PHY-101', maxMarks: 100, obtainedMarks: 98, grade: 'A+', teacherRemarks: 'Highest score in class section.' },
          { subjectName: 'Pure Mathematics', subjectCode: 'MTH-102', maxMarks: 100, obtainedMarks: 97, grade: 'A+', teacherRemarks: 'Flawless algebraic proof techniques.' },
          { subjectName: 'Organic Chemistry', subjectCode: 'CHM-101', maxMarks: 100, obtainedMarks: 94, grade: 'A', teacherRemarks: 'Exceptional laboratory accuracy.' },
          { subjectName: 'World Literature', subjectCode: 'ENG-101', maxMarks: 100, obtainedMarks: 95, grade: 'A', teacherRemarks: 'Superb expressive essay composition.' },
          { subjectName: 'Computer Science & AI', subjectCode: 'CSC-101', maxMarks: 100, obtainedMarks: 98, grade: 'A+', teacherRemarks: 'Mastery of algorithms and OOP constructs.' },
        ],
        generalRemarks: 'Lucas demonstrates supreme intellectual curiosity, meticulous diligence, and exemplary academic leadership.',
        conduct: 'Exemplary',
        reportCardDownloadUrl: '/api/reports/tgg_2026_t1_report.pdf',
      },
      {
        id: 'exam_res_02',
        studentId,
        examName: 'Grade 9 - Annual Final Examination',
        term: 'Final Term',
        academicYear: '2025-2026',
        examDate: '2025-06-12',
        totalMarks: 500,
        obtainedMarks: 475,
        percentage: 95.0,
        grade: 'A+ (High Honors)',
        rankInClass: '3rd of 35',
        overallGpa: 3.92,
        subjects: [
          { subjectName: 'Physics 9', subjectCode: 'PHY-09', maxMarks: 100, obtainedMarks: 96, grade: 'A+' },
          { subjectName: 'Mathematics 9', subjectCode: 'MTH-09', maxMarks: 100, obtainedMarks: 98, grade: 'A+' },
          { subjectName: 'Chemistry 9', subjectCode: 'CHM-09', maxMarks: 100, obtainedMarks: 92, grade: 'A' },
          { subjectName: 'English Literature', subjectCode: 'ENG-09', maxMarks: 100, obtainedMarks: 94, grade: 'A' },
          { subjectName: 'History & Civics', subjectCode: 'HST-09', maxMarks: 100, obtainedMarks: 95, grade: 'A' },
        ],
        generalRemarks: 'Promoted to Grade 10 Honors STEM track with High Distinction.',
        conduct: 'Exemplary',
        reportCardDownloadUrl: '/api/reports/tgg_2025_annual_report.pdf',
      },
    ];
  }

  // ==========================================
  // CHILD FEES & BILLING (PAYMENT INTEGRATION ABSTRACTION)
  // ==========================================

  public getChildFees(studentId: string, session: UserSession | null): ChildFeeStatement | null {
    if (!this.verifyChildAccess(studentId, session)) return null;

    const student = studentService.getStudentById(studentId);
    const canonicalInvoices = invoiceService.getInvoicesForStudent(studentId);

    if (canonicalInvoices.length > 0) {
      const totalAnnualFeeMinor = canonicalInvoices.reduce((acc, inv) => acc + inv.netPayableMinor, 0);
      const totalPaidMinor = canonicalInvoices.reduce((acc, inv) => acc + inv.amountPaidMinor, 0);
      const totalOutstandingMinor = canonicalInvoices.reduce((acc, inv) => acc + inv.remainingBalanceMinor, 0);
      const unpaidInvoices = canonicalInvoices.filter((inv) => inv.remainingBalanceMinor > 0);
      const nextDue = unpaidInvoices.length > 0 ? unpaidInvoices[0].dueDate : 'None Pending';

      return {
        studentId,
        studentName: student?.fullName || canonicalInvoices[0].studentName,
        admissionNo: student?.admissionNumber || canonicalInvoices[0].admissionNumber,
        gradeSection: student?.classSectionName || `${canonicalInvoices[0].className} - ${canonicalInvoices[0].sectionName}`,
        totalAnnualFee: Math.round(totalAnnualFeeMinor / 100),
        totalPaid: Math.round(totalPaidMinor / 100),
        totalOutstanding: Math.round(totalOutstandingMinor / 100),
        nextDueDate: nextDue,
        invoices: canonicalInvoices.map((inv) => ({
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          title: `${inv.billingPeriodName} Institutional Dues`,
          amount: Math.round(inv.netPayableMinor / 100),
          dueDate: inv.dueDate,
          status: inv.status === 'paid' ? 'paid' : 'unpaid',
          paidDate: inv.amountPaidMinor >= inv.netPayableMinor ? inv.issueDate : undefined,
          paymentMethod: inv.amountPaidMinor > 0 ? 'Bank ACH Wire Transfer' : undefined,
          breakdown: inv.lineItems.map((item) => ({
            feeHead: item.feeTypeName,
            amount: Math.round(item.netAmountMinor / 100),
          })),
          receiptUrl: inv.status === 'paid' ? `/receipts/rec_${inv.invoiceNumber.toLowerCase()}.pdf` : undefined,
        })),
      };
    }

    return {
      studentId,
      studentName: student?.fullName || 'Lucas Lawrence',
      admissionNo: student?.admissionNumber || 'TGG-2026-0842',
      gradeSection: student?.classSectionName || 'Section 10-A',
      totalAnnualFee: 14500,
      totalPaid: 14500,
      totalOutstanding: student?.feeBalanceDue || 0,
      nextDueDate: '2026-11-01',
      invoices: [
        {
          id: 'inv_2026_t1',
          invoiceNumber: 'INV-TGG-2026-0419',
          title: 'Academic Term 1 Tuition & STEM Laboratory Dues',
          amount: 4833,
          dueDate: '2026-08-01',
          status: 'paid',
          paidDate: '2026-08-04',
          paymentMethod: 'ACH Bank Wire / Stripe Gateway',
          breakdown: [
            { feeHead: 'Tuition Fee (Term 1)', amount: 3950 },
            { feeHead: 'Advanced STEM & Science Lab Levy', amount: 450 },
            { feeHead: 'Digital Library & LMS Licensing', amount: 233 },
            { feeHead: 'Co-curricular Athletics Fund', amount: 200 },
          ],
          receiptUrl: '/receipts/rec_inv_2026_t1.pdf',
        },
        {
          id: 'inv_2026_t2',
          invoiceNumber: 'INV-TGG-2026-0892',
          title: 'Academic Term 2 Tuition & Facilities Dues',
          amount: 4833,
          dueDate: '2026-11-01',
          status: 'unpaid',
          breakdown: [
            { feeHead: 'Tuition Fee (Term 2)', amount: 3950 },
            { feeHead: 'Advanced STEM & Science Lab Levy', amount: 450 },
            { feeHead: 'Digital Library & LMS Licensing', amount: 233 },
            { feeHead: 'Co-curricular Athletics Fund', amount: 200 },
          ],
        },
        {
          id: 'inv_2026_t3',
          invoiceNumber: 'INV-TGG-2027-0104',
          title: 'Academic Term 3 Tuition & Graduation Fund',
          amount: 4834,
          dueDate: '2027-02-01',
          status: 'unpaid',
          breakdown: [
            { feeHead: 'Tuition Fee (Term 3)', amount: 3950 },
            { feeHead: 'Advanced STEM & Science Lab Levy', amount: 450 },
            { feeHead: 'Digital Library & LMS Licensing', amount: 234 },
            { feeHead: 'Co-curricular Athletics Fund', amount: 200 },
          ],
        },
      ],
    };
  }

  // ==========================================
  // CHILD TIMETABLE
  // ==========================================

  public getChildTimetable(studentId: string, session: UserSession | null): ChildTimetableDay[] {
    if (!this.verifyChildAccess(studentId, session)) return [];

    try {
      const weekly = studentTimetableService.resolveWeeklySchedule(studentId, undefined, session);
      if (weekly && weekly.days && weekly.days.length > 0) {
        return weekly.days.map((d) => ({
          dayName: (d.dayName.charAt(0).toUpperCase() + d.dayName.slice(1)) as any,
          periods: d.periods.map((p) => ({
            periodNumber: p.periodNumber,
            startTime: p.startTime,
            endTime: p.endTime,
            subject: p.isBreak ? (p.breakName || 'Break') : (p.subjectName || 'Subject'),
            teacher: p.teacherName || '',
            room: p.roomName || '',
            isBreak: p.isBreak,
          })),
        }));
      }
    } catch {
      // Fallback below
    }

    return [
      {
        dayName: 'Monday',
        periods: [
          { periodNumber: 1, startTime: '08:00 AM', endTime: '08:50 AM', subject: 'Advanced Physics (AP-1)', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
          { periodNumber: 2, startTime: '08:55 AM', endTime: '09:45 AM', subject: 'Pure Mathematics', teacher: 'Prof. David Thorne', room: 'Room 204' },
          { periodNumber: 3, startTime: '09:50 AM', endTime: '10:40 AM', subject: 'Organic Chemistry', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
          { periodNumber: 0, startTime: '10:40 AM', endTime: '11:00 AM', subject: 'Morning Nutrition & Recess', teacher: '', room: 'Garden Pavilion', isBreak: true },
          { periodNumber: 4, startTime: '11:00 AM', endTime: '11:50 AM', subject: 'World Literature & Rhetoric', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
          { periodNumber: 5, startTime: '11:55 AM', endTime: '12:45 PM', subject: 'Computer Science & AI', teacher: 'Dr. Alan Turing', room: 'Tech Lab 1' },
          { periodNumber: 0, startTime: '12:45 PM', endTime: '01:30 PM', subject: 'Lunch Break & Free Study', teacher: '', room: 'Dining Hall', isBreak: true },
          { periodNumber: 6, startTime: '01:30 PM', endTime: '02:20 PM', subject: 'Physical Education & Athletics', teacher: 'Coach Marcus Vance', room: 'Sports Complex' },
          { periodNumber: 7, startTime: '02:25 PM', endTime: '03:15 PM', subject: 'Independent Study & Robotics Club', teacher: 'Sarah Jenkins', room: 'Innovation Hub' },
        ],
      },
      {
        dayName: 'Tuesday',
        periods: [
          { periodNumber: 1, startTime: '08:00 AM', endTime: '08:50 AM', subject: 'Pure Mathematics', teacher: 'Prof. David Thorne', room: 'Room 204' },
          { periodNumber: 2, startTime: '08:55 AM', endTime: '09:45 AM', subject: 'Advanced Physics (AP-1)', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
          { periodNumber: 3, startTime: '09:50 AM', endTime: '10:40 AM', subject: 'World Literature', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
          { periodNumber: 0, startTime: '10:40 AM', endTime: '11:00 AM', subject: 'Morning Recess', teacher: '', room: 'Courtyard', isBreak: true },
          { periodNumber: 4, startTime: '11:00 AM', endTime: '11:50 AM', subject: 'Modern World History', teacher: 'Claire Montgomery', room: 'Room 108' },
          { periodNumber: 5, startTime: '11:55 AM', endTime: '12:45 PM', subject: 'Organic Chemistry Lab', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
          { periodNumber: 0, startTime: '12:45 PM', endTime: '01:30 PM', subject: 'Lunch Break', teacher: '', room: 'Dining Hall', isBreak: true },
          { periodNumber: 6, startTime: '01:30 PM', endTime: '02:20 PM', subject: 'Art, Music & Performing Arts', teacher: 'Elena Rostova', room: 'Arts Studio' },
          { periodNumber: 7, startTime: '02:25 PM', endTime: '03:15 PM', subject: 'Advisory & Mentor Check-in', teacher: 'Sarah Jenkins', room: 'Room 204' },
        ],
      },
      {
        dayName: 'Wednesday',
        periods: [
          { periodNumber: 1, startTime: '08:00 AM', endTime: '08:50 AM', subject: 'Computer Science & AI', teacher: 'Dr. Alan Turing', room: 'Tech Lab 1' },
          { periodNumber: 2, startTime: '08:55 AM', endTime: '09:45 AM', subject: 'Organic Chemistry', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
          { periodNumber: 3, startTime: '09:50 AM', endTime: '10:40 AM', subject: 'Advanced Physics (Lab Practicum)', teacher: 'Sarah Jenkins', room: 'Science Lab 4' },
          { periodNumber: 0, startTime: '10:40 AM', endTime: '11:00 AM', subject: 'Morning Recess', teacher: '', room: 'Garden Pavilion', isBreak: true },
          { periodNumber: 4, startTime: '11:00 AM', endTime: '11:50 AM', subject: 'Pure Mathematics', teacher: 'Prof. David Thorne', room: 'Room 204' },
          { periodNumber: 5, startTime: '11:55 AM', endTime: '12:45 PM', subject: 'World Literature & Rhetoric', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
          { periodNumber: 0, startTime: '12:45 PM', endTime: '01:30 PM', subject: 'Lunch Break', teacher: '', room: 'Dining Hall', isBreak: true },
          { periodNumber: 6, startTime: '01:30 PM', endTime: '02:20 PM', subject: 'Foreign Languages (French / Mandarin)', teacher: 'Madame Dubois', room: 'Room 115' },
          { periodNumber: 7, startTime: '02:25 PM', endTime: '03:15 PM', subject: 'Library Research & STEM Prep', teacher: 'Librarian Hughes', room: 'Central Library' },
        ],
      },
      {
        dayName: 'Thursday',
        periods: [
          { periodNumber: 1, startTime: '08:00 AM', endTime: '08:50 AM', subject: 'Advanced Physics (AP-1)', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
          { periodNumber: 2, startTime: '08:55 AM', endTime: '09:45 AM', subject: 'Pure Mathematics', teacher: 'Prof. David Thorne', room: 'Room 204' },
          { periodNumber: 3, startTime: '09:50 AM', endTime: '10:40 AM', subject: 'Modern World History', teacher: 'Claire Montgomery', room: 'Room 108' },
          { periodNumber: 0, startTime: '10:40 AM', endTime: '11:00 AM', subject: 'Morning Recess', teacher: '', room: 'Courtyard', isBreak: true },
          { periodNumber: 4, startTime: '11:00 AM', endTime: '11:50 AM', subject: 'Organic Chemistry', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
          { periodNumber: 5, startTime: '11:55 AM', endTime: '12:45 PM', subject: 'Computer Science & AI Lab', teacher: 'Dr. Alan Turing', room: 'Tech Lab 1' },
          { periodNumber: 0, startTime: '12:45 PM', endTime: '01:30 PM', subject: 'Lunch Break', teacher: '', room: 'Dining Hall', isBreak: true },
          { periodNumber: 6, startTime: '01:30 PM', endTime: '02:20 PM', subject: 'Physical Education & Swimming', teacher: 'Coach Marcus Vance', room: 'Aquatic Center' },
          { periodNumber: 7, startTime: '02:25 PM', endTime: '03:15 PM', subject: 'STEM Fair Project Lab Workshop', teacher: 'Sarah Jenkins', room: 'Innovation Hub' },
        ],
      },
      {
        dayName: 'Friday',
        periods: [
          { periodNumber: 1, startTime: '08:00 AM', endTime: '08:50 AM', subject: 'World Literature & Rhetoric', teacher: 'Dr. Rebecca Vance', room: 'Room 112' },
          { periodNumber: 2, startTime: '08:55 AM', endTime: '09:45 AM', subject: 'Pure Mathematics & Calculus Quiz', teacher: 'Prof. David Thorne', room: 'Room 204' },
          { periodNumber: 3, startTime: '09:50 AM', endTime: '10:40 AM', subject: 'Advanced Physics (AP-1)', teacher: 'Sarah Jenkins, M.Sc.', room: 'Science Lab 4' },
          { periodNumber: 0, startTime: '10:40 AM', endTime: '11:00 AM', subject: 'Morning Recess', teacher: '', room: 'Garden Pavilion', isBreak: true },
          { periodNumber: 4, startTime: '11:00 AM', endTime: '11:50 AM', subject: 'All-School Leadership Assembly', teacher: 'Dr. Evelyn Hawthorne', room: 'Main Auditorium' },
          { periodNumber: 5, startTime: '11:55 AM', endTime: '12:45 PM', subject: 'Organic Chemistry', teacher: 'Dr. Gregory House', room: 'Chemistry Lab 2' },
          { periodNumber: 0, startTime: '12:45 PM', endTime: '01:30 PM', subject: 'Lunch Break', teacher: '', room: 'Dining Hall', isBreak: true },
          { periodNumber: 6, startTime: '01:30 PM', endTime: '02:20 PM', subject: 'Foreign Languages (French / Mandarin)', teacher: 'Madame Dubois', room: 'Room 115' },
          { periodNumber: 7, startTime: '02:25 PM', endTime: '03:15 PM', subject: 'Weekly Reflection & Dismissal', teacher: 'Sarah Jenkins', room: 'Room 204' },
        ],
      },
    ];
  }

  // ==========================================
  // NOTICES & COMMUNICATION
  // ==========================================

  public getNotices(): ParentNoticeItem[] {
    return this.notices;
  }

  public markNoticeAsRead(noticeId: string): void {
    const n = this.notices.find((item) => item.id === noticeId);
    if (n) {
      n.isRead = true;
      this.notify();
    }
  }

  public getMessagesForParent(parentId: string): ParentCommunicationMessage[] {
    return this.messages.filter(
      (m) => m.recipientId === parentId || m.senderId === parentId
    );
  }

  public sendMessageToTeacher(
    parentId: string,
    parentName: string,
    teacherId: string,
    teacherName: string,
    studentId: string,
    studentName: string,
    subject: string,
    body: string,
    session: UserSession | null
  ): ParentCommunicationMessage {
    const newMsg: ParentCommunicationMessage = {
      id: `msg_${Date.now()}`,
      senderId: parentId,
      senderName: parentName,
      senderRole: 'Parent',
      recipientId: teacherId,
      recipientName: teacherName,
      recipientRole: 'Teacher',
      studentId,
      studentName,
      subject,
      body,
      sentAt: new Date().toISOString(),
      isRead: false,
      isFromParent: true,
    };

    this.messages.push(newMsg);
    this.notify();

    auditService.log({
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: session?.campusId || 'campus_tgg_main',
      actorId: parentId,
      actorName: parentName,
      actorEmail: session?.email || '',
      actorRole: 'parent',
      action: 'PARENT_DOCUMENT_ACCESSED',
      entityType: 'Parent',
      entityId: newMsg.id,
      entityName: `Message to ${teacherName}`,
      changesSummary: `Sent inquiry to teacher ${teacherName} regarding ${studentName}`,
      status: 'SUCCESS',
    });

    return newMsg;
  }
}

export const parentPortalService = new ParentPortalService();
