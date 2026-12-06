/**
 * The Great Garden School OS - Homework Report Center & Export Desk (Phase 9C)
 * Standardized institutional report templates, saved query presets, and multi-format exports.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Bookmark,
  BookmarkCheck,
  Plus,
  Trash2,
  Copy,
  Layers,
  Filter,
  RefreshCw,
  Search,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import {
  HomeworkReportConfig,
  HomeworkReportType,
  SavedHomeworkReport,
  ExportFormat,
  HomeworkAnalyticsFilter,
} from '../../types/homeworkAnalytics';
import { homeworkReportService } from '../../services/homework/homeworkReportService';
import { authService } from '../../services/auth/authService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const REPORT_TYPE_OPTIONS: { type: HomeworkReportType; label: string; desc: string }[] = [
  { type: 'class_completion', label: 'Class Completion Report', desc: 'Roster-level submission completion, missing assignments, and grade averages.' },
  { type: 'submission_rate', label: 'Submission Rate Breakdown', desc: 'Comprehensive submission volumes against expected cohort sizes.' },
  { type: 'grading_backlog', label: 'Teacher Grading Backlog Report', desc: 'Pending unreviewed submissions, oldest turnaround delays, and teacher workload.' },
  { type: 'subject_homework', label: 'Subject Performance Matrix', desc: 'Subject-wise distribution of coursework volume, grading completion, and late rates.' },
  { type: 'homework_activity', label: 'General Coursework Activity', desc: 'Detailed register of all authored, scheduled, and published homework assignments.' },
  { type: 'missing_homework', label: 'Missing & Overdue Report', desc: 'Audit roster of unsubmitted student coursework past deadlines.' },
  { type: 'late_submission', label: 'Late Submission Analysis', desc: 'Evaluation of on-time versus late and very-late submissions.' },
  { type: 'teacher_homework_activity', label: 'Faculty Coursework Productivity', desc: 'Assignments authored, active deliverables, and turnaround by faculty member.' },
];

export const HomeworkReportCenterView: React.FC = () => {
  const [session, setSession] = useState(authService.getSession());
  const [selectedReportType, setSelectedReportType] = useState<HomeworkReportType>('class_completion');
  const [savedReports, setSavedReports] = useState<SavedHomeworkReport[]>(() =>
    homeworkReportService.getSavedReports()
  );

  // Filters
  const [classFilter, setClassFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportTitle, setReportTitle] = useState('');

  // Save Modal
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveDescription, setSaveDescription] = useState('');

  const classes = classSectionService.getClasses(session);
  const subjects = subjectService.getSubjects();

  const activeConfig: HomeworkReportConfig = useMemo(
    () => ({
      reportType: selectedReportType,
      title: reportTitle || REPORT_TYPE_OPTIONS.find((r) => r.type === selectedReportType)?.label || 'Academic Report',
      filters: {
        classId: classFilter !== 'all' ? classFilter : undefined,
        subjectId: subjectFilter !== 'all' ? subjectFilter : undefined,
        dateRange: startDate && endDate ? { startDate, endDate } : undefined,
      },
    }),
    [selectedReportType, reportTitle, classFilter, subjectFilter, startDate, endDate]
  );

  const reportData = useMemo(() => {
    return homeworkReportService.generateReportData(activeConfig, session);
  }, [activeConfig, session]);

  const reloadSaved = () => {
    setSavedReports(homeworkReportService.getSavedReports());
  };

  useEffect(() => {
    const unsub = homeworkReportService.subscribe(() => {
      reloadSaved();
    });
    return unsub;
  }, []);

  const handleApplySavedReport = (saved: SavedHomeworkReport) => {
    setSelectedReportType(saved.reportType);
    setReportTitle(saved.name);
    if (saved.config.filters.classId) setClassFilter(saved.config.filters.classId);
    if (saved.config.filters.subjectId) setSubjectFilter(saved.config.filters.subjectId);
  };

  const handleSaveReportPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveName.trim()) return;

    homeworkReportService.saveReport(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: session?.campusId || 'campus_tgg_main',
        name: saveName.trim(),
        description: saveDescription.trim(),
        reportType: selectedReportType,
        config: activeConfig,
        isShared: true,
        isArchived: false,
      },
      session
    );

    setIsSaveModalOpen(false);
    setSaveName('');
    setSaveDescription('');
  };

  const handleDuplicateSaved = (id: string) => {
    homeworkReportService.duplicateReport(id, session);
  };

  const handleArchiveSaved = (id: string) => {
    homeworkReportService.toggleArchiveSavedReport(id, session);
  };

  const handleExport = (format: ExportFormat) => {
    homeworkReportService.exportReport(activeConfig, format, session);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
            Homework Report Center & Export Desk
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate standardized academic compliance reports, faculty turnaround logs, and export in CSV, Excel, or PDF.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSaveModalOpen(true)}
            leftIcon={<Bookmark className="w-4 h-4 text-emerald-600" />}
          >
            Save Query Preset
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport('csv')}
            leftIcon={<Download className="w-4 h-4 text-slate-700" />}
          >
            Export CSV
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => handleExport('pdf')}
            leftIcon={<Printer className="w-4 h-4" />}
          >
            Print / PDF
          </Button>
        </div>
      </div>

      {/* Report Types Carousel / Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {REPORT_TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.type}
            onClick={() => setSelectedReportType(opt.type)}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              selectedReportType === opt.type
                ? 'bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-emerald-500/30'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${selectedReportType === opt.type ? 'text-white' : 'text-slate-900'}`}>
                {opt.label}
              </span>
              {selectedReportType === opt.type && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            </div>
            <p
              className={`text-[11px] mt-1 line-clamp-2 leading-relaxed ${
                selectedReportType === opt.type ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {opt.desc}
            </p>
          </button>
        ))}
      </div>

      {/* Saved Reports Drawer */}
      {savedReports.length > 0 && (
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
          <div className="text-xs font-bold text-slate-700 mb-2.5 flex items-center gap-1.5">
            <BookmarkCheck className="w-4 h-4 text-emerald-600" />
            Saved Report Presets
          </div>
          <div className="flex flex-wrap gap-2">
            {savedReports.map((saved) => (
              <div
                key={saved.id}
                className="bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs flex items-center gap-3 shadow-2xs"
              >
                <button
                  onClick={() => handleApplySavedReport(saved)}
                  className="font-bold text-slate-800 hover:text-emerald-700 text-left cursor-pointer"
                >
                  {saved.name}
                </button>
                <div className="flex items-center gap-1 text-slate-400">
                  <button
                    onClick={() => handleDuplicateSaved(saved.id)}
                    className="hover:text-slate-600 p-0.5"
                    title="Duplicate Preset"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => handleArchiveSaved(saved.id)}
                    className="hover:text-rose-600 p-0.5"
                    title="Archive Preset"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Parameters */}
      <Card className="bg-white border-slate-200">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Target Class</label>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700"
              >
                <option value="all">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">Subject</label>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700"
              >
                <option value="all">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabular Dataset Preview */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="p-5 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">{reportData.title}</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Live preview reflecting active filter parameters. Total Rows: {reportData.rows.length}
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  {reportData.columns.map((col) => (
                    <th key={col.key} className="p-3.5">
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    {reportData.columns.map((col) => (
                      <td key={col.key} className="p-3.5 font-medium text-slate-800">
                        {row[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary Row */}
          {Object.keys(reportData.summary).length > 0 && (
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-700">
              {Object.entries(reportData.summary).map(([k, v]) => (
                <div key={k} className="flex items-center gap-1.5">
                  <span className="text-slate-400 capitalize">{k.replace(/([A-Z])/g, ' $1')}:</span>
                  <span className="font-bold text-slate-900">{v}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save Preset Modal */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-md rounded-3xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-emerald-600" />
              Save Custom Report Preset
            </h2>

            <form onSubmit={handleSaveReportPreset} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Preset Name</label>
                <Input
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="e.g. Monthly Grade 10 Submission Audit"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description (Optional)</label>
                <textarea
                  value={saveDescription}
                  onChange={(e) => setSaveDescription(e.target.value)}
                  placeholder="Notes about this report configuration..."
                  className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-emerald-500"
                  rows={2}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsSaveModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Preset
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
