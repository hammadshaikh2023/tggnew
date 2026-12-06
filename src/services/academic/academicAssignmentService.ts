/**
 * The Great Garden School OS - Academic Assignment Service (Phase 7C)
 * Enterprise-grade multi-tenant, campus-isolated faculty allocation engine.
 * Handles subject teachers, primary class teachers, assistant teachers,
 * assignment conflict detection, workload computation, and historical tracking.
 */

import {
  TeacherAcademicAssignmentModel,
  TeacherAcademicAssignmentType,
  TeacherAcademicAssignmentStatus,
  CreateTeacherAcademicAssignmentPayload,
  ChangeTeacherAssignmentPayload,
  AssignmentConflict,
  TeacherWorkloadSummary,
  ClassCoverageItem,
  SubjectCoverageSummary,
  SectionModel,
  ClassModel,
  SubjectModel,
  ClassSubjectConfigModel,
  AcademicYearModel,
} from '../../types/academic';
import { Teacher } from '../../types/teacher';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { classSectionService } from './classSectionService';
import { subjectService } from './subjectService';
import { academicYearService } from './academicYearService';
import { teacherService } from '../teachers/teacherService';

const STORAGE_KEYS = {
  ASSIGNMENTS: 'tgg_teacher_academic_assignments_v1',
};

