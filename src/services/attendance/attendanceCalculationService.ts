/**
 * The Great Garden School OS - Attendance Calculation Engine (Phase 8A)
 * Enterprise-grade statistical calculation engine for student, class, and institutional attendance.
 * Handles weighted tardiness, excused day denominator logic, consecutive absence flags,
 * and academic standing categorization.
 */

import {
  StudentAttendanceRecord,
  StudentAttendanceSummary,
  ClassAttendanceSummary,
  AttendanceSettings,
  AttendanceStatus,
} from '../../types/attendance';
import { attendanceSettingsService } from './attendanceSettingsService';
import { academicCalendarService } from '../academic/academicCalendarService';

export class AttendanceCalculationService {
  private static instance: AttendanceCalculationService;

  public static getInstance(): AttendanceCalculationService {
    if (!AttendanceCalculationService.instance) {
      AttendanceCalculationService.instance = new AttendanceCalculationService();
    }
    return AttendanceCalculationService.instance;
  }

  /**
   * Check if a date is considered a non-working weekend day
   */
  public isWeekend(dateStr: string, settings: AttendanceSettings): boolean {
    const d = new Date(dateStr);
    // Sunday = 0, Monday = 1, ..., Saturday = 6
    const jsDay = d.getDay();
    const isoDay = jsDay === 0 ? 7 : jsDay; // 1 = Monday, 7 = Sunday
    return !settings.schoolWorkingDays.includes(isoDay);
  }

  /**
   * Check if a date is a registered institutional holiday
   */
  public isHoliday(dateStr: string, campusId?: string, organizationId: string = 'org_the_great_garden'): boolean {
    try {
      const holidays = academicCalendarService.getHolidays(organizationId);
      const targetTime = new Date(dateStr).getTime();
      return holidays.some((h) => {
        if (campusId && (h.campusScope as string) === 'specific' && (h as any).campusId && (h as any).campusId !== campusId) {
          return false;
        }
        const start = new Date(h.startDate).getTime();
        const end = new Date(h.endDate).getTime();
        return targetTime >= start && targetTime <= end && (h.affectsStudents ?? true);
      });
    } catch {
      return false;
    }
  }

  /**
   * Calculates attendance percentage for a list of student records based on active settings
   */
  public computePercentage(
    records: StudentAttendanceRecord[],
    settings: AttendanceSettings
  ): { percentage: number; present: number; absent: number; late: number; excused: number; halfDay: number; total: number } {
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let halfDayCount = 0;

    records.forEach((r) => {
      switch (r.status) {
        case 'present':
          presentCount++;
          break;
        case 'absent':
        case 'unknown':
          absentCount++;
          break;
        case 'late':
          lateCount++;
          break;
        case 'excused':
        case 'medical':
        case 'leave':
          excusedCount++;
          break;
        case 'half_day':
        case 'early_departure':
          halfDayCount++;
          break;
      }
    });

    // Weighted attendance calculation
    let effectivePresent = presentCount;

    // Late handling
    if (settings.whetherLateCountsAsPresent) {
      effectivePresent += lateCount * (settings.latePenaltyWeight ?? 1);
    }

    // Half day handling
    effectivePresent += halfDayCount * 0.5;

    // Excused handling
    let denominator = presentCount + absentCount + lateCount + halfDayCount;

    if (settings.excusedStatusBehavior === 'counts_as_present') {
      effectivePresent += excusedCount;
      denominator += excusedCount;
    } else if (settings.excusedStatusBehavior === 'marked_as_absence') {
      denominator += excusedCount;
    } else if (settings.excusedStatusBehavior === 'excluded_from_denominator') {
      // excused days not counted in denominator
    }

    const percentage = denominator > 0 ? Math.min(100, Math.max(0, Math.round((effectivePresent / denominator) * 1000) / 10)) : 100;

    return {
      percentage,
      present: presentCount,
      absent: absentCount,
      late: lateCount,
      excused: excusedCount,
      halfDay: halfDayCount,
      total: records.length,
    };
  }

