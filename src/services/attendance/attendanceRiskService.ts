/**
 * The Great Garden School OS - Attendance Risk & Chronic Absenteeism Service (Phase 8C)
 * Multi-dimensional student attendance risk profiling, early warning flags,
 * chronic absenteeism detection, and threshold management.
 */

import {
  StudentRiskProfile,
  AttendanceRiskLevel,
  AttendanceTrendDirection,
  AttendanceRiskRuleSettings,
} from '../../types/attendanceAnalytics';
import { StudentAttendanceRecord } from '../../types/attendance';
import { attendanceService } from './attendanceService';
import { studentService } from '../students/studentService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { attendanceSettingsService } from './attendanceSettingsService';
import { SEED_RISK_SETTINGS } from '../../db/attendanceAnalyticsSeeds';

const STORAGE_KEYS = {
  RISK_SETTINGS: 'tgg_attendance_risk_settings_v1',
};

export class AttendanceRiskService {
  private static instance: AttendanceRiskService;
  private settings: AttendanceRiskRuleSettings = { ...SEED_RISK_SETTINGS };
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): AttendanceRiskService {
    if (!AttendanceRiskService.instance) {
      AttendanceRiskService.instance = new AttendanceRiskService();
    }
    return AttendanceRiskService.instance;
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.RISK_SETTINGS);
      if (stored) {
        this.settings = JSON.parse(stored);
      }
    } catch {
      this.settings = { ...SEED_RISK_SETTINGS };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.RISK_SETTINGS, JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Failed to save risk settings:', e);
    }
    this.notify();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public getSettings(): AttendanceRiskRuleSettings {
    return { ...this.settings };
  }

  public updateSettings(newSettings: Partial<AttendanceRiskRuleSettings>, updatedBy: string): AttendanceRiskRuleSettings {
    this.settings = {
      ...this.settings,
      ...newSettings,
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
    this.saveToStorage();
    return this.getSettings();
  }

  /**
   * Determine categorical risk level from raw percentage
   */
  public getRiskLevel(percentage: number): AttendanceRiskLevel {
    if (percentage >= this.settings.exemplaryThreshold) return 'exemplary';
    if (percentage >= this.settings.goodThreshold) return 'good';
    if (percentage >= this.settings.watchThreshold) return 'watch';
    if (percentage >= this.settings.atRiskThreshold) return 'at_risk';
    return 'critical';
  }

  /**
   * Assess a single student's risk profile from their historical records
   */
  public assessStudentRisk(studentId: string): StudentRiskProfile | null {
    const student = studentService.getStudentById(studentId);
    if (!student) return null;

    const enrollment = studentEnrollmentService.getActiveEnrollmentForStudent(studentId);
    const records = attendanceService.getRecords({ studentId, pageSize: 500 }).records;

    // Sort chronologically (oldest to newest)
    const sortedRecords = [...records].sort((a, b) => a.date.localeCompare(b.date));

    let presentDays = 0;
    let absentDays = 0;
    let lateDays = 0;
    let excusedDays = 0;
    let unexcusedAbsences = 0;
    const recentAbsenceDates: string[] = [];

    // Calculate consecutive absences from most recent records backwards
    let consecutiveAbsences = 0;
    const reverseRecords = [...sortedRecords].reverse();
    for (const r of reverseRecords) {
      if (r.status === 'absent' || r.status === 'unknown') {
        consecutiveAbsences++;
      } else if (r.status === 'present' || r.status === 'late' || r.status === 'half_day') {
        break;
      }
    }

    sortedRecords.forEach((r) => {
      if (r.status === 'present') presentDays++;
      else if (r.status === 'absent' || r.status === 'unknown') {
        absentDays++;
        unexcusedAbsences++;
        recentAbsenceDates.push(r.date);
      } else if (r.status === 'late') lateDays++;
      else if (r.status === 'excused' || r.status === 'medical' || r.status === 'leave') {
        excusedDays++;
      }
    });

    const instructionalDays = sortedRecords.length || 1;
    // Weighted computation
    const effectivePresent = presentDays + lateDays * 0.9;
    const denominator = instructionalDays > 0 ? instructionalDays : 1;
    const attendancePercentage = Math.round(((effectivePresent + (this.settings.countExcusedInRiskCalculation ? excusedDays : 0)) / denominator) * 1000) / 10;

    const riskLevel = this.getRiskLevel(attendancePercentage);

    // Trend calculation: compare first half to second half of attendance history
    let riskTrend: AttendanceTrendDirection = 'stable';
    if (sortedRecords.length >= 6) {
      const mid = Math.floor(sortedRecords.length / 2);
      const firstHalf = sortedRecords.slice(0, mid);
      const secondHalf = sortedRecords.slice(mid);

      const firstRate = (firstHalf.filter((r) => r.status === 'present' || r.status === 'late').length / firstHalf.length) * 100;
      const secondRate = (secondHalf.filter((r) => r.status === 'present' || r.status === 'late').length / secondHalf.length) * 100;

      if (secondRate > firstRate + 2) riskTrend = 'improving';
      else if (secondRate < firstRate - 2) riskTrend = 'declining';
    }

    // Chronic absenteeism criteria:
    // 1. Overall attendance rate < threshold (e.g. 80%)
    // 2. OR consecutive unexcused absences >= 5
    // 3. OR missed > 15% of instructional days
    const isChronicAbsentee =
      attendancePercentage < this.settings.chronicAbsenteeRateThreshold ||
      consecutiveAbsences >= this.settings.chronicConsecutiveAbsenceThreshold ||
      (unexcusedAbsences / instructionalDays) > 0.15;

    let chronicAbsenceReason: string | undefined;
    if (isChronicAbsentee) {
      if (consecutiveAbsences >= this.settings.chronicConsecutiveAbsenceThreshold) {
        chronicAbsenceReason = `${consecutiveAbsences} consecutive unexcused absences detected`;
      } else if (attendancePercentage < this.settings.atRiskThreshold) {
        chronicAbsenceReason = `Statutory threshold breach (${attendancePercentage}% < ${this.settings.atRiskThreshold}%)`;
      } else {
        chronicAbsenceReason = `Persistent absenteeism rate (${unexcusedAbsences} unexcused days missed)`;
      }
    }

    const flags: string[] = [];
    if (consecutiveAbsences >= 2) {
      flags.push(`${consecutiveAbsences} Days Consecutive Absence`);
    }
    if (lateDays >= 4) {
      flags.push(`Frequent Tardiness (${lateDays} Lates)`);
    }
    if (isChronicAbsentee) {
      flags.push('Chronic Absenteeism Flag');
    }
    if (riskLevel === 'critical' || riskLevel === 'at_risk') {
      flags.push('Board Examination Eligibility Risk');
    }

    return {
      studentId: student.id,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber || `ADM-${student.id.substring(4)}`,
      rollNumber: enrollment?.rollNumber || '01',
      avatarUrl: student.avatarUrl,
      campusId: student.campusId,
      campusName: student.campusId === 'campus_tgg_junior' ? 'Junior Campus' : 'Main Campus',
      classId: enrollment?.classId || student.classSectionId || 'cls_g10',
      className: enrollment?.className || student.gradeLevel || 'Grade 10',
      sectionId: enrollment?.sectionId || student.classSectionId || 'sec_10a',
      sectionName: enrollment?.sectionName || student.classSectionName || 'Section 10-A',
      totalInstructionalDays: instructionalDays,
      presentDays,
      absentDays,
      lateDays,
      excusedDays,
      attendancePercentage,
      riskLevel,
      riskTrend,
      consecutiveAbsences,
      unexcusedAbsences,
      isChronicAbsentee,
      chronicAbsenceReason,
      lastAbsenceDate: recentAbsenceDates[recentAbsenceDates.length - 1],
      recentAbsenceDates: recentAbsenceDates.slice(-5),
      flags,
      parentName: 'Robert & Eleanor Sterling',
      parentPhone: '+1 (555) 984-2101',
      parentEmail: 'robert.sterling@example.com',
    };
  }

  /**
   * Get risk assessments for all active students, filtered by campus/class/risk level
   */
  public getAllStudentRisks(filters?: {
    campusId?: string;
    classId?: string;
    sectionId?: string;
    riskLevel?: AttendanceRiskLevel | 'all';
    onlyChronic?: boolean;
    search?: string;
  }): StudentRiskProfile[] {
    const students = studentService.getStudents({ page: 1, pageSize: 500 }).students;
    const profiles: StudentRiskProfile[] = [];

    students.forEach((s) => {
      const p = this.assessStudentRisk(s.id);
      if (p) profiles.push(p);
    });

    return profiles.filter((p) => {
      if (filters?.campusId && filters.campusId !== 'all' && p.campusId !== filters.campusId) return false;
      if (filters?.classId && filters.classId !== 'all' && p.classId !== filters.classId) return false;
      if (filters?.sectionId && filters.sectionId !== 'all' && p.sectionId !== filters.sectionId) return false;
      if (filters?.riskLevel && filters.riskLevel !== 'all' && p.riskLevel !== filters.riskLevel) return false;
      if (filters?.onlyChronic && !p.isChronicAbsentee) return false;
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        return (
          p.studentName.toLowerCase().includes(q) ||
          p.admissionNumber.toLowerCase().includes(q) ||
          p.className.toLowerCase().includes(q) ||
          p.rollNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }

  /**
   * Get risk breakdown statistics
   */
  public getRiskDistribution(campusId: string = 'all'): {
    exemplary: number;
    good: number;
    watch: number;
    atRisk: number;
    critical: number;
    chronicAbsenteeCount: number;
    totalAssessed: number;
  } {
    const all = this.getAllStudentRisks({ campusId });
    return {
      exemplary: all.filter((s) => s.riskLevel === 'exemplary').length,
      good: all.filter((s) => s.riskLevel === 'good').length,
      watch: all.filter((s) => s.riskLevel === 'watch').length,
      atRisk: all.filter((s) => s.riskLevel === 'at_risk').length,
      critical: all.filter((s) => s.riskLevel === 'critical').length,
      chronicAbsenteeCount: all.filter((s) => s.isChronicAbsentee).length,
      totalAssessed: all.length,
    };
  }
}

export const attendanceRiskService = AttendanceRiskService.getInstance();
