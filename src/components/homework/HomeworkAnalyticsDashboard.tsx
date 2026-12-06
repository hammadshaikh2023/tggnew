/**
 * The Great Garden School OS - Homework Analytics & Intelligence Dashboard (Phase 9C)
 * Multi-dimensional analytics console with executive KPIs, trend charts, class completion matrix,
 * subject breakdowns, and institutional report exports.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  BarChart3,
  PieChart,
  Calendar,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpen,
  Award,
  Users,
  Layers,
  Search,
  ArrowUpDown,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  ChevronDown,
} from 'lucide-react';
import {
  HomeworkAnalyticsFilter,
  HomeworkExecutiveKPIs,
  HomeworkTrendPoint,
  ClassHomeworkPerformance,
  SubjectHomeworkPerformance,
  AnalyticsTimeframe,
} from '../../types/homeworkAnalytics';
import { homeworkAnalyticsService } from '../../services/homework/homeworkAnalyticsService';
import { homeworkReportService } from '../../services/homework/homeworkReportService';
import { authService } from '../../services/auth/authService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

export const HomeworkAnalyticsDashboard: React.FC = () => {
  const [session, setSession] = useState(authService.getSession());
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('weekly');
  const [viewMode, setViewMode] = useState<'visual' | 'tabular'>('visual');

  // Global Multi-Dimensional Filters
  const [classFilter, setClassFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Performance Tables Sorting & Filtering
  const [classSortKey, setClassSortKey] = useState<keyof ClassHomeworkPerformance>('completionRate');
  const [classSortDir, setClassSortDir] = useState<'asc' | 'desc'>('desc');

  // Loaded Options
  const classes = classSectionService.getClasses(session);
  const subjects = subjectService.getSubjects();

  // Active filter payload
  const activeFilter: HomeworkAnalyticsFilter = useMemo(
    () => ({
      classId: classFilter !== 'all' ? classFilter : undefined,
      subjectId: subjectFilter !== 'all' ? subjectFilter : undefined,
      homeworkType: typeFilter !== 'all' ? (typeFilter as any) : undefined,
      searchQuery: searchQuery.trim() || undefined,
      dateRange: startDate && endDate ? { startDate, endDate } : undefined,
      timeframe,
    }),
    [classFilter, subjectFilter, typeFilter, searchQuery, startDate, endDate, timeframe]
  );

  // Compute Metrics
  const [kpis, setKpis] = useState<HomeworkExecutiveKPIs>(() =>
    homeworkAnalyticsService.getExecutiveKPIs(activeFilter, session)
  );
  const [trends, setTrends] = useState<HomeworkTrendPoint[]>(() =>
    homeworkAnalyticsService.getTrendData(activeFilter, timeframe, session)
  );
  const [classPerf, setClassPerf] = useState<ClassHomeworkPerformance[]>(() =>
    homeworkAnalyticsService.getClassPerformance(activeFilter, session)
  );
  const [subjectPerf, setSubjectPerf] = useState<SubjectHomeworkPerformance[]>(() =>
    homeworkAnalyticsService.getSubjectPerformance(activeFilter, session)
  );

  const reloadData = () => {
    setKpis(homeworkAnalyticsService.getExecutiveKPIs(activeFilter, session));
    setTrends(homeworkAnalyticsService.getTrendData(activeFilter, timeframe, session));
    setClassPerf(homeworkAnalyticsService.getClassPerformance(activeFilter, session));
    setSubjectPerf(homeworkAnalyticsService.getSubjectPerformance(activeFilter, session));
  };

  useEffect(() => {
    const unsub = authService.subscribe((s) => setSession(s));
    return unsub;
  }, []);

  useEffect(() => {
    reloadData();
  }, [activeFilter, session]);

  // Sorted Class Performance
  const sortedClassPerf = useMemo(() => {
    return [...classPerf].sort((a, b) => {
      const valA = a[classSortKey] ?? 0;
      const valB = b[classSortKey] ?? 0;
      if (valA < valB) return classSortDir === 'asc' ? -1 : 1;
      if (valA > valB) return classSortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [classPerf, classSortKey, classSortDir]);

  const toggleSort = (key: keyof ClassHomeworkPerformance) => {
    if (classSortKey === key) {
      setClassSortDir(classSortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setClassSortKey(key);
      setClassSortDir('desc');
    }
  };

  const handleExport = (format: 'csv' | 'excel' | 'pdf') => {
    homeworkReportService.exportReport(
      {
        reportType: 'submission_rate',
        title: 'Executive Homework Analytics & Performance Report',
        filters: activeFilter,
      },
      format,
      session
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Global Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-800">Analytics Filters & Parameters</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Timeframe selector */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl">
              {(['daily', 'weekly', 'monthly', 'term'] as AnalyticsTimeframe[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTimeframe(t)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer ${
                    timeframe === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* View Mode */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('visual')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'visual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Visual
              </button>
              <button
                onClick={() => setViewMode('tabular')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'tabular' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Tabular
              </button>
            </div>

            {/* Export Dropdown */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('csv')}
              leftIcon={<Download className="w-3.5 h-3.5 text-emerald-600" />}
            >
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('pdf')}
              leftIcon={<Printer className="w-3.5 h-3.5 text-slate-700" />}
            >
              Print / PDF
            </Button>
          </div>
        </div>

        {/* Filter Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Target Class</label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700 focus:bg-white focus:outline-emerald-500"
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
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Subject</label>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700 focus:bg-white focus:outline-emerald-500"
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
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Coursework Type</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700 focus:bg-white focus:outline-emerald-500"
            >
              <option value="all">All Types</option>
              <option value="homework">Standard Homework</option>
              <option value="project">Project Work</option>
              <option value="essay">Essay / Paper</option>
              <option value="worksheet">Practice Worksheet</option>
              <option value="reading">Reading Task</option>
              <option value="revision">Revision</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Date Range (Start)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700 focus:bg-white focus:outline-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Date Range (End)</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2 font-medium text-slate-700 focus:bg-white focus:outline-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Assigned</span>
              <BookOpen className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">{kpis.totalHomework}</div>
            <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <span className="text-emerald-600 font-semibold">{kpis.publishedCount} active</span> &bull; {kpis.draftCount} drafts
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Submission Rate</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-600 mt-2">{kpis.averageSubmissionRate}%</div>
            <div className="text-[11px] text-slate-500 mt-1">
              {kpis.totalSubmissionsReceived} of {kpis.totalExpectedSubmissions} expected
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Missing Rate</span>
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-black text-rose-600 mt-2">{kpis.missingRate}%</div>
            <div className="text-[11px] text-slate-500 mt-1">
              <span className="font-semibold text-rose-600">{kpis.missingCount}</span> unsubmitted past due
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Grading Done</span>
              <Award className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">{kpis.gradingCompletionRate}%</div>
            <div className="text-[11px] text-slate-500 mt-1">
              <span className="font-semibold">{kpis.gradedCount}</span> graded &bull; {kpis.awaitingReviewCount} pending
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Late Rate</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-amber-600 mt-2">{kpis.lateSubmissionRate}%</div>
            <div className="text-[11px] text-slate-500 mt-1">
              {kpis.submittedLateCount + kpis.veryLateCount} late submissions
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Average Score</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {kpis.averageScorePercentage !== undefined ? `${kpis.averageScorePercentage}%` : 'N/A'}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Across scored assignments
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Visual / Tabular Trends Section */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="p-5 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              Submission & Completion Trajectory ({timeframe.toUpperCase()})
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical progression of coursework assignments, submission volumes, and evaluation completion.
            </p>
          </div>
        </CardHeader>
        <CardContent className="p-5">
          {viewMode === 'visual' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {trends.map((pt) => (
                  <div key={pt.periodKey} className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="text-xs font-bold text-slate-700">{pt.label}</div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="text-xs text-slate-500">Submission Rate</span>
                      <span className="text-sm font-black text-emerald-600">{pt.submissionRate}%</span>
                    </div>
                    {/* Rate progress bar */}
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, pt.submissionRate)}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-200/60 text-center">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Assigned</div>
                        <div className="text-xs font-bold text-slate-800">{pt.assignedCount}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Submitted</div>
                        <div className="text-xs font-bold text-emerald-700">{pt.submissionsCount}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Missing</div>
                        <div className="text-xs font-bold text-rose-600">{pt.missingCount}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="p-3">Period</th>
                    <th className="p-3">Assignments</th>
                    <th className="p-3">Submissions</th>
                    <th className="p-3">Missing</th>
                    <th className="p-3">Graded</th>
                    <th className="p-3">Late</th>
                    <th className="p-3">Submission %</th>
                    <th className="p-3">Grading %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trends.map((t) => (
                    <tr key={t.periodKey} className="hover:bg-slate-50/80">
                      <td className="p-3 font-bold text-slate-800">{t.label}</td>
                      <td className="p-3">{t.assignedCount}</td>
                      <td className="p-3 text-emerald-700 font-semibold">{t.submissionsCount}</td>
                      <td className="p-3 text-rose-600 font-semibold">{t.missingCount}</td>
                      <td className="p-3">{t.gradedCount}</td>
                      <td className="p-3 text-amber-600">{t.lateCount}</td>
                      <td className="p-3 font-bold text-emerald-600">{t.submissionRate}%</td>
                      <td className="p-3 font-bold text-slate-700">{t.gradingCompletionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Class Performance Table */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              Class Cohort Homework Performance
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparative completion rates, missing coursework, and grading turnaround across all classes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search classes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-emerald-500"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th
                    className="p-3.5 cursor-pointer hover:text-slate-800"
                    onClick={() => toggleSort('className')}
                  >
                    <div className="flex items-center gap-1">
                      <span>Class</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th
                    className="p-3.5 cursor-pointer hover:text-slate-800 text-center"
                    onClick={() => toggleSort('totalAssigned')}
                  >
                    Assigned
                  </th>
                  <th
                    className="p-3.5 cursor-pointer hover:text-slate-800 text-center"
                    onClick={() => toggleSort('totalSubmitted')}
                  >
                    Submitted
                  </th>
                  <th
                    className="p-3.5 cursor-pointer hover:text-slate-800 text-center text-rose-600"
                    onClick={() => toggleSort('missingCount')}
                  >
                    Missing
                  </th>
                  <th
                    className="p-3.5 cursor-pointer hover:text-slate-800 text-center text-amber-600"
                    onClick={() => toggleSort('lateCount')}
                  >
                    Late
                  </th>
                  <th
                    className="p-3.5 cursor-pointer hover:text-slate-800 text-center"
                    onClick={() => toggleSort('gradedCount')}
                  >
                    Graded
                  </th>
                  <th
                    className="p-3.5 cursor-pointer hover:text-slate-800"
                    onClick={() => toggleSort('completionRate')}
                  >
                    <div className="flex items-center gap-1">
                      <span>Completion %</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="p-3.5 text-right">Avg Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedClassPerf.map((cp) => (
                  <tr key={cp.classId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">
                      <div>{cp.className}</div>
                      {cp.gradeLevel && <div className="text-[10px] font-normal text-slate-400">{cp.gradeLevel}</div>}
                    </td>
                    <td className="p-3.5 text-center font-semibold text-slate-700">{cp.totalAssigned}</td>
                    <td className="p-3.5 text-center font-semibold text-emerald-700">{cp.totalSubmitted}</td>
                    <td className="p-3.5 text-center font-semibold text-rose-600">{cp.missingCount}</td>
                    <td className="p-3.5 text-center font-semibold text-amber-600">{cp.lateCount}</td>
                    <td className="p-3.5 text-center font-semibold text-slate-700">{cp.gradedCount}</td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              cp.completionRate >= 80
                                ? 'bg-emerald-500'
                                : cp.completionRate >= 60
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, cp.completionRate)}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-800">{cp.completionRate}%</span>
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-bold text-slate-800">
                      {cp.averageScore !== undefined ? (
                        <Badge variant="outline" className="font-bold">
                          {cp.averageScore}%
                        </Badge>
                      ) : (
                        <span className="text-slate-400 font-normal">N/A</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Subject Performance Breakdown */}
      <Card className="bg-white border-slate-200">
        <CardHeader className="p-5 border-b border-slate-100">
          <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            Subject Coursework Matrix & Turnaround
          </CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">
            Subject-wise distribution of coursework volume, grading completion, and late submission rates.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5 text-center">Assignments</th>
                  <th className="p-3.5 text-center">Submissions</th>
                  <th className="p-3.5 text-center text-rose-600">Missing</th>
                  <th className="p-3.5 text-center">Grading Done %</th>
                  <th className="p-3.5 text-center text-amber-600">Late Rate %</th>
                  <th className="p-3.5 text-right">Avg Score %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjectPerf.map((sp) => (
                  <tr key={sp.subjectId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{sp.subjectName}</td>
                    <td className="p-3.5 font-mono text-slate-500">{sp.subjectCode}</td>
                    <td className="p-3.5 text-center font-semibold text-slate-700">{sp.totalAssignments}</td>
                    <td className="p-3.5 text-center font-semibold text-emerald-700">{sp.submissionsCount}</td>
                    <td className="p-3.5 text-center font-semibold text-rose-600">{sp.missingCount}</td>
                    <td className="p-3.5 text-center font-bold text-slate-800">{sp.gradingCompletionRate}%</td>
                    <td className="p-3.5 text-center font-bold text-amber-600">{sp.lateRate}%</td>
                    <td className="p-3.5 text-right font-bold text-slate-800">
                      {sp.averageScore !== undefined ? `${sp.averageScore}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