  /**
   * Generates a deep attendance summary for an individual student across the academic year/term
   */
  public generateStudentSummary(
    studentId: string,
    studentName: string,
    admissionNumber: string,
    rollNumber: string,
    className: string,
    sectionName: string,
    academicYearId: string,
    academicYearName: string,
    records: StudentAttendanceRecord[],
    campusId?: string
  ): StudentAttendanceSummary {
    const settings = attendanceSettingsService.getSettings(campusId);
    const studentRecords = records
      .filter((r) => r.studentId === studentId && (!academicYearId || r.academicYearId === academicYearId))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const stats = this.computePercentage(studentRecords, settings);

    // Calculate consecutive absences
    let consecutiveAbsences = 0;
    const sortedDesc = [...studentRecords].reverse();
    for (const rec of sortedDesc) {
      if (rec.status === 'absent') {
        consecutiveAbsences++;
      } else {
        break;
      }
    }

    // Determine standing based on thresholds
    let statusStanding: 'exemplary' | 'good' | 'warning' | 'critical' = 'good';
    if (stats.percentage >= 95) {
      statusStanding = 'exemplary';
    } else if (stats.percentage >= (settings.minimumAttendanceThresholdPercentage || 75)) {
      statusStanding = 'good';
    } else if (stats.percentage >= 65) {
      statusStanding = 'warning';
    } else {
      statusStanding = 'critical';
    }

    // Group by month
    const monthGroups: Record<string, StudentAttendanceRecord[]> = {};
    studentRecords.forEach((r) => {
      const monthKey = r.date.substring(0, 7); // "YYYY-MM"
      if (!monthGroups[monthKey]) {
        monthGroups[monthKey] = [];
      }
      monthGroups[monthKey].push(r);
    });

    const monthNames: Record<string, string> = {
      '01': 'January', '02': 'February', '03': 'March', '04': 'April',
      '05': 'May', '06': 'June', '07': 'July', '08': 'August',
      '09': 'September', '10': 'October', '11': 'November', '12': 'December',
    };

    const monthWiseSummary = Object.keys(monthGroups)
      .sort()
      .map((mKey) => {
        const mRecords = monthGroups[mKey];
        const mStats = this.computePercentage(mRecords, settings);
        const [year, month] = mKey.split('-');
        return {
          month: mKey,
          monthName: `${monthNames[month] || month} ${year}`,
          workingDays: mRecords.length,
          present: mStats.present,
          absent: mStats.absent,
          late: mStats.late,
          excused: mStats.excused,
          percentage: mStats.percentage,
        };
      });

    return {
      studentId,
      studentName,
      admissionNumber,
      rollNumber,
      className,
      sectionName,
      academicYearId,
      academicYearName,
      totalInstructionalDays: stats.total,
      presentDays: stats.present,
      absentDays: stats.absent,
      lateDays: stats.late,
      excusedDays: stats.excused,
      halfDays: stats.halfDay,
      attendancePercentage: stats.percentage,
      statusStanding,
      consecutiveAbsences,
      monthWiseSummary,
    };
  }

  /**
   * Helper to format human-readable status badge color
   */
  public getStatusColor(status: AttendanceStatus): { bg: string; text: string; border: string } {
    switch (status) {
      case 'present':
        return { bg: 'bg-emerald-50 text-emerald-700', text: 'text-emerald-700', border: 'border-emerald-200' };
      case 'absent':
        return { bg: 'bg-rose-50 text-rose-700', text: 'text-rose-700', border: 'border-rose-200' };
      case 'late':
        return { bg: 'bg-amber-50 text-amber-700', text: 'text-amber-700', border: 'border-amber-200' };
      case 'excused':
      case 'medical':
      case 'leave':
        return { bg: 'bg-blue-50 text-blue-700', text: 'text-blue-700', border: 'border-blue-200' };
      case 'half_day':
      case 'early_departure':
        return { bg: 'bg-purple-50 text-purple-700', text: 'text-purple-700', border: 'border-purple-200' };
      case 'holiday':
        return { bg: 'bg-slate-100 text-slate-700', text: 'text-slate-700', border: 'border-slate-300' };
      default:
        return { bg: 'bg-slate-50 text-slate-600', text: 'text-slate-600', border: 'border-slate-200' };
    }
  }
}

export const attendanceCalculationService = AttendanceCalculationService.getInstance();
