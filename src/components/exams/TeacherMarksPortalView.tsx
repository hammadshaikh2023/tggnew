import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Send,
  FileEdit,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { marksService } from '../../services/exams/marksService';
import { assessmentService } from '../../services/exams/assessmentService';
import { MarksSheetSummary } from '../../types/marks';

interface TeacherMarksPortalViewProps {
  session: UserSession;
  onOpenRegister: (assessmentId: string, subjectId: string, componentId?: string) => void;
}

export const TeacherMarksPortalView: React.FC<TeacherMarksPortalViewProps> = ({
  session,
  onOpenRegister,
}) => {
  const [activeTab, setActiveTab] = useState<'ALL' | 'DRAFT' | 'SUBMITTED' | 'APPROVED'>('ALL');
  const [sheets, setSheets] = useState<MarksSheetSummary[]>([]);

  const loadData = () => {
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
            if (summary.totalEligible > 0) {
              loaded.push(summary);
            }
          }
        } else {
          const summary = marksService.getMarksSheetSummary({
            assessmentId: asm.id,
            subjectId: subj.subjectId,
            classId: asm.classId,
          });
          if (summary.totalEligible > 0) {
            loaded.push(summary);
          }
        }
      }
    }

    setSheets(loaded);
  };

  useEffect(() => {
    loadData();
    const unsub = marksService.subscribe(loadData);
    return () => unsub();
  }, []);

  const filteredSheets = sheets.filter((s) => {
    if (activeTab === 'ALL') return true;
    return s.overallStatus === activeTab;
  });

  const totalAssigned = sheets.length;
  const draftCount = sheets.filter((s) => s.overallStatus === 'DRAFT').length;
  const submittedCount = sheets.filter((s) => s.overallStatus === 'SUBMITTED').length;
  const approvedCount = sheets.filter((s) => s.overallStatus === 'APPROVED' || s.overallStatus === 'LOCKED').length;

  return (
    <div className="space-y-6">
      {/* Teacher Welcome Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-800">
            Welcome, {session.userName || 'Instructor'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Class Assessment Gradebook & Marks Submission Portal
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100">
            {totalAssigned} Mark Sheets Assigned
          </span>
        </div>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setActiveTab('DRAFT')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-blue-400 transition-colors flex items-center gap-3"
        >
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
            <FileEdit className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">In Progress / Draft</p>
            <p className="text-2xl font-bold text-slate-800">{draftCount}</p>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('SUBMITTED')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-amber-400 transition-colors flex items-center gap-3"
        >
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Submitted / In Review</p>
            <p className="text-2xl font-bold text-slate-800">{submittedCount}</p>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('APPROVED')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm cursor-pointer hover:border-emerald-400 transition-colors flex items-center gap-3"
        >
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Approved / Locked</p>
            <p className="text-2xl font-bold text-slate-800">{approvedCount}</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        {(['ALL', 'DRAFT', 'SUBMITTED', 'APPROVED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === tab
                ? 'bg-slate-800 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {tab === 'ALL' ? 'All Assigned Papers' : tab}
          </button>
        ))}
      </div>

      {/* Assigned Sheets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSheets.map((s, idx) => {
          const isComplete = s.enteredCount === s.totalEligible;

          return (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-sm font-bold text-slate-800">{s.subjectName}</h4>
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
                </div>

                <p className="text-xs text-slate-500 mb-3">
                  {s.componentName || 'Complete Paper'} • {s.className} ({s.sectionName})
                </p>

                {/* Progress Bar */}
                <div className="space-y-1 mb-4">
                  <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                    <span>Marks Entered</span>
                    <span className="font-mono">
                      {s.enteredCount} / {s.totalEligible} ({s.completionPercentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isComplete ? 'bg-emerald-500' : 'bg-indigo-500'
                      }`}
                      style={{ width: `${s.completionPercentage}%` }}
                    />
                  </div>
                </div>

                {/* Performance Snapshot */}
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs font-mono mb-4">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Average</span>
                    <span className="font-bold text-slate-800">{s.averageMarks}%</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Pass Rate</span>
                    <span className="font-bold text-emerald-700">{s.passRate}%</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onOpenRegister(s.assessmentId, s.subjectId, s.componentId)}
                className="w-full py-2 px-3 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors flex items-center justify-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {s.overallStatus === 'LOCKED' ? 'View Gradebook' : 'Enter / Edit Marks'}
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
