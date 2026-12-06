/**
 * The Great Garden School OS - Homework Submission & Grading Engine (Phase 9B)
 * Core business logic for student submissions, drafts, file uploads, late handling,
 * multi-attempt tracking, teacher reviews, rubric evaluations, grade corrections,
 * exemptions, real-time student inboxes, and class roster grading summaries.
 */

import {
  HomeworkSubmission,
  HomeworkSubmissionAttempt,
  HomeworkSubmissionFile,
  HomeworkSubmissionLink,
  HomeworkReview,
  SaveDraftPayload,
  SubmitHomeworkPayload,
  ReviewSubmissionPayload,
  CorrectGradePayload,
  ReopenSubmissionPayload,
  ExemptStudentPayload,
  SubmissionFilterParams,
  StudentHomeworkInboxItem,
  ClassSubmissionSummary,
  ClassRosterSubmissionItem,
} from '../../types/homeworkSubmission';
import { HomeworkModel } from '../../types/homework';
import { UserSession } from '../../types/auth';
import { SEED_HOMEWORK_SUBMISSIONS } from '../../db/homeworkSubmissionSeeds';
import { homeworkService } from './homeworkService';
import { HomeworkAuthorizationService } from './homeworkAuthorizationService';
import { HomeworkGradingService } from './homeworkGradingService';
import { homeworkRubricService } from './homeworkRubricService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { auditLogger } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';

const SUBMISSION_STORAGE_KEY = 'tgg_homework_submissions_v1';

