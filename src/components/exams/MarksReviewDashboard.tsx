import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  AlertTriangle,
  FileText,
  User,
  ArrowRight,
  Send,
  Eye,
  TrendingUp,
  BarChart2,
  RefreshCw,
} from 'lucide-react';
import { marksService } from '../../services/exams/marksService';
import { assessmentService } from '../../services/exams/assessmentService';
import { MarksSheetSummary, MarksStatisticalAnomaly, StudentComponentMark } from '../../types/marks';
import { UserSession } from '../../types/auth';
import { useToast } from '../ui/Toast';

interface MarksReviewDashboardProps {
  session: UserSession;
  onOpenRegister: (assessmentId: string, subjectId: string, componentId?: string) => void;
}

export const MarksReviewDashboard: React.FC<MarksReviewDashboardProps> = ({ session, onOpenRegister }) => {
  const { success } = useToast();
  const [summaries, setSummaries] = useState<MarksSheetSummary[]>([]);
  const [selectedSummary, setSelectedSummary] = useState<MarksSheetSummary | null>(null);
  const [sheetMarks, setSheetMarks] = useState<StudentComponentMark[]>([]);
  const [anomalies, setAnomalies] = useState<MarksStatisticalAnomaly[]>([]);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnNotes, setReturnNotes] = useState('');
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState('');
  const [lockConfirmOpen, setLockConfirmOpen] = useState(false);

  const loadData = () => {
    const assessments = assessmentService.getAssessments();
    const loadedSummaries: MarksSheetSummary[] = [];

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
              loadedSummaries.push(summary);
            }
          }
        } else {
          const summary = marksService.getMarksSheetSummary({
            assessmentId: asm.id,
            subjectId: subj.subjectId,
            classId: asm.classId,
          });
          if (summary.totalEligible > 0) {
            loadedSummaries.push(summary);
          }
        }
      }
    }

    setSummaries(loadedSummaries);
    if (loadedSummaries.length > 0 && !selectedSummary) {
      handleSelectSummary(loadedSummaries[0]);
    }
  };

  const handleSelectSummary = (s: MarksSheetSummary) => {
    setSelectedSummary(s);
    const marks = marksService.getMarksForRegister({
      assessmentId: s.assessmentId,
      subjectId: s.subjectId,
      componentId: s.componentId,
      classId: s.classId,
      sectionId: s.sectionId,
    });
    setSheetMarks(marks);

    const anoms = marksService.getStatisticalAnomalies(s.assessmentId, s.subjectId, s.componentId);
    setAnomalies(anoms);
  };

  useEffect(() => {
    loadData();
    const unsub = marksService.subscribe(loadData);
    return () => unsub();
  }, []);

  const handleApprove = () => {
    if (!selectedSummary) return;
    marksService.reviewMarks(
      {
        assessmentId: selectedSummary.assessmentId,
        subjectId: selectedSummary.subjectId,
        componentId: selectedSummary.componentId,
        classId: selectedSummary.classId,
        sectionId: selectedSummary.sectionId,
        action: 'APPROVE',
      },
      session
    );
    loadData();
  };

  const handleReturn = () => {
    if (!selectedSummary) return;
    marksService.reviewMarks(
      {
        assessmentId: selectedSummary.assessmentId,
        subjectId: selectedSummary.subjectId,
        componentId: selectedSummary.componentId,
        classId: selectedSummary.classId,
        sectionId: selectedSummary.sectionId,
        action: 'RETURN',
        feedback: returnNotes || 'Mark sheet returned for teacher verification.',
      },
      session
    );
    setReturnModalOpen(false);
    setReturnNotes('');
    loadData();
  };

  const handleLock = () => {
    if (!selectedSummary) return;
    setLockConfirmOpen(true);
  };

  const confirmLock = () => {
    if (!selectedSummary) return;
    marksService.lockMarks(
      {
        assessmentId: selectedSummary.assessmentId,
        subjectId: selectedSummary.subjectId,
        componentId: selectedSummary.componentId,
        classId: selectedSummary.classId,
        sectionId: selectedSummary.sectionId,
      },
      session
    );
    setLockConfirmOpen(false);
    success('Mark sheet locked', 'Further teacher edits are now locked.');
    loadData();
  };

  const handleUnlock = () => {
    if (!selectedSummary || !unlockReason.trim()) return;
    marksService.unlockMarksWithOverride(
      {
        assessmentId: selectedSummary.assessmentId,
        subjectId: selectedSummary.subjectId,
        componentId: selectedSummary.componentId,
        classId: selectedSummary.classId,
        sectionId: selectedSummary.sectionId,
        reason: unlockReason.trim(),
      },
      session
    );
    setUnlockModalOpen(false);
    setUnlockReason('');
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards & Sheet Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Mark Sheets List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-800">Mark Sheets for Review</h3>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-semibold">
              {summaries.length}
            </span>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {summaries.map((s, idx) => {
              const isSelected =
                selectedSummary?.assessmentId === s.assessmentId &&
                selectedSummary?.subjectId === s.subjectId &&
                selectedSummary?.componentId === s.componentId;

              const statusColor =
                s.overallStatus === 'LOCKED'
                  ? 'bg-slate-800 text-white'
                  : s.overallStatus === 'APPROVED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : s.overallStatus === 'SUBMITTED'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-blue-50 text-blue-700 border-blue-200';

              return (
                <div
                  key={idx}
                  onClick={() => handleSelectSummary(s)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/40 shadow-sm ring-1 ring-indigo-500'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="text-xs font-bold text-slate-800">{s.subjectName}</h4>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColor}`}>
                      {s.overallStatus}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2 truncate">
                    {s.componentName || 'Complete Subject'} • {s.className}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono pt-2 border-t border-slate-100">
                    <span>{s.enteredCount} / {s.totalEligible} entered</span>
                    <span>Avg: <strong>{s.averageMarks}%</strong></span>
                    <span>Pass: <strong className="text-emerald-700">{s.passRate}%</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Mark Sheet Details & Review Controls */}
        <div className="lg:col-span-2 space-y-6">
          {selectedSummary ? (
            <>
              {/* Sheet Control Header */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-800">{selectedSummary.subjectName}</h3>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {selectedSummary.overallStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedSummary.componentName || 'Core Paper'} — {selectedSummary.assessmentName} ({selectedSummary.className} {selectedSummary.sectionName})
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onOpenRegister(
                          selectedSummary.assessmentId,
                          selectedSummary.subjectId,
                          selectedSummary.componentId
                        )
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" /> Full Register
                    </button>

                    {selectedSummary.overallStatus !== 'LOCKED' ? (
                      <>
                        <button
                          onClick={handleApprove}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve Sheet
                        </button>
                        <button
                          onClick={() => setReturnModalOpen(true)}
                          className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Return
                        </button>
                        <button
                          onClick={handleLock}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" /> Lock
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setUnlockModalOpen(true)}
                        className="px-3 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <Unlock className="w-3.5 h-3.5" /> Unlock Override
                      </button>
                    )}
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <p className="text-slate-500 font-medium">Completion Rate</p>
                    <p className="text-lg font-bold text-slate-800 font-mono mt-0.5">
                      {selectedSummary.completionPercentage}%
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {selectedSummary.enteredCount} of {selectedSummary.totalEligible}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <p className="text-slate-500 font-medium">Cohort Average</p>
                    <p className="text-lg font-bold text-indigo-700 font-mono mt-0.5">
                      {selectedSummary.averageMarks}%
                    </p>
                    <span className="text-[11px] text-slate-400">Median: {selectedSummary.medianMarks}%</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <p className="text-slate-500 font-medium">Pass Rate</p>
                    <p className="text-lg font-bold text-emerald-700 font-mono mt-0.5">
                      {selectedSummary.passRate}%
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {selectedSummary.passCount} Pass • {selectedSummary.failCount} Fail
                    </span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <p className="text-slate-500 font-medium">Range (Min — Max)</p>
                    <p className="text-lg font-bold text-slate-800 font-mono mt-0.5">
                      {selectedSummary.lowestMarks}% — {selectedSummary.highestMarks}%
                    </p>
                    <span className="text-[11px] text-slate-400">
                      {selectedSummary.absentCount} Absent • {selectedSummary.excusedCount} Excused
                    </span>
                  </div>
                </div>
              </div>

              {/* Statistical Anomaly / Outlier Alert Banner */}
              {anomalies.length > 0 && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 font-bold text-xs uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Statistical Cohort Outliers Detected ({anomalies.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {anomalies.map((anom, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-amber-200 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">{anom.studentName}</span>
                          <span className="text-slate-400 font-mono">({anom.rollNumber})</span>
                          <span className="text-slate-600">— {anom.description}</span>
                        </div>
                        <span className="font-mono font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                          {anom.rawMarks} marks ({anom.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Student Roster Preview */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Student Marks Roster ({sheetMarks.length})
                  </h4>
                  <span className="text-xs text-slate-500">
                    Max Marks: <strong>{sheetMarks[0]?.maximumMarks || 100}</strong>
                  </span>
                </div>

                <div className="overflow-x-auto max-h-[400px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="p-3">Roll No</th>
                        <th className="p-3">Student Name</th>
                        <th className="p-3">Attendance</th>
                        <th className="p-3">Marks</th>
                        <th className="p-3">Percentage</th>
                        <th className="p-3">Grade</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {sheetMarks.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50/80">
                          <td className="p-3 font-semibold text-slate-800">{m.rollNumber}</td>
                          <td className="p-3 font-sans font-medium text-slate-800">{m.studentName}</td>
                          <td className="p-3 font-sans">
                            {m.attendanceStatus === 'PRESENT' ? (
                              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium text-[11px]">
                                Present
                              </span>
                            ) : (
                              <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded font-bold text-[11px]">
                                {m.attendanceStatus}
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-bold text-slate-800">
                            {m.rawMarks !== undefined ? m.rawMarks : '-'}
                          </td>
                          <td className="p-3 text-slate-700">
                            {m.percentage !== undefined ? `${m.percentage}%` : '-'}
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${m.isPassing ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                              {m.gradeCode || '-'}
                            </span>
                          </td>
                          <td className="p-3 font-sans text-[11px] text-slate-500">{m.status}</td>
                          <td className="p-3 font-sans text-slate-500 truncate max-w-xs">{m.teacherRemarks || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-semibold text-slate-600">Select a mark sheet to review</p>
            </div>
          )}
        </div>
      </div>

      {/* Return Notes Modal */}
      {returnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-1">Return Mark Sheet with Feedback</h3>
            <p className="text-xs text-slate-500 mb-4">
              The sheet will be marked as RETURNED and sent back to the instructor for adjustments.
            </p>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Reviewer Instructions / Comments
              </label>
              <textarea
                value={returnNotes}
                onChange={(e) => setReturnNotes(e.target.value)}
                placeholder="Explain what requires re-checking (e.g. absent records verification, question 3 marks re-evaluation)..."
                rows={3}
                className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setReturnModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleReturn}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Confirm Return
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlock Override Modal */}
      {unlockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-1">Administrative Unlock Override</h3>
            <p className="text-xs text-slate-500 mb-4">
              Unlocking this register enables direct editing. A mandatory audit justification is required.
            </p>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Override Justification <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={unlockReason}
                onChange={(e) => setUnlockReason(e.target.value)}
                placeholder="State academic reason for emergency unlock (minimum 10 characters)..."
                rows={3}
                className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setUnlockModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleUnlock}
                disabled={unlockReason.trim().length < 10}
                className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg"
              >
                Confirm Unlock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lock Confirmation Modal */}
      {lockConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-800">Lock Mark Sheet</h3>
            <p className="text-xs text-slate-600">
              Locking this mark sheet prevents any further edits by teachers. Proceed?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setLockConfirmOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLock}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                Confirm Lock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
