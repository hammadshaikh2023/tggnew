import React, { useState, useEffect, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  FileText,
  Bookmark,
  BookmarkPlus,
  Play,
  Calendar,
  Building2,
  GraduationCap,
  Sparkles,
  CheckCircle2,
  Trash2,
  Copy,
  Layers,
  Search,
  Filter,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  ReportCategory,
  ReportTemplateType,
  SavedReportItem,
  GeneratedReportData,
  AttendanceAnalyticsFilter,
} from '../../types/attendanceAnalytics';
import { attendanceReportService } from '../../services/attendance/attendanceReportService';
import { classSectionService } from '../../services/academic/classSectionService';

interface AttendanceReportsTabProps {
  session?: UserSession | null;
}

export const AttendanceReportsTab: React.FC<AttendanceReportsTabProps> = ({ session }) => {
  const [activeCategory, setActiveCategory] = useState<ReportCategory | 'all'>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplateType>('principal_summary');
  const [campusId, setCampusId] = useState<string>('all');
  const [classId, setClassId] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('2026-08-01');
  const [endDate, setEndDate] = useState<string>('2026-08-25');

  // Report execution result
  const [reportResult, setReportResult] = useState<GeneratedReportData | null>(null);
  const [savedReports, setSavedReports] = useState<SavedReportItem[]>([]);
  const [isSavedModalOpen, setIsSavedModalOpen] = useState<boolean>(false);
  const [newReportName, setNewReportName] = useState<string>('');
  const [newReportDesc, setNewReportDesc] = useState<string>('');

  const classes = classSectionService.getClasses();

  const reportTemplates: {
    type: ReportTemplateType;
    category: ReportCategory;
    title: string;
    description: string;
    recommended: boolean;
  }[] = [
    {
      type: 'principal_summary',
      category: 'management',
      title: 'Executive Daily Principal Summary',
      description: 'Campus-wide attendance roll call completion, student rate, and teacher presence totals.',
      recommended: true,
    },
    {
      type: 'student_low_attendance',
      category: 'student',
      title: 'Statutory Low Attendance Roster (< 75%)',
      description: 'Filter students currently under the 75% statutory threshold for board examination eligibility.',
      recommended: true,
    },
    {
      type: 'student_chronic',
      category: 'student',
      title: 'Chronic Absenteeism Pastoral Audit',
      description: 'Students who have missed > 15% of instructional days or accumulated 3+ consecutive absences.',
      recommended: false,
    },
    {
      type: 'class_comparison',
      category: 'class',
      title: 'Class & Cohort Attendance Comparison',
      description: 'Ranked cross-cohort performance, presence percentages, tardiness, and active risk flag counts.',
      recommended: true,
    },
    {
      type: 'teacher_leave_summary',
      category: 'teacher',
      title: 'Faculty Department Attendance & Leave Audit',
      description: 'Staff presence rate by department, turnstile scans, approved medical/casual leaves, and substitute alerts.',
      recommended: false,
    },
  ];

  const refreshSavedReports = () => {
    setSavedReports(attendanceReportService.getSavedReports());
  };

  useEffect(() => {
    refreshSavedReports();
    const unsub = attendanceReportService.subscribe(refreshSavedReports);
    // Generate default initial report
    handleRunReport('principal_summary');
    return unsub;
  }, []);

  const handleRunReport = (tplType: ReportTemplateType = selectedTemplate) => {
    setSelectedTemplate(tplType);
    const filter: AttendanceAnalyticsFilter = {
      campusId,
      classId: classId !== 'all' ? classId : undefined,
      dateRange: { startDate, endDate },
    };
    const result = attendanceReportService.generateReport(tplType, filter, {
      userName: session?.name || 'School Administrator',
    });
    setReportResult(result);
  };

  const handleRunSavedReport = (item: SavedReportItem) => {
    setSelectedTemplate(item.templateType);
    if (item.filters.campusId) setCampusId(item.filters.campusId);
    if (item.filters.classId) setClassId(item.filters.classId);
    const filter: AttendanceAnalyticsFilter = {
      campusId: item.filters.campusId,
      classId: item.filters.classId,
      dateRange: { startDate, endDate },
    };
    const result = attendanceReportService.generateReport(item.templateType, filter, {
      userName: session?.name || 'School Administrator',
    });
    setReportResult(result);
  };

  const handleSaveCurrentReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReportName.trim()) return;

    attendanceReportService.createSavedReport({
      organizationId: 'org_the_great_garden',
      name: newReportName,
      description: newReportDesc || 'Custom attendance intelligence report.',
      category: activeCategory === 'all' ? 'management' : activeCategory,
      templateType: selectedTemplate,
      filters: {
        campusId,
        classId: classId !== 'all' ? classId : undefined,
        dateRange: { startDate, endDate },
      },
      createdById: session?.userId || 'usr_admin',
      createdByName: session?.name || 'Administrator',
      isSystemDefault: false,
    });

    setIsSavedModalOpen(false);
    setNewReportName('');
    setNewReportDesc('');
  };

  const handleDownloadCSV = () => {
    if (!reportResult) return;
    attendanceReportService.downloadCSV(reportResult);
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredTemplates = reportTemplates.filter(
    (t) => activeCategory === 'all' || t.category === activeCategory
  );

  return (
    <div className="space-y-6">
      {/* Category Tabs & Filter Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'student', 'class', 'teacher', 'management'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                activeCategory === cat
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat === 'all' ? 'All Report Templates' : `${cat} Reports`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSavedModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold transition-all border border-slate-200 dark:border-slate-700"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Current Query</span>
          </button>
        </div>
      </div>

      {/* Grid of Report Presets & Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.map((t) => (
          <div
            key={t.type}
            onClick={() => handleRunReport(t.type)}
            className={`p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
              selectedTemplate === t.type
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {t.recommended && (
              <span className="absolute right-3 top-3 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                Standard
              </span>
            )}
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-xl ${
                  selectedTemplate === t.type
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:text-emerald-600'
                }`}
              >
                <FileText className="w-5 h-5" />
              </div>
              <div className="space-y-1 pr-12">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-emerald-600 transition-colors">
                  {t.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {t.description}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <span className="capitalize font-medium">{t.category}</span>
              <span className="font-bold text-emerald-600 inline-flex items-center gap-1">
                <Play className="w-3 h-3 fill-current" /> Execute
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Saved Reports Drawer */}
      <div className="bg-slate-50 dark:bg-slate-900/40 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-emerald-600" />
            <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
              Saved Preset Reports ({savedReports.length})
            </h4>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {savedReports.map((saved) => (
            <div
              key={saved.id}
              onClick={() => handleRunSavedReport(saved)}
              className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 cursor-pointer transition-all flex items-start justify-between gap-2 group"
            >
              <div>
                <div className="font-semibold text-xs text-slate-900 dark:text-white group-hover:text-emerald-600">
                  {saved.name}
                </div>
                <div className="text-[11px] text-slate-400 capitalize mt-0.5">
                  {saved.category} • {saved.templateType.replace(/_/g, ' ')}
                </div>
              </div>
              <Play className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 group-hover:fill-current flex-shrink-0 mt-0.5" />
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Report Parameters Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Campuses</option>
              <option value="campus_tgg_main">Main Campus</option>
              <option value="campus_tgg_junior">Junior Campus</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-slate-400" />
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-slate-800 dark:text-slate-200"
            />
          </div>

          <button
            onClick={() => handleRunReport(selectedTemplate)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Apply Filter
          </button>
        </div>

        {reportResult && (
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all border border-slate-200 dark:border-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              onClick={handleDownloadCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        )}
      </div>

      {/* Generated Report View Container */}
      {reportResult && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 print:shadow-none print:border-none">
          {/* Header Metadata */}
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                {reportResult.meta.organizationName} • {reportResult.meta.campusName}
              </span>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {reportResult.meta.reportTitle}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Period: {reportResult.meta.dateRangeLabel} • Generated on{' '}
                {new Date(reportResult.meta.generatedAt).toLocaleDateString()} by{' '}
                {reportResult.meta.generatedByName}
              </p>
            </div>
            <div className="text-right flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1">
              <span className="text-xs text-slate-400">Total Entries</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                {reportResult.meta.totalRecords}
              </span>
            </div>
          </div>

          {/* KPI Summary Strip */}
          {reportResult.meta.summaryStats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 text-xs">
              <div>
                <span className="text-slate-400">Average Rate:</span>
                <div className="text-lg font-bold text-emerald-600">
                  {reportResult.meta.summaryStats.averageAttendanceRate}%
                </div>
              </div>
              <div>
                <span className="text-slate-400">Total Present:</span>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {reportResult.meta.summaryStats.totalPresent}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Total Absences:</span>
                <div className="text-lg font-bold text-rose-600">
                  {reportResult.meta.summaryStats.totalAbsent}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Flagged / Priority:</span>
                <div className="text-lg font-bold text-amber-600">
                  {reportResult.meta.summaryStats.flaggedCount}
                </div>
              </div>
            </div>
          )}

          {/* Interactive Report Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  {reportResult.columns.map((col) => (
                    <th
                      key={col.key}
                      className={`pb-3 ${col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : ''}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                {reportResult.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    {reportResult.columns.map((col) => {
                      const val = row[col.key];
                      return (
                        <td
                          key={col.key}
                          className={`py-3 ${col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : ''}`}
                        >
                          {col.type === 'badge' ? (
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                String(val).includes('CRITICAL') || String(val).includes('Declining')
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                  : String(val).includes('AT_RISK') || String(val).includes('Watch')
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              }`}
                            >
                              {val}
                            </span>
                          ) : col.type === 'percentage' ? (
                            <span className="font-bold text-slate-900 dark:text-white">{val}</span>
                          ) : (
                            val
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Save Preset Query Modal */}
      {isSavedModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Save Report Preset
            </h3>
            <form onSubmit={handleSaveCurrentReport} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Report Preset Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Weekly Grade 10 Absence Audit"
                  value={newReportName}
                  onChange={(e) => setNewReportName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional brief notes regarding this saved query..."
                  value={newReportDesc}
                  onChange={(e) => setNewReportDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSavedModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
                >
                  Save Preset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