class HomeworkSubmissionService {
  private submissions: HomeworkSubmission[] = [];
  private listeners: Array<(items: HomeworkSubmission[]) => void> = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(SUBMISSION_STORAGE_KEY);
      if (stored) {
        this.submissions = JSON.parse(stored);
      } else {
        this.submissions = [...SEED_HOMEWORK_SUBMISSIONS];
        this.saveToStorage();
      }
    } catch {
      this.submissions = [...SEED_HOMEWORK_SUBMISSIONS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(SUBMISSION_STORAGE_KEY, JSON.stringify(this.submissions));
    } catch (e) {
      console.error('Failed to persist homework submissions data', e);
    }
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(this.submissions);
      } catch (err) {
        console.error('Homework submission listener error', err);
      }
    });
  }

  public subscribe(listener: (items: HomeworkSubmission[]) => void): () => void {
    this.listeners.push(listener);
    listener(this.submissions);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  // =========================================================================
  // SUBMISSION RETRIEVAL & QUERYING
  // =========================================================================

  public getAllSubmissions(filters?: SubmissionFilterParams, session?: UserSession | null): HomeworkSubmission[] {
    let list = [...this.submissions];

    if (filters?.homeworkId && filters.homeworkId !== 'all') {
      list = list.filter((s) => s.homeworkId === filters.homeworkId);
    }
    if (filters?.studentId) {
      list = list.filter((s) => s.studentId === filters.studentId);
    }
    if (filters?.classId && filters.classId !== 'all') {
      list = list.filter((s) => s.classId === filters.classId);
    }
    if (filters?.sectionId && filters.sectionId !== 'all') {
      list = list.filter((s) => s.sectionId === filters.sectionId);
    }
    if (filters?.subjectId && filters.subjectId !== 'all') {
      list = list.filter((s) => s.subjectId === filters.subjectId);
    }
    if (filters?.status && filters.status !== 'all') {
      if (filters.status === 'awaiting_review') {
        list = list.filter((s) => s.status === 'submitted' || s.status === 'late');
      } else {
        list = list.filter((s) => s.status === filters.status);
      }
    }
    if (filters?.lateOnly) {
      list = list.filter((s) => s.lateStatus === 'late' || s.lateStatus === 'very_late');
    }
    if (filters?.gradedOnly) {
      list = list.filter((s) => s.status === 'graded');
    }
    if (filters?.ungradedOnly) {
      list = list.filter((s) => s.status === 'submitted' || s.status === 'late' || s.status === 'under_review');
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (s) =>
          s.studentName.toLowerCase().includes(q) ||
          s.studentAdmissionNumber.toLowerCase().includes(q) ||
          s.studentRollNumber?.toLowerCase().includes(q) ||
          s.referenceCode.toLowerCase().includes(q)
      );
    }

    // Role-based redaction (hide privateNotes if student/parent)
    return list.map((s) => HomeworkAuthorizationService.sanitizeSubmissionForRole(s, session || null));
  }

  public getSubmissionById(id: string, session?: UserSession | null): HomeworkSubmission | null {
    const sub = this.submissions.find((s) => s.id === id);
    if (!sub) return null;

    const authCheck = HomeworkAuthorizationService.canViewSubmission(session || null, sub);
    if (!authCheck.isAuthorized) {
      throw new Error(authCheck.reason || 'Unauthorized to view this submission.');
    }

    return HomeworkAuthorizationService.sanitizeSubmissionForRole(sub, session || null);
  }

  public getSubmissionForStudent(
    homeworkId: string,
    studentId: string,
    session?: UserSession | null
  ): HomeworkSubmission | null {
    const sub = this.submissions.find((s) => s.homeworkId === homeworkId && s.studentId === studentId);
    if (!sub) return null;

    const authCheck = HomeworkAuthorizationService.canViewSubmission(session || null, sub, studentId);
    if (!authCheck.isAuthorized) {
      throw new Error(authCheck.reason || 'Unauthorized to view this submission.');
    }

    return HomeworkAuthorizationService.sanitizeSubmissionForRole(sub, session || null);
  }

  public getStudentSubmission(
    homeworkId: string,
    studentId: string,
    session?: UserSession | null
  ): HomeworkSubmission | null {
    return this.getSubmissionForStudent(homeworkId, studentId, session);
  }

  // =========================================================================
  // STUDENT WORKFLOW: DRAFT & FINAL SUBMISSION
  // =========================================================================

  /**
   * Saves or updates a student's draft submission
   */
  public saveDraft(payload: SaveDraftPayload, session?: UserSession | null): HomeworkSubmission {
    const homework = homeworkService.getById(payload.homeworkId);
    if (!homework) {
      throw new Error('Homework assignment not found.');
    }

    // Authorization check
    const authCheck = HomeworkAuthorizationService.canSubmitHomework(session || null, homework, payload.studentId);
    if (!authCheck.isAuthorized) {
      throw new Error(authCheck.reason || 'Cannot save draft for this homework.');
    }

    const studentInfo = this.getStudentDetails(payload.studentId);
    const existingIndex = this.submissions.findIndex(
      (s) => s.homeworkId === payload.homeworkId && s.studentId === payload.studentId
    );

    const now = new Date().toISOString();
    let submission: HomeworkSubmission;

    if (existingIndex >= 0) {
      submission = {
        ...this.submissions[existingIndex],
        isDraft: true,
        draftContent: {
          textAnswer: payload.textAnswer,
          files: payload.files || [],
          links: payload.links || [],
          studentComment: payload.studentComment,
          lastSavedAt: now,
        },
        updatedAt: now,
      };
      this.submissions[existingIndex] = submission;
    } else {
      submission = {
        id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        organizationId: homework.organizationId,
        campusId: homework.campusId,
        academicYearId: homework.academicYearId,
        homeworkId: homework.id,
        studentId: payload.studentId,
        studentName: studentInfo.fullName,
        studentAdmissionNumber: studentInfo.admissionNumber,
        studentRollNumber: studentInfo.rollNumber,
        studentAvatarUrl: studentInfo.avatarUrl,
        classId: homework.classId,
        className: homework.className,
        sectionId: homework.sectionId,
        sectionName: homework.sectionName,
        subjectId: homework.subjectId,
        subjectName: homework.subjectName,
        subjectCode: homework.subjectCode,
        currentAttempt: 0,
        status: 'draft',
        isDraft: true,
        draftContent: {
          textAnswer: payload.textAnswer,
          files: payload.files || [],
          links: payload.links || [],
          studentComment: payload.studentComment,
          lastSavedAt: now,
        },
        attempts: [],
        reviewHistory: [],
        gradeCorrections: [],
        referenceCode: this.generateReferenceCode(homework, studentInfo.rollNumber || '01'),
        createdAt: now,
        updatedAt: now,
      };
      this.submissions.unshift(submission);
    }

    this.saveToStorage();
    this.notify();

    // Audit Logging
    auditLogger.log({
      organizationId: homework.organizationId,
      campusId: homework.campusId,
      actorId: session?.userId || payload.studentId,
      actorName: session?.fullName || studentInfo.fullName,
      actorEmail: session?.email || 'student@greatgarden.edu',
      actorRole: session?.activeRole || 'student',
      action: 'SUBMISSION_SAVED',
      entityType: 'HomeworkSubmission',
      entityId: submission.id,
      entityName: `${homework.title} - ${studentInfo.fullName}`,
      status: 'SUCCESS',
      changesSummary: `Draft saved for ${homework.title}`,
    });

    return submission;
  }

  /**
   * Finalizes homework submission (Creates a new immutable attempt, calculates late status)
   */
  public submitHomework(payload: SubmitHomeworkPayload, session?: UserSession | null): HomeworkSubmission {
    const homework = homeworkService.getById(payload.homeworkId);
    if (!homework) {
      throw new Error('Homework assignment not found.');
    }

    const authCheck = HomeworkAuthorizationService.canSubmitHomework(session || null, homework, payload.studentId);
    if (!authCheck.isAuthorized) {
      throw new Error(authCheck.reason || 'Submission not allowed.');
    }

    // Require at least text, file, or link
    const hasText = Boolean(payload.textAnswer && payload.textAnswer.trim().length > 0);
    const hasFiles = Boolean(payload.files && payload.files.length > 0);
    const hasLinks = Boolean(payload.links && payload.links.length > 0);

    if (!hasText && !hasFiles && !hasLinks) {
      throw new Error('Submission cannot be empty. Please provide a written answer, upload a file, or add a link.');
    }

    // Check submission date against homework due date
    const now = new Date();
    const dueDateTime = new Date(`${homework.dueDate}T${homework.dueTime || '23:59:59'}`);
    const isLate = now > dueDateTime;
    const minutesLate = isLate ? Math.max(1, Math.round((now.getTime() - dueDateTime.getTime()) / (1000 * 60))) : 0;
    const lateStatus = !isLate ? 'on_time' : minutesLate > 24 * 60 ? 'very_late' : 'late';
    const submissionStatus = isLate ? 'late' : 'submitted';

    const studentInfo = this.getStudentDetails(payload.studentId);
    const existingIndex = this.submissions.findIndex(
      (s) => s.homeworkId === payload.homeworkId && s.studentId === payload.studentId
    );

    let submission: HomeworkSubmission;
    let nextAttemptNumber = 1;

    if (existingIndex >= 0) {
      const existing = this.submissions[existingIndex];
      nextAttemptNumber = existing.attempts.length + 1;

      const newAttempt: HomeworkSubmissionAttempt = {
        id: `att_${Date.now()}_${nextAttemptNumber}`,
        submissionId: existing.id,
        attemptNumber: nextAttemptNumber,
        submittedAt: now.toISOString(),
        status: submissionStatus,
        lateStatus,
        minutesLate,
        textAnswer: payload.textAnswer,
        files: payload.files || [],
        links: payload.links || [],
        studentComment: payload.studentComment,
      };

      submission = {
        ...existing,
        currentAttempt: nextAttemptNumber,
        status: submissionStatus,
        lateStatus,
        submittedAt: now.toISOString(),
        isDraft: false,
        draftContent: undefined, // Clear draft once submitted
        attempts: [...existing.attempts, newAttempt],
        updatedAt: now.toISOString(),
      };

      this.submissions[existingIndex] = submission;
    } else {
      const newSubmissionId = `sub_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      const newAttempt: HomeworkSubmissionAttempt = {
        id: `att_${Date.now()}_1`,
        submissionId: newSubmissionId,
        attemptNumber: 1,
        submittedAt: now.toISOString(),
        status: submissionStatus,
        lateStatus,
        minutesLate,
        textAnswer: payload.textAnswer,
        files: payload.files || [],
        links: payload.links || [],
        studentComment: payload.studentComment,
      };

      submission = {
        id: newSubmissionId,
        organizationId: homework.organizationId,
        campusId: homework.campusId,
        academicYearId: homework.academicYearId,
        homeworkId: homework.id,
        studentId: payload.studentId,
        studentName: studentInfo.fullName,
        studentAdmissionNumber: studentInfo.admissionNumber,
        studentRollNumber: studentInfo.rollNumber,
        studentAvatarUrl: studentInfo.avatarUrl,
        classId: homework.classId,
        className: homework.className,
        sectionId: homework.sectionId,
        sectionName: homework.sectionName,
        subjectId: homework.subjectId,
        subjectName: homework.subjectName,
        subjectCode: homework.subjectCode,
        currentAttempt: 1,
        status: submissionStatus,
        lateStatus,
        submittedAt: now.toISOString(),
        isDraft: false,
        attempts: [newAttempt],
        reviewHistory: [],
        gradeCorrections: [],
        referenceCode: this.generateReferenceCode(homework, studentInfo.rollNumber || '01'),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };

      this.submissions.unshift(submission);
    }

    this.saveToStorage();
    this.notify();

    // Audit Logging
    auditLogger.log({
      organizationId: homework.organizationId,
      campusId: homework.campusId,
      actorId: session?.userId || payload.studentId,
      actorName: session?.fullName || studentInfo.fullName,
      actorEmail: session?.email || 'student@greatgarden.edu',
      actorRole: session?.activeRole || 'student',
      action: nextAttemptNumber > 1 ? 'SUBMISSION_RESUBMITTED' : 'SUBMISSION_SUBMITTED',
      entityType: 'HomeworkSubmission',
      entityId: submission.id,
      entityName: `${homework.title} - ${studentInfo.fullName}`,
      status: 'SUCCESS',
      changesSummary: `Attempt #${nextAttemptNumber} submitted (${lateStatus})`,
    });

    // Notify Teacher
    notificationService.send({
      campusId: homework.campusId,
      recipientId: homework.teacherId,
      title: `Homework Submitted: ${studentInfo.fullName}`,
      message: `${studentInfo.fullName} submitted "${homework.title}" (${homework.subjectName}) - Attempt #${nextAttemptNumber}${isLate ? ' [LATE]' : ''}.`,
      channels: ['in_app'],
      priority: isLate ? 'high' : 'normal',
      category: 'academic',
    });

    return submission;
  }

  // =========================================================================
  // TEACHER WORKFLOW: REVIEW, GRADING & RESUBMISSION REQUESTS
  // =========================================================================

  /**
   * Reviews and grades a student submission
   */
  public reviewSubmission(payload: ReviewSubmissionPayload, session?: UserSession | null): HomeworkSubmission {
    const existingIndex = this.submissions.findIndex((s) => s.id === payload.submissionId);
    if (existingIndex < 0) {
      throw new Error('Submission record not found.');
    }

    const sub = this.submissions[existingIndex];
    const homework = homeworkService.getById(sub.homeworkId);
    if (!homework) {
      throw new Error('Associated homework assignment not found.');
    }

    const authCheck = HomeworkAuthorizationService.canReviewHomework(session || null, homework);
    if (!authCheck.isAuthorized) {
      throw new Error(authCheck.reason || 'Unauthorized to review homework.');
    }

    const now = new Date().toISOString();
    const reviewerId = session?.userId || 'tch_001';
    const reviewerName = session?.fullName || 'Faculty Reviewer';
    const reviewerRole = session?.activeRole || 'teacher';

    const maxMarks = homework.maxMarks || 100;
    let marksAwarded = payload.marksAwarded;
    let percentage: number | undefined;
    let grade: string | undefined;
    let rubricSnapshot: any = undefined;

    // Handle rubric score conversion if rubric scores provided
    if (payload.rubricScores && payload.rubricScores.length > 0 && homework.rubricId) {
      rubricSnapshot = homeworkRubricService.createRubricSnapshot(homework.rubricId, payload.rubricScores);
      if (marksAwarded === undefined || marksAwarded === null) {
        marksAwarded = homeworkRubricService.convertRubricScoreToMarks(
          payload.rubricScores,
          rubricSnapshot.maxScore,
          maxMarks
        );
      }
    }

    if (payload.action === 'grade') {
      const validation = HomeworkGradingService.validateMarks(marksAwarded, maxMarks);
      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      percentage = HomeworkGradingService.calculatePercentage(marksAwarded!, maxMarks);
      grade = payload.grade || HomeworkGradingService.resolveLetterGrade(percentage);
    }

    const review: HomeworkReview = {
      id: `rev_${Date.now()}_${sub.currentAttempt}`,
      submissionId: sub.id,
      attemptNumber: sub.currentAttempt,
      reviewerId,
      reviewerName,
      reviewerRole,
      reviewedAt: now,
      marksAwarded,
      maxMarks,
      percentage,
      grade,
      isPassed: marksAwarded !== undefined ? HomeworkGradingService.isPassingScore(marksAwarded, maxMarks, homework.passMarks) : undefined,
      rubricSnapshot,
      feedback: {
        generalFeedback: payload.generalFeedback,
        strengths: payload.strengths,
        improvements: payload.improvements,
        nextSteps: payload.nextSteps,
      },
      privateNotes: payload.privateNotes,
      status: payload.action === 'grade' ? 'graded' : payload.action === 'request_resubmission' ? 'resubmission_requested' : 'returned',
      resubmissionDetails:
        payload.action === 'request_resubmission'
          ? {
              reason: payload.resubmissionReason || 'Resubmission requested by teacher.',
              instructions: payload.resubmissionInstructions || 'Please revise your submission per feedback and resubmit.',
              newDeadline: payload.resubmissionNewDeadline,
            }
          : undefined,
    };

    const newStatus =
      payload.action === 'grade'
        ? 'graded'
        : payload.action === 'request_resubmission'
        ? 'resubmission_requested'
        : 'returned';

    const updatedSubmission: HomeworkSubmission = {
      ...sub,
      status: newStatus,
      latestReview: review,
      reviewHistory: [...(sub.reviewHistory || []), review],
      finalMarks: payload.action === 'grade' ? marksAwarded : sub.finalMarks,
      finalPercentage: payload.action === 'grade' ? percentage : sub.finalPercentage,
      finalGrade: payload.action === 'grade' ? grade : sub.finalGrade,
      gradedAt: payload.action === 'grade' ? now : sub.gradedAt,
      updatedAt: now,
    };

    this.submissions[existingIndex] = updatedSubmission;
    this.saveToStorage();
    this.notify();

    // Audit Logging
    auditLogger.log({
      organizationId: sub.organizationId,
      campusId: sub.campusId,
      actorId: reviewerId,
      actorName: reviewerName,
      actorEmail: session?.email || 'teacher@greatgarden.edu',
      actorRole: reviewerRole,
      action: payload.action === 'grade' ? 'SUBMISSION_GRADED' : payload.action === 'request_resubmission' ? 'RESUBMISSION_REQUESTED' : 'SUBMISSION_RETURNED',
      entityType: 'HomeworkReview',
      entityId: review.id,
      entityName: `${homework.title} - ${sub.studentName}`,
      status: 'SUCCESS',
      changesSummary: `Reviewed: ${payload.action} (${marksAwarded ?? 0}/${maxMarks})`,
    });

    // Notify Student
    notificationService.send({
      campusId: sub.campusId,
      recipientId: sub.studentId,
      title: payload.action === 'grade' ? `Homework Graded: ${homework.title}` : `Homework Feedback: ${homework.title}`,
      message:
        payload.action === 'grade'
          ? `Your submission for "${homework.title}" was graded: ${marksAwarded}/${maxMarks} (${grade}).`
          : payload.action === 'request_resubmission'
          ? `Teacher requested resubmission on "${homework.title}". Please check feedback.`
          : `Teacher returned your submission for "${homework.title}" with comments.`,
      channels: ['in_app'],
      priority: payload.action === 'request_resubmission' ? 'high' : 'normal',
      category: 'academic',
    });

    return updatedSubmission;
  }

  /**
   * Corrects a previously finalized grade with audit trail
   */
  public correctGrade(payload: CorrectGradePayload, session?: UserSession | null): HomeworkSubmission {
    const existingIndex = this.submissions.findIndex((s) => s.id === payload.submissionId);
    if (existingIndex < 0) {
      throw new Error('Submission record not found.');
    }

    const sub = this.submissions[existingIndex];
    const homework = homeworkService.getById(sub.homeworkId);
    if (!homework) {
      throw new Error('Associated homework assignment not found.');
    }

    const maxMarks = homework.maxMarks || 100;
    const validation = HomeworkGradingService.validateMarks(payload.newMarks, maxMarks);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    if (!payload.reason || payload.reason.trim().length < 5) {
      throw new Error('Please provide a descriptive reason for this grade correction.');
    }

    const oldMarks = sub.finalMarks ?? 0;
    const correction = HomeworkGradingService.createGradeCorrectionRecord(
      oldMarks,
      payload.newMarks,
      payload.reason.trim(),
      session?.userId || 'tch_001',
      session?.fullName || 'Faculty Reviewer',
      maxMarks
    );

    const newPct = HomeworkGradingService.calculatePercentage(payload.newMarks, maxMarks);
    const newGrade = payload.newGrade || HomeworkGradingService.resolveLetterGrade(newPct);
    const now = new Date().toISOString();

    const updatedSubmission: HomeworkSubmission = {
      ...sub,
      finalMarks: payload.newMarks,
      finalPercentage: newPct,
      finalGrade: newGrade,
      gradeCorrections: [...(sub.gradeCorrections || []), correction],
      updatedAt: now,
    };

    if (updatedSubmission.latestReview) {
      updatedSubmission.latestReview = {
        ...updatedSubmission.latestReview,
        marksAwarded: payload.newMarks,
        percentage: newPct,
        grade: newGrade,
      };
    }

    this.submissions[existingIndex] = updatedSubmission;
    this.saveToStorage();
    this.notify();

    // Audit Logging
    auditLogger.log({
      organizationId: sub.organizationId,
      campusId: sub.campusId,
      actorId: session?.userId || 'tch_001',
      actorName: session?.fullName || 'Faculty Reviewer',
      actorEmail: session?.email || 'teacher@greatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'GRADE_CORRECTED',
      entityType: 'HomeworkSubmission',
      entityId: sub.id,
      entityName: `${homework.title} - ${sub.studentName}`,
      status: 'SUCCESS',
      previousState: { marks: oldMarks, grade: sub.finalGrade },
      newState: { marks: payload.newMarks, grade: newGrade },
      changesSummary: `Marks corrected from ${oldMarks} to ${payload.newMarks}. Reason: ${payload.reason}`,
    });

    return updatedSubmission;
  }

  /**
   * Reopens a closed/locked submission for a student with a custom deadline
   */
  public reopenSubmission(payload: ReopenSubmissionPayload, session?: UserSession | null): HomeworkSubmission {
    const existingIndex = this.submissions.findIndex(
      (s) => s.homeworkId === payload.homeworkId && s.studentId === payload.studentId
    );

    const homework = homeworkService.getById(payload.homeworkId);
    if (!homework) throw new Error('Homework not found.');

    const now = new Date().toISOString();
    const reopenedDetails = {
      reopenedAt: now,
      reopenedById: session?.userId || 'tch_001',
      reopenedByName: session?.fullName || 'Faculty Reviewer',
      reason: payload.reason,
      newDeadline: payload.newDeadline,
    };

    let sub: HomeworkSubmission;
    if (existingIndex >= 0) {
      sub = {
        ...this.submissions[existingIndex],
        status: 'draft',
        isDraft: true,
        reopenedDetails,
        updatedAt: now,
      };
      this.submissions[existingIndex] = sub;
    } else {
      const studentInfo = this.getStudentDetails(payload.studentId);
      sub = {
        id: `sub_${Date.now()}_reopened`,
        organizationId: homework.organizationId,
        campusId: homework.campusId,
        academicYearId: homework.academicYearId,
        homeworkId: homework.id,
        studentId: payload.studentId,
        studentName: studentInfo.fullName,
        studentAdmissionNumber: studentInfo.admissionNumber,
        studentRollNumber: studentInfo.rollNumber,
        studentAvatarUrl: studentInfo.avatarUrl,
        classId: homework.classId,
        className: homework.className,
        sectionId: homework.sectionId,
        sectionName: homework.sectionName,
        subjectId: homework.subjectId,
        subjectName: homework.subjectName,
        subjectCode: homework.subjectCode,
        currentAttempt: 0,
        status: 'draft',
        isDraft: true,
        attempts: [],
        reviewHistory: [],
        gradeCorrections: [],
        reopenedDetails,
        referenceCode: this.generateReferenceCode(homework, studentInfo.rollNumber || '01'),
        createdAt: now,
        updatedAt: now,
      };
      this.submissions.unshift(sub);
    }

    this.saveToStorage();
    this.notify();

    auditLogger.log({
      organizationId: homework.organizationId,
      campusId: homework.campusId,
      actorId: session?.userId || 'tch_001',
      actorName: session?.fullName || 'Faculty Reviewer',
      actorEmail: session?.email || 'teacher@greatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'SUBMISSION_REOPENED',
      entityType: 'HomeworkSubmission',
      entityId: sub.id,
      entityName: `${homework.title} - ${sub.studentName}`,
      status: 'SUCCESS',
      changesSummary: `Reopened for resubmission: ${reopenedDetails.reason}`,
    });

    return sub;
  }

  /**
   * Grants medical or administrative exemption to a student
   */
  public exemptStudent(payload: ExemptStudentPayload, session?: UserSession | null): HomeworkSubmission {
    const homework = homeworkService.getById(payload.homeworkId);
    if (!homework) throw new Error('Homework not found.');

    const studentInfo = this.getStudentDetails(payload.studentId);
    const existingIndex = this.submissions.findIndex(
      (s) => s.homeworkId === payload.homeworkId && s.studentId === payload.studentId
    );

    const now = new Date().toISOString();
    const exemption = {
      id: `exm_${Date.now()}`,
      studentId: payload.studentId,
      homeworkId: payload.homeworkId,
      type: payload.type,
      reason: payload.reason,
      grantedById: session?.userId || 'tch_001',
      grantedByName: session?.fullName || 'Faculty Reviewer',
      grantedAt: now,
    };

    let sub: HomeworkSubmission;
    if (existingIndex >= 0) {
      sub = {
        ...this.submissions[existingIndex],
        status: payload.type === 'excused' ? 'excused' : 'waived',
        exemption,
        updatedAt: now,
      };
      this.submissions[existingIndex] = sub;
    } else {
      sub = {
        id: `sub_${Date.now()}_exempt`,
        organizationId: homework.organizationId,
        campusId: homework.campusId,
        academicYearId: homework.academicYearId,
        homeworkId: homework.id,
        studentId: payload.studentId,
        studentName: studentInfo.fullName,
        studentAdmissionNumber: studentInfo.admissionNumber,
        studentRollNumber: studentInfo.rollNumber,
        studentAvatarUrl: studentInfo.avatarUrl,
        classId: homework.classId,
        className: homework.className,
        sectionId: homework.sectionId,
        sectionName: homework.sectionName,
        subjectId: homework.subjectId,
        subjectName: homework.subjectName,
        subjectCode: homework.subjectCode,
        currentAttempt: 0,
        status: payload.type === 'excused' ? 'excused' : 'waived',
        isDraft: false,
        attempts: [],
        reviewHistory: [],
        gradeCorrections: [],
        exemption,
        referenceCode: this.generateReferenceCode(homework, studentInfo.rollNumber || '01'),
        createdAt: now,
        updatedAt: now,
      };
      this.submissions.unshift(sub);
    }

    this.saveToStorage();
    this.notify();

    auditLogger.log({
      organizationId: homework.organizationId,
      campusId: homework.campusId,
      actorId: session?.userId || 'tch_001',
      actorName: session?.fullName || 'Faculty Reviewer',
      actorEmail: session?.email || 'teacher@greatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: payload.type === 'excused' ? 'HOMEWORK_EXCUSED' : 'HOMEWORK_WAIVED',
      entityType: 'HomeworkExemption',
      entityId: exemption.id,
      entityName: `${homework.title} - ${studentInfo.fullName}`,
      status: 'SUCCESS',
      changesSummary: `Exemption granted: ${payload.type} - ${payload.reason}`,
    });

    return sub;
  }

  // =========================================================================
  // STUDENT INBOX & COMPOSITE VIEWS
  // =========================================================================

  /**
   * Retrieves enriched student inbox items with calculated real-time statuses
   */
  public getStudentInbox(
    studentId: string,
    session?: UserSession | null,
    statusFilter = 'all',
    subjectFilter = 'all',
    searchQuery = ''
  ): StudentHomeworkInboxItem[] {
    const allHomework = homeworkService.getAll({ status: 'published' }, session || null);
    const now = new Date();

    const items: StudentHomeworkInboxItem[] = allHomework.map((hw) => {
      const submission = this.submissions.find((s) => s.homeworkId === hw.id && s.studentId === studentId);
      const sanitizedSub = submission ? HomeworkAuthorizationService.sanitizeSubmissionForRole(submission, session || null) : undefined;

      const dueDateTime = new Date(`${hw.dueDate}T${hw.dueTime || '23:59:59'}`);
      const isPastDue = now > dueDateTime;

      const todayStr = now.toISOString().split('T')[0];
      const isDueToday = hw.dueDate === todayStr;

      const timeDiffDays = (dueDateTime.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      const isDueSoon = !isPastDue && timeDiffDays >= 0 && timeDiffDays <= 2;

      // Determine precise derived status
      let derivedStatus: StudentHomeworkInboxItem['derivedStatus'] = 'new';

      if (sanitizedSub?.status === 'excused' || sanitizedSub?.status === 'waived') {
        derivedStatus = 'excused';
      } else if (sanitizedSub?.status === 'graded') {
        derivedStatus = 'graded';
      } else if (sanitizedSub?.status === 'resubmission_requested') {
        derivedStatus = 'resubmission_requested';
      } else if (sanitizedSub?.status === 'returned') {
        derivedStatus = 'returned';
      } else if (sanitizedSub?.status === 'submitted' || sanitizedSub?.status === 'late' || sanitizedSub?.status === 'under_review') {
        derivedStatus = 'submitted';
      } else if (isPastDue) {
        derivedStatus = 'overdue';
      } else if (isDueToday) {
        derivedStatus = 'due_today';
      } else if (isDueSoon) {
        derivedStatus = 'due_soon';
      } else {
        derivedStatus = sanitizedSub?.isDraft ? 'pending' : 'new';
      }

      const canSubmit =
        derivedStatus !== 'graded' &&
        derivedStatus !== 'excused' &&
        (derivedStatus !== 'submitted' || sanitizedSub?.status === 'resubmission_requested') &&
        (!isPastDue || hw.allowLateSubmission);

      const canResubmit =
        sanitizedSub?.status === 'resubmission_requested' ||
        (sanitizedSub?.status === 'submitted' && !isPastDue);

      return {
        homeworkId: hw.id,
        title: hw.title,
        description: hw.description,
        instructions: hw.instructions,
        homeworkType: hw.homeworkType,
        priority: hw.priority,
        subjectId: hw.subjectId,
        subjectName: hw.subjectName,
        subjectCode: hw.subjectCode,
        teacherId: hw.teacherId,
        teacherName: hw.teacherName,
        teacherAvatarUrl: hw.teacherAvatarUrl,
        classId: hw.classId,
        className: hw.className,
        sectionId: hw.sectionId,
        sectionName: hw.sectionName,
        issueDate: hw.issueDate,
        dueDate: hw.dueDate,
        dueTime: hw.dueTime,
        gradingMethod: hw.gradingMethod,
        maxMarks: hw.maxMarks,
        passMarks: hw.passMarks,
        allowLateSubmission: hw.allowLateSubmission,
        lateSubmissionCutoff: hw.lateSubmissionCutoff,
        attachmentsCount: hw.attachments?.length || 0,
        resourceLinksCount: hw.resourceLinks?.length || 0,
        curriculumTopicTitle: hw.curriculumRef?.topicTitle,
        learningObjectives: hw.curriculumRef?.learningObjectiveCodes,
        submission: sanitizedSub,
        derivedStatus,
        isOverdue: isPastDue && (!sanitizedSub || sanitizedSub.status === 'draft'),
        isDueToday,
        isDueSoon,
        canSubmit,
        canResubmit,
        marksObtained: sanitizedSub?.finalMarks,
        grade: sanitizedSub?.finalGrade,
        hasFeedback: Boolean(sanitizedSub?.latestReview?.feedback?.generalFeedback || sanitizedSub?.latestReview?.feedback?.strengths),
      };
    });

    // Apply filters
    let filtered = items;

    if (subjectFilter && subjectFilter !== 'all') {
      filtered = filtered.filter((i) => i.subjectId === subjectFilter);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.subjectName.toLowerCase().includes(q) ||
          i.teacherName.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q)
      );
    }

    if (statusFilter && statusFilter !== 'all') {
      switch (statusFilter) {
        case 'pending':
          filtered = filtered.filter((i) => ['new', 'pending', 'due_today', 'due_soon'].includes(i.derivedStatus));
          break;
        case 'due_today':
          filtered = filtered.filter((i) => i.derivedStatus === 'due_today');
          break;
        case 'due_soon':
          filtered = filtered.filter((i) => i.derivedStatus === 'due_soon');
          break;
        case 'overdue':
          filtered = filtered.filter((i) => i.derivedStatus === 'overdue');
          break;
        case 'submitted':
          filtered = filtered.filter((i) => i.derivedStatus === 'submitted');
          break;
        case 'graded':
          filtered = filtered.filter((i) => i.derivedStatus === 'graded');
          break;
        case 'resubmission':
          filtered = filtered.filter((i) => i.derivedStatus === 'resubmission_requested' || i.derivedStatus === 'returned');
          break;
        case 'completed':
          filtered = filtered.filter((i) => ['graded', 'submitted'].includes(i.derivedStatus));
          break;
      }
    }

    return filtered;
  }

  // =========================================================================
  // CLASS ROSTER SUMMARY & TEACHER DASHBOARD
  // =========================================================================

  /**
   * Generates a complete class roster submission summary for a homework assignment
   */
  public getClassSubmissionsSummary(homeworkId: string, session?: UserSession | null): ClassSubmissionSummary {
    const homework = homeworkService.getById(homeworkId);
    if (!homework) {
      throw new Error('Homework assignment not found.');
    }

    // Get enrolled students for this class & section
    const res = studentEnrollmentService.getEnrollments({
      classId: homework.classId,
      sectionId: homework.sectionId,
      status: 'active' as any,
    });
    const enrollments = res.enrollments;

    const submissionsForHw = this.submissions.filter((s) => s.homeworkId === homeworkId);
    const now = new Date();
    const dueDateTime = new Date(`${homework.dueDate}T${homework.dueTime || '23:59:59'}`);
    const isPastDue = now > dueDateTime;

    const roster: ClassRosterSubmissionItem[] = enrollments.map((enr) => {
      const sub = submissionsForHw.find((s) => s.studentId === enr.studentId);
      const studentInfo = this.getStudentDetails(enr.studentId, enr.studentName);

      let status: ClassRosterSubmissionItem['submissionStatus'] = 'missing';

      if (sub) {
        status = sub.status;
      } else if (!isPastDue) {
        status = 'draft';
      } else {
        status = 'missing';
      }

      return {
        studentId: enr.studentId,
        studentName: enr.studentName || studentInfo.fullName,
        admissionNumber: enr.admissionNumber || studentInfo.admissionNumber,
        rollNumber: enr.rollNumber || studentInfo.rollNumber,
        avatarUrl: studentInfo.avatarUrl,
        submissionStatus: status,
        submission: sub ? HomeworkAuthorizationService.sanitizeSubmissionForRole(sub, session || null) : undefined,
        submittedAt: sub?.submittedAt,
        lateStatus: sub?.lateStatus,
        attemptNumber: sub?.currentAttempt || 0,
        marks: sub?.finalMarks,
        maxMarks: homework.maxMarks,
        grade: sub?.finalGrade,
        isReviewed: sub?.status === 'graded',
      };
    });

    // Compute metrics
    const totalTarget = roster.length > 0 ? roster.length : homework.totalTargetStudents || 1;
    const totalSubmitted = roster.filter((r) => ['submitted', 'late', 'graded', 'under_review', 'resubmission_requested', 'returned'].includes(r.submissionStatus)).length;
    const totalGraded = roster.filter((r) => r.submissionStatus === 'graded').length;
    const totalAwaitingReview = roster.filter((r) => ['submitted', 'late', 'under_review'].includes(r.submissionStatus)).length;
    const totalMissing = roster.filter((r) => r.submissionStatus === 'missing').length;
    const totalLate = roster.filter((r) => r.lateStatus === 'late' || r.lateStatus === 'very_late').length;
    const totalExcused = roster.filter((r) => r.submissionStatus === 'excused' || r.submissionStatus === 'waived').length;
    const submissionRate = Math.round((totalSubmitted / (totalTarget || 1)) * 100);

    return {
      homeworkId: homework.id,
      homeworkTitle: homework.title,
      subjectName: homework.subjectName,
      className: homework.className,
      sectionName: homework.sectionName,
      dueDate: homework.dueDate,
      dueTime: homework.dueTime,
      maxMarks: homework.maxMarks,
      totalTargetStudents: totalTarget,
      totalSubmitted,
      totalGraded,
      totalAwaitingReview,
      totalMissing,
      totalLate,
      totalExcused,
      submissionRate,
      roster,
    };
  }

  // =========================================================================
  // HELPER UTILITIES
  // =========================================================================

  private getStudentDetails(studentId: string, fallbackName?: string): {
    fullName: string;
    admissionNumber: string;
    rollNumber: string;
    avatarUrl: string;
  } {
    const demoStudents: Record<string, any> = {
      std_001: { fullName: 'Lucas Lawrence', admissionNumber: 'ADM-2024-0012', rollNumber: '10-A-01', avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80' },
      std_002: { fullName: 'Maya Lin', admissionNumber: 'ADM-2024-0018', rollNumber: '10-A-02', avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80' },
      std_003: { fullName: 'James Wilson', admissionNumber: 'ADM-2024-0025', rollNumber: '10-A-03', avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
      std_004: { fullName: 'Ethan Hunt', admissionNumber: 'ADM-2024-0031', rollNumber: '10-A-04', avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
      std_005: { fullName: 'Sophia Chen', admissionNumber: 'ADM-2024-0042', rollNumber: '10-A-05', avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
      std_006: { fullName: 'Noah Clark', admissionNumber: 'ADM-2024-0048', rollNumber: '10-A-06', avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80' },
    };

    if (demoStudents[studentId]) {
      return demoStudents[studentId];
    }

    return {
      fullName: fallbackName || `Student ${studentId}`,
      admissionNumber: `ADM-${studentId.toUpperCase()}`,
      rollNumber: '10-A-99',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    };
  }

  private generateReferenceCode(homework: HomeworkModel, rollNumber: string): string {
    const subCode = homework.subjectCode ? homework.subjectCode.replace(/[^a-zA-Z0-9]/g, '') : 'HW';
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `SUB-TGG-2026-${rand}-${subCode}-${rollNumber}`;
  }
}

export const homeworkSubmissionService = new HomeworkSubmissionService();
