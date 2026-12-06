import React, { useState, useMemo } from 'react';
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  Calendar,
  Filter,
  ArrowUpRight,
  Sparkles,
  Lock,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { attendanceService } from '../../services/attendance/attendanceService';
import { academicYearService } from '../../services/academic/academicYearService';
import { academicCalendarService } from '../../services/academic/academicCalendarService';
import { attendanceCalculationService } from '../../services/attendance/attendanceCalculationService';

interface AttendanceDashboardTabProps {
  session: UserSession | null;
  onNavigateToMark: (classId: string, sectionId: string, date: string) => void;
}

export const AttendanceDashboardTab: React.FC<AttendanceDashboardTabProps> = ({
  session,
  onNavigateToMark,
}) => {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedYearId, setSelectedYearId] = useState<string>(
    academicYearService.getCurrentAcademicYear()?.id || 'ay_2026_2027'
  );

  const academicYears = useMemo(() => academicYearService.getAcademicYears(), []);

  // Dashboard summary data
  const summary = useMemo(() => {
    return attendanceService.getDailyCampusSummary(
      selectedDate,
      selectedCampusId,
      selectedYearId,
      session
    );
  }, [selectedDate, selectedCampusId, selectedYearId, session]);

  // Holiday check
  const isHolidayToday = useMemo(() => {
    return attendanceCalculationService.isHoliday(selectedDate, selectedCampusId);
  }, [selectedDate, selectedCampusId]);

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-slate-700 font-semibold text-sm">
            <Filter className="w-4 h-4 text-emerald-600" />
            <span>Scope Filter:</span>
          </div>

          <div className="w-48">
            <Select
              value={selectedCampusId}
              onChange={(e) => setSelectedCampusId(e.target.value)}
              options={[
                { value: 'campus_tgg_main', label: 'Main Campus (Central)' },
                { value: 'campus_tgg_junior', label: 'Junior School Campus' },
              ]}
              disabled={Boolean(session?.campusId && session.activeRole !== 'super_admin')}
            />
          </div>

          <div className="w-44">
            <Select
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              options={academicYears.map((ay) => ({
                value: ay.id,
                label: `${ay.name} ${ay.isCurrent ? '(Current)' : ''}`,
              }))}
            />
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm">
            <Calendar className="w-4 h-4 text-slate-500" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-none text-slate-700 text-sm focus:outline-none cursor-pointer"
            />
          </div>
        </div>

        {isHolidayToday && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold px-3 py-1.5 rounded-lg">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span>Institutional Holiday / Non-Instructional Day</span>
          </div>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {/* Total Students */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Active</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{summary.totalStudents}</span>
            <span className="text-xs text-slate-500">enrolled</span>
          </div>
        </div>

        {/* Present */}
        <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm bg-gradient-to-br from-white to-emerald-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Present</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-700">{summary.presentCount}</span>
            <span className="text-xs text-emerald-600 font-medium">
              {summary.totalStudents > 0
                ? `${Math.round((summary.presentCount / summary.totalStudents) * 100)}%`
                : '0%'}
            </span>
          </div>
        </div>

        {/* Absent */}
        <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-sm bg-gradient-to-br from-white to-rose-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700 uppercase tracking-wider">Absent</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-700">{summary.absentCount}</span>
            <span className="text-xs text-rose-600 font-medium">
              {summary.totalStudents > 0
                ? `${Math.round((summary.absentCount / summary.totalStudents) * 100)}%`
                : '0%'}
            </span>
          </div>
        </div>

        {/* Late */}
        <div className="bg-white p-4 rounded-xl border border-amber-100 shadow-sm bg-gradient-to-br from-white to-amber-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Tardy / Late</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-700">{summary.lateCount}</span>
            <span className="text-xs text-amber-600 font-medium">Logged</span>
          </div>
        </div>

        {/* Excused */}
        <div className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm bg-gradient-to-br from-white to-blue-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Excused</span>
            <ShieldCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-blue-700">{summary.excusedCount}</span>
            <span className="text-xs text-blue-600 font-medium">Approved</span>
          </div>
        </div>

        {/* Not Marked */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending</span>
            <AlertCircle className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-700">{summary.notMarkedCount}</span>
            <span className="text-xs text-slate-500">students</span>
          </div>
        </div>

        {/* Overall Percentage */}
        <div className="bg-emerald-800 text-white p-4 rounded-xl shadow-sm">
          <div className="flex items-center justify-between text-emerald-200">
            <span className="text-xs font-semibold uppercase tracking-wider">Campus Rate</span>
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold">{summary.attendancePercentage}%</span>
          </div>
        </div>
      </div>

      {/* Progress & Class Status Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Campus Attendance Submission Status</h3>
            <p className="text-xs text-slate-500">
              {summary.classesCompleted} of {summary.totalClasses} classes submitted today ({selectedDate})
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
              <span>Submitted ({summary.classesCompleted})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span>
              <span>Pending Marking ({summary.classesPending})</span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
          <div
            className="bg-emerald-600 transition-all duration-500"
            style={{
              width: `${summary.totalClasses > 0 ? (summary.classesCompleted / summary.totalClasses) * 100 : 0}%`,
            }}
          ></div>
        </div>
      </div>

      {/* Class Rosters Breakdown Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Class & Section Attendance Breakdown</h3>
            <p className="text-xs text-slate-500">Real-time registers across Grade levels and cohorts</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs">
                <th className="py-3 px-4">Class & Section</th>
                <th className="py-3 px-4 text-center">Enrolled</th>
                <th className="py-3 px-4 text-center">Present</th>
                <th className="py-3 px-4 text-center">Absent</th>
                <th className="py-3 px-4 text-center">Late</th>
                <th className="py-3 px-4 text-center">Excused</th>
                <th className="py-3 px-4 text-center">Rate</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4">Marked By</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.classSummaries.map((cls) => {
                const isLocked = cls.sessionStatus === 'locked';
                const isSubmitted = cls.sessionStatus === 'submitted';
                const isOpen = cls.sessionStatus === 'open' || cls.sessionStatus === 'in_progress';

                return (
                  <tr key={`${cls.classId}_${cls.sectionId}`} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{cls.className}</div>
                      <div className="text-xs font-normal text-slate-500">{cls.sectionName}</div>
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-slate-700">
                      {cls.totalEnrolled}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-emerald-700 bg-emerald-50/30">
                      {cls.presentCount}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-rose-700 bg-rose-50/30">
                      {cls.absentCount}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-amber-700 bg-amber-50/30">
                      {cls.lateCount}
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-blue-700 bg-blue-50/30">
                      {cls.excusedCount}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-bold text-slate-800">{cls.attendancePercentage}%</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-300">
                          <Lock className="w-3 h-3" /> Locked
                        </span>
                      ) : isSubmitted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <FileCheck className="w-3 h-3" /> Submitted
                        </span>
                      ) : isOpen ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" /> In Progress
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                          Not Started
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">
                      {cls.markedByName || <span className="text-slate-400 italic">Unassigned</span>}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        size="sm"
                        variant={isSubmitted || isLocked ? 'secondary' : 'primary'}
                        onClick={() => onNavigateToMark(cls.classId, cls.sectionId, selectedDate)}
                      >
                        {isSubmitted || isLocked ? 'View Register' : 'Mark Attendance'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
