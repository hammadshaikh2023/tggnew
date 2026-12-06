import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  Lock,
  AlertTriangle,
  FileEdit,
  ShieldAlert,
  BarChart3,
  BookOpen,
  Send,
  Users,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { marksService } from '../../services/exams/marksService';
import { assessmentService } from '../../services/exams/assessmentService';
import { MarksSheetSummary } from '../../types/marks';
import { MarksEntryRegister } from './MarksEntryRegister';
import { MarksReviewDashboard } from './MarksReviewDashboard';
import { MarksMissingList } from './MarksMissingList';
import { MarksCorrectionsView } from './MarksCorrectionsView';
import { MarksDataQualityView } from './MarksDataQualityView';
import { TeacherMarksPortalView } from './TeacherMarksPortalView';

interface MarksDashboardProps {
  session: UserSession;
}

export const MarksDashboard: React.FC<MarksDashboardProps> = ({ session }) => {
  const [activeTab, setActiveTab] = useState<
    'OVERVIEW' | 'REGISTER' | 'TEACHER_PORTAL' | 'REVIEW' | 'MISSING' | 'CORRECTIONS' | 'QUALITY'
  >('OVERVIEW');

  const [registerAssessmentId, setRegisterAssessmentId] = useState<string | undefined>(undefined);
  const [registerSubjectId, setRegisterSubjectId] = useState<string | undefined>(undefined);
  const [registerComponentId, setRegisterComponentId] = useState<string | undefined>(undefined);

  const [stats, setStats] = useState(marksService.getOverallDashboardStats(session));
  const [summaries, setSummaries] = useState<MarksSheetSummary[]>([]);

  const isTeacher =
    session.primaryRole === 'teacher' ||
    session.activeRole === 'teacher' ||
    session.permissions?.includes('exam:enter_marks');

  const isReviewerOrAdmin =
    session.primaryRole === 'super_admin' ||
    session.primaryRole === 'school_admin' ||
    session.primaryRole === 'principal' ||
    session.activeRole === 'super_admin' ||
    session.activeRole === 'school_admin' ||
    session.activeRole === 'principal' ||
    session.permissions?.includes('exam:approve_marks');

  const refreshStats = () => {
    setStats(marksService.getOverallDashboardStats(session));

    // Load summaries
    const assessments = assessmentService.getAssessments({}, session);
    const loaded: MarksSheetSummary[] = [];

    for (const asm of assessments) {
      for (const subj of asm.subjects) {
        if (!subj.included) continue;

        if (subj.componentMode === 'WITH_COMPONENTS' && subj.components) {
          for (const comp of subj.components) {
            const summary = marksService.getMarksSheetSummary({
              assessmentId: asm.id,
              subjectId: subj.subjectId,
              componentId: comp.id,
              classId: asm.classId,
            });
            if (summary.totalEligible > 0) loaded.push(summary);
          }
        } else {
          const summary = marksService.getMarksSheetSummary({
            assessmentId: asm.id,
            subjectId: subj.subjectId,
            classId: asm.classId,
          });
          if (summary.totalEligible > 0) loaded.push(summary);
        }
      }
    }
    setSummaries(loaded);
  };

  useEffect(() => {
    refreshStats();
    const unsub = marksService.subscribe(refreshStats);
    return () => unsub();
  }, []);

  const handleOpenRegisterFor = (assessmentId: string, subjectId: string, componentId?: string) => {
    setRegisterAssessmentId(assessmentId);
    setRegisterSubjectId(subjectId);
    setRegisterComponentId(componentId);
    setActiveTab('REGISTER');
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Tab Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2.5">
              <FileSpreadsheet className="w-6 h-6 text-indigo-600" />
              Marks Entry, Validation & Grading Engine
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              End-to-end gradebook entry, deterministic rounding, review lifecycles, and auditable score corrections.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" /> Engine Operational
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 pt-3 overflow-x-auto">
          <button
            onClick={() => setActiveTab('OVERVIEW')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'OVERVIEW'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> Assessment Overview
          </button>

          <button
            onClick={() => setActiveTab('REGISTER')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'REGISTER'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" /> Marks Register / Gradebook
          </button>

          <button
            onClick={() => setActiveTab('TEACHER_PORTAL')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'TEACHER_PORTAL'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" /> Teacher Portal
          </button>

          {isReviewerOrAdmin && (
            <button
              onClick={() => setActiveTab('REVIEW')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'REVIEW'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" /> Exam Controller Review
              {stats.underReviewSheets > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200 text-amber-900 font-bold">
                  {stats.underReviewSheets}
                </span>
              )}
            </button>
          )}

          <button
            onClick={() => setActiveTab('MISSING')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'MISSING'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-4 h-4" /> Missing Marks Register
            {stats.missingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-rose-200 text-rose-900 font-bold">
                {stats.missingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('CORRECTIONS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'CORRECTIONS'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileEdit className="w-4 h-4" /> Score Corrections
            {stats.pendingCorrectionsCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200 text-amber-900 font-bold">
                {stats.pendingCorrectionsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('QUALITY')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'QUALITY'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShieldAlert className="w-4 h-4" /> Data Quality
            {stats.dataQualityIssuesCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-rose-200 text-rose-900 font-bold">
                {stats.dataQualityIssuesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6">
          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Entered</span>
              <p className="text-2xl font-bold text-slate-800 mt-1">{stats.totalEntered}</p>
              <span className="text-[11px] text-emerald-600 font-medium">
                {stats.completionRate}% of eligible
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Draft Status</span>
              <p className="text-2xl font-bold text-blue-700 mt-1">{stats.totalDraft}</p>
              <span className="text-[11px] text-slate-400">In teacher edit</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Under Review</span>
              <p className="text-2xl font-bold text-amber-600 mt-1">{stats.totalUnderReview}</p>
              <span className="text-[11px] text-amber-600 font-medium">Controller queue</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Locked / Approved</span>
              <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.totalLocked}</p>
              <span className="text-[11px] text-slate-400">Finalized records</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Missing Marks</span>
              <p className="text-2xl font-bold text-rose-600 mt-1">{stats.missingCount}</p>
              <span className="text-[11px] text-rose-600 font-medium">Pending input</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Corrections</span>
              <p className="text-2xl font-bold text-purple-700 mt-1">{stats.pendingCorrectionsCount}</p>
              <span className="text-[11px] text-slate-400">Audit requests</span>
            </div>
          </div>

          {/* Mark Sheets Aggregate Summary Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Assessment Mark Sheets Register</h3>
                <p className="text-xs text-slate-500">Live progress tracking across classes and subject papers</p>
              </div>
              <button
                onClick={() => setActiveTab('REGISTER')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                Open Full Gradebook <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Subject & Paper</th>
                    <th className="p-3.5">Assessment & Class</th>
                    <th className="p-3.5">Roster Completion</th>
                    <th className="p-3.5">Class Average</th>
                    <th className="p-3.5">Pass Rate</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summaries.map((s, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">{s.subjectName}</div>
                        <div className="text-[11px] text-slate-400">
                          {s.componentName || 'Core Paper'}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-700">{s.assessmentName}</div>
                        <div className="text-[11px] text-slate-400">
                          {s.className} — {s.sectionName}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 rounded-full"
                              style={{ width: `${s.completionPercentage}%` }}
                            />
                          </div>
                          <span className="font-mono text-slate-700">
                            {s.enteredCount} / {s.totalEligible} ({s.completionPercentage}%)
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-slate-800">
                        {s.averageMarks}%
                      </td>
                      <td className="p-3.5 font-mono font-semibold text-emerald-700">
                        {s.passRate}%
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            s.overallStatus === 'LOCKED'
                              ? 'bg-slate-800 text-white'
                              : s.overallStatus === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : s.overallStatus === 'SUBMITTED'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {s.overallStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => handleOpenRegisterFor(s.assessmentId, s.subjectId, s.componentId)}
                          className="px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors"
                        >
                          Open Register
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* REGISTER TAB */}
      {activeTab === 'REGISTER' && (
        <MarksEntryRegister
          session={session}
          initialAssessmentId={registerAssessmentId}
          initialSubjectId={registerSubjectId}
          initialComponentId={registerComponentId}
        />
      )}

      {/* TEACHER PORTAL TAB */}
      {activeTab === 'TEACHER_PORTAL' && (
        <TeacherMarksPortalView
          session={session}
          onOpenRegister={handleOpenRegisterFor}
        />
      )}

      {/* REVIEW TAB */}
      {activeTab === 'REVIEW' && (
        <MarksReviewDashboard
          session={session}
          onOpenRegister={handleOpenRegisterFor}
        />
      )}

      {/* MISSING TAB */}
      {activeTab === 'MISSING' && (
        <MarksMissingList
          session={session}
          onNavigateToRegister={handleOpenRegisterFor}
        />
      )}

      {/* CORRECTIONS TAB */}
      {activeTab === 'CORRECTIONS' && <MarksCorrectionsView session={session} />}

      {/* QUALITY TAB */}
      {activeTab === 'QUALITY' && <MarksDataQualityView session={session} />}
    </div>
  );
};
