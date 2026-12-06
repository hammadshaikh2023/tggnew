/**
 * The Great Garden School OS - Homework Report Center & Export Service (Phase 9C)
 * Standardizes 12 academic report queries, saved report presets, CSV / Excel / PDF generators.
 */

import { UserSession } from '../../types/auth';
import {
  HomeworkReportConfig,
  HomeworkReportType,
  SavedHomeworkReport,
  ExportFormat,
  HomeworkAnalyticsFilter,
} from '../../types/homeworkAnalytics';
import { homeworkAnalyticsService } from './homeworkAnalyticsService';
import { homeworkProgressService } from './homeworkProgressService';
import { homeworkService } from './homeworkService';
import { homeworkSubmissionService } from './homeworkSubmissionService';
import { teacherService } from '../teachers/teacherService';
import { auditLogger } from '../audit/auditService';

const STORAGE_KEY_SAVED_REPORTS = 'tgg_homework_saved_reports_v1';

const DEFAULT_SAVED_REPORTS: SavedHomeworkReport[] = [
  {
    id: 'sr_weekly_summary',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Weekly Campus Submission & Missing Report',
    description: 'Executive overview of coursework assigned, submitted, and missing across all grade levels this week.',
    reportType: 'submission_rate',
    config: {
      reportType: 'submission_rate',
      title: 'Weekly Campus Submission & Missing Report',
      filters: { timeframe: 'weekly' },
      groupBy: 'class',
      sortBy: 'completionRate',
      sortDirection: 'asc',
    },
    createdById: 'usr_super_01',
    createdByName: 'School Administrator',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isShared: true,
    isArchived: false,
  },
  {
    id: 'sr_grading_backlog',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'Faculty Grading Backlog & Turnaround Audit',
    description: 'Monitors unreviewed submissions, oldest turnaround times, and pending grading by teacher.',
    reportType: 'grading_backlog',
    config: {
      reportType: 'grading_backlog',
      title: 'Faculty Grading Backlog & Turnaround Audit',
      filters: {},
      groupBy: 'teacher',
      sortBy: 'daysWaiting',
      sortDirection: 'desc',
    },
    createdById: 'usr_super_01',
    createdByName: 'Academic Principal',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isShared: true,
    isArchived: false,
  },
  {
    id: 'sr_missing_overdue',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    name: 'At-Risk Missing Coursework Roster',
    description: 'Identifies all students with unsubmitted overdue assignments past their final due dates.',
    reportType: 'missing_homework',
    config: {
      reportType: 'missing_homework',
      title: 'At-Risk Missing Coursework Roster',
      filters: {},
      groupBy: 'class',
      sortBy: 'missingCount',
      sortDirection: 'desc',
    },
    createdById: 'usr_super_01',
    createdByName: 'Academic Coordinator',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isShared: true,
    isArchived: false,
  },
];

