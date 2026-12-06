/**
 * The Great Garden School OS - Core Homework & Assignments Engine (Phase 9A)
 * Handles full lifecycle: draft, schedule, publish, cancel, archive, versioning,
 * calendar conflict warnings, attachment safety, RBAC enforcement, and audit logs.
 */

import {
  HomeworkModel,
  CreateHomeworkPayload,
  UpdateHomeworkPayload,
  HomeworkFilterParams,
  HomeworkStats,
  HomeworkVersion,
  HomeworkAttachment,
  HomeworkResourceLink,
} from '../../types/homework';
import { UserSession } from '../../types/auth';
import { SEED_HOMEWORK_ITEMS } from '../../db/homeworkSeeds';
import { auditLogger } from '../audit/auditService';
import { notificationService } from '../notification/notificationService';
import { HomeworkAuthorizationService } from './homeworkAuthorizationService';
import { HomeworkAttachmentService } from './homeworkAttachmentService';
import { HomeworkPublicationService } from './homeworkPublicationService';
import { academicCalendarService } from '../academic/academicCalendarService';
import { academicYearService } from '../academic/academicYearService';
import { classSectionService } from '../academic/classSectionService';
import { subjectService } from '../academic/subjectService';

const HOMEWORK_STORAGE_KEY = 'tgg_homework_engine_v1';

class HomeworkService {
  private homeworkList: HomeworkModel[] = [];
  private listeners: Array<(items: HomeworkModel[]) => void> = [];
  private schedulerIntervalId: any = null;

