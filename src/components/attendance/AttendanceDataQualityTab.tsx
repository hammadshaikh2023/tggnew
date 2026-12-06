import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
  Send,
  RefreshCw,
  Info,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  AttendanceDataQualityReport,
  AttendanceDataQualityIssue,
} from '../../types/attendanceAnalytics';
import { attendanceDataQualityService } from '../../services/attendance/attendanceDataQualityService';

interface AttendanceDataQualityTabProps {
  session?: UserSession | null;
  onNavigateToMark?: () => void;
}

export const AttendanceDataQualityTab: React.FC<AttendanceDataQualityTabProps> = ({
  session,
  onNavigateToMark,
}) => {
  const [campusId, setCampusId] = useState<string>('campus_tgg_main');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [report, setReport] = useState<AttendanceDataQualityReport>(() =>
    attendanceDataQualityService.auditCampusAttendance(campusId, selectedDate)
  );

  const runAudit = () => {
    const res = attendanceDataQualityService.auditCampusAttendance(campusId, selectedDate);
    setReport(res);
  };

  useEffect(() => {
    runAudit();
  }, [campusId, selectedDate]);

  return (
    <div className="space-y-6">
      {/* Top Filter & Audit Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
            >
              <option value="campus_tgg_main">Main Campus</option>
              <option value="campus_tgg_junior">Junior Campus</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        <button
          onClick={runAudit}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Rerun Quality Audit</span>
        </button>
      </div>

      {/* Completion Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Completion Rate
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600">
              {report.completionRatePercentage}%
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {report.completedSessions} of {report.totalExpectedSessions} registers submitted
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Unsubmitted Registers
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-600">{report.missingSessions}</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Homeroom sessions requiring action</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Partially Marked
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600">{report.partialSessions}</span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Registers with unassigned entries</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Integrity Issues
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {report.issuesCount}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2">Total anomalies detected</p>
        </div>
      </div>

      {/* Issues & Suggested Actions Checklist */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>Attendance Data Integrity & Audit Issues</span>
          </h3>
          <span className="text-xs text-slate-400">
            {report.campusName} • {report.date}
          </span>
        </div>

        <div className="space-y-3">
          {report.issues.map((issue) => (
            <div
              key={issue.id}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      issue.severity === 'critical'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : issue.severity === 'warning'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                    }`}
                  >
                    {issue.severity}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white text-xs">
                    {issue.entityDescription}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{issue.details}</p>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  <strong>Suggested Action:</strong> {issue.suggestedAction}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={onNavigateToMark}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-all"
                >
                  <span>Resolve in Register</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
