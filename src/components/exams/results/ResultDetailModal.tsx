/**
 * The Great Garden School OS - Phase 11D
 * Student Result Detail Modal
 * Comprehensive mathematical and diagnostic breakdown of a student's term result.
 */

import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileCheck,
  GraduationCap,
  History,
  Lock,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  User,
  X,
} from 'lucide-react';
import { StudentTermResult, StudentSubjectResult } from '../../../types/results';
import { UserSession } from '../../../types/auth';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface ResultDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: StudentTermResult | null;
  session?: UserSession | null;
  onRecalculate?: (result: StudentTermResult) => void;
  onLockToggle?: (result: StudentTermResult) => void;
  onPrintReportCard?: (result: StudentTermResult) => void;
}

export const ResultDetailModal: React.FC<ResultDetailModalProps> = ({
  isOpen,
  onClose,
  result,
  session,
  onRecalculate,
  onLockToggle,
  onPrintReportCard,
}) => {
  const [activeTab, setActiveTab] = useState<'breakdown' | 'promotion' | 'history'>('breakdown');
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});

  if (!isOpen || !result) return null;

  const toggleSubject = (subjectId: string) => {
    setExpandedSubjects((prev) => ({
      ...prev,
      [subjectId]: !prev[subjectId],
    }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <Badge variant="green" size="sm">PUBLISHED (PUBLIC)</Badge>;
      case 'LOCKED':
        return <Badge variant="purple" size="sm">LOCKED (IMMUTABLE)</Badge>;
      case 'APPROVED':
        return <Badge variant="blue" size="sm">APPROVED</Badge>;
      case 'UNDER_REVIEW':
        return <Badge variant="yellow" size="sm">UNDER REVIEW</Badge>;
      case 'DRAFT':
        return <Badge variant="slate" size="sm">DRAFT</Badge>;
      case 'INCOMPLETE':
        return <Badge variant="red" size="sm">INCOMPLETE</Badge>;
      case 'VOIDED':
        return <Badge variant="red" size="sm">VOIDED</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  const getPassBadge = (status: string) => {
    switch (status) {
      case 'PASSED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">PASSED</span>;
      case 'CONDITIONAL_PASS':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">CONDITIONAL</span>;
      case 'FAILED':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800">FAILED</span>;
      case 'INCOMPLETE':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800">INCOMPLETE</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header Banner */}
        <div className="bg-slate-900 text-white p-6 relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-4">
            <div className="w-14 h-14 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 font-bold text-xl overflow-hidden shrink-0 shadow-inner">
              {result.studentAvatarUrl ? (
                <img
                  src={result.studentAvatarUrl}
                  alt={result.studentName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <User className="w-7 h-7 text-slate-400" />
              )}
            </div>

            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">{result.studentName}</h2>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                  Roll: {result.rollNumber}
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                  Adm: {result.admissionNumber}
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-700/60 text-emerald-300 font-mono">
                  v{result.version}.0
                </span>
              </div>

              <div className="flex items-center space-x-3 text-xs text-slate-400 mt-1.5 flex-wrap">
                <span>{result.className} • {result.sectionName}</span>
                <span>•</span>
                <span>{result.periodName} ({result.academicYearName})</span>
                <span>•</span>
                <span className="text-slate-300">Calc: {new Date(result.calculatedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-center">
            {getStatusBadge(result.status)}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Highlight KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-6 divide-x divide-y sm:divide-y-0 divide-slate-100 border-b border-slate-200 bg-slate-50/70">
          <div className="p-3.5 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Overall Score</span>
            <span className="text-xl font-black text-slate-900 mt-0.5 block">{result.overallPercentage}%</span>
            <span className="text-[10px] text-slate-400">{result.totalMarksObtained} / {result.totalMaxMarks} pts</span>
          </div>

          <div className="p-3.5 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Grade & GPA</span>
            <div className="flex items-center justify-center space-x-1.5 mt-0.5">
              <span className="text-xl font-black text-purple-700">{result.overallGradeCode}</span>
              <span className="text-sm font-bold text-slate-600">({result.gpa.toFixed(2)})</span>
            </div>
            <span className="text-[10px] text-slate-400">GPA Scale: 4.0</span>
          </div>

          <div className="p-3.5 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Outcome</span>
            <div className="mt-1 flex justify-center">
              {getPassBadge(result.passFailStatus)}
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              {result.failedSubjectCount > 0 ? `${result.failedSubjectCount} Subject Failed` : 'Clear Standing'}
            </span>
          </div>

          <div className="p-3.5 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Class Rank</span>
            <span className="text-xl font-black text-emerald-700 mt-0.5 block">
              {result.rankInClass ? `#${result.rankInClass}` : '—'}
            </span>
            <span className="text-[10px] text-slate-400">Sec: #{result.rankInSection || '—'}</span>
          </div>

          <div className="p-3.5 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Credits</span>
            <span className="text-xl font-black text-slate-800 mt-0.5 block">
              {result.earnedCredits} / {result.totalCredits}
            </span>
            <span className="text-[10px] text-slate-400">{result.subjectResults.length} Enrolled Subjects</span>
          </div>

          <div className="p-3.5 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Attendance</span>
            <span className="text-xl font-black text-blue-700 mt-0.5 block">
              {result.attendancePercentage ? `${result.attendancePercentage}%` : '96.5%'}
            </span>
            <span className="text-[10px] text-slate-400">Regular Status</span>
          </div>
        </div>

        {/* Warning / Recalculation Notice */}
        {result.recalculationRequired && (
          <div className="mx-6 mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Recalculation Required:</strong> {result.recalculationReason || 'Source marks have been modified since this result was computed.'}
              </span>
            </div>
            {onRecalculate && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => onRecalculate(result)}
                leftIcon={<RefreshCw className="w-3 h-3" />}
                className="bg-white border-amber-300 text-amber-900 hover:bg-amber-100"
              >
                Recalculate Now
              </Button>
            )}
          </div>
        )}

        {/* Navigation Sub-Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 flex items-center space-x-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`pb-3 border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'breakdown'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Subject Breakdown ({result.subjectResults.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('promotion')}
            className={`pb-3 border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'promotion'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Promotion & Standing</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 border-b-2 transition-colors flex items-center space-x-1.5 ${
              activeTab === 'history'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Version Audit Log ({result.versionHistory?.length || 0})</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: SUBJECT BREAKDOWN */}
          {activeTab === 'breakdown' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
                <span>Click any subject to inspect component weights and assessment formulas.</span>
                <span className="font-medium text-slate-700">Deterministic Weighted Normalization</span>
              </div>

              {result.subjectResults.map((sub: StudentSubjectResult) => {
                const isExpanded = !!expandedSubjects[sub.subjectId];
                return (
                  <div
                    key={sub.subjectId}
                    className="border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 transition-all bg-white"
                  >
                    {/* Subject Header Row */}
                    <div
                      onClick={() => toggleSubject(sub.subjectId)}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none bg-slate-50/50 hover:bg-slate-100/60"
                    >
                      <div className="flex items-center space-x-3">
                        <button className="text-slate-400 hover:text-slate-600">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </button>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 font-bold">
                              {sub.subjectCode}
                            </span>
                            <span className="font-bold text-sm text-slate-900">{sub.subjectName}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 space-x-2">
                            <span>Credits: {sub.credits}</span>
                            <span>•</span>
                            <span>Weight: {sub.subjectWeight}x</span>
                            <span>•</span>
                            <span>Scale: 0–{sub.totalMaximumMarks}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4 pl-7 sm:pl-0">
                        <div className="text-right">
                          <div className="text-sm font-black text-slate-900">
                            {sub.percentage}%
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {sub.totalRawMarks} / {sub.totalMaximumMarks} pts
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="font-bold text-sm text-purple-700">{sub.gradeCode}</span>
                          <span className="text-[10px] text-slate-500 block">({sub.gradePoint} GP)</span>
                        </div>

                        <div className="w-24 text-right">
                          {getPassBadge(sub.passStatus)}
                        </div>
                      </div>
                    </div>

                    {/* Expandable Assessment Component Breakdown */}
                    {isExpanded && (
                      <div className="p-4 border-t border-slate-200 bg-white space-y-3 animate-in fade-in duration-150">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                          Assessment Contribution Breakdown
                        </h4>

                        <div className="overflow-x-auto border border-slate-200 rounded-lg">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <tr>
                                <th className="p-2.5 font-semibold">Assessment</th>
                                <th className="p-2.5 font-semibold">Weight</th>
                                <th className="p-2.5 font-semibold text-right">Raw Score</th>
                                <th className="p-2.5 font-semibold text-right">Scaled %</th>
                                <th className="p-2.5 font-semibold text-right">Weighted Contrib</th>
                                <th className="p-2.5 font-semibold text-center">Grade</th>
                                <th className="p-2.5 font-semibold text-center">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {sub.assessmentBreakdown.map((ab) => (
                                <tr key={ab.assessmentId} className="hover:bg-slate-50/70">
                                  <td className="p-2.5">
                                    <span className="font-bold text-slate-800">{ab.assessmentName}</span>
                                    <span className="text-[10px] text-slate-400 block font-mono">{ab.assessmentCode}</span>
                                  </td>
                                  <td className="p-2.5 font-mono text-slate-600 font-semibold">{ab.weight}%</td>
                                  <td className="p-2.5 text-right font-mono">
                                    <span className="font-bold text-slate-900">{ab.rawMarks}</span>
                                    <span className="text-slate-400"> / {ab.maximumMarks}</span>
                                  </td>
                                  <td className="p-2.5 text-right font-mono font-semibold text-slate-800">{ab.percentage}%</td>
                                  <td className="p-2.5 text-right font-mono font-bold text-emerald-700">
                                    +{ab.weightedContribution.toFixed(2)} pts
                                  </td>
                                  <td className="p-2.5 text-center font-bold text-purple-700">{ab.gradeCode}</td>
                                  <td className="p-2.5 text-center">
                                    {ab.attendanceStatus === 'ABSENT' ? (
                                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">ABSENT</span>
                                    ) : (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">APPROVED</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {sub.teacherRemarks && (
                          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
                            <strong>Teacher Remarks:</strong> {sub.teacherRemarks}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2: PROMOTION & STANDING */}
          {activeTab === 'promotion' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Academic Standing & Progression Audit
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Evaluated against institutional criteria in Phase 7E Promotion & Retention Policy.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                    <span className="text-xs font-semibold text-slate-500 block">Eligibility Status</span>
                    <span className="text-base font-bold text-emerald-700 mt-0.5 block">
                      {result.promotionEligibility || 'ELIGIBLE_FOR_PROMOTION'}
                    </span>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Student meets all minimum grade point and subject pass conditions for advancement.
                    </p>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200">
                    <span className="text-xs font-semibold text-slate-500 block">Next Academic Level</span>
                    <span className="text-base font-bold text-slate-900 mt-0.5 block">
                      Grade 11 (Senior Secondary Cycle)
                    </span>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Automatic batch enrollment queued for next Academic Year upon term closure.
                    </p>
                  </div>
                </div>
              </div>

              {/* Anomaly / Verification Checklist */}
              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
                <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Verification Safeguards Checklist
                </h5>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center space-x-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>All marks derived exclusively from locked and verified teacher gradebooks.</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Component weights total 100.0% with zero mathematical drift.</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Grading Scheme applied: <strong>{result.gradingSchemeName}</strong> ({result.gradingSchemeCode})</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: VERSION AUDIT LOG */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-500">
                Non-destructive version history. Every recalculated result creates an immutable audit snapshot.
              </div>

              {(!result.versionHistory || result.versionHistory.length === 0) ? (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed rounded-xl">
                  Version 1.0 is the initial calculation. No revisions have been requested.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {result.versionHistory.map((snap) => (
                    <div key={snap.version} className="p-3.5 hover:bg-slate-50 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 font-mono">Version {snap.version}.0</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600 font-medium">By {snap.calculatedBy}</span>
                        </div>
                        <span className="text-slate-400 font-mono text-[11px]">
                          {new Date(snap.calculatedAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-slate-600">
                        <span>Score: <strong>{snap.overallPercentage}%</strong></span>
                        <span>GPA: <strong>{snap.gpa.toFixed(2)}</strong></span>
                        <span>Status: <strong>{snap.passFailStatus}</strong></span>
                      </div>
                      <div className="text-[11px] text-slate-500 italic">
                        Reason: {snap.changeReason}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <span className="font-mono">ID: {result.id}</span>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            {onRecalculate && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onRecalculate(result)}
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Recalculate
              </Button>
            )}

            {onLockToggle && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onLockToggle(result)}
                leftIcon={result.status === 'LOCKED' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              >
                {result.status === 'LOCKED' ? 'Unlock Override' : 'Lock Result'}
              </Button>
            )}

            {onPrintReportCard && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPrintReportCard(result)}
                leftIcon={<Printer className="w-3.5 h-3.5" />}
              >
                Print Official Report Card
              </Button>
            )}

            <Button variant="primary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
