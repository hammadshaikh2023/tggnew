/**
 * The Great Garden School OS - Assessment Detail Modal (Phase 11A)
 * Comprehensive view of an assessment definition, subject structure, components, readiness audit, and lifecycle history.
 */

import React, { useState } from 'react';
import {
  X,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Calendar,
  Layers,
  BookOpen,
  Award,
  Clock,
  ShieldCheck,
  History,
  FileText,
  Copy,
  Edit,
} from 'lucide-react';
import { AssessmentModel } from '../../types/exam';
import { UserSession } from '../../types/auth';
import { assessmentReadinessService } from '../../services/exams/assessmentReadinessService';
import { assessmentService } from '../../services/exams/assessmentService';
import { auditService } from '../../services/audit/auditService';
import { useToast } from '../ui/Toast';

interface AssessmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  assessment: AssessmentModel | null;
  session: UserSession;
  onLock: (assessment: AssessmentModel) => void;
  onUnlock: (assessment: AssessmentModel) => void;
  onEdit: (assessment: AssessmentModel) => void;
  onDuplicate: (assessment: AssessmentModel) => void;
}

export const AssessmentDetailModal: React.FC<AssessmentDetailModalProps> = ({
  isOpen,
  onClose,
  assessment,
  session,
  onLock,
  onUnlock,
  onEdit,
  onDuplicate,
}) => {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'subjects' | 'readiness' | 'audit'>('overview');

  if (!isOpen || !assessment) return null;

  const readiness = assessmentReadinessService.evaluateReadiness(assessment);
  const auditLogs = auditService
    .getLogs({
      entityType: 'Assessment',
      entityId: assessment.id,
    })
    .slice(0, 15);

  const handleQuickLock = () => {
    try {
      const res = assessmentService.lockAssessment(assessment.id, session);
      addToast(`Assessment "${res.assessment.name}" is now locked and ready for examination.`, 'success');
      onLock(res.assessment);
    } catch (err: any) {
      addToast(err.message || 'Failed to lock assessment.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-purple-600/30 border border-purple-400/40 rounded-xl text-purple-300">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold tracking-tight">{assessment.name}</h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-purple-300 border border-purple-500/30">
                  {assessment.code}
                </span>
                {assessment.isLocked ? (
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    <Lock className="w-3 h-3" />
                    <span>LOCKED & READY</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    <Unlock className="w-3 h-3" />
                    <span>{assessment.status}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {assessment.examTypeName} • {assessment.academicYearName}
                {assessment.termName ? ` • ${assessment.termName}` : ''} •{' '}
                {assessment.scopeType === 'ENTIRE_CLASS' ? assessment.className : assessment.scopeType}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {!assessment.isLocked && (
              <button
                onClick={() => onEdit(assessment)}
                className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg flex items-center space-x-1 transition-colors"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}

            <button
              onClick={() => onDuplicate(assessment)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg flex items-center space-x-1 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Clone</span>
            </button>

            {assessment.isLocked ? (
              <button
                onClick={() => onUnlock(assessment)}
                className="px-3.5 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center space-x-1.5 transition-colors shadow-sm"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock Setup</span>
              </button>
            ) : (
              <button
                onClick={handleQuickLock}
                disabled={!readiness.isReady}
                className="px-3.5 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 disabled:text-slate-400 text-white rounded-lg flex items-center space-x-1.5 transition-colors shadow-sm"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Validate & Lock</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white rounded-lg p-1.5 hover:bg-slate-800 transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 border-b border-slate-200 bg-slate-50 flex space-x-4 shrink-0">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Overview & Settings</span>
          </button>

          <button
            onClick={() => setActiveTab('subjects')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'subjects'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>
              Configured Subjects ({assessment.subjects?.filter((s) => s.included).length || 0})
            </span>
          </button>

          <button
            onClick={() => setActiveTab('readiness')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'readiness'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Readiness Audit ({readiness.blockers.length} Blockers)</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`py-3 text-xs font-semibold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors ${
              activeTab === 'audit'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Audit Trail ({auditLogs.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Metric stats cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Total Maximum Marks
                  </span>
                  <div className="mt-1 text-2xl font-bold text-slate-800">
                    {assessment.totalMaximumMarks}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Passing: {assessment.totalPassingMarks} (
                    {assessment.totalMaximumMarks > 0
                      ? Math.round(
                          (assessment.totalPassingMarks / assessment.totalMaximumMarks) * 100
                        )
                      : 0}
                    %)
                  </span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Participating Subjects
                  </span>
                  <div className="mt-1 text-2xl font-bold text-slate-800">
                    {assessment.subjectsCount}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {assessment.componentsCount} total sub-components
                  </span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Examination Window
                  </span>
                  <div className="mt-1 text-sm font-bold text-slate-800 flex items-center space-x-1">
                    <Calendar className="w-4 h-4 text-purple-600 shrink-0" />
                    <span>
                      {assessment.startDate} → {assessment.endDate}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">Scheduled Assessment Period</span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Grading Method
                  </span>
                  <div className="mt-1 text-sm font-bold text-purple-700">
                    {assessment.gradingMethod}
                  </div>
                  <span className="text-[11px] text-slate-500 truncate block">
                    {assessment.gradingSchemeName || 'No scale bound'}
                  </span>
                </div>
              </div>

              {/* Scoping details */}
              <div className="p-4 border border-slate-200 rounded-xl space-y-3 bg-white">
                <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Target Cohort Scope
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Scope Level</span>
                    <span className="font-semibold text-slate-800">{assessment.scopeType}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Academic Class</span>
                    <span className="font-semibold text-slate-800">{assessment.className || 'All Grades'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Target Sections</span>
                    <span className="font-semibold text-slate-800">
                      {assessment.sectionNames?.length
                        ? assessment.sectionNames.join(', ')
                        : 'All Class Sections'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <div className="p-4 border border-slate-200 rounded-xl space-y-2 bg-white">
                <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Invigilation & Student Guidelines
                </h3>
                <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                  {assessment.instructions || 'No special invigilation instructions specified.'}
                </p>
              </div>

              {/* Locking & Audit Info */}
              {assessment.isLocked && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1 text-emerald-900">
                  <div className="flex items-center space-x-2 font-semibold">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>Configuration Locked for Examination Execution</span>
                  </div>
                  <p>
                    Locked by <strong>{assessment.lockedByName || 'Administrator'}</strong> on{' '}
                    {assessment.lockedAt ? new Date(assessment.lockedAt).toLocaleString() : 'N/A'}.
                  </p>
                  {assessment.unlockReason && (
                    <p className="text-emerald-800 italic pt-1 border-t border-emerald-200">
                      Prior Unlock Reason: "{assessment.unlockReason}"
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SUBJECTS & COMPONENTS */}
          {activeTab === 'subjects' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Participating Subjects & Component Breakdown
                </h3>
                <span className="text-xs text-slate-500">
                  {assessment.subjects?.filter((s) => s.included).length} Subjects Included
                </span>
              </div>

              <div className="space-y-4">
                {(assessment.subjects || []).map((subj, idx) => (
                  <div
                    key={subj.id || idx}
                    className={`border rounded-xl p-4 transition-all ${
                      subj.included ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="w-7 h-7 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 font-bold flex items-center justify-center text-xs">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-semibold text-slate-800 text-sm">{subj.subjectName}</h4>
                            <span className="font-mono text-[11px] text-slate-500 px-1.5 py-0.5 bg-slate-100 rounded">
                              {subj.subjectCode}
                            </span>
                            {subj.isCompulsory ? (
                              <span className="text-[10px] px-2 py-0.5 font-bold rounded-full bg-slate-100 text-slate-700">
                                COMPULSORY
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 font-bold rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                OPTIONAL
                              </span>
                            )}
                          </div>
                          {subj.departmentName && (
                            <span className="text-xs text-slate-400">{subj.departmentName}</span>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-sm font-bold text-slate-800">
                          {subj.maximumMarks} Marks
                        </div>
                        <span className="text-xs text-slate-500">Pass: {subj.passingMarks}</span>
                      </div>
                    </div>

                    {/* Sub components if configured */}
                    {subj.componentMode === 'WITH_COMPONENTS' && (subj.components || []).length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                          Assessment Sub-Components ({subj.components?.length})
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {(subj.components || []).map((cmp, cIdx) => (
                            <div
                              key={cmp.id || cIdx}
                              className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-semibold text-slate-800 flex items-center space-x-1.5">
                                  <span className="font-mono text-purple-700">[{cmp.code}]</span>
                                  <span>{cmp.name}</span>
                                </div>
                                <div className="text-slate-500 text-[11px] flex items-center space-x-2 mt-0.5">
                                  <span>Type: {cmp.componentType}</span>
                                  {cmp.duration && (
                                    <span className="flex items-center space-x-1">
                                      <Clock className="w-3 h-3 text-slate-400" />
                                      <span>{cmp.duration}m</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-slate-800">{cmp.maximumMarks}m</span>
                                <span className="text-slate-400 block text-[10px]">
                                  Pass: {cmp.passingMarks}m
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: READINESS AUDIT */}
          {activeTab === 'readiness' && (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-xl border flex items-center space-x-3 ${
                  readiness.isReady
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {readiness.isReady ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-red-600 shrink-0" />
                )}
                <div>
                  <h4 className="font-bold text-sm">
                    {readiness.isReady
                      ? 'Assessment Definition is Mathematically & Structurally Valid'
                      : 'Assessment Configuration Has Blocking Issues'}
                  </h4>
                  <p className="text-xs mt-0.5">
                    {readiness.isReady
                      ? 'All required fields, subject weights, and sub-components are complete and ready to be locked.'
                      : 'Resolve the blockers listed below before transitioning status to READY or locking.'}
                  </p>
                </div>
              </div>

              {readiness.blockers.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-red-700 uppercase tracking-wider">
                    Blocking Validation Errors ({readiness.blockers.length})
                  </h4>
                  <div className="space-y-1.5">
                    {readiness.blockers.map((b, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-red-50/50 border border-red-200 rounded-lg flex items-start space-x-2 text-xs text-red-800"
                      >
                        <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold mr-1.5">[{b.code}]</span>
                          <span>{b.message}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {readiness.warnings.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                    Validation Warnings ({readiness.warnings.length})
                  </h4>
                  <div className="space-y-1.5">
                    {readiness.warnings.map((w, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-amber-50/50 border border-amber-200 rounded-lg flex items-start space-x-2 text-xs text-amber-800"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold mr-1.5">[{w.code}]</span>
                          <span>{w.message}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Immutable Lifecycle Log
              </h3>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-500 italic p-4 text-center border border-dashed rounded-lg">
                  No historical changes logged for this assessment yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-3 bg-white hover:bg-slate-50 text-xs flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-slate-800">{log.action}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600">{log.actorName}</span>
                        </div>
                        <p className="text-slate-500 mt-0.5">{log.changesSummary || log.entityName || 'Status modification'}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