class HomeworkReportService {
  private savedReports: SavedHomeworkReport[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SAVED_REPORTS);
      if (stored) {
        this.savedReports = JSON.parse(stored);
      } else {
        this.savedReports = [...DEFAULT_SAVED_REPORTS];
        this.persist();
      }
    } catch {
      this.savedReports = [...DEFAULT_SAVED_REPORTS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY_SAVED_REPORTS, JSON.stringify(this.savedReports));
    } catch {
      // Fallback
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

  public getSavedReports(): SavedHomeworkReport[] {
    return this.savedReports.filter((r) => !r.isArchived);
  }

  public getArchivedReports(): SavedHomeworkReport[] {
    return this.savedReports.filter((r) => r.isArchived);
  }

  public saveReport(
    payload: Omit<SavedHomeworkReport, 'id' | 'createdAt' | 'updatedAt' | 'createdById' | 'createdByName'>,
    session: UserSession | null
  ): SavedHomeworkReport {
    const newReport: SavedHomeworkReport = {
      ...payload,
      id: `sr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdById: session?.userId || 'usr_01',
      createdByName: session?.fullName || 'Administrator',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isArchived: false,
    };

    this.savedReports = [newReport, ...this.savedReports];
    this.persist();

    if (session) {
      auditLogger.log(session, 'CREATE' as any, 'Homework' as any, newReport.id, newReport.name);
    }

    return newReport;
  }

  public updateSavedReport(id: string, updates: Partial<SavedHomeworkReport>, session: UserSession | null): boolean {
    const idx = this.savedReports.findIndex((r) => r.id === id);
    if (idx === -1) return false;

    this.savedReports[idx] = {
      ...this.savedReports[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();

    if (session) {
      auditLogger.log(session, 'UPDATE' as any, 'Homework' as any, id, this.savedReports[idx].name);
    }

    return true;
  }

  public toggleArchiveSavedReport(id: string, session: UserSession | null): boolean {
    const report = this.savedReports.find((r) => r.id === id);
    if (!report) return false;

    return this.updateSavedReport(id, { isArchived: !report.isArchived }, session);
  }

  public duplicateReport(id: string, session: UserSession | null): SavedHomeworkReport | null {
    const report = this.savedReports.find((r) => r.id === id);
    if (!report) return null;

    return this.saveReport(
      {
        organizationId: report.organizationId,
        campusId: report.campusId,
        name: `Copy of ${report.name}`,
        description: report.description,
        reportType: report.reportType,
        config: { ...report.config },
        isShared: report.isShared,
        isArchived: false,
      },
      session
    );
  }

  /**
   * Execute Report Query and generate tabular dataset
   */
  public generateReportData(
    config: HomeworkReportConfig,
    session: UserSession | null
  ): {
    title: string;
    columns: { key: string; header: string }[];
    rows: Record<string, any>[];
    summary: Record<string, any>;
  } {
    const { reportType, filters } = config;

    if (reportType === 'class_completion' || reportType === 'submission_rate') {
      const classPerf = homeworkAnalyticsService.getClassPerformance(filters, session);
      return {
        title: config.title || 'Class Homework Completion Report',
        columns: [
          { key: 'className', header: 'Class Name' },
          { key: 'gradeLevel', header: 'Grade Level' },
          { key: 'totalAssigned', header: 'Assigned' },
          { key: 'totalExpectedSubmissions', header: 'Expected' },
          { key: 'totalSubmitted', header: 'Submitted' },
          { key: 'missingCount', header: 'Missing' },
          { key: 'lateCount', header: 'Late' },
          { key: 'gradedCount', header: 'Graded' },
          { key: 'completionRate', header: 'Completion %' },
          { key: 'averageScore', header: 'Avg Score %' },
        ],
        rows: classPerf.map((c) => ({
          ...c,
          completionRate: `${c.completionRate}%`,
          averageScore: c.averageScore !== undefined ? `${c.averageScore}%` : 'N/A',
        })),
        summary: {
          totalClasses: classPerf.length,
          totalAssigned: classPerf.reduce((a, b) => a + b.totalAssigned, 0),
          totalSubmitted: classPerf.reduce((a, b) => a + b.totalSubmitted, 0),
          totalMissing: classPerf.reduce((a, b) => a + b.missingCount, 0),
        },
      };
    }

    if (reportType === 'grading_backlog') {
      const teachers = teacherService.getTeachers({ page: 1, pageSize: 100 }, session).teachers;
      const rows: any[] = [];
      teachers.forEach((t) => {
        const perf = homeworkProgressService.getTeacherPerformance(t.id, session);
        perf.backlogItems.forEach((item) => {
          rows.push({
            teacherName: t.fullName,
            homeworkTitle: item.homeworkTitle,
            subjectName: item.subjectName,
            className: item.className,
            dueDate: item.dueDate,
            submissionsWaiting: item.submissionsWaiting,
            daysWaiting: `${item.daysWaiting} days`,
            gradingMethod: item.gradingMethod,
          });
        });
      });

      return {
        title: config.title || 'Teacher Grading Backlog Report',
        columns: [
          { key: 'teacherName', header: 'Teacher' },
          { key: 'homeworkTitle', header: 'Homework Title' },
          { key: 'subjectName', header: 'Subject' },
          { key: 'className', header: 'Class' },
          { key: 'dueDate', header: 'Due Date' },
          { key: 'submissionsWaiting', header: 'Pending Submissions' },
          { key: 'daysWaiting', header: 'Turnaround Wait' },
          { key: 'gradingMethod', header: 'Grading Method' },
        ],
        rows,
        summary: {
          totalTeachersWithBacklog: new Set(rows.map((r) => r.teacherName)).size,
          totalPendingSubmissions: rows.reduce((a, b) => a + Number(b.submissionsWaiting), 0),
        },
      };
    }

    if (reportType === 'subject_homework') {
      const subjectPerf = homeworkAnalyticsService.getSubjectPerformance(filters, session);
      return {
        title: config.title || 'Subject Coursework Performance Report',
        columns: [
          { key: 'subjectName', header: 'Subject' },
          { key: 'subjectCode', header: 'Code' },
          { key: 'totalAssignments', header: 'Assignments' },
          { key: 'submissionsCount', header: 'Submissions' },
          { key: 'missingCount', header: 'Missing' },
          { key: 'gradingCompletionRate', header: 'Grading %' },
          { key: 'lateRate', header: 'Late %' },
          { key: 'averageScore', header: 'Average Score' },
        ],
        rows: subjectPerf.map((s) => ({
          ...s,
          gradingCompletionRate: `${s.gradingCompletionRate}%`,
          lateRate: `${s.lateRate}%`,
          averageScore: s.averageScore !== undefined ? `${s.averageScore}%` : 'N/A',
        })),
        summary: {
          totalSubjects: subjectPerf.length,
          totalAssignments: subjectPerf.reduce((a, b) => a + b.totalAssignments, 0),
        },
      };
    }

    // Default: Homework Activity Report
    const allHw = homeworkService.getAll({}, session);
    return {
      title: config.title || 'General Homework Activity Report',
      columns: [
        { key: 'title', header: 'Title' },
        { key: 'subjectName', header: 'Subject' },
        { key: 'className', header: 'Class' },
        { key: 'teacherName', header: 'Teacher' },
        { key: 'issueDate', header: 'Issue Date' },
        { key: 'dueDate', header: 'Due Date' },
        { key: 'status', header: 'Status' },
        { key: 'priority', header: 'Priority' },
        { key: 'totalMarks', header: 'Max Marks' },
      ],
      rows: allHw.map((h) => ({
        ...h,
        status: h.status.toUpperCase(),
        priority: h.priority.toUpperCase(),
      })),
      summary: {
        totalAssignments: allHw.length,
        published: allHw.filter((h) => h.status === 'published').length,
        scheduled: allHw.filter((h) => h.status === 'scheduled').length,
      },
    };
  }

  /**
   * Export dataset as CSV / Excel / PDF
   */
  public exportReport(
    config: HomeworkReportConfig,
    format: ExportFormat,
    session: UserSession | null
  ): void {
    const data = this.generateReportData(config, session);
    const now = new Date();
    const timestampStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString();

    if (format === 'csv' || format === 'excel') {
      const headerRow = data.columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
      const dataRows = data.rows.map((row) =>
        data.columns
          .map((c) => {
            const val = row[c.key] ?? '';
            return `"${String(val).replace(/"/g, '""')}"`;
          })
          .join(',')
      );

      const institutionalHeader = [
        `"THE GREAT GARDEN SCHOOL OS - OFFICIAL ACADEMIC REPORT"`,
        `"Report: ${data.title}"`,
        `"Generated At: ${timestampStr}"`,
        `"Generated By: ${session?.fullName || 'Administrator'} (${session?.activeRole || 'Staff'})"`,
        `""`,
      ].join('\n');

      const csvContent = `${institutionalHeader}\n${headerRow}\n${dataRows.join('\n')}`;
      const blob = new Blob([csvContent], { type: format === 'excel' ? 'application/vnd.ms-excel' : 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `${data.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${now.toISOString().split('T')[0]}.${format === 'excel' ? 'xls' : 'csv'}`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (format === 'pdf') {
      // Formal Print / PDF View
      const printWindow = window.open('', '_blank');
      if (!printWindow) return;

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${data.title} - The Great Garden School OS</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 40px; }
            .header { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
            .school-title { font-size: 20px; font-weight: 800; color: #059669; }
            .report-title { font-size: 16px; font-weight: 700; margin-top: 4px; }
            .meta { font-size: 11px; color: #64748b; text-align: right; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
            th { background: #f8fafc; color: #334155; font-weight: 700; text-align: left; padding: 8px 12px; border: 1px solid #cbd5e1; }
            td { padding: 8px 12px; border: 1px solid #e2e8f0; color: #1e293b; }
            tr:nth-child(even) { background: #f8fafc; }
            .summary { margin-top: 24px; padding: 12px 16px; background: #f1f5f9; border-radius: 8px; font-size: 12px; font-weight: 600; display: flex; gap: 24px; }
            .footer { margin-top: 40px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="school-title">THE GREAT GARDEN SCHOOL OS</div>
              <div class="report-title">${data.title}</div>
            </div>
            <div class="meta">
              <div>Campus: ${session?.campusName || 'Main Campus'}</div>
              <div>Generated: ${timestampStr}</div>
              <div>Audited By: ${session?.fullName || 'Administrator'}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                ${data.columns.map((c) => `<th>${c.header}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${data.rows
                .map(
                  (r) =>
                    `<tr>${data.columns.map((c) => `<td>${r[c.key] ?? '—'}</td>`).join('')}</tr>`
                )
                .join('')}
            </tbody>
          </table>

          <div class="summary">
            ${Object.entries(data.summary)
              .map(([k, v]) => `<div><strong>${k.replace(/([A-Z])/g, ' $1')}:</strong> ${v}</div>`)
              .join('')}
          </div>

          <div class="footer">
            Confidential Academic Record &copy; ${new Date().getFullYear()} The Great Garden School OS. All rights reserved.
          </div>
        </body>
        </html>
      `;

      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 300);
    }

    if (session) {
      auditLogger.log(
        session,
        'EXPORT' as any,
        'Report' as any,
        config.reportType,
        `Exported ${data.title} in ${format.toUpperCase()} format.`
      );
    }
  }
}

export const homeworkReportService = new HomeworkReportService();
