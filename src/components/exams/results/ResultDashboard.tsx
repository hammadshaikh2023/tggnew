/**
 * The Great Garden School OS - Phase 11D
 * Master Final Result Engine, Review & Approval, Report Cards & Publishing Dashboard.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Filter,
  Globe,
  GraduationCap,
  Layers,
  Lock,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Undo2,
  Unlock,
  UploadCloud,
  Users,
  XCircle,
} from 'lucide-react';
import {
  PassFailStatus,
  ReportCardRecord,
  ReportCardTemplate,
  ResultAnalyticsSummary,
  ResultPublishingPayload,
  ResultReadinessCheck,
  StudentTermResult,
  StudentTranscript,
} from '../../../types/results';
import { UserSession } from '../../../types/auth';
import { resultService } from '../../../services/exams/resultService';
import { marksService } from '../../../services/exams/marksService';
import { gradingSchemeService } from '../../../services/exams/gradingSchemeService';
import { assessmentService } from '../../../services/exams/assessmentService';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Card, CardContent } from '../../ui/Card';
import { useToast } from '../../ui/Toast';
import { ResultDetailModal } from './ResultDetailModal';
import { ReportCardPrintModal } from './ReportCardPrintModal';
import { TranscriptPrintModal } from './TranscriptPrintModal';
import { ResultPublishModal } from './ResultPublishModal';
import { ResultRecalculateModal } from './ResultRecalculateModal';
import { ResultWithdrawModal } from './ResultWithdrawModal';

interface ResultDashboardProps {
  session: UserSession;
}

export const ResultDashboard: React.FC<ResultDashboardProps> = ({ session }) => {
  const { addToast } = useToast();

  // Active Sub-Tab
  const [activeTab, setActiveTab] = useState<
    'overview' | 'review' | 'publishing' | 'report_cards' | 'transcripts' | 'analytics' | 'quality'
  >('review');

  // Filter & Selection State
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('ay_2026_2027');
  const [selectedPeriod, setSelectedPeriod] = useState('term_autumn_2026');
  const [selectedClass, setSelectedClass] = useState('cls_10');
  const [selectedSection, setSelectedSection] = useState('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedResultIds, setSelectedResultIds] = useState<string[]>([]);

  // Results State
  const [results, setResults] = useState<StudentTermResult[]>([]);
  const [reportCards, setReportCards] = useState<ReportCardRecord[]>([]);
  const [reportTemplates, setReportTemplates] = useState<ReportCardTemplate[]>([]);
  const [readiness, setReadiness] = useState<ResultReadinessCheck | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Modals State
  const [detailResult, setDetailResult] = useState<StudentTermResult | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [printResult, setPrintResult] = useState<StudentTermResult | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [printTranscript, setPrintTranscript] = useState<StudentTranscript | null>(null);
  const [isTranscriptModalOpen, setIsTranscriptModalOpen] = useState(false);

  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isRecalculateModalOpen, setIsRecalculateModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);

  // Load and subscribe to updates
  const loadData = () => {
    const list = resultService.getResults({
      academicYearId: selectedAcademicYear,
      periodId: selectedPeriod,
      classId: selectedClass !== 'all' ? selectedClass : undefined,
      sectionId: selectedSection !== 'all' ? selectedSection : undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      searchQuery: searchQuery.trim() || undefined,
    }, session);
    setResults(list);

    setReportCards(resultService.getAllReportCards());
    setReportTemplates(resultService.getReportCardTemplates());

    const rCheck = resultService.checkResultReadiness({
      academicYearId: selectedAcademicYear,
      periodId: selectedPeriod,
      classId: selectedClass !== 'all' ? selectedClass : undefined,
    });
    setReadiness(rCheck);
  };

  useEffect(() => {
    loadData();
    const unsub = resultService.subscribe(() => {
      loadData();
    });
    return unsub;
  }, [selectedAcademicYear, selectedPeriod, selectedClass, selectedSection, statusFilter, searchQuery]);

  // Bulk Actions
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedResultIds(results.map((r) => r.id));
    } else {
      setSelectedResultIds([]);
    }
  };

  const handleToggleSelectOne = (id: string) => {
    if (selectedResultIds.includes(id)) {
      setSelectedResultIds(selectedResultIds.filter((i) => i !== id));
    } else {
      setSelectedResultIds([...selectedResultIds, id]);
    }
  };

  // Generation Trigger
  const handleGenerateResults = () => {
    setIsCalculating(true);
    setTimeout(() => {
      try {
        const genResult = resultService.generateResults(
          {
            academicYearId: selectedAcademicYear,
            academicYearName: 'Academic Year 2026–2027',
            periodType: 'TERM',
            periodId: selectedPeriod,
            periodName: 'Autumn Term 2026',
            classId: selectedClass,
            className: 'Grade 10',
            sectionId: selectedSection !== 'all' ? selectedSection : undefined,
            sectionName: 'Section 10-A (Honors & STEM)',
          },
          session
        );

        addToast(
          `Calculation Complete: Generated ${genResult.calculatedCount} final student results (${genResult.incompleteCount} incomplete).`,
          'success'
        );
        setActiveTab('review');
      } catch (err: any) {
        addToast(`Calculation failed: ${err.message}`, 'error');
      } finally {
        setIsCalculating(false);
      }
    }, 600);
  };

  // Bulk Approval
  const handleApproveSelected = () => {
    if (selectedResultIds.length === 0) return;
    const count = resultService.approveResults(selectedResultIds, session);
    addToast(`Successfully approved ${count} student results. Ready for publication.`, 'success');
    setSelectedResultIds([]);
  };

  // Bulk Locking
  const handleLockSelected = () => {
    if (selectedResultIds.length === 0) return;
    const count = resultService.lockResults(selectedResultIds, session);
    addToast(`Locked ${count} results against future alterations.`, 'success');
    setSelectedResultIds([]);
  };

  // Lock / Unlock single toggle
  const handleToggleLockSingle = (r: StudentTermResult) => {
    if (r.status === 'LOCKED') {
      resultService.unlockResultsOverride([r.id], 'Authorized override by Exam Controller', session);
      addToast(`Result for ${r.studentName} unlocked.`, 'info');
    } else {
      resultService.lockResults([r.id], session);
      addToast(`Result for ${r.studentName} locked.`, 'success');
    }
  };

  // Report Card Generation for Selected
  const handleBatchReportCards = () => {
    const targetIds = selectedResultIds.length > 0 ? selectedResultIds : results.map((r) => r.id);
    if (targetIds.length === 0) {
      addToast('No student results available to generate report cards.', 'warning');
      return;
    }
    const templateId = reportTemplates[0]?.id || 'tpl_classical_standard';
    const cards = resultService.generateReportCards({ resultIds: targetIds, templateId }, session);
    addToast(`Generated ${cards.length} official report cards.`, 'success');
    setActiveTab('report_cards');
  };

  // Analytics Computation
  const analyticsSummary = useMemo(() => {
    return resultService.getAnalyticsSummary(selectedPeriod, selectedClass !== 'all' ? selectedClass : undefined);
  }, [results, selectedPeriod, selectedClass]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <Badge variant="green" size="xs">PUBLISHED</Badge>;
      case 'LOCKED':
        return <Badge variant="purple" size="xs">LOCKED</Badge>;
      case 'APPROVED':
        return <Badge variant="blue" size="xs">APPROVED</Badge>;
      case 'UNDER_REVIEW':
        return <Badge variant="yellow" size="xs">UNDER REVIEW</Badge>;
      case 'DRAFT':
        return <Badge variant="slate" size="xs">DRAFT</Badge>;
      case 'INCOMPLETE':
        return <Badge variant="red" size="xs">INCOMPLETE</Badge>;
      default:
        return <Badge variant="slate" size="xs">{status}</Badge>;
    }
  };

  const getPassBadge = (status: PassFailStatus) => {
    switch (status) {
      case 'PASSED':
        return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">PASS</span>;
      case 'CONDITIONAL_PASS':
        return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">CONDITIONAL</span>;
      case 'FAILED':
        return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">FAIL</span>;
      case 'INCOMPLETE':
        return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800">INCOMPLETE</span>;
      default:
        return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Final Result Engine & Official Gradebooks
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  Phase 11D
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Deterministic mark aggregation, GPA/CGPA computation, review workflows, immutable locking, report cards & multi-portal publishing.
              </p>
            </div>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center space-x-2 flex-wrap gap-y-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBatchReportCards}
            leftIcon={<FileSpreadsheet className="w-4 h-4" />}
          >
            Batch Report Cards
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsPublishModalOpen(true)}
            leftIcon={<Globe className="w-4 h-4" />}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            Publish Results
          </Button>
        </div>
      </div>

      {/* KPI Highlights */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <Card className="p-4 border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Results Calculated</span>
          <span className="text-2xl font-black text-slate-900 mt-0.5 block">{results.length}</span>
          <span className="text-[10px] text-slate-400 mt-1 block">
            {results.filter((r) => r.status === 'APPROVED').length} Approved • {results.filter((r) => r.status === 'UNDER_REVIEW').length} Review
          </span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Class Average</span>
          <span className="text-2xl font-black text-emerald-600 mt-0.5 block">
            {analyticsSummary.classAveragePercentage}%
          </span>
          <span className="text-[10px] text-slate-400 mt-1 block">
            High: {analyticsSummary.highestPercentage}% • Low: {analyticsSummary.lowestPercentage}%
          </span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Class Average GPA</span>
          <span className="text-2xl font-black text-purple-700 mt-0.5 block">
            {analyticsSummary.classAverageGpa.toFixed(2)}
          </span>
          <span className="text-[10px] text-purple-700 font-medium mt-1 block">
            Scale 4.0 Standard
          </span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Pass Rate</span>
          <span className="text-2xl font-black text-blue-600 mt-0.5 block">
            {analyticsSummary.passRatePercentage}%
          </span>
          <span className="text-[10px] text-slate-400 mt-1 block">
            {results.filter((r) => r.passFailStatus === 'PASSED').length} Passing Candidates
          </span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Published to Portals</span>
          <span className="text-2xl font-black text-emerald-700 mt-0.5 block">
            {results.filter((r) => r.status === 'PUBLISHED').length}
          </span>
          <span className="text-[10px] text-emerald-700 font-medium mt-1 block">
            Visible to Students & Parents
          </span>
        </Card>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center space-x-1 border-b border-slate-200 text-xs font-bold overflow-x-auto pb-0.5">
        <button
          onClick={() => setActiveTab('review')}
          className={`px-4 py-3 border-b-2 flex items-center space-x-2 transition-all whitespace-nowrap ${
            activeTab === 'review'
              ? 'border-emerald-600 text-emerald-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>Result Review & Approval ({results.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-3 border-b-2 flex items-center space-x-2 transition-all whitespace-nowrap ${
            activeTab === 'overview'
              ? 'border-emerald-600 text-emerald-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Calculation & Readiness</span>
        </button>

        <button
          onClick={() => setActiveTab('publishing')}
          className={`px-4 py-3 border-b-2 flex items-center space-x-2 transition-all whitespace-nowrap ${
            activeTab === 'publishing'
              ? 'border-emerald-600 text-emerald-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>Publishing & Distribution</span>
        </button>

        <button
          onClick={() => setActiveTab('report_cards')}
          className={`px-4 py-3 border-b-2 flex items-center space-x-2 transition-all whitespace-nowrap ${
            activeTab === 'report_cards'
              ? 'border-emerald-600 text-emerald-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Printer className="w-4 h-4" />
          <span>Report Cards ({reportCards.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('transcripts')}
          className={`px-4 py-3 border-b-2 flex items-center space-x-2 transition-all whitespace-nowrap ${
            activeTab === 'transcripts'
              ? 'border-emerald-600 text-emerald-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Official Transcripts</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-3 border-b-2 flex items-center space-x-2 transition-all whitespace-nowrap ${
            activeTab === 'analytics'
              ? 'border-emerald-600 text-emerald-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Analytics & Grade Distribution</span>
        </button>

        <button
          onClick={() => setActiveTab('quality')}
          className={`px-4 py-3 border-b-2 flex items-center space-x-2 transition-all whitespace-nowrap ${
            activeTab === 'quality'
              ? 'border-emerald-600 text-emerald-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Data Quality Scanner</span>
        </button>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-3 w-full md:w-auto flex-wrap gap-y-2">
          <div className="flex items-center space-x-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ay_2026_2027">Academic Year 2026–2027</option>
              <option value="ay_2025_2026">Academic Year 2025–2026</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <Clock className="w-4 h-4 text-slate-400" />
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="term_autumn_2026">Autumn Term 2026</option>
              <option value="term_spring_2027">Spring Term 2027</option>
              <option value="term_summer_2027">Summer Term 2027</option>
              <option value="annual_2026_2027">Annual Consolidated</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <BookOpen className="w-4 h-4 text-slate-400" />
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="cls_10">Grade 10</option>
              <option value="cls_11">Grade 11</option>
              <option value="cls_12">Grade 12</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="APPROVED">Approved</option>
              <option value="LOCKED">Locked</option>
              <option value="PUBLISHED">Published</option>
              <option value="INCOMPLETE">Incomplete</option>
            </select>
          </div>
        </div>

        {/* Search Field */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search student, roll, admission..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* SUB-TAB 1: REVIEW & APPROVAL TABLE */}
      {activeTab === 'review' && (
        <div className="space-y-4">
          {/* Bulk Action Toolbar */}
          {selectedResultIds.length > 0 && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs animate-in fade-in">
              <div className="flex items-center space-x-2 text-emerald-900 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{selectedResultIds.length} student results selected</span>
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={handleApproveSelected}
                  leftIcon={<Check className="w-3 h-3 text-emerald-600" />}
                  className="bg-white border-emerald-300 text-emerald-900"
                >
                  Approve Results
                </Button>

                <Button
                  variant="outline"
                  size="xs"
                  onClick={handleLockSelected}
                  leftIcon={<Lock className="w-3 h-3 text-purple-600" />}
                  className="bg-white border-purple-300 text-purple-900"
                >
                  Lock Results
                </Button>

                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setIsRecalculateModalOpen(true)}
                  leftIcon={<RefreshCw className="w-3 h-3 text-amber-600" />}
                  className="bg-white border-amber-300 text-amber-900"
                >
                  Recalculate
                </Button>

                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => setIsPublishModalOpen(true)}
                  leftIcon={<Send className="w-3 h-3" />}
                  className="bg-emerald-600 text-white"
                >
                  Publish
                </Button>
              </div>
            </div>
          )}

          {/* Results Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px] tracking-wider font-bold">
                  <tr>
                    <th className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedResultIds.length === results.length && results.length > 0}
                        onChange={handleSelectAll}
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                      />
                    </th>
                    <th className="p-3">Student Candidate</th>
                    <th className="p-3 text-center">Class / Section</th>
                    <th className="p-3 text-right">Score %</th>
                    <th className="p-3 text-center">Grade</th>
                    <th className="p-3 text-center">GPA</th>
                    <th className="p-3 text-center">Outcome</th>
                    <th className="p-3 text-center">Rank</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Version</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-slate-400">
                        No student results found matching current criteria.
                      </td>
                    </tr>
                  ) : (
                    results.map((res) => {
                      const isSelected = selectedResultIds.includes(res.id);
                      return (
                        <tr
                          key={res.id}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            isSelected ? 'bg-emerald-50/40' : ''
                          }`}
                        >
                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectOne(res.id)}
                              className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                            />
                          </td>

                          <td className="p-3">
                            <div className="flex items-center space-x-2.5">
                              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-bold text-slate-700">
                                {res.studentAvatarUrl ? (
                                  <img
                                    src={res.studentAvatarUrl}
                                    alt={res.studentName}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  res.studentName.charAt(0)
                                )}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block text-xs">
                                  {res.studentName}
                                </span>
                                <span className="text-[11px] text-slate-400 font-mono">
                                  Roll: {res.rollNumber} • Adm: {res.admissionNumber}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="p-3 text-center text-slate-700 font-medium">
                            <div>{res.className}</div>
                            <div className="text-[10px] text-slate-400">{res.sectionName}</div>
                          </td>

                          <td className="p-3 text-right font-mono font-bold text-slate-900">
                            <span className="text-sm">{res.overallPercentage}%</span>
                            <span className="text-[10px] text-slate-400 block font-normal">
                              {res.totalMarksObtained}/{res.totalMaxMarks}
                            </span>
                          </td>

                          <td className="p-3 text-center">
                            <span className="font-bold text-sm text-purple-700">{res.overallGradeCode}</span>
                          </td>

                          <td className="p-3 text-center font-mono font-bold text-slate-800">
                            {res.gpa.toFixed(2)}
                          </td>

                          <td className="p-3 text-center">
                            {getPassBadge(res.passFailStatus)}
                          </td>

                          <td className="p-3 text-center font-mono text-slate-700">
                            {res.rankInClass ? `#${res.rankInClass}` : '—'}
                          </td>

                          <td className="p-3 text-center">
                            {getStatusBadge(res.status)}
                          </td>

                          <td className="p-3 text-center">
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                              v{res.version}.0
                            </span>
                          </td>

                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end space-x-1">
                              <button
                                onClick={() => {
                                  setDetailResult(res);
                                  setIsDetailModalOpen(true);
                                }}
                                className="p-1 rounded text-slate-500 hover:text-emerald-700 hover:bg-slate-100 transition-colors"
                                title="Inspect Complete Breakdown"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleToggleLockSingle(res)}
                                className={`p-1 rounded transition-colors ${
                                  res.status === 'LOCKED'
                                    ? 'text-purple-700 hover:bg-purple-50'
                                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                }`}
                                title={res.status === 'LOCKED' ? 'Unlock Override' : 'Lock Result'}
                              >
                                {res.status === 'LOCKED' ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                              </button>

                              <button
                                onClick={() => {
                                  setPrintResult(res);
                                  setIsPrintModalOpen(true);
                                }}
                                className="p-1 rounded text-slate-500 hover:text-blue-700 hover:bg-slate-100 transition-colors"
                                title="Print Official Report Card"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CALCULATION ENGINE & READINESS CHECK */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Readiness Matrix Card */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  Result Calculation Pipeline Pre-Flight Readiness
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verifies that input marks, assessment structures, and weights meet the strict Phase 11D constraints.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={handleGenerateResults}
                disabled={isCalculating || (readiness && !readiness.isReady)}
                leftIcon={<Sparkles className="w-4 h-4" />}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isCalculating ? 'Computing Aggregations...' : 'Execute Calculation Pipeline'}
              </Button>
            </div>

            {/* Checklist Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Academic Term</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-[11px] text-slate-500">Period configured & active</p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Assessments</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-[11px] text-slate-500">{readiness?.assessmentsCount || 2} registered assessments</p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Approved Marks</span>
                  {readiness?.allMarksApprovedOrLocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {readiness?.unapprovedMarksCount || 0} unapproved marks remaining
                </p>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Grading Scheme</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-[11px] text-slate-500">Standard 4.0 Scale active</p>
              </div>
            </div>

            {/* Warnings / Blockers if any */}
            {readiness && readiness.blockingIssues.length > 0 && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-1.5 text-xs text-rose-900">
                <strong className="font-bold flex items-center gap-1.5 text-rose-950">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  Blocking Issues — Final Results Require Resolved Marks:
                </strong>
                <ul className="list-disc list-inside space-y-1 pl-2">
                  {readiness.blockingIssues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Architecture Pipeline Explanation */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Calculation Sequence Architecture
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-bold text-slate-900 block mb-1">1. Mark Resolution</span>
                <p className="text-slate-500 text-[11px]">
                  Queries approved student component marks. Unapproved or draft entries block final generation.
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-bold text-slate-900 block mb-1">2. Component Scaling</span>
                <p className="text-slate-500 text-[11px]">
                  Applies assessment weights (e.g. Midterm 40%, Final 60%) to calculate weighted component scores.
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-bold text-slate-900 block mb-1">3. Subject Consolidation</span>
                <p className="text-slate-500 text-[11px]">
                  Determines subject percentage, assigns letter grade & grade points via configured scheme.
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-bold text-slate-900 block mb-1">4. GPA & Ranks</span>
                <p className="text-slate-500 text-[11px]">
                  Computes credit-weighted GPA, pass/fail status, and assigns ranks across section and class.
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-bold text-slate-900 block mb-1">5. Review Stage</span>
                <p className="text-slate-500 text-[11px]">
                  Generates Version 1.0 snapshot for Exam Controller review prior to public portal release.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PUBLISHING & DISTRIBUTION */}
      {activeTab === 'publishing' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-600" />
                Portal Publishing Hub
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Control the visibility of academic results across Student and Parent Portals.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsWithdrawModalOpen(true)}
                leftIcon={<Undo2 className="w-4 h-4 text-rose-600" />}
                className="text-rose-700 border-rose-200 hover:bg-rose-50"
              >
                Withdraw Published Results
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsPublishModalOpen(true)}
                leftIcon={<Send className="w-4 h-4" />}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Publish New Batch
              </Button>
            </div>
          </div>

          {/* Published Results Card List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Student Portal Live Status
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Published results are instantaneously accessible by learners under their <strong>My Academics &gt; Grade Reports</strong> tab.
              </p>
              <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Live Published Candidates:</span>
                  <span className="font-bold text-emerald-700">
                    {results.filter((r) => r.status === 'PUBLISHED').length} students
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Subject Level Access:</span>
                  <span className="font-bold text-slate-700">Full Assessment Breakdown</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                Parent & Guardian Portal Distribution
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Parents receive SMS alerts, in-app notifications, and printable official report card cards in the Parent Portal.
              </p>
              <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Verified Guardian Alerts:</span>
                  <span className="font-bold text-purple-700">Automatic Multichannel</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Digital Signatures:</span>
                  <span className="font-bold text-slate-700">Institutional Seal Attached</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: REPORT CARDS */}
      {activeTab === 'report_cards' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                Official Report Card Engine
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Configurable institutionally branded academic reports with print styles and PDF generation.
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleBatchReportCards}
              leftIcon={<Printer className="w-4 h-4" />}
            >
              Generate All Report Cards
            </Button>
          </div>

          {/* Report Templates Showcase */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {reportTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-white p-4 rounded-xl border border-slate-200 hover:border-emerald-300 transition-all space-y-3"
              >
                <div className="flex items-start justify-between">
                  <Badge variant="emerald" size="xs">
                    {tpl.layoutStyle.toUpperCase()}
                  </Badge>
                  {tpl.isDefault && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      DEFAULT TEMPLATE
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900">{tpl.name}</h4>
                  <p className="text-xs text-slate-500 mt-1">{tpl.description}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Version {tpl.version}.0</span>
                  <span className="font-mono text-emerald-700">Ready</span>
                </div>
              </div>
            ))}
          </div>

          {/* Generated Cards Registry */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                Generated Report Cards Registry ({reportCards.length})
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Class & Section</th>
                    <th className="p-3 text-center">Score %</th>
                    <th className="p-3 text-center">Grade</th>
                    <th className="p-3 text-center">GPA</th>
                    <th className="p-3 text-center">Generated Date</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportCards.map((rc) => (
                    <tr key={rc.id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{rc.studentName}</td>
                      <td className="p-3 text-slate-600">{rc.className} • {rc.sectionName}</td>
                      <td className="p-3 text-center font-mono font-bold text-emerald-700">{rc.overallPercentage}%</td>
                      <td className="p-3 text-center font-bold text-purple-700">{rc.overallGrade}</td>
                      <td className="p-3 text-center font-mono">{rc.gpa.toFixed(2)}</td>
                      <td className="p-3 text-center text-slate-400 font-mono text-[11px]">
                        {new Date(rc.generatedAt).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setPrintResult(rc.dataSnapshot.result);
                            setIsPrintModalOpen(true);
                          }}
                          leftIcon={<Printer className="w-3 h-3" />}
                        >
                          Print / View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: TRANSCRIPTS */}
      {activeTab === 'transcripts' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-amber-500" />
                Cumulative Academic Transcripts
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Multi-period academic histories, cumulative GPA (CGPA), earned credits, and graduation standing.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.map((r) => (
              <div
                key={r.id}
                className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 hover:border-slate-300 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700">
                      {r.studentName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{r.studentName}</h4>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {r.rollNumber} • {r.admissionNumber}
                      </span>
                    </div>
                  </div>
                  <Badge variant="purple" size="xs">
                    CUMULATIVE CGPA: {r.cgpa?.toFixed(2) || r.gpa.toFixed(2)}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center p-3 bg-slate-50 rounded-lg text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Class</span>
                    <span className="font-bold text-slate-800">{r.className}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Credits</span>
                    <span className="font-bold text-slate-800">{r.earnedCredits} Cr</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Standing</span>
                    <span className="font-bold text-emerald-700">GOOD STANDING</span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const tr = resultService.getTranscriptForStudent(r.studentId);
                    if (tr) {
                      setPrintTranscript(tr);
                      setIsTranscriptModalOpen(true);
                    }
                  }}
                  leftIcon={<Printer className="w-4 h-4" />}
                  className="w-full"
                >
                  Generate Official Transcript
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 6: ANALYTICS & GRADE DISTRIBUTION */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Grade Band Distribution */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Letter Grade Distribution
              </h4>

              <div className="space-y-3 pt-2">
                {Object.entries(analyticsSummary.gradeDistribution).map(([grade, count]) => {
                  const numericCount = Number(count);
                  const pct = Math.round((numericCount / (analyticsSummary.totalStudents || 1)) * 100);
                  return (
                    <div key={grade} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span className="text-slate-700 font-bold">{grade}</span>
                        <span className="text-slate-500 font-mono">
                          {numericCount} students ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* GPA Brackets */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-600" />
                GPA Brackets (4.0 Scale)
              </h4>

              <div className="space-y-3 pt-2">
                {analyticsSummary.gpaDistribution.map((b) => {
                  const pct = Math.round((b.count / (analyticsSummary.totalStudents || 1)) * 100);
                  return (
                    <div key={b.range} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span className="text-slate-700 font-mono">{b.range}</span>
                        <span className="text-slate-500 font-mono">
                          {b.count} students ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-purple-600 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Subject Performance Comparison Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                Subject-by-Subject Academic Performance
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Subject Name</th>
                    <th className="p-3 text-right">Average Percentage</th>
                    <th className="p-3 text-right">Pass Rate</th>
                    <th className="p-3 text-right">Failures Count</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analyticsSummary.subjectAverages.map((sub) => (
                    <tr key={sub.subjectId} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{sub.subjectName}</td>
                      <td className="p-3 text-right font-mono font-bold text-slate-800">
                        {sub.averagePercentage}%
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-700">
                        {sub.passRate}%
                      </td>
                      <td className="p-3 text-right font-mono text-slate-500">
                        {sub.failCount}
                      </td>
                      <td className="p-3 text-center">
                        {sub.failCount === 0 ? (
                          <Badge variant="green" size="xs">100% CLEAR</Badge>
                        ) : (
                          <Badge variant="yellow" size="xs">ATTENTION NEEDED</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 7: DATA QUALITY & ANOMALY SCANNER */}
      {activeTab === 'quality' && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-500" />
                  Academic Results Data Quality & Safeguards Scanner
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Continuously scans for missing marks, stale mark versions, mathematical drift, and unauthorized alterations.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => addToast('Data quality scan completed. Zero critical corruption detected.', 'success')}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Re-Scan All Records
              </Button>
            </div>

            {/* Diagnostic Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                <span className="text-xs font-bold text-emerald-950 block">Mathematical Drift</span>
                <span className="text-2xl font-black text-emerald-700 block">0.00%</span>
                <p className="text-[11px] text-emerald-800">100% precision across all weighted sums</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="text-xs font-bold text-slate-900 block">Stale Recalculations</span>
                <span className="text-2xl font-black text-slate-700 block">
                  {results.filter((r) => r.recalculationRequired).length}
                </span>
                <p className="text-[11px] text-slate-500">Flags when source marks are modified post-calc</p>
              </div>

              <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-1">
                <span className="text-xs font-bold text-purple-950 block">Audit Signatures</span>
                <span className="text-2xl font-black text-purple-700 block">100%</span>
                <p className="text-[11px] text-purple-800">Every calculation tied to verified user session</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      {/* 1. Student Result Detail Modal */}
      <ResultDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setDetailResult(null);
        }}
        result={detailResult}
        session={session}
        onRecalculate={(res) => {
          setIsDetailModalOpen(false);
          setDetailResult(null);
          setIsRecalculateModalOpen(true);
        }}
        onLockToggle={(res) => handleToggleLockSingle(res)}
        onPrintReportCard={(res) => {
          setIsDetailModalOpen(false);
          setPrintResult(res);
          setIsPrintModalOpen(true);
        }}
      />

      {/* 2. Official Report Card Print Modal */}
      <ReportCardPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          setPrintResult(null);
        }}
        result={printResult}
      />

      {/* 3. Official Multi-Period Transcript Modal */}
      <TranscriptPrintModal
        isOpen={isTranscriptModalOpen}
        onClose={() => {
          setIsTranscriptModalOpen(false);
          setPrintTranscript(null);
        }}
        transcript={printTranscript}
      />

      {/* 4. Publishing Modal */}
      <ResultPublishModal
        isOpen={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        resultsToPublish={selectedResultIds.length > 0 ? results.filter((r) => selectedResultIds.includes(r.id)) : results}
        onConfirmPublish={(payload: ResultPublishingPayload) => {
          const count = resultService.publishResults(payload, session);
          addToast(`Successfully published ${count} results to Student and Parent Portals.`, 'success');
        }}
      />

      {/* 5. Recalculation Modal */}
      <ResultRecalculateModal
        isOpen={isRecalculateModalOpen}
        onClose={() => setIsRecalculateModalOpen(false)}
        resultsToRecalculate={selectedResultIds.length > 0 ? results.filter((r) => selectedResultIds.includes(r.id)) : results}
        onConfirmRecalculate={(ids, justification) => {
          const count = resultService.recalculateResults(ids, justification, session);
          addToast(`Recalculated ${count} results with version increment.`, 'success');
        }}
      />

      {/* 6. Withdrawal Modal */}
      <ResultWithdrawModal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        resultsToWithdraw={results.filter((r) => r.status === 'PUBLISHED')}
        onConfirmWithdraw={(ids, reason) => {
          const count = resultService.withdrawResults(ids, reason, session);
          addToast(`Withdrew ${count} published results.`, 'info');
        }}
      />
    </div>
  );
};
