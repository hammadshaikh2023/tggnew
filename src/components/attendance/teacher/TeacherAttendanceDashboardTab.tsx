import React, { useMemo } from 'react';
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Briefcase,
  AlertTriangle,
  CalendarCheck,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  FileCheck2,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherAttendanceService } from '../../../services/teachers/teacherAttendanceService';
import { teacherLeaveService } from '../../../services/teachers/teacherLeaveService';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';

interface TeacherAttendanceDashboardTabProps {
  session: UserSession | null;
  selectedCampus: string;
  selectedDate: string;
  onNavigateTab: (tabId: string) => void;
}

export const TeacherAttendanceDashboardTab: React.FC<TeacherAttendanceDashboardTabProps> = ({
  session,
  selectedCampus,
  selectedDate,
  onNavigateTab,
}) => {
  const summary = useMemo(
    () => teacherAttendanceService.getDailyDashboardSummary(selectedCampus, selectedDate, 'ay_2026_2027', session),
    [selectedCampus, selectedDate, session]
  );

  const pendingCorrections = useMemo(
    () => teacherAttendanceService.getCorrections({ campusId: selectedCampus, status: 'pending' }),
    [selectedCampus]
  );

  const pendingLeaves = useMemo(
    () => teacherLeaveService.getRequests({ campusId: selectedCampus, status: 'Submitted' }),
    [selectedCampus]
  );

  const substituteAlerts = useMemo(
    () => teacherLeaveService.getSubstituteAlerts(selectedCampus, 'Unassigned'),
    [selectedCampus]
  );

  const kpis = [
    {
      title: 'Total Active Faculty',
      value: summary.totalActiveTeachers,
      subtext: 'Campus assigned',
      icon: Users,
      color: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    },
    {
      title: 'Present Today',
      value: summary.presentCount,
      subtext: `${summary.attendancePercentage}% Attendance`,
      icon: CheckCircle,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    },
    {
      title: 'Absences',
      value: summary.absentCount,
      subtext: summary.absentCount > 0 ? 'Action needed' : 'Zero unexcused',
      icon: XCircle,
      color: summary.absentCount > 0 ? 'bg-rose-50 text-rose-700 border-rose-100' : 'bg-slate-50 text-slate-700 border-slate-200',
    },
    {
      title: 'Tardy / Late Ingress',
      value: summary.lateCount,
      subtext: 'Logged after 08:15',
      icon: Clock,
      color: summary.lateCount > 0 ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-slate-50 text-slate-700 border-slate-200',
    },
    {
      title: 'On Approved Leave',
      value: summary.onLeaveCount,
      subtext: 'Authorized quota',
      icon: Briefcase,
      color: 'bg-blue-50 text-blue-700 border-blue-100',
    },
    {
      title: 'Unmarked Register',
      value: summary.notMarkedCount,
      subtext: summary.notMarkedCount > 0 ? 'Daily register open' : 'All marked',
      icon: CalendarCheck,
      color: summary.notMarkedCount > 0 ? 'bg-purple-50 text-purple-700 border-purple-100' : 'bg-slate-50 text-slate-700 border-slate-200',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner Action */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Faculty Attendance Operation Hub
          </span>
          <h2 className="text-xl font-bold mt-1">Daily Faculty Roster & Attendance Controls</h2>
          <p className="text-emerald-100 text-xs mt-1 max-w-2xl">
            Monitor institutional turnstile check-ins, record daily staff attendance sessions, authorize corrections, and resolve substitute coverage alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigateTab('t_mark')}
            leftIcon={<CalendarCheck className="w-4 h-4" />}
          >
            Mark Today's Attendance
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="bg-emerald-950/40 border-emerald-400/50 text-white hover:bg-emerald-700/60"
            onClick={() => onNavigateTab('t_register')}
          >
            Monthly Register Matrix
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className={`p-4 rounded-2xl border ${kpi.color} shadow-xs flex flex-col justify-between transition-all hover:scale-[1.01]`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold opacity-80 uppercase tracking-wider line-clamp-1">{kpi.title}</span>
                <Icon className="w-4 h-4 opacity-70" />
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black">{kpi.value}</span>
                <p className="text-[10px] opacity-75 font-semibold mt-0.5">{kpi.subtext}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2 Column Operations & Coverage Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Department Staffing Coverage & Breakdown */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Department Staffing & Attendance Coverage</h3>
              <p className="text-slate-500 text-xs">Real-time attendance rates and active faculty capacity by department.</p>
            </div>
            <Badge variant="emerald" size="sm">
              <TrendingUp className="w-3.5 h-3.5 mr-1 inline" /> {summary.attendancePercentage}% Present
            </Badge>
          </div>

          <div className="divide-y divide-slate-100">
            {summary.departmentBreakdown.map((dept) => (
              <div key={dept.departmentId} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{dept.departmentName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({dept.totalTeachers} Faculty)</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span className="text-emerald-700 font-semibold">{dept.presentCount} Present</span>
                    {dept.absentCount > 0 && <span className="text-rose-600 font-semibold">• {dept.absentCount} Absent</span>}
                    {dept.onLeaveCount > 0 && <span className="text-blue-600 font-semibold">• {dept.onLeaveCount} On Leave</span>}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-32 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        dept.coveragePercentage >= 90
                          ? 'bg-emerald-500'
                          : dept.coveragePercentage >= 75
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${dept.coveragePercentage}%` }}
                    />
                  </div>
                  <span className="font-mono font-bold text-slate-700 w-10 text-right">{dept.coveragePercentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col: Attention Items (Corrections, Substitute Alerts) */}
        <div className="space-y-5">
          {/* Pending Attendance Corrections */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-amber-600" />
                <h4 className="font-bold text-xs text-slate-900">Pending Corrections ({pendingCorrections.length})</h4>
              </div>
              {pendingCorrections.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('t_corrections')}
                  className="text-emerald-700 font-bold text-[11px] hover:underline flex items-center gap-0.5"
                >
                  Review <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            {pendingCorrections.length === 0 ? (
              <p className="text-slate-400 text-xs py-4 text-center">No pending faculty correction requests.</p>
            ) : (
              <div className="space-y-2">
                {pendingCorrections.slice(0, 3).map((corr) => (
                  <div key={corr.id} className="p-3 bg-amber-50/60 border border-amber-200 rounded-2xl text-xs space-y-1">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-slate-800">{corr.teacherName}</span>
                      <Badge variant="amber" size="sm">{corr.requestedStatus.toUpperCase()}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">Date: {corr.date} • {corr.departmentName}</p>
                    <p className="text-[11px] text-slate-600 italic">"{corr.reason}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Substitute Coverage Alerts */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <h4 className="font-bold text-xs text-slate-900">Unassigned Substitutes ({substituteAlerts.length})</h4>
              </div>
            </div>

            {substituteAlerts.length === 0 ? (
              <p className="text-slate-400 text-xs py-4 text-center">All faculty class absences are fully covered.</p>
            ) : (
              <div className="space-y-2">
                {substituteAlerts.slice(0, 2).map((alert) => (
                  <div key={alert.id} className="p-3 bg-rose-50/60 border border-rose-200 rounded-2xl text-xs space-y-1">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-rose-950">{alert.teacherName}</span>
                      <Badge variant="rose" size="sm">Absent: {alert.date}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {alert.totalImpactedPeriods} class periods require substitute allocation in {alert.departmentName}.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