export const SEED_TEACHER_ASSIGNMENTS: TeacherAcademicAssignmentModel[] = [
  // Grade 10 - Section A (Senior Campus)
  {
    id: 'asg_g10a_math',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    termId: 'term_1_2026',
    termName: 'Term 1 (Autumn)',
    classId: 'cls_g10',
    className: 'Grade 10',
    classCode: 'G10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    sectionCode: '10-A',
    subjectId: 'sub_math',
    subjectName: 'Pure & Applied Mathematics',
    subjectCode: 'MATH',
    teacherId: 'tch_002',
    teacherName: 'Dr. Marcus Vance, Ph.D.',
    teacherCode: 'EMP-2020-042',
    teacherEmail: 'marcus.vance@thegreatgarden.edu',
    teacherAvatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    assignmentType: 'subject_teacher',
    startDate: '2026-08-15',
    status: 'active',
    weeklyPeriods: 6,
    notes: 'Lead instructor for Advanced AP Calculus track.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g10a_physics',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    termId: 'term_1_2026',
    termName: 'Term 1 (Autumn)',
    classId: 'cls_g10',
    className: 'Grade 10',
    classCode: 'G10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    sectionCode: '10-A',
    subjectId: 'sub_phy',
    subjectName: 'Classical Mechanics & Modern Physics',
    subjectCode: 'PHY',
    teacherId: 'tch_007',
    teacherName: 'Dr. Arthur Pendelton',
    teacherCode: 'EMP-2019-011',
    teacherEmail: 'arthur.pendelton@thegreatgarden.edu',
    teacherAvatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    assignmentType: 'subject_teacher',
    startDate: '2026-08-15',
    status: 'active',
    weeklyPeriods: 5,
    notes: 'Laboratory safety supervisor.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g10a_eng',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    termId: 'term_1_2026',
    termName: 'Term 1 (Autumn)',
    classId: 'cls_g10',
    className: 'Grade 10',
    classCode: 'G10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    sectionCode: '10-A',
    subjectId: 'sub_eng',
    subjectName: 'English Language & World Literature',
    subjectCode: 'ENG',
    teacherId: 'tch_003',
    teacherName: 'Claire Montgomery, M.A.',
    teacherCode: 'EMP-2022-099',
    teacherEmail: 'claire.montgomery@thegreatgarden.edu',
    teacherAvatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    assignmentType: 'subject_teacher',
    startDate: '2026-08-15',
    status: 'active',
    weeklyPeriods: 5,
    notes: 'Focus on rhetoric and analytical essays.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g10a_cs',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    termId: 'term_1_2026',
    termName: 'Term 1 (Autumn)',
    classId: 'cls_g10',
    className: 'Grade 10',
    classCode: 'G10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    sectionCode: '10-A',
    subjectId: 'sub_cs',
    subjectName: 'Computer Science & AI Principles',
    subjectCode: 'CS',
    teacherId: 'tch_004',
    teacherName: 'David Alvarez, M.Eng.',
    teacherCode: 'EMP-2023-112',
    teacherEmail: 'david.alvarez@thegreatgarden.edu',
    teacherAvatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    assignmentType: 'subject_teacher',
    startDate: '2026-08-15',
    status: 'active',
    weeklyPeriods: 4,
    notes: 'Python and discrete algorithmic logic.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g10a_classteacher',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g10',
    className: 'Grade 10',
    classCode: 'G10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    sectionCode: '10-A',
    teacherId: 'tch_002',
    teacherName: 'Dr. Marcus Vance, Ph.D.',
    teacherCode: 'EMP-2020-042',
    teacherEmail: 'marcus.vance@thegreatgarden.edu',
    teacherAvatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    assignmentType: 'class_teacher',
    startDate: '2026-08-15',
    status: 'active',
    notes: 'Primary Homeroom Teacher for 10-A Diamond.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g10a_asstteacher',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g10',
    className: 'Grade 10',
    classCode: 'G10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    sectionCode: '10-A',
    teacherId: 'tch_003',
    teacherName: 'Claire Montgomery, M.A.',
    teacherCode: 'EMP-2022-099',
    teacherEmail: 'claire.montgomery@thegreatgarden.edu',
    teacherAvatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    assignmentType: 'assistant_class_teacher',
    startDate: '2026-08-15',
    status: 'active',
    notes: 'Assistant Homeroom Mentor for 10-A.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },

  // Grade 7 - Section A (Middle School)
  {
    id: 'asg_g07a_math',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g07',
    className: 'Grade 7',
    classCode: 'G07',
    sectionId: 'sec_g07_a',
    sectionName: 'Section A (Emerald)',
    sectionCode: '7-A',
    subjectId: 'sub_math',
    subjectName: 'Pure & Applied Mathematics',
    subjectCode: 'MATH',
    teacherId: 'tch_002',
    teacherName: 'Dr. Marcus Vance, Ph.D.',
    teacherCode: 'EMP-2020-042',
    teacherEmail: 'marcus.vance@thegreatgarden.edu',
    assignmentType: 'subject_teacher',
    startDate: '2026-08-15',
    status: 'active',
    weeklyPeriods: 5,
    notes: 'Middle school pre-algebra and geometry foundations.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g07a_sci',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g07',
    className: 'Grade 7',
    classCode: 'G07',
    sectionId: 'sec_g07_a',
    sectionName: 'Section A (Emerald)',
    sectionCode: '7-A',
    subjectId: 'sub_sci',
    subjectName: 'General Science & Inquiry',
    subjectCode: 'SCI',
    teacherId: 'tch_001',
    teacherName: 'Sarah Jenkins, M.Sc.',
    teacherCode: 'EMP-2021-084',
    teacherEmail: 'sarah.jenkins@thegreatgarden.edu',
    assignmentType: 'subject_teacher',
    startDate: '2026-08-15',
    status: 'active',
    weeklyPeriods: 5,
    notes: 'Hands-on inquiry labs.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g07a_eng',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g07',
    className: 'Grade 7',
    classCode: 'G07',
    sectionId: 'sec_g07_a',
    sectionName: 'Section A (Emerald)',
    sectionCode: '7-A',
    subjectId: 'sub_eng',
    subjectName: 'English Language & World Literature',
    subjectCode: 'ENG',
    teacherId: 'tch_008',
    teacherName: 'Aisha Rahman',
    teacherCode: 'EMP-2023-145',
    teacherEmail: 'aisha.rahman@thegreatgarden.edu',
    assignmentType: 'subject_teacher',
    startDate: '2026-08-15',
    status: 'active',
    weeklyPeriods: 5,
    notes: 'Literature circles and creative writing.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },
  {
    id: 'asg_g07a_classteacher',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2026_2027',
    academicYearName: '2026–2027',
    classId: 'cls_g07',
    className: 'Grade 7',
    classCode: 'G07',
    sectionId: 'sec_g07_a',
    sectionName: 'Section A (Emerald)',
    sectionCode: '7-A',
    teacherId: 'tch_001',
    teacherName: 'Sarah Jenkins, M.Sc.',
    teacherCode: 'EMP-2021-084',
    teacherEmail: 'sarah.jenkins@thegreatgarden.edu',
    assignmentType: 'class_teacher',
    startDate: '2026-08-15',
    status: 'active',
    notes: 'Primary Homeroom Teacher for 7-A Emerald.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2026-08-01T09:00:00.000Z',
    updatedAt: '2026-08-01T09:00:00.000Z',
  },

  // Historical Assignment Example (2025-2026)
  {
    id: 'asg_hist_2025_g09_math',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    campusName: 'Main Campus',
    academicYearId: 'ay_2025_2026',
    academicYearName: '2025–2026',
    classId: 'cls_g10',
    className: 'Grade 10 (Archive)',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors & STEM)',
    subjectId: 'sub_math',
    subjectName: 'Pure & Applied Mathematics',
    subjectCode: 'MATH',
    teacherId: 'tch_002',
    teacherName: 'Dr. Marcus Vance, Ph.D.',
    assignmentType: 'subject_teacher',
    startDate: '2025-08-15',
    endDate: '2026-06-30',
    status: 'ended',
    weeklyPeriods: 6,
    notes: 'Completed full 2025-26 academic term.',
    createdBy: 'usr_school_admin_01',
    createdAt: '2025-08-01T09:00:00.000Z',
    updatedAt: '2026-06-30T17:00:00.000Z',
  },
];

class AcademicAssignmentService {
  private assignments: TeacherAcademicAssignmentModel[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.ASSIGNMENTS);
      if (stored) {
        const parsed = JSON.parse(stored) as TeacherAcademicAssignmentModel[];
        let normalized = false;
        this.assignments = parsed.map((a) => {
          if (a.sectionId === 'sec_g10_a' && a.classId === 'cls_g10' && a.academicYearId === 'ay_2026_2027') {
            normalized = true;
            return { ...a, sectionId: 'sec_10a', sectionName: 'Section 10-A (Honors & STEM)' };
          }
          return a;
        });
        if (normalized) {
          this.saveState();
        }
      } else {
        this.assignments = [...SEED_TEACHER_ASSIGNMENTS];
        this.saveState();
      }
    } catch {
      this.assignments = [...SEED_TEACHER_ASSIGNMENTS];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.ASSIGNMENTS, JSON.stringify(this.assignments));
    } catch (e) {
      console.error('Failed to persist assignments to localStorage:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.saveState();
    this.listeners.forEach((l) => l());
  }

  // ==========================================
  // QUERY METHODS
  // ==========================================

  public getAssignments(params?: {
    organizationId?: string;
    campusId?: string;
    academicYearId?: string;
    classId?: string;
    sectionId?: string;
    subjectId?: string;
    teacherId?: string;
    assignmentType?: TeacherAcademicAssignmentType;
    status?: TeacherAcademicAssignmentStatus;
    searchQuery?: string;
  }): TeacherAcademicAssignmentModel[] {
    let result = [...this.assignments];

    if (params?.organizationId) {
      result = result.filter((a) => a.organizationId === params.organizationId);
    }
    if (params?.campusId && params.campusId !== 'all') {
      result = result.filter((a) => a.campusId === params.campusId);
    }
    if (params?.academicYearId && params.academicYearId !== 'all') {
      result = result.filter((a) => a.academicYearId === params.academicYearId);
    }
    if (params?.classId && params.classId !== 'all') {
      result = result.filter((a) => a.classId === params.classId);
    }
    if (params?.sectionId && params.sectionId !== 'all') {
      result = result.filter((a) => a.sectionId === params.sectionId);
    }
    if (params?.subjectId && params.subjectId !== 'all') {
      result = result.filter((a) => a.subjectId === params.subjectId);
    }
    if (params?.teacherId && params.teacherId !== 'all') {
      result = result.filter((a) => a.teacherId === params.teacherId);
    }
    if (params?.assignmentType) {
      result = result.filter((a) => a.assignmentType === params.assignmentType);
    }
    if (params?.status) {
      result = result.filter((a) => a.status === params.status);
    }
    if (params?.searchQuery && params.searchQuery.trim()) {
      const q = params.searchQuery.toLowerCase().trim();
      result = result.filter(
        (a) =>
          a.teacherName.toLowerCase().includes(q) ||
          (a.teacherCode && a.teacherCode.toLowerCase().includes(q)) ||
          a.className.toLowerCase().includes(q) ||
          a.sectionName.toLowerCase().includes(q) ||
          (a.subjectName && a.subjectName.toLowerCase().includes(q)) ||
          (a.subjectCode && a.subjectCode.toLowerCase().includes(q))
      );
    }

    return result;
  }

  public getAssignmentById(id: string): TeacherAcademicAssignmentModel | undefined {
    return this.assignments.find((a) => a.id === id);
  }

  // ==========================================
  // CONFLICT DETECTION ENGINE
  // ==========================================

  public detectConflicts(
    payload: CreateTeacherAcademicAssignmentPayload,
    session: UserSession | null,
    excludeAssignmentId?: string
  ): AssignmentConflict[] {
    const conflicts: AssignmentConflict[] = [];

    // 1. Verify Academic Year status
    const allYears = academicYearService.getAcademicYears(session?.organizationId || 'org_the_great_garden');
    const academicYear = allYears.find((y) => y.id === payload.academicYearId);
    if (academicYear && (academicYear.status === 'closed' || academicYear.status === 'archived')) {
      conflicts.push({
        id: `conf_${Date.now()}_closed_ay`,
        severity: 'error',
        type: 'closed_academic_year',
        message: `Academic Year "${academicYear.name}" is locked/closed. New active assignments cannot be added.`,
        details: 'Only archived views are permitted for closed academic years.',
        blocking: true,
      });
    }

    // 2. Verify Teacher exists and is active
    const teacher = teacherService.getTeacherById(payload.teacherId);
    if (!teacher) {
      conflicts.push({
        id: `conf_${Date.now()}_no_teacher`,
        severity: 'error',
        type: 'inactive_teacher',
        message: 'The selected teacher was not found in the institution faculty directory.',
        blocking: true,
      });
    } else if (teacher.employmentStatus !== 'Active') {
      conflicts.push({
        id: `conf_${Date.now()}_inactive_teacher`,
        severity: 'error',
        type: 'inactive_teacher',
        message: `Teacher ${teacher.fullName} is currently "${teacher.employmentStatus}". Inactive teachers cannot receive active assignments.`,
        teacherId: teacher.id,
        teacherName: teacher.fullName,
        blocking: true,
      });
    }

    // 3. Verify Section and Campus match
    const section = classSectionService.getSectionById(payload.sectionId);
    if (!section) {
      conflicts.push({
        id: `conf_${Date.now()}_no_section`,
        severity: 'error',
        type: 'cross_campus_mismatch',
        message: 'The target classroom section was not found.',
        blocking: true,
      });
    } else if (section.campusId !== payload.campusId) {
      conflicts.push({
        id: `conf_${Date.now()}_campus_mismatch`,
        severity: 'error',
        type: 'cross_campus_mismatch',
        message: `Campus mismatch: Target section belongs to campus "${section.campusId}" whereas assignment specifies "${payload.campusId}".`,
        sectionId: section.id,
        sectionName: section.name,
        blocking: true,
      });
    }

    // 4. If Subject Teacher, verify Class-Subject Configuration exists
    if (payload.assignmentType === 'subject_teacher' && payload.subjectId) {
      const config = subjectService.getClassSubjectConfigs({
        classId: payload.classId,
        subjectId: payload.subjectId,
        academicYearId: payload.academicYearId,
      })[0];
      if (!config) {
        const subject = subjectService.getSubjectById(payload.subjectId);
        const cls = classSectionService.getClassById(payload.classId);
        conflicts.push({
          id: `conf_${Date.now()}_not_configured`,
          severity: 'warning',
          type: 'subject_not_configured',
          message: `Subject "${subject?.name || payload.subjectId}" is not formally configured in Class-Subject offerings for "${cls?.name || payload.classId}".`,
          details: 'You can still assign, but configuring the class-subject parameters is recommended for accurate grading metrics.',
          subjectId: payload.subjectId,
          subjectName: subject?.name,
          classId: payload.classId,
          className: cls?.name,
          blocking: false,
        });
      }
    }

    // 5. Check Duplicate Subject Assignment for same Teacher + Class + Section + Subject
    if (payload.assignmentType === 'subject_teacher' && payload.subjectId) {
      const existingDuplicate = this.assignments.find(
        (a) =>
          a.id !== excludeAssignmentId &&
          a.status === 'active' &&
          a.academicYearId === payload.academicYearId &&
          a.sectionId === payload.sectionId &&
          a.subjectId === payload.subjectId &&
          a.teacherId === payload.teacherId
      );

      if (existingDuplicate) {
        conflicts.push({
          id: `conf_${Date.now()}_duplicate_sub`,
          severity: 'error',
          type: 'duplicate_teacher_assignment',
          message: `Duplicate assignment: ${existingDuplicate.teacherName} is already actively assigned to teach ${existingDuplicate.subjectName} in ${existingDuplicate.sectionName}.`,
          teacherId: payload.teacherId,
          sectionId: payload.sectionId,
          subjectId: payload.subjectId,
          blocking: true,
        });
      }
    }

    // 6. Check Single Primary Class Teacher constraint per Section & Year
    if (payload.assignmentType === 'class_teacher') {
      const existingPrimary = this.assignments.find(
        (a) =>
          a.id !== excludeAssignmentId &&
          a.status === 'active' &&
          a.academicYearId === payload.academicYearId &&
          a.sectionId === payload.sectionId &&
          a.assignmentType === 'class_teacher' &&
          a.teacherId !== payload.teacherId
      );

      if (existingPrimary) {
        conflicts.push({
          id: `conf_${Date.now()}_mult_primary`,
          severity: 'error',
          type: 'multiple_primary_class_teachers',
          message: `Section "${existingPrimary.sectionName}" already has an active Primary Class Teacher: ${existingPrimary.teacherName}.`,
          details: 'Use the Change Assignment workflow or end the existing homeroom teacher record before assigning a new primary.',
          teacherId: existingPrimary.teacherId,
          teacherName: existingPrimary.teacherName,
          sectionId: payload.sectionId,
          sectionName: existingPrimary.sectionName,
          blocking: true,
        });
      }
    }

    // 7. Workload Overload Warning (> 28 weekly periods)
    const currentWorkload = this.getTeacherWorkload(payload.teacherId, payload.academicYearId);
    const incomingPeriods = payload.weeklyPeriods || 4;
    if (currentWorkload + incomingPeriods > 28) {
      conflicts.push({
        id: `conf_${Date.now()}_workload_high`,
        severity: 'warning',
        type: 'workload_overload',
        message: `High Teaching Load: Adding this assignment increases ${teacher?.fullName || 'Teacher'}'s load to ${
          currentWorkload + incomingPeriods
        } periods/week (standard limit: 28).`,
        details: 'Advisory warning: Check faculty timetable balance.',
        teacherId: payload.teacherId,
        teacherName: teacher?.fullName,
        blocking: false,
      });
    }

    return conflicts;
  }

  public getAllConflicts(academicYearId?: string, campusId?: string): AssignmentConflict[] {
    const activeAssignments = this.getAssignments({
      academicYearId,
      campusId,
      status: 'active',
    });

    const conflicts: AssignmentConflict[] = [];
    const sectionPrimaryMap = new Map<string, TeacherAcademicAssignmentModel[]>();

    activeAssignments.forEach((asg) => {
      // Group primary class teachers
      if (asg.assignmentType === 'class_teacher') {
        const key = `${asg.academicYearId}_${asg.sectionId}`;
        const existing = sectionPrimaryMap.get(key) || [];
        existing.push(asg);
        sectionPrimaryMap.set(key, existing);
      }

      // Check inactive faculty
      const teacher = teacherService.getTeacherById(asg.teacherId);
      if (teacher && teacher.employmentStatus !== 'Active') {
        conflicts.push({
          id: `conf_scan_inactive_${asg.id}`,
          severity: 'error',
          type: 'inactive_teacher',
          message: `Active assignment assigned to non-active teacher: ${asg.teacherName} (${teacher.employmentStatus}) in ${asg.className} - ${asg.sectionName}`,
          teacherId: asg.teacherId,
          teacherName: asg.teacherName,
          sectionId: asg.sectionId,
          sectionName: asg.sectionName,
          blocking: true,
        });
      }
    });

    // Detect multiple primary homeroom teachers
    sectionPrimaryMap.forEach((assignments, key) => {
      if (assignments.length > 1) {
        conflicts.push({
          id: `conf_scan_mult_${key}`,
          severity: 'error',
          type: 'multiple_primary_class_teachers',
          message: `Multiple primary homeroom teachers detected for ${assignments[0].className} ${assignments[0].sectionName}: ${assignments
            .map((a) => a.teacherName)
            .join(', ')}`,
          sectionId: assignments[0].sectionId,
          sectionName: assignments[0].sectionName,
          blocking: true,
        });
      }
    });

    return conflicts;
  }

  // ==========================================
  // ASSIGNMENT MUTATION METHODS
  // ==========================================

  public createAssignment(
    payload: CreateTeacherAcademicAssignmentPayload,
    session: UserSession | null,
    allowWarningOverride = false
  ): { success: boolean; assignment?: TeacherAcademicAssignmentModel; errors?: string[]; warnings?: string[] } {
    const conflicts = this.detectConflicts(payload, session);
    const blockingConflicts = conflicts.filter((c) => c.severity === 'error');
    const warningConflicts = conflicts.filter((c) => c.severity === 'warning');

    if (blockingConflicts.length > 0) {
      return {
        success: false,
        errors: blockingConflicts.map((c) => c.message),
        warnings: warningConflicts.map((c) => c.message),
      };
    }

    if (warningConflicts.length > 0 && !allowWarningOverride) {
      return {
        success: false,
        warnings: warningConflicts.map((c) => c.message),
      };
    }

    const orgId = session?.organizationId || 'org_the_great_garden';
    const teacher = teacherService.getTeacherById(payload.teacherId);
    const cls = classSectionService.getClassById(payload.classId);
    const sec = classSectionService.getSectionById(payload.sectionId);
    const subject = payload.subjectId ? subjectService.getSubjectById(payload.subjectId) : undefined;
    const ay = academicYearService.getAcademicYearById(payload.academicYearId, orgId);

    // Compute weekly periods if not explicitly provided
    let weeklyPeriods = payload.weeklyPeriods;
    if (!weeklyPeriods && payload.subjectId) {
      const cfg = subjectService.getClassSubjectConfigs({
        classId: payload.classId,
        subjectId: payload.subjectId,
        academicYearId: payload.academicYearId,
      })[0];
      weeklyPeriods = cfg?.weeklyPeriods || subject?.defaultWeeklyPeriods || 4;
    }

    const newAssignment: TeacherAcademicAssignmentModel = {
      id: `asg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId: orgId,
      campusId: payload.campusId,
      campusName: sec?.campusName || (payload.campusId.includes('junior') ? 'Junior Campus' : 'Main Campus'),
      academicYearId: payload.academicYearId,
      academicYearName: ay?.name || '2026–2027',
      termId: payload.termId,
      classId: payload.classId,
      className: cls?.name || 'Class',
      classCode: cls?.code,
      sectionId: payload.sectionId,
      sectionName: sec?.name || 'Section',
      sectionCode: sec?.code,
      subjectId: payload.subjectId,
      subjectName: subject?.name,
      subjectCode: subject?.code,
      teacherId: payload.teacherId,
      teacherName: teacher?.fullName || 'Teacher',
      teacherCode: teacher?.employeeId,
      teacherEmail: teacher?.email,
      teacherAvatarUrl: teacher?.avatarUrl,
      assignmentType: payload.assignmentType,
      startDate: payload.startDate || new Date().toISOString().split('T')[0],
      endDate: payload.endDate,
      status: 'active',
      weeklyPeriods: weeklyPeriods || 0,
      notes: payload.notes,
      createdBy: session?.userId || 'usr_school_admin_01',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.assignments.unshift(newAssignment);

    // Synchronize section record if Class Teacher or Assistant Class Teacher
    if (sec) {
      if (payload.assignmentType === 'class_teacher') {
        classSectionService.updateSection(
          sec.id,
          {
            primaryClassTeacherId: payload.teacherId,
          },
          session
        );
      } else if (payload.assignmentType === 'assistant_class_teacher') {
        classSectionService.updateSection(
          sec.id,
          {
            assistantClassTeacherId: payload.teacherId,
          },
          session
        );
      }
    }

    this.notify();

    if (session) {
      const actionType =
        payload.assignmentType === 'class_teacher'
          ? 'CLASS_TEACHER_ASSIGNED'
          : payload.assignmentType === 'assistant_class_teacher'
          ? 'ASSISTANT_TEACHER_ASSIGNED'
          : 'TEACHER_ASSIGNMENT_CREATED';

      auditService.log({
        organizationId: orgId,
        campusId: payload.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: actionType,
        entityType: 'TeacherAcademicAssignment',
        entityId: newAssignment.id,
        entityName: `${teacher?.fullName} - ${cls?.name} (${newAssignment.assignmentType})`,
        newState: newAssignment,
        changesSummary: `Assigned ${teacher?.fullName} as ${newAssignment.assignmentType.replace('_', ' ')} for ${cls?.name} ${sec?.name}${
          subject ? ` (${subject.name})` : ''
        }.`,
        status: 'SUCCESS',
      });
    }

    return { success: true, assignment: newAssignment };
  }

  public changeTeacherAssignment(
    assignmentId: string,
    payload: ChangeTeacherAssignmentPayload,
    session: UserSession | null
  ): { success: boolean; newAssignment?: TeacherAcademicAssignmentModel; errors?: string[] } {
    const existing = this.getAssignmentById(assignmentId);
    if (!existing) {
      return { success: false, errors: ['Existing assignment record not found.'] };
    }

    const effectiveDate = payload.effectiveDate || new Date().toISOString().split('T')[0];

    // 1. End existing assignment
    const previousState = { ...existing };
    existing.status = 'ended';
    existing.endDate = effectiveDate;
    existing.changeReason = payload.reason;
    existing.updatedAt = new Date().toISOString();

    // 2. Create replacement assignment
    const createResult = this.createAssignment(
      {
        campusId: existing.campusId,
        academicYearId: existing.academicYearId,
        termId: existing.termId,
        classId: existing.classId,
        sectionId: existing.sectionId,
        subjectId: existing.subjectId,
        teacherId: payload.newTeacherId,
        assignmentType: existing.assignmentType,
        startDate: effectiveDate,
        weeklyPeriods: existing.weeklyPeriods,
        notes: payload.notes || `Replaced previous teacher assignment (${payload.reason})`,
      },
      session,
      true // allow override on change
    );

    if (!createResult.success) {
      // Revert previous end
      existing.status = previousState.status;
      existing.endDate = previousState.endDate;
      existing.changeReason = previousState.changeReason;
      return { success: false, errors: createResult.errors };
    }

    if (createResult.assignment) {
      createResult.assignment.previousAssignmentId = existing.id;
    }

    this.notify();

    if (session) {
      auditService.log({
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'TEACHER_ASSIGNMENT_UPDATED',
        entityType: 'TeacherAcademicAssignment',
        entityId: existing.id,
        entityName: `${existing.teacherName} -> ${createResult.assignment?.teacherName}`,
        previousState,
        newState: createResult.assignment,
        changesSummary: `Replaced faculty for ${existing.className} ${existing.sectionName} ${existing.subjectName || ''}: Ended assignment for ${
          existing.teacherName
        }, assigned ${createResult.assignment?.teacherName}. Reason: ${payload.reason}`,
        status: 'SUCCESS',
      });
    }

    return { success: true, newAssignment: createResult.assignment };
  }

  public endAssignment(
    assignmentId: string,
    reason: string,
    session: UserSession | null
  ): boolean {
    const existing = this.getAssignmentById(assignmentId);
    if (!existing) return false;

    const previousState = { ...existing };
    existing.status = 'ended';
    existing.endDate = new Date().toISOString().split('T')[0];
    existing.changeReason = reason;
    existing.updatedAt = new Date().toISOString();

    // If was class teacher, clear on section
    if (existing.assignmentType === 'class_teacher' || existing.assignmentType === 'assistant_class_teacher') {
      const sec = classSectionService.getSectionById(existing.sectionId);
      if (sec) {
        if (existing.assignmentType === 'class_teacher' && sec.primaryClassTeacherId === existing.teacherId) {
          classSectionService.updateSection(sec.id, { primaryClassTeacherId: undefined }, session);
        } else if (existing.assignmentType === 'assistant_class_teacher' && sec.assistantClassTeacherId === existing.teacherId) {
          classSectionService.updateSection(sec.id, { assistantClassTeacherId: undefined }, session);
        }
      }
    }

    this.notify();

    if (session) {
      auditService.log({
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'TEACHER_ASSIGNMENT_ENDED',
        entityType: 'TeacherAcademicAssignment',
        entityId: existing.id,
        entityName: `${existing.teacherName} - ${existing.className}`,
        previousState,
        newState: existing,
        changesSummary: `Ended assignment for ${existing.teacherName} (${existing.className} ${existing.sectionName}). Reason: ${reason}`,
        status: 'SUCCESS',
      });
    }

    return true;
  }

  public archiveAssignment(assignmentId: string, session: UserSession | null): boolean {
    const existing = this.getAssignmentById(assignmentId);
    if (!existing) return false;

    const previousState = { ...existing };
    existing.status = 'archived';
    existing.updatedAt = new Date().toISOString();
    this.notify();

    if (session) {
      auditService.log({
        organizationId: existing.organizationId,
        campusId: existing.campusId,
        actorId: session.userId,
        actorName: session.fullName,
        actorEmail: session.email,
        actorRole: session.activeRole,
        action: 'TEACHER_ASSIGNMENT_ARCHIVED',
        entityType: 'TeacherAcademicAssignment',
        entityId: existing.id,
        entityName: `${existing.teacherName} - ${existing.className}`,
        previousState,
        newState: existing,
        changesSummary: `Archived assignment record ${existing.id}`,
        status: 'SUCCESS',
      });
    }

    return true;
  }

  // ==========================================
  // BULK SUBJECT TO CLASS ASSIGNMENT
  // ==========================================

  public bulkConfigureClassSubjects(
    params: {
      campusId: string;
      academicYearId: string;
      classId: string;
      subjects: Array<{
        subjectId: string;
        isRequired: boolean;
        weeklyPeriods: number;
        maxMarks: number;
        passMarks: number;
        creditWeight: number;
        gradingMethod: 'percentage' | 'gpa' | 'letter_grade' | 'pass_fail';
        assignedTeacherId?: string;
      }>;
    },
    session: UserSession | null
  ): { success: boolean; configuredCount: number; errors?: string[] } {
    const errors: string[] = [];
    let configuredCount = 0;

    for (const item of params.subjects) {
      try {
        const existing = subjectService.getClassSubjectConfigs({
          classId: params.classId,
          subjectId: item.subjectId,
          academicYearId: params.academicYearId,
        })[0];
        if (existing) {
          subjectService.updateClassSubjectConfig(
            existing.id,
            {
              isRequired: item.isRequired,
              weeklyPeriods: item.weeklyPeriods,
              maxMarks: item.maxMarks,
              passMarks: item.passMarks,
              creditWeight: item.creditWeight,
              gradingMethod: item.gradingMethod,
            },
            session
          );
        } else {
          subjectService.createClassSubjectConfig(
            {
              campusId: params.campusId,
              academicYearId: params.academicYearId,
              classId: params.classId,
              subjectId: item.subjectId,
              isRequired: item.isRequired,
              weeklyPeriods: item.weeklyPeriods,
              maxMarks: item.maxMarks,
              passMarks: item.passMarks,
              creditWeight: item.creditWeight,
              gradingMethod: item.gradingMethod,
            },
            session
          );
        }
        configuredCount++;
      } catch (err: any) {
        errors.push(err?.message || `Failed to configure subject ${item.subjectId}`);
      }
    }

    return {
      success: errors.length === 0,
      configuredCount,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  // ==========================================
  // WORKLOAD & COVERAGE COMPUTATION
  // ==========================================

  public getTeacherWorkload(teacherId: string, academicYearId?: string): number {
    const active = this.assignments.filter(
      (a) =>
        a.teacherId === teacherId &&
        a.status === 'active' &&
        (!academicYearId || a.academicYearId === academicYearId) &&
        a.assignmentType === 'subject_teacher'
    );
    return active.reduce((sum, a) => sum + (a.weeklyPeriods || 0), 0);
  }

  public getTeacherWorkloadSummaries(
    academicYearId?: string,
    campusId?: string,
    departmentId?: string
  ): TeacherWorkloadSummary[] {
    let allTeachers = teacherService.getAllTeachers(campusId);
    if (departmentId && departmentId !== 'all') {
      allTeachers = allTeachers.filter((t) => t.departmentId === departmentId || t.departmentName === departmentId);
    }

    const activeYearId = academicYearId || 'ay_2026_2027';

    return allTeachers.map((teacher) => {
      const teacherAssignments = this.assignments.filter(
        (a) => a.teacherId === teacher.id && a.academicYearId === activeYearId && a.status === 'active'
      );

      const assignedClassesMap = new Map<string, string>();
      const assignedSectionsMap = new Map<string, { sectionName: string; className: string }>();
      const assignedSubjectsMap = new Map<string, { subjectName: string; subjectCode: string }>();
      const classTeacherSections: { sectionId: string; sectionName: string; className: string; role: 'Primary' | 'Assistant' }[] = [];
      let totalWeeklyPeriods = 0;
      let substituteCount = 0;

      teacherAssignments.forEach((a) => {
        assignedClassesMap.set(a.classId, a.className);
        assignedSectionsMap.set(a.sectionId, { sectionName: a.sectionName, className: a.className });

        if (a.subjectId && a.subjectName) {
          assignedSubjectsMap.set(a.subjectId, { subjectName: a.subjectName, subjectCode: a.subjectCode || '' });
        }

        if (a.assignmentType === 'subject_teacher') {
          totalWeeklyPeriods += a.weeklyPeriods || 0;
        } else if (a.assignmentType === 'class_teacher') {
          classTeacherSections.push({
            sectionId: a.sectionId,
            sectionName: a.sectionName,
            className: a.className,
            role: 'Primary',
          });
        } else if (a.assignmentType === 'assistant_class_teacher') {
          classTeacherSections.push({
            sectionId: a.sectionId,
            sectionName: a.sectionName,
            className: a.className,
            role: 'Assistant',
          });
        } else if (a.assignmentType === 'substitute_teacher') {
          substituteCount++;
        }
      });

      return {
        teacherId: teacher.id,
        teacherName: teacher.fullName,
        teacherCode: teacher.employeeId,
        email: teacher.email,
        departmentId: teacher.departmentId,
        departmentName: teacher.departmentName,
        campusId: teacher.campusId,
        campusName: teacher.campusName,
        avatarUrl: teacher.avatarUrl,
        assignedClasses: Array.from(assignedClassesMap.entries()).map(([id, name]) => ({ classId: id, className: name })),
        assignedSections: Array.from(assignedSectionsMap.entries()).map(([id, data]) => ({
          sectionId: id,
          sectionName: data.sectionName,
          className: data.className,
        })),
        assignedSubjects: Array.from(assignedSubjectsMap.entries()).map(([id, data]) => ({
          subjectId: id,
          subjectName: data.subjectName,
          subjectCode: data.subjectCode,
        })),
        totalWeeklyPeriods,
        classTeacherSections,
        substituteCount,
        totalAssignmentsCount: teacherAssignments.length,
        status: teacher.employmentStatus,
      };
    });
  }

  public getClassCoverage(
    academicYearId: string,
    campusId: string,
    classId: string,
    sectionId: string
  ): ClassCoverageItem[] {
    const configs = subjectService.getClassSubjectConfigs({
      academicYearId,
      classId,
    });

    const activeAssignments = this.assignments.filter(
      (a) =>
        a.academicYearId === academicYearId &&
        a.sectionId === sectionId &&
        a.assignmentType === 'subject_teacher' &&
        a.status === 'active'
    );

    return configs.map((cfg) => {
      const assignment = activeAssignments.find((a) => a.subjectId === cfg.subjectId);
      const teacher = assignment ? teacherService.getTeacherById(assignment.teacherId) : undefined;
      const isTeacherActive = teacher?.employmentStatus === 'Active';

      let hasConflict = false;
      let conflictReason: string | undefined;

      if (assignment && !isTeacherActive) {
        hasConflict = true;
        conflictReason = `Assigned faculty (${teacher?.fullName || 'Teacher'}) is currently ${teacher?.employmentStatus || 'Inactive'}.`;
      }

      return {
        configId: cfg.id,
        subjectId: cfg.subjectId,
        subjectName: cfg.subjectName,
        subjectCode: cfg.subjectCode,
        departmentName: cfg.departmentName,
        isRequired: cfg.isRequired,
        weeklyPeriods: cfg.weeklyPeriods,
        maxMarks: cfg.maxMarks,
        passMarks: cfg.passMarks,
        creditWeight: cfg.creditWeight,
        gradingMethod: cfg.gradingMethod,
        assignmentId: assignment?.id,
        teacherId: assignment?.teacherId,
        teacherName: assignment?.teacherName,
        teacherCode: assignment?.teacherCode,
        teacherStatus: teacher?.employmentStatus,
        assignmentStatus: assignment?.status,
        isAssigned: Boolean(assignment),
        hasConflict,
        conflictReason,
      };
    });
  }

  public getSubjectCoverageSummaries(academicYearId: string, campusId?: string): SubjectCoverageSummary[] {
    const allSubjects = subjectService.getSubjects();
    const allSections = classSectionService.getSections({ campusId });
    const allConfigs = subjectService.getClassSubjectConfigs({ academicYearId });

    return allSubjects.map((sub) => {
      // Find classes using this subject
      const configsForSub = allConfigs.filter((c) => c.subjectId === sub.id);
      const classIds = new Set(configsForSub.map((c) => c.classId));
      const targetSections = allSections.filter((s) => classIds.has(s.classId));

      const activeSubjectAssignments = this.assignments.filter(
        (a) =>
          a.subjectId === sub.id &&
          a.academicYearId === academicYearId &&
          a.assignmentType === 'subject_teacher' &&
          a.status === 'active'
      );

      const assignedSectionIds = new Set(activeSubjectAssignments.map((a) => a.sectionId));
      const assignedTeachersMap = new Map<string, { teacherName: string; count: number }>();

      activeSubjectAssignments.forEach((a) => {
        const current = assignedTeachersMap.get(a.teacherId) || { teacherName: a.teacherName, count: 0 };
        current.count++;
        assignedTeachersMap.set(a.teacherId, current);
      });

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        subjectCode: sub.code,
        departmentName: sub.departmentName,
        totalClassesCount: classIds.size,
        totalSectionsCount: targetSections.length,
        assignedSectionsCount: targetSections.filter((s) => assignedSectionIds.has(s.id)).length,
        unassignedSectionsCount: targetSections.filter((s) => !assignedSectionIds.has(s.id)).length,
        assignedTeachers: Array.from(assignedTeachersMap.entries()).map(([teacherId, data]) => ({
          teacherId,
          teacherName: data.teacherName,
          sectionCount: data.count,
        })),
      };
    });
  }

  public getAssignmentHistory(entityId?: {
    teacherId?: string;
    sectionId?: string;
    subjectId?: string;
  }): TeacherAcademicAssignmentModel[] {
    let list = [...this.assignments];
    if (entityId?.teacherId) {
      list = list.filter((a) => a.teacherId === entityId.teacherId);
    }
    if (entityId?.sectionId) {
      list = list.filter((a) => a.sectionId === entityId.sectionId);
    }
    if (entityId?.subjectId) {
      list = list.filter((a) => a.subjectId === entityId.subjectId);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
}

export const academicAssignmentService = new AcademicAssignmentService();
