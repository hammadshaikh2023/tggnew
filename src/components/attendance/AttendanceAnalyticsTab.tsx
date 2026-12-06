import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  BarChart3,
  Building2,
  GraduationCap,
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Filter,
  Download,
  FileSpreadsheet,
  FileText,
  Activity,
  Layers,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  AttendanceAnalyticsFilter,
  AttendanceTimeframe,
  AttendanceTrendDataPoint,
} from '../../types/attendanceAnalytics';
import { attendanceAnalyticsService } from '../../services/attendance/attendanceAnalyticsService';
import { attendanceReportService } from '../../services/attendance/attendanceReportService';
import { classSectionService } from '../../services/academic/classSectionService';

interface AttendanceAnalyticsTabProps {
  session?: UserSession | null;
  onNavigateToRisk?: () => void;
  onNavigateToReports?: () => void;
}

export const AttendanceAnalyticsTab: React.FC<AttendanceAnalyticsTabProps> = ({
  session,
  onNavigateToRisk,
  onNavigateToReports,
}) => {
  const [campusId, setCampusId] = useState<string>('all');
  const [timeframe, setTimeframe] = useState<AttendanceTimeframe>('monthly');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [comparisonMetric, setComparisonMetric] = useState<'attendance' | 'absences' | 'lates'>('attendance');

  const classes = classSectionService.getClasses();

  const filter: AttendanceAnalyticsFilter = useMemo(
    () => ({
      campusId,
      timeframe,
      classId: selectedClassId !== 'all' ? selectedClassId : undefined,
    }),
    [campusId, timeframe, selectedClassId]
  );

  const kpis = useMemo(() => attendanceAnalyticsService.getExecutiveKPIs(filter), [filter]);
  const trends = useMemo(() => attendanceAnalyticsService.getTrendData(filter), [filter]);
  const classComparisons = useMemo(() => attendanceAnalyticsService.getClassComparisons(filter), [filter]);
  const campusComparisons = useMemo(() => attendanceAnalyticsService.getCampusComparisons(), []);
  const periodComparison = useMemo(() => attendanceAnalyticsService.getPeriodComparison(filter), [filter]);
  const deptAnalytics = useMemo(() => attendanceAnalyticsService.getDepartmentAnalytics(filter), [filter]);

  const handleExportQuickCSV = () => {
    const reportData = attendanceReportService.generateReport('class_comparison', filter, {
      userName: session?.name || 'Administrator',
    });
    attendanceReportService.downloadCSV(reportData, `attendance_analytics_${timeframe}_${new Date().toISOString().split('T')[0]}.csv`);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 pl-2">Timeframe:</span>
            {(['daily', 'weekly', 'monthly', 'term'] as AttendanceTimeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1 text-xs font-medium rounded-lg capitalize transition-all ${
                  timeframe === tf
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Campuses (Consolidated)</option>
              <option value="campus_tgg_main">Main Campus</option>
              <option value="campus_tgg_junior">Junior Campus</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-slate-400" />
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportQuickCSV}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Analytics (CSV)</span>
          </button>
        </div>
      </div>

      {/* Main KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Student Rate */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Student Attendance
            </span>
            <span className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
              <GraduationCap className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {kpis.student.overallPercentage}%
            </span>
            <span className="inline-flex items-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> +1.4% MoM
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Present: <strong className="text-slate-700 dark:text-slate-300">{kpis.student.presentCount}</strong></span>
            <span>Absent: <strong className="text-rose-600">{kpis.student.absentCount}</strong></span>
            <span>Tardy: <strong className="text-amber-600">{kpis.student.lateCount}</strong></span>
          </div>
        </div>

        {/* Teacher Rate */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Faculty Attendance
            </span>
            <span className="p-2 rounded-xl bg-teal-100 dark:bg-teal-900/40 text-teal-600 dark:text-teal-400">
              <Users className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {kpis.teacher.overallPercentage}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({kpis.teacher.presentCount}/{kpis.teacher.totalActiveTeachers} Active)
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>On Duty: <strong className="text-slate-700 dark:text-slate-300">{kpis.teacher.presentCount}</strong></span>
            <span>On Leave: <strong className="text-blue-600">{kpis.teacher.onLeaveCount}</strong></span>
            <span>Lates: <strong className="text-amber-600">{kpis.teacher.lateCount}</strong></span>
          </div>
        </div>

        {/* Register Completion Rate */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Roll Call Completion
            </span>
            <span className="p-2 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400">
              <CheckCircle2 className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {kpis.student.sessionCompletionRate}%
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({kpis.student.completedSessions}/{kpis.student.totalSessions} Classes)
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Submitted: <strong className="text-emerald-600">{kpis.student.completedSessions}</strong></span>
            <span>Pending: <strong className="text-amber-600">{kpis.student.pendingSessions}</strong></span>
          </div>
        </div>

        {/* At-Risk & Chronic Flag */}
        <div
          onClick={onNavigateToRisk}
          className="bg-gradient-to-br from-rose-50 to-orange-50 dark:from-rose-950/30 dark:to-orange-950/20 p-5 rounded-2xl border border-rose-200 dark:border-rose-900/50 shadow-sm cursor-pointer hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-800 dark:text-rose-300">
              At-Risk & Chronic
            </span>
            <span className="p-2 rounded-xl bg-rose-200 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 group-hover:scale-110 transition-transform">
              <ShieldAlert className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-700 dark:text-rose-400">
              {kpis.student.atRiskStudentsCount + kpis.student.criticalStudentsCount}
            </span>
            <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
              ({kpis.student.chronicAbsenteeCount} Chronic)
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-rose-200/60 dark:border-rose-900/40 flex items-center justify-between text-xs text-rose-700 dark:text-rose-300 font-medium">
            <span>Click to view risk roster</span>
            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Main Trend Visualization & Period Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Historical Trend Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                <span>Attendance Trajectory & Multi-Session Trend</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparative daily/monthly student vs. teacher presence percentages
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className="w-3 h-3 rounded-full bg-emerald-500" /> Student Attendance %
              </span>
              <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className="w-3 h-3 rounded-full bg-teal-500" /> Faculty Attendance %
              </span>
            </div>
          </div>

          {/* Trend Bars Visualization */}
          <div className="space-y-4 pt-2">
            {trends.map((t) => (
              <div key={t.periodKey} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-700 dark:text-slate-300">{t.label}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                      Student: {t.studentAttendanceRate}%
                    </span>
                    <span className="text-teal-700 dark:text-teal-400 font-bold">
                      Staff: {t.teacherAttendanceRate}%
                    </span>
                  </div>
                </div>
                {/* Visual Stacked Progress Bar */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${t.studentAttendanceRate}%` }}
                    />
                  </div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                    <div
                      className="bg-teal-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${t.teacherAttendanceRate}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Accessible Data Table alternative */}
          <div className="overflow-x-auto pt-4 border-t border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="pb-2">Period</th>
                  <th className="pb-2 text-center">Student Rate</th>
                  <th className="pb-2 text-center">Present / Enrolled</th>
                  <th className="pb-2 text-center">Staff Rate</th>
                  <th className="pb-2 text-center">On Campus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                {trends.map((t) => (
                  <tr key={t.periodKey} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 font-medium text-slate-900 dark:text-white">{t.label}</td>
                    <td className="py-2.5 text-center font-bold text-emerald-600">{t.studentAttendanceRate}%</td>
                    <td className="py-2.5 text-center text-slate-500">
                      {t.studentPresent} / {t.studentTotal}
                    </td>
                    <td className="py-2.5 text-center font-bold text-teal-600">{t.teacherAttendanceRate}%</td>
                    <td className="py-2.5 text-center text-slate-500">
                      {t.teacherPresent} / {t.teacherTotal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 1 Col: Period Benchmark & Department Utilization */}
        <div className="space-y-6">
          {/* Period-Over-Period Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>Period Variance Benchmark</span>
              </h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-semibold">
                MoM
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Current Period ({periodComparison.currentPeriodLabel}):</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {periodComparison.currentRate}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Prior Benchmark ({periodComparison.previousPeriodLabel}):</span>
                <span className="text-sm font-semibold text-slate-500">{periodComparison.previousRate}%</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Net Improvement:</span>
                <span className="text-sm font-extrabold text-emerald-600 flex items-center gap-1">
                  <ArrowUpRight className="w-4 h-4" /> +{periodComparison.deltaPercentage}%
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed italic">
              "{periodComparison.message}"
            </p>
          </div>

          {/* Department Staff Attendance Distribution */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-sm">
              <Building2 className="w-4 h-4 text-teal-600" />
              <span>Department Attendance & Coverage</span>
            </h3>
            <div className="space-y-3">
              {deptAnalytics.map((dept) => (
                <div key={dept.departmentId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {dept.departmentName}
                    </span>
                    <span className="font-bold text-teal-600 dark:text-teal-400">
                      {dept.attendanceRate}% ({dept.presentCount}/{dept.teacherCount})
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        dept.attendanceRate >= 95
                          ? 'bg-teal-500'
                          : dept.attendanceRate >= 90
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${dept.attendanceRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Cohort / Class Section Comparison Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-600" />
              <span>Class & Cohort Attendance Comparison</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ranked cross-cohort performance, presence percentages, and active risk flag counts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Rank by:</span>
            <button
              onClick={() => setComparisonMetric('attendance')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                comparisonMetric === 'attendance'
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Highest Attendance
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="pb-3 text-center w-12">Rank</th>
                <th className="pb-3">Cohort / Section</th>
                <th className="pb-3">Campus</th>
                <th className="pb-3 text-center">Enrollment</th>
                <th className="pb-3 text-center">Present</th>
                <th className="pb-3 text-center">Absences</th>
                <th className="pb-3 text-center">Lates</th>
                <th className="pb-3 text-center">Attendance %</th>
                <th className="pb-3 text-center">Trajectory</th>
                <th className="pb-3 text-center">At-Risk Count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
              {classComparisons.map((c) => (
                <tr key={c.sectionId || c.classId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-bold text-xs ${
                        c.rank === 1
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300'
                          : c.rank === 2
                          ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                          : c.rank === 3
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                          : 'text-slate-400 font-medium'
                      }`}
                    >
                      {c.rank}
                    </span>
                  </td>
                  <td className="py-3 font-bold text-slate-900 dark:text-white">
                    {c.className} - {c.sectionName}
                  </td>
                  <td className="py-3 text-slate-500">{c.campusName}</td>
                  <td className="py-3 text-center font-medium">{c.totalStudents}</td>
                  <td className="py-3 text-center text-emerald-600 font-semibold">{c.presentCount}</td>
                  <td className="py-3 text-center text-rose-600 font-semibold">{c.absentCount}</td>
                  <td className="py-3 text-center text-amber-600 font-semibold">{c.lateCount}</td>
                  <td className="py-3 text-center">
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {c.attendancePercentage}%
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    <span
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold ${
                        c.trend === 'improving'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : c.trend === 'declining'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {c.trend === 'improving' && <ArrowUpRight className="w-3 h-3" />}
                      {c.trend === 'declining' && <ArrowDownRight className="w-3 h-3" />}
                      {c.trendDelta > 0 ? `+${c.trendDelta}%` : `${c.trendDelta}%`}
                    </span>
                  </td>
                  <td className="py-3 text-center">
                    {c.riskCount > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 text-xs font-bold">
                        <AlertTriangle className="w-3 h-3" /> {c.riskCount} Students
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-medium text-xs">All Normal</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