  constructor() {
    this.loadFromStorage();
    this.startAutoScheduler();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(HOMEWORK_STORAGE_KEY);
      if (stored) {
        this.homeworkList = JSON.parse(stored);
      } else {
        this.homeworkList = [...SEED_HOMEWORK_ITEMS];
        this.saveToStorage();
      }
    } catch {
      this.homeworkList = [...SEED_HOMEWORK_ITEMS];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(HOMEWORK_STORAGE_KEY, JSON.stringify(this.homeworkList));
    } catch (e) {
      console.error('Failed to persist homework data', e);
    }
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(this.homeworkList);
      } catch (err) {
        console.error('Homework listener error', err);
      }
    });
  }

  public subscribe(listener: (items: HomeworkModel[]) => void): () => void {
    this.listeners.push(listener);
    listener(this.homeworkList);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private startAutoScheduler(): void {
    // Run scheduled check every 60 seconds
    if (typeof window !== 'undefined') {
      this.schedulerIntervalId = setInterval(() => {
        this.processScheduledHomework();
      }, 60000);
    }
  }

  public processScheduledHomework(session?: UserSession): number {
    const { updatedList, publishedCount } = HomeworkPublicationService.checkAndPublishScheduled(
      this.homeworkList,
      session
    );

    if (publishedCount > 0) {
      this.homeworkList = updatedList;
      this.saveToStorage();
      this.notify();
    }

    return publishedCount;
  }

  // =========================================================================
  // QUERY & FILTERING
  // =========================================================================

  public getAll(filters?: HomeworkFilterParams, session?: UserSession): HomeworkModel[] {
    // Trigger auto-scheduler pass
    this.processScheduledHomework(session);

    let list = HomeworkAuthorizationService.filterVisibleHomework(session || null, this.homeworkList);

    if (!filters) return list;

    if (filters.campusId && filters.campusId !== 'all') {
      list = list.filter((h) => h.campusId === filters.campusId);
    }
    if (filters.academicYearId && filters.academicYearId !== 'all') {
      list = list.filter((h) => h.academicYearId === filters.academicYearId);
    }
    if (filters.termId && filters.termId !== 'all') {
      list = list.filter((h) => h.termId === filters.termId);
    }
    if (filters.classId && filters.classId !== 'all') {
      list = list.filter((h) => h.classId === filters.classId);
    }
    if (filters.sectionId && filters.sectionId !== 'all') {
      list = list.filter((h) => !h.sectionId || h.sectionId === filters.sectionId);
    }
    if (filters.subjectId && filters.subjectId !== 'all') {
      list = list.filter((h) => h.subjectId === filters.subjectId);
    }
    if (filters.teacherId && filters.teacherId !== 'all') {
      list = list.filter((h) => h.teacherId === filters.teacherId);
    }
    if (filters.status && filters.status !== 'all') {
      list = list.filter((h) => h.status === filters.status);
    }
    if (filters.homeworkType && filters.homeworkType !== 'all') {
      list = list.filter((h) => h.homeworkType === filters.homeworkType);
    }
    if (filters.priority && filters.priority !== 'all') {
      list = list.filter((h) => h.priority === filters.priority);
    }
    if (filters.submissionMode && filters.submissionMode !== 'all') {
      list = list.filter((h) => h.submissionMode === filters.submissionMode);
    }
    if (filters.curriculumUnitId) {
      list = list.filter((h) => h.curriculumRef?.unitId === filters.curriculumUnitId);
    }
    if (filters.dueDateFrom) {
      list = list.filter((h) => h.dueDate >= filters.dueDateFrom!);
    }
    if (filters.dueDateTo) {
      list = list.filter((h) => h.dueDate <= filters.dueDateTo!);
    }
    const searchString = filters.searchQuery || filters.search;
    if (searchString && searchString.trim()) {
      const q = searchString.toLowerCase().trim();
      list = list.filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.description.toLowerCase().includes(q) ||
          h.subjectName.toLowerCase().includes(q) ||
          h.subjectCode.toLowerCase().includes(q) ||
          h.className.toLowerCase().includes(q) ||
          (h.sectionName && h.sectionName.toLowerCase().includes(q)) ||
          h.teacherName.toLowerCase().includes(q) ||
          h.curriculumRef?.chapterTitle?.toLowerCase().includes(q) ||
          h.curriculumRef?.topicTitle?.toLowerCase().includes(q)
      );
    }

    // Sorting
    return list.sort((a, b) => {
      const dateA = new Date(a.dueDate + (a.dueTime ? `T${a.dueTime}` : '')).getTime();
      const dateB = new Date(b.dueDate + (b.dueTime ? `T${b.dueTime}` : '')).getTime();
      return dateB - dateA; // newest / upcoming first
    });
  }

  public getAllHomework(filters?: HomeworkFilterParams, session?: UserSession): HomeworkModel[] {
    return this.getAll(filters, session);
  }

  public getById(id: string, session?: UserSession): HomeworkModel | null {
    const hw = this.homeworkList.find((h) => h.id === id);
    if (!hw) return null;

    if (session) {
      const visible = HomeworkAuthorizationService.filterVisibleHomework(session, [hw]);
      if (visible.length === 0) return null;
    }

    return hw;
  }

  public getHomeworkById(id: string, session?: UserSession): HomeworkModel | null {
    return this.getById(id, session);
  }

  public getStats(session?: UserSession, filters?: Partial<HomeworkFilterParams>): HomeworkStats {
    const list = this.getAll(filters, session);
    const today = new Date().toISOString().split('T')[0];

    const subjectMap: Record<string, { count: number; activeCount: number }> = {};
    const classMap: Record<string, number> = {};

    let overdueCount = 0;
    let dueThisWeekCount = 0;
    let totalTargetStudents = 0;

    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const nextWeekStr = nextWeek.toISOString().split('T')[0];

    list.forEach((h) => {
      totalTargetStudents += h.totalTargetStudents || 0;
      if (h.status === 'published') {
        const isOverdue = new Date(h.dueDate + 'T' + (h.dueTime || '23:59:59')) < now;
        if (isOverdue) {
          overdueCount++;
        } else if (h.dueDate >= today && h.dueDate <= nextWeekStr) {
          dueThisWeekCount++;
        }
      }

      if (!subjectMap[h.subjectName]) {
        subjectMap[h.subjectName] = { count: 0, activeCount: 0 };
      }
      subjectMap[h.subjectName].count++;
      if (h.status === 'published') {
        subjectMap[h.subjectName].activeCount++;
      }

      classMap[h.className] = (classMap[h.className] || 0) + 1;
    });

    return {
      totalCount: list.length,
      publishedCount: list.filter((h) => h.status === 'published').length,
      scheduledCount: list.filter((h) => h.status === 'scheduled').length,
      draftCount: list.filter((h) => h.status === 'draft').length,
      archivedCount: list.filter((h) => h.status === 'archived').length,
      cancelledCount: list.filter((h) => h.status === 'cancelled').length,
      dueThisWeekCount,
      overdueCount,
      totalTargetStudents,
      subjectBreakdown: Object.entries(subjectMap).map(([subjectName, stats]) => ({
        subjectName,
        count: stats.count,
        activeCount: stats.activeCount,
      })),
      classBreakdown: Object.entries(classMap).map(([className, count]) => ({
        className,
        count,
      })),
    };
  }

  // =========================================================================
  // CALENDAR & HOLIDAY CONFLICT CHECKER
  // =========================================================================

  public checkHolidayConflict(
    dueDate: string,
    organizationId: string = 'org_the_great_garden',
    academicYearId?: string
  ): { isHoliday: boolean; holidayName?: string; holidayType?: string; warningMessage?: string } {
    try {
      const holidays = academicCalendarService.getHolidays(organizationId, { academicYearId });
      const matched = holidays.find(
        (h) => dueDate >= h.startDate && dueDate <= h.endDate && h.affectsStudents !== false
      );

      if (matched) {
        return {
          isHoliday: true,
          holidayName: matched.name,
          holidayType: matched.type,
          warningMessage: `Due date (${dueDate}) falls during school holiday: "${matched.name}" (${matched.startDate} to ${matched.endDate}).`,
        };
      }

      // Check day of week (Sunday warning)
      const day = new Date(dueDate + 'T12:00:00Z').getUTCDay();
      if (day === 0) {
        return {
          isHoliday: false,
          warningMessage: `Notice: The selected due date (${dueDate}) is a Sunday.`,
        };
      }

      return { isHoliday: false };
    } catch {
      return { isHoliday: false };
    }
  }

  // =========================================================================
  // CRUD & MUTATIONS
  // =========================================================================

  public createHomework(
    payload: CreateHomeworkPayload,
    session: UserSession
  ): { success: boolean; data?: HomeworkModel; warnings?: string[]; error?: string } {
    // 1. Validate authorization
    const authCheck = HomeworkAuthorizationService.canCreateHomework(session, {
      campusId: payload.campusId,
      classId: payload.classId,
      sectionId: payload.sectionId,
      subjectId: payload.subjectId,
    });

    if (!authCheck.isAuthorized) {
      return { success: false, error: authCheck.reason || 'Unauthorized to create homework.' };
    }

    // 2. Validate input fields
    if (!payload.title || !payload.title.trim()) {
      return { success: false, error: 'Assignment title is required.' };
    }
    if (!payload.dueDate) {
      return { success: false, error: 'Due date is required.' };
    }
    if (!payload.classId) {
      return { success: false, error: 'Target class is required.' };
    }
    if (!payload.subjectId) {
      return { success: false, error: 'Subject is required.' };
    }

    // Check chronological order
    const issueDate = payload.issueDate || new Date().toISOString().split('T')[0];
    if (payload.dueDate < issueDate) {
      return { success: false, error: 'Due date cannot be earlier than the issue date.' };
    }

    // 3. Validate attachments & links
    if (payload.attachments && payload.attachments.length > 0) {
      for (const att of payload.attachments) {
        const val = HomeworkAttachmentService.validateAttachment(att.fileName, att.fileSize);
        if (!val.isValid) {
          return { success: false, error: `Attachment error (${att.fileName}): ${val.error}` };
        }
      }
    }

    if (payload.resourceLinks && payload.resourceLinks.length > 0) {
      for (const link of payload.resourceLinks) {
        const val = HomeworkAttachmentService.validateResourceUrl(link.url);
        if (!val.isValid) {
          return { success: false, error: `Resource link error: ${val.error}` };
        }
      }
    }

    // 4. Look up metadata
    const warnings: string[] = [];
    const holidayCheck = this.checkHolidayConflict(payload.dueDate, payload.organizationId, payload.academicYearId);
    if (holidayCheck.warningMessage) {
      warnings.push(holidayCheck.warningMessage);
    }

    const classItem = classSectionService.getClassById(payload.classId);
    const sectionItem = payload.sectionId ? classSectionService.getSectionById(payload.sectionId) : null;
    const subjectItem = subjectService.getSubjectById(payload.subjectId);
    const academicYear = academicYearService.getAcademicYearById(payload.academicYearId);

    const now = new Date().toISOString();
    const isPublishingImmediately = payload.status === 'published';
    const isScheduling = payload.status === 'scheduled';

    if (isScheduling && !payload.scheduledPublishAt) {
      return { success: false, error: 'Scheduled publication requires a valid scheduledPublishAt timestamp.' };
    }

    const newId = `hw_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const userRole = session.activeRole || session.primaryRole;

    const initialVersion: HomeworkVersion = {
      versionNumber: 1,
      changedAt: now,
      changedById: session.userId,
      changedByName: session.fullName,
      changedByRole: userRole,
      changeReason: isPublishingImmediately
        ? 'Created and published immediately'
        : isScheduling
        ? `Created and scheduled for ${payload.scheduledPublishAt}`
        : 'Created as draft',
      changedFields: ['title', 'dueDate', 'status', 'maxMarks'],
      newDueDate: payload.dueDate,
      snapshotSummary: `Version 1 created by ${session.fullName}`,
    };

    const sanitizedAttachments: HomeworkAttachment[] = (payload.attachments || []).map((att) => ({
      id: 'id' in att && att.id ? att.id : `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      fileName: att.fileName,
      fileType: att.fileType,
      fileSize: att.fileSize,
      fileUrl: att.fileUrl,
      uploadedAt: 'uploadedAt' in att && att.uploadedAt ? att.uploadedAt : now,
      uploadedById: 'uploadedById' in att && att.uploadedById ? att.uploadedById : session.userId,
      uploadedByName: 'uploadedByName' in att && att.uploadedByName ? att.uploadedByName : session.fullName,
      mimeCategory: att.mimeCategory || 'document',
    }));

    const sanitizedLinks: HomeworkResourceLink[] = (payload.resourceLinks || []).map((lnk) => ({
      id: 'id' in lnk && lnk.id ? lnk.id : `lnk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: lnk.title,
      url: lnk.url,
      description: lnk.description,
      type: lnk.type || 'website',
    }));

    const newHomework: HomeworkModel = {
      id: newId,
      organizationId: payload.organizationId || session.organizationId || 'org_the_great_garden',
      campusId: payload.campusId || session.campusId,
      campusName: payload.campusName || session.campusName || 'The Great Garden School',
      academicYearId: payload.academicYearId,
      academicYearName: academicYear?.name || payload.academicYearName || '2026-2027',
      termId: payload.termId,
      termName: payload.termName || 'Term 1',
      classId: payload.classId,
      className: classItem?.name || payload.className || 'Class',
      sectionId: payload.sectionId || '',
      sectionName: sectionItem?.name || payload.sectionName || '',
      subjectId: payload.subjectId,
      subjectName: subjectItem?.name || payload.subjectName || 'Subject',
      subjectCode: subjectItem?.code || payload.subjectCode || 'SUB',
      teacherId: session.userId,
      teacherName: session.fullName,
      teacherEmail: session.email,
      teacherAvatarUrl: session.avatarUrl,

      title: payload.title.trim(),
      description: payload.description?.trim() || '',
      instructions: payload.instructions?.trim() || '',
      homeworkType: payload.homeworkType || 'assignment',
      priority: payload.priority || 'normal',
      curriculumRef: payload.curriculumRef,

      issueDate: payload.issueDate || now.split('T')[0],
      dueDate: payload.dueDate,
      dueTime: payload.dueTime || '23:59',
      timezone: payload.timezone || 'America/New_York',

      gradingMethod: payload.gradingMethod || 'numeric_marks',
      maxMarks: payload.maxMarks ?? 100,
      passMarks: payload.passMarks,
      submissionMode: payload.submissionMode || 'online_file',
      allowLateSubmission: payload.allowLateSubmission ?? true,
      lateSubmissionCutoff: payload.lateSubmissionCutoff,

      attachments: sanitizedAttachments,
      resourceLinks: sanitizedLinks,

      status: payload.status || 'draft',
      publishedAt: isPublishingImmediately ? now : undefined,
      scheduledPublishAt: payload.scheduledPublishAt,

      currentVersion: 1,
      versions: [initialVersion],

      totalTargetStudents: sectionItem?.enrolledCount || classItem?.studentsCount || 30,
      createdBy: session.userId,
      createdByName: session.fullName,
      createdAt: now,
      updatedAt: now,
    };

    this.homeworkList.unshift(newHomework);
    this.saveToStorage();
    this.notify();

    // Audit log
    auditLogger.log(
      session,
      isPublishingImmediately ? 'HOMEWORK_PUBLISHED' : isScheduling ? 'HOMEWORK_SCHEDULED' : 'HOMEWORK_CREATED',
      'Homework',
      newHomework.id,
      newHomework.title,
      {
        classId: newHomework.classId,
        subjectId: newHomework.subjectId,
        dueDate: newHomework.dueDate,
        status: newHomework.status,
      }
    );

    // If published, trigger notifications
    if (isPublishingImmediately) {
      notificationService.send({
        title: `New Assignment: ${newHomework.title}`,
        message: `${newHomework.teacherName} assigned "${newHomework.title}" for ${newHomework.subjectName}. Due: ${newHomework.dueDate}`,
        channels: ['in_app', 'email'],
        priority: newHomework.priority === 'urgent' ? 'urgent' : 'normal',
        category: 'academic',
        campusId: newHomework.campusId,
      });
    }

    return { success: true, data: newHomework, warnings };
  }

  public updateHomework(
    id: string,
    payload: UpdateHomeworkPayload,
    session: UserSession
  ): { success: boolean; data?: HomeworkModel; warnings?: string[]; error?: string } {
    const existing = this.homeworkList.find((h) => h.id === id);
    if (!existing) return { success: false, error: 'Homework not found.' };

    const authCheck = HomeworkAuthorizationService.canEditHomework(session, existing);
    if (!authCheck.isAuthorized) return { success: false, error: authCheck.reason || 'Unauthorized.' };

    if (existing.status === 'cancelled') {
      return { success: false, error: 'Cancelled homework assignments cannot be edited.' };
    }

    // Attachment validation if updated
    if (payload.attachments) {
      for (const att of payload.attachments) {
        const val = HomeworkAttachmentService.validateAttachment(att.fileName, att.fileSize);
        if (!val.isValid) {
          return { success: false, error: `Attachment error (${att.fileName}): ${val.error}` };
        }
      }
    }

    const now = new Date().toISOString();
    const nextVersionNumber = existing.currentVersion + 1;
    const userRole = session.activeRole || session.primaryRole;

    const changedFields: string[] = [];
    if (payload.title && payload.title !== existing.title) changedFields.push('title');
    if (payload.description && payload.description !== existing.description) changedFields.push('description');
    if (payload.dueDate && payload.dueDate !== existing.dueDate) changedFields.push('dueDate');
    if (payload.maxMarks !== undefined && payload.maxMarks !== existing.maxMarks) changedFields.push('maxMarks');
    if (payload.priority && payload.priority !== existing.priority) changedFields.push('priority');
    if (payload.status && payload.status !== existing.status) changedFields.push('status');

    const newVersion: HomeworkVersion = {
      versionNumber: nextVersionNumber,
      changedAt: now,
      changedById: session.userId,
      changedByName: session.fullName,
      changedByRole: userRole,
      changeReason: payload.changeReason || 'Assignment details updated',
      changedFields,
      previousDueDate: payload.dueDate && payload.dueDate !== existing.dueDate ? existing.dueDate : undefined,
      newDueDate: payload.dueDate,
      snapshotSummary: `Updated by ${session.fullName} (${changedFields.join(', ') || 'minor edits'})`,
    };

    const updated: HomeworkModel = {
      ...existing,
      ...payload,
      title: payload.title !== undefined ? payload.title.trim() : existing.title,
      description: payload.description !== undefined ? payload.description.trim() : existing.description,
      instructions: payload.instructions !== undefined ? payload.instructions.trim() : existing.instructions,
      currentVersion: nextVersionNumber,
      versions: [...existing.versions, newVersion],
      updatedAt: now,
    };

    const index = this.homeworkList.findIndex((h) => h.id === id);
    this.homeworkList[index] = updated;
    this.saveToStorage();
    this.notify();

    auditLogger.log(session, 'HOMEWORK_UPDATED', 'Homework', updated.id, updated.title, {
      version: nextVersionNumber,
      changedFields,
      changeReason: payload.changeReason,
    });

    return { success: true, data: updated };
  }

  public publishHomework(id: string, session: UserSession): { success: boolean; data?: HomeworkModel; error?: string } {
    const existing = this.homeworkList.find((h) => h.id === id);
    if (!existing) return { success: false, error: 'Homework not found.' };

    const authCheck = HomeworkAuthorizationService.canEditHomework(session, existing);
    if (!authCheck.isAuthorized) return { success: false, error: authCheck.reason || 'Unauthorized.' };

    if (existing.status === 'published') {
      return { success: true, data: existing }; // idempotent
    }

    const now = new Date().toISOString();
    const nextVersion = existing.currentVersion + 1;
    const userRole = session.activeRole || session.primaryRole;

    const updated: HomeworkModel = {
      ...existing,
      status: 'published',
      publishedAt: now,
      updatedAt: now,
      currentVersion: nextVersion,
      versions: [
        ...existing.versions,
        {
          versionNumber: nextVersion,
          changedAt: now,
          changedById: session.userId,
          changedByName: session.fullName,
          changedByRole: userRole,
          changeReason: 'Published assignment to student roster and parent portal.',
          changedFields: ['status', 'publishedAt'],
          snapshotSummary: 'Assignment Published',
        },
      ],
    };

    const index = this.homeworkList.findIndex((h) => h.id === id);
    this.homeworkList[index] = updated;
    this.saveToStorage();
    this.notify();

    auditLogger.log(session, 'HOMEWORK_PUBLISHED', 'Homework', updated.id, updated.title, {
      publishedBy: session.fullName,
      classId: updated.classId,
    });

    notificationService.send({
      title: `New Assignment Published: ${updated.title}`,
      message: `${updated.teacherName} published "${updated.title}" for ${updated.subjectName}. Due: ${updated.dueDate}`,
      channels: ['in_app', 'email'],
      priority: updated.priority === 'urgent' ? 'urgent' : 'normal',
      category: 'academic',
      campusId: updated.campusId,
    });

    return { success: true, data: updated };
  }

  public publishNow(id: string, session: UserSession): { success: boolean; data?: HomeworkModel; error?: string } {
    return this.publishHomework(id, session);
  }

  public scheduleHomework(
    id: string,
    scheduledPublishAt: string,
    session: UserSession
  ): { success: boolean; data?: HomeworkModel; error?: string } {
    const existing = this.homeworkList.find((h) => h.id === id);
    if (!existing) return { success: false, error: 'Homework not found.' };

    const authCheck = HomeworkAuthorizationService.canEditHomework(session, existing);
    if (!authCheck.isAuthorized) return { success: false, error: authCheck.reason || 'Unauthorized.' };

    if (!scheduledPublishAt) return { success: false, error: 'A future release timestamp is required.' };

    const scheduledDate = new Date(scheduledPublishAt);
    if (isNaN(scheduledDate.getTime())) return { success: false, error: 'Invalid scheduled date.' };

    const now = new Date().toISOString();
    const nextVersion = existing.currentVersion + 1;
    const userRole = session.activeRole || session.primaryRole;

    const updated: HomeworkModel = {
      ...existing,
      status: 'scheduled',
      scheduledPublishAt,
      updatedAt: now,
      currentVersion: nextVersion,
      versions: [
        ...existing.versions,
        {
          versionNumber: nextVersion,
          changedAt: now,
          changedById: session.userId,
          changedByName: session.fullName,
          changedByRole: userRole,
          changeReason: `Scheduled for release at ${scheduledPublishAt}`,
          changedFields: ['status', 'scheduledPublishAt'],
          snapshotSummary: `Scheduled for ${new Date(scheduledPublishAt).toLocaleString()}`,
        },
      ],
    };

    const index = this.homeworkList.findIndex((h) => h.id === id);
    this.homeworkList[index] = updated;
    this.saveToStorage();
    this.notify();

    auditLogger.log(session, 'HOMEWORK_SCHEDULED', 'Homework', updated.id, updated.title, {
      scheduledFor: scheduledPublishAt,
    });

    return { success: true, data: updated };
  }

  public cancelHomework(
    id: string,
    cancellationReason: string,
    session: UserSession
  ): { success: boolean; data?: HomeworkModel; error?: string } {
    const existing = this.homeworkList.find((h) => h.id === id);
    if (!existing) return { success: false, error: 'Homework not found.' };

    const authCheck = HomeworkAuthorizationService.canEditHomework(session, existing);
    if (!authCheck.isAuthorized) return { success: false, error: authCheck.reason || 'Unauthorized.' };

    if (!cancellationReason?.trim()) {
      return { success: false, error: 'Cancellation reason is mandatory for audit accountability.' };
    }

    const now = new Date().toISOString();
    const nextVersion = existing.currentVersion + 1;
    const userRole = session.activeRole || session.primaryRole;

    const updated: HomeworkModel = {
      ...existing,
      status: 'cancelled',
      cancelledAt: now,
      cancelledById: session.userId,
      cancellationReason: cancellationReason.trim(),
      updatedAt: now,
      currentVersion: nextVersion,
      versions: [
        ...existing.versions,
        {
          versionNumber: nextVersion,
          changedAt: now,
          changedById: session.userId,
          changedByName: session.fullName,
          changedByRole: userRole,
          changeReason: `Assignment Cancelled: ${cancellationReason.trim()}`,
          changedFields: ['status', 'cancellationReason'],
          snapshotSummary: 'Assignment Cancelled',
        },
      ],
    };

    const index = this.homeworkList.findIndex((h) => h.id === id);
    this.homeworkList[index] = updated;
    this.saveToStorage();
    this.notify();

    auditLogger.log(session, 'HOMEWORK_CANCELLED', 'Homework', updated.id, updated.title, {
      cancellationReason,
      cancelledBy: session.fullName,
    });

    notificationService.send({
      title: `Assignment Cancelled: ${updated.title}`,
      message: `The assignment "${updated.title}" has been cancelled by ${session.fullName}. Reason: ${cancellationReason}`,
      channels: ['in_app'],
      priority: 'high',
      category: 'academic',
      campusId: updated.campusId,
    });

    return { success: true, data: updated };
  }

  public archiveHomework(
    id: string,
    archiveReason: string,
    session: UserSession
  ): { success: boolean; data?: HomeworkModel; error?: string } {
    const existing = this.homeworkList.find((h) => h.id === id);
    if (!existing) return { success: false, error: 'Homework not found.' };

    const authCheck = HomeworkAuthorizationService.canEditHomework(session, existing);
    if (!authCheck.isAuthorized) return { success: false, error: authCheck.reason || 'Unauthorized.' };

    const now = new Date().toISOString();
    const nextVersion = existing.currentVersion + 1;
    const userRole = session.activeRole || session.primaryRole;

    const updated: HomeworkModel = {
      ...existing,
      status: 'archived',
      archivedAt: now,
      archivedById: session.userId,
      archiveReason: archiveReason?.trim() || 'Archived after academic term completion',
      updatedAt: now,
      currentVersion: nextVersion,
      versions: [
        ...existing.versions,
        {
          versionNumber: nextVersion,
          changedAt: now,
          changedById: session.userId,
          changedByName: session.fullName,
          changedByRole: userRole,
          changeReason: `Archived: ${archiveReason || 'Academic term closure'}`,
          changedFields: ['status', 'archivedAt'],
          snapshotSummary: 'Assignment Archived',
        },
      ],
    };

    const index = this.homeworkList.findIndex((h) => h.id === id);
    this.homeworkList[index] = updated;
    this.saveToStorage();
    this.notify();

    auditLogger.log(session, 'HOMEWORK_ARCHIVED', 'Homework', updated.id, updated.title, {
      archivedBy: session.fullName,
      archiveReason,
    });

    return { success: true, data: updated };
  }

  public duplicateHomework(
    id: string,
    overrides: Partial<CreateHomeworkPayload>,
    session: UserSession
  ): { success: boolean; data?: HomeworkModel; error?: string } {
    const existing = this.homeworkList.find((h) => h.id === id);
    if (!existing) return { success: false, error: 'Original homework not found.' };

    const payload: CreateHomeworkPayload = {
      organizationId: overrides.organizationId || existing.organizationId,
      campusId: overrides.campusId || existing.campusId,
      campusName: overrides.campusName || existing.campusName,
      academicYearId: overrides.academicYearId || existing.academicYearId,
      academicYearName: overrides.academicYearName || existing.academicYearName,
      termId: overrides.termId || existing.termId,
      termName: overrides.termName || existing.termName,
      classId: overrides.classId || existing.classId,
      className: overrides.className || existing.className,
      sectionId: overrides.sectionId !== undefined ? overrides.sectionId : existing.sectionId,
      sectionName: overrides.sectionName !== undefined ? overrides.sectionName : existing.sectionName,
      subjectId: overrides.subjectId || existing.subjectId,
      subjectName: overrides.subjectName || existing.subjectName,
      subjectCode: overrides.subjectCode || existing.subjectCode,
      teacherId: session.userId,
      title: overrides.title || `${existing.title} (Copy)`,
      description: overrides.description !== undefined ? overrides.description : existing.description,
      instructions: overrides.instructions !== undefined ? overrides.instructions : existing.instructions,
      homeworkType: overrides.homeworkType || existing.homeworkType,
      priority: overrides.priority || existing.priority,
      curriculumRef: overrides.curriculumRef || existing.curriculumRef,
      issueDate: overrides.issueDate || new Date().toISOString().split('T')[0],
      dueDate: overrides.dueDate || existing.dueDate,
      dueTime: overrides.dueTime || existing.dueTime,
      timezone: overrides.timezone || existing.timezone,
      gradingMethod: overrides.gradingMethod || existing.gradingMethod,
      maxMarks: overrides.maxMarks !== undefined ? overrides.maxMarks : existing.maxMarks,
      passMarks: overrides.passMarks !== undefined ? overrides.passMarks : existing.passMarks,
      submissionMode: overrides.submissionMode || existing.submissionMode,
      allowLateSubmission: overrides.allowLateSubmission !== undefined ? overrides.allowLateSubmission : existing.allowLateSubmission,
      lateSubmissionCutoff: overrides.lateSubmissionCutoff || existing.lateSubmissionCutoff,
      attachments: overrides.attachments || [...existing.attachments],
      resourceLinks: overrides.resourceLinks || [...existing.resourceLinks],
      status: overrides.status || 'draft',
      scheduledPublishAt: overrides.scheduledPublishAt,
    };

    const res = this.createHomework(payload, session);
    if (res.success && res.data) {
      auditLogger.log(session, 'HOMEWORK_DUPLICATED', 'Homework', res.data.id, res.data.title, {
        sourceHomeworkId: id,
        sourceHomeworkTitle: existing.title,
      });
    }
    return res;
  }

  public changeDueDate(
    id: string,
    newDueDate: string,
    reason: string,
    session: UserSession
  ): { success: boolean; data?: HomeworkModel; error?: string } {
    if (!newDueDate) return { success: false, error: 'New due date is required.' };
    if (!reason?.trim()) return { success: false, error: 'Reason for deadline extension/alteration is required.' };

    return this.updateHomework(
      id,
      {
        dueDate: newDueDate,
        changeReason: `Due date changed to ${newDueDate}: ${reason.trim()}`,
      },
      session
    );
  }

  public deleteHomework(id: string, session: UserSession): { success: boolean; error?: string } {
    const existing = this.homeworkList.find((h) => h.id === id);
    if (!existing) return { success: false, error: 'Homework not found.' };

    const authCheck = HomeworkAuthorizationService.canEditHomework(session, existing);
    if (!authCheck.isAuthorized) return { success: false, error: authCheck.reason || 'Unauthorized.' };

    const userRole = session.activeRole || session.primaryRole;

    // Prevent deleting published assignments unless super admin or school admin
    if (existing.status === 'published' && !['super_admin', 'school_admin', 'principal'].includes(userRole)) {
      return {
        success: false,
        error: 'Published assignments with active student engagement cannot be hard-deleted. Please cancel or archive instead.',
      };
    }

    this.homeworkList = this.homeworkList.filter((h) => h.id !== id);
    this.saveToStorage();
    this.notify();

    auditLogger.log(session, 'HOMEWORK_DELETED', 'Homework', id, existing.title, {
      previousStatus: existing.status,
      deletedBy: session.fullName,
    });

    return { success: true };
  }
}

export const homeworkService = new HomeworkService();
