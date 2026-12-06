import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Flame,
  CheckCircle,
  Sliders,
  Search,
  Filter,
  Building2,
  GraduationCap,
  Download,
  Phone,
  Mail,
  User,
  Calendar,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  X,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  StudentRiskProfile,
  AttendanceRiskLevel,
  AttendanceRiskRuleSettings,
} from '../../types/attendanceAnalytics';
import { attendanceRiskService } from '../../services/attendance/attendanceRiskService';
import { attendanceAlertService } from '../../services/attendance/attendanceAlertService';
import { attendanceReportService } from '../../services/attendance/attendanceReportService';
import { classSectionService } from '../../services/academic/classSectionService';

interface AttendanceRiskTabProps {
  session?: UserSession | null;
}

export const AttendanceRiskTab: React.FC<AttendanceRiskTabProps> = ({ session }) => {
  const [campusId, setCampusId] = useState<string>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedRiskLevel, setSelectedRiskLevel] = useState<AttendanceRiskLevel | 'all'>('all');
  const [onlyChronic, setOnlyChronic] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Settings Modal
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsForm, setSettingsForm] = useState<AttendanceRiskRuleSettings>(
    attendanceRiskService.getSettings()
  );
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Selected Student Drilldown Modal
  const [selectedStudent, setSelectedStudent] = useState<StudentRiskProfile | null>(null);

  const classes = classSectionService.getClasses();

  const [riskProfiles, setRiskProfiles] = useState<StudentRiskProfile[]>([]);
  const [distribution, setDistribution] = useState(
    attendanceRiskService.getRiskDistribution(campusId)
  );

  const refreshData = () => {
    const data = attendanceRiskService.getAllStudentRisks({
      campusId,
      classId: selectedClassId !== 'all' ? selectedClassId : undefined,
      riskLevel: selectedRiskLevel !== 'all' ? selectedRiskLevel : undefined,
      onlyChronic,
      search: searchQuery,
    });
    setRiskProfiles(data);
    setDistribution(attendanceRiskService.getRiskDistribution(campusId));
  };

  useEffect(() => {
    refreshData();
    const unsub = attendanceRiskService.subscribe(() => {
      refreshData();
    });
    return unsub;
  }, [campusId, selectedClassId, selectedRiskLevel, onlyChronic, searchQuery]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    attendanceRiskService.updateSettings(settingsForm, session?.name || 'School Administrator');
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setIsSettingsOpen(false);
    }, 1200);
  };

  const handleTriggerParentNotice = (student: StudentRiskProfile) => {
    attendanceAlertService.evaluateAndTriggerAlert({
      ruleType: student.isChronicAbsentee ? 'chronic_absenteeism' : 'low_attendance_threshold',
      campusId: student.campusId,
      subjectType: 'student',
      subjectId: student.studentId,
      subjectName: student.studentName,
      context: {
        rate: student.attendancePercentage,
        consecutiveDays: student.consecutiveAbsences,
        className: student.className,
      },
    });
    alert(`Parent notification dispatched to ${student.parentName} (${student.parentEmail}) regarding ${student.studentName}'s attendance standing.`);
  };

  const handleExportCSV = () => {
    const reportData = attendanceReportService.generateReport('student_low_attendance', {
      campusId,
      classId: selectedClassId !== 'all' ? selectedClassId : undefined,
    });
    attendanceReportService.downloadCSV(reportData, `student_risk_roster_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const getRiskBadge = (level: AttendanceRiskLevel) => {
    switch (level) {
      case 'exemplary':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
            Exemplary (≥95%)
          </span>
        );
      case 'good':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-300">
            Good (90-94%)
          </span>
        );
      case 'watch':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300">
            Watch (80-89%)
          </span>
        );
      case 'at_risk':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300">
            At-Risk (75-79%)
          </span>
        );
      case 'critical':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 animate-pulse">
            Critical (&lt;75%)
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Risk Distribution Header Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => setSelectedRiskLevel('all')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedRiskLevel === 'all' && !onlyChronic
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="text-xs font-semibold opacity-75">All Students</div>
          <div className="text-2xl font-extrabold mt-1">{distribution.totalAssessed}</div>
        </div>

        <div
          onClick={() => {
            setSelectedRiskLevel('exemplary');
            setOnlyChronic(false);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedRiskLevel === 'exemplary'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Exemplary (≥95%)</div>
          <div className="text-2xl font-extrabold mt-1 text-emerald-700 dark:text-emerald-300">
            {distribution.exemplary}
          </div>
        </div>

        <div
          onClick={() => {
            setSelectedRiskLevel('good');
            setOnlyChronic(false);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedRiskLevel === 'good'
              ? 'bg-teal-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="text-xs font-semibold text-teal-600 dark:text-teal-400">Good (90-94%)</div>
          <div className="text-2xl font-extrabold mt-1 text-teal-700 dark:text-teal-300">
            {distribution.good}
          </div>
        </div>

        <div
          onClick={() => {
            setSelectedRiskLevel('watch');
            setOnlyChronic(false);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedRiskLevel === 'watch'
              ? 'bg-amber-500 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">Watch (80-89%)</div>
          <div className="text-2xl font-extrabold mt-1 text-amber-700 dark:text-amber-300">
            {distribution.watch}
          </div>
        </div>

        <div
          onClick={() => {
            setSelectedRiskLevel('at_risk');
            setOnlyChronic(false);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedRiskLevel === 'at_risk'
              ? 'bg-orange-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="text-xs font-semibold text-orange-600 dark:text-orange-400">At-Risk (75-79%)</div>
          <div className="text-2xl font-extrabold mt-1 text-orange-700 dark:text-orange-300">
            {distribution.atRisk}
          </div>
        </div>

        <div
          onClick={() => {
            setSelectedRiskLevel('critical');
            setOnlyChronic(false);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            selectedRiskLevel === 'critical'
              ? 'bg-rose-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">Critical (&lt;75%)</div>
          <div className="text-2xl font-extrabold mt-1 text-rose-700 dark:text-rose-300">
            {distribution.critical}
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student, admission #, roll #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Campuses</option>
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

          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-bold text-rose-800 dark:text-rose-300 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyChronic}
              onChange={(e) => setOnlyChronic(e.target.checked)}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <span>Chronic Absenteeism Flag Only</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all border border-slate-200 dark:border-slate-700"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Configure Thresholds</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Roster (CSV)</span>
          </button>
        </div>
      </div>

      {/* Risk Student Roster Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <span>Student Attendance Risk & Intervention Registry</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {riskProfiles.length} students assessed against statutory board compliance and pastoral rules
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="pb-3">Student & Roll #</th>
                <th className="pb-3">Class & Section</th>
                <th className="pb-3">Campus</th>
                <th className="pb-3 text-center">Total Days</th>
                <th className="pb-3 text-center">Present</th>
                <th className="pb-3 text-center">Absences</th>
                <th className="pb-3 text-center">Lates</th>
                <th className="pb-3 text-center">Rate %</th>
                <th className="pb-3 text-center">Risk Standing</th>
                <th className="pb-3">Early Warning Flags</th>
                <th className="pb-3 text-right">Intervention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
              {riskProfiles.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-500">
                    No students match the selected filters or criteria.
                  </td>
                </tr>
              ) : (
                riskProfiles.map((student) => (
                  <tr key={student.studentId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-700 dark:text-slate-300">
                          {student.studentName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            {student.studentName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {student.admissionNumber} • Roll: {student.rollNumber}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 font-medium">
                      {student.className} - {student.sectionName}
                    </td>
                    <td className="py-3 text-slate-500">{student.campusName}</td>
                    <td className="py-3 text-center font-medium">{student.totalInstructionalDays}</td>
                    <td className="py-3 text-center text-emerald-600 font-semibold">{student.presentDays}</td>
                    <td className="py-3 text-center text-rose-600 font-bold">{student.absentDays}</td>
                    <td className="py-3 text-center text-amber-600 font-medium">{student.lateDays}</td>
                    <td className="py-3 text-center">
                      <span
                        className={`text-sm font-extrabold ${
                          student.attendancePercentage >= 90
                            ? 'text-emerald-600'
                            : student.attendancePercentage >= 75
                            ? 'text-amber-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {student.attendancePercentage}%
                      </span>
                    </td>
                    <td className="py-3 text-center">{getRiskBadge(student.riskLevel)}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1">
                        {student.flags.map((flag, idx) => (
                          <span
                            key={idx}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              flag.includes('Chronic') || flag.includes('Board')
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {flag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedStudent(student)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs transition-all"
                        >
                          Details
                        </button>
                        <button
                          onClick={() => handleTriggerParentNotice(student)}
                          title="Trigger Parent Notification"
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all border border-rose-200 dark:border-rose-900"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Threshold Configuration Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Configure Attendance Risk & Early Warning Thresholds
                </h3>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Exemplary Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={90}
                    max={100}
                    value={settingsForm.exemplaryThreshold}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, exemplaryThreshold: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400">Default: 95%</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Good Standing Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={80}
                    max={95}
                    value={settingsForm.goodThreshold}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, goodThreshold: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400">Default: 90%</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Watch Level Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={70}
                    max={90}
                    value={settingsForm.watchThreshold}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, watchThreshold: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400">Default: 80%</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Statutory Board At-Risk (%)
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={85}
                    value={settingsForm.atRiskThreshold}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, atRiskThreshold: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400">Exam disqualification below: 75%</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Chronic Consecutive Absences (Days)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={15}
                    value={settingsForm.chronicConsecutiveAbsenceThreshold}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        chronicConsecutiveAbsenceThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400">Triggers pastoral alert at: 5 days</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Chronic Rate Threshold (%)
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={90}
                    value={settingsForm.chronicAbsenteeRateThreshold}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        chronicAbsenteeRateThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <span className="text-[10px] text-slate-400">Absence &gt; 20% (Default 80%)</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
                >
                  {saveSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Saved!
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Save Configuration
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Risk Profile Details Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center text-base">
                  {selectedStudent.studentName.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    {selectedStudent.studentName}
                  </h3>
                  <div className="text-xs text-slate-400">
                    {selectedStudent.className} - {selectedStudent.sectionName} • {selectedStudent.admissionNumber}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700">
                <div>
                  <span className="text-slate-400">Attendance Standing:</span>
                  <div className="mt-1">{getRiskBadge(selectedStudent.riskLevel)}</div>
                </div>
                <div>
                  <span className="text-slate-400">Cumulative Rate:</span>
                  <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {selectedStudent.attendancePercentage}%
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Consecutive Absences:</span>
                  <div className="font-bold text-rose-600 mt-0.5">
                    {selectedStudent.consecutiveAbsences} Days
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Pastoral Trajectory:</span>
                  <div className="font-bold text-slate-700 dark:text-slate-300 mt-0.5 capitalize">
                    {selectedStudent.riskTrend}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 space-y-1.5">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Primary Guardian Contact:
                </span>
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 pt-1">
                  <span>{selectedStudent.parentName}</span>
                  <span className="font-mono text-emerald-600">{selectedStudent.parentPhone}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleTriggerParentNotice(selectedStudent);
                  setSelectedStudent(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-sm"
              >
                <Phone className="w-3.5 h-3.5" /> Dispatch Alert
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
