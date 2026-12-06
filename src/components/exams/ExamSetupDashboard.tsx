/**
 * The Great Garden School OS - Exam Setup Dashboard (Phase 11A)
 * Canonical control center for Master Exam Types, Assessment Definitions,
 * Granular Components, Reusable Grading Schemes, and Locking Foundation.
 */

import React, { useState, useEffect } from 'react';
import {
  Award,
  Layers,
  Sliders,
  FileCheck2,
  Lock,
  Plus,
  History,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AssessmentModel,
  ExamType,
  GradingScheme,
  AssessmentTemplate,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { examTypeService } from '../../services/exams/examTypeService';
import { gradingSchemeService } from '../../services/exams/gradingSchemeService';
import { assessmentTemplateService } from '../../services/exams/assessmentTemplateService';
import { assessmentService } from '../../services/exams/assessmentService';
import { auditService } from '../../services/audit/auditService';
import { AssessmentListTable } from './AssessmentListTable';
import { ExamTypeList } from './ExamTypeList';
import { GradingSchemeList } from './GradingSchemeList';
import { AssessmentTemplateList } from './AssessmentTemplateList';
import { AssessmentSetupWizard } from './AssessmentSetupWizard';
import { ExamTypeModal } from './ExamTypeModal';
import { GradingSchemeModal } from './GradingSchemeModal';
import { AssessmentDetailModal } from './AssessmentDetailModal';
import { AssessmentUnlockModal } from './AssessmentUnlockModal';
import { AssessmentDuplicateModal } from './AssessmentDuplicateModal';
import { ExamOperationsDashboard } from './ExamOperationsDashboard';
import { MarksDashboard } from './MarksDashboard';
import { ResultDashboard } from './results/ResultDashboard';
import { useToast } from '../ui/Toast';

interface ExamSetupDashboardProps {
  session: UserSession;
  initialTab?: 'assessments' | 'exam_types' | 'grading' | 'templates' | 'results' | 'audit';
  onNavigate?: (path: string) => void;
}

export const ExamSetupDashboard: React.FC<ExamSetupDashboardProps> = ({
  session,
  initialTab = 'assessments',
  onNavigate,
}) => {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'assessments' | 'exam_types' | 'grading' | 'templates' | 'results' | 'audit'>(initialTab);
  const [deleteTarget, setDeleteTarget] = useState<AssessmentModel | null>(null);

  // Core collections
  const [assessments, setAssessments] = useState<AssessmentModel[]>([]);
  const [examTypes, setExamTypes] = useState<ExamType[]>([]);
  const [gradingSchemes, setGradingSchemes] = useState<GradingScheme[]>([]);
  const [templates, setTemplates] = useState<AssessmentTemplate[]>([]);

  // Modals state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [assessmentToEdit, setAssessmentToEdit] = useState<AssessmentModel | null>(null);

  const [isExamTypeModalOpen, setIsExamTypeModalOpen] = useState(false);
  const [examTypeToEdit, setExamTypeToEdit] = useState<ExamType | null>(null);

  const [isGradingModalOpen, setIsGradingModalOpen] = useState(false);
  const [schemeToEdit, setSchemeToEdit] = useState<GradingScheme | null>(null);

  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedAssessment, setSelectedAssessment] = useState<AssessmentModel | null>(null);

  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);

  // Refresh all entities
  const loadData = () => {
    setAssessments(assessmentService.getAssessments({}, session));
    setExamTypes(examTypeService.getExamTypes({}, session));
    setGradingSchemes(gradingSchemeService.getGradingSchemes({}, session));
    setTemplates(assessmentTemplateService.getTemplates({}, session));
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    loadData();
  }, [session]);

  // Handler helpers
  const handleViewAssessment = (assessment: AssessmentModel) => {
    setSelectedAssessment(assessment);
    setIsDetailModalOpen(true);
  };

  const handleEditAssessment = (assessment: AssessmentModel) => {
    if (assessment.isLocked) {
      addToast('This assessment is locked. Please unlock it with administrative justification first.', 'error');
      setSelectedAssessment(assessment);
      setIsUnlockModalOpen(true);
      return;
    }
    setAssessmentToEdit(assessment);
    setIsWizardOpen(true);
  };

  const handleLockAssessment = (assessment: AssessmentModel) => {
    try {
      const res = assessmentService.lockAssessment(assessment.id, session);
      addToast(`Assessment "${res.assessment.name}" locked for examination execution.`, 'success');
      loadData();
    } catch (err: any) {
      addToast(err.message || 'Failed to lock assessment.', 'error');
    }
  };

  const handleOpenUnlock = (assessment: AssessmentModel) => {
    setSelectedAssessment(assessment);
    setIsUnlockModalOpen(true);
  };

  const handleOpenDuplicate = (assessment: AssessmentModel) => {
    setSelectedAssessment(assessment);
    setIsDuplicateModalOpen(true);
  };

  const handleDeleteAssessment = (assessment: AssessmentModel) => {
    if (assessment.isLocked) {
      addToast('Locked assessments cannot be deleted.', 'error');
      return;
    }
    setDeleteTarget(assessment);
  };

  const confirmDeleteAssessment = () => {
    if (!deleteTarget) return;
    try {
      assessmentService.deleteAssessment(deleteTarget.id, session);
      addToast(`Assessment "${deleteTarget.name}" deleted.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err: any) {
      addToast(err.message || 'Failed to delete assessment.', 'error');
      setDeleteTarget(null);
    }
  };

  // Metrics calculation
  const totalAssessments = assessments.length;
  const lockedAssessments = assessments.filter((a) => a.isLocked).length;
  const configuringAssessments = assessments.filter((a) => a.status === 'CONFIGURING' || a.status === 'DRAFT').length;
  const totalSubjectsConfigured = assessments.reduce((sum, a) => sum + (a.subjectsCount || 0), 0);

  // Recent audit logs for tab 5
  const auditLogs = auditService
    .getLogs()
    .filter((log) => log.entityType === 'Assessment' || log.entityType === 'ExamType' || log.entityType === 'GradingScheme')
    .slice(0, 30);

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-3.5 bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-2xl shadow-md shadow-purple-500/10">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center space-x-2.5">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Examinations & Assessment Framework
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-300">
                Phase 11A Complete
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Canonical assessment setup foundation: Master Exam Types, multi-component breakdowns,
              reusable grading scales, and strict readiness validation rules before examination scheduling.
            </p>
          </div>
        </div>

        {/* Global Action Button */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setAssessmentToEdit(null);
              setIsWizardOpen(true);
            }}
            className="px-4 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl flex items-center space-x-2 shadow-sm transition-all hover:scale-[1.01]"
          >
            <Plus className="w-4 h-4" />
            <span>New Assessment Wizard</span>
          </button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
            <span>Total Assessments</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{totalAssessments}</div>
          <span className="text-[11px] text-slate-500">Across current academic sessions</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
            <span>Locked & Exam-Ready</span>
            <Lock className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">{lockedAssessments}</div>
          <span className="text-[11px] text-slate-500">Passed readiness audit engine</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
            <span>In Setup / Draft</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-2">{configuringAssessments}</div>
          <span className="text-[11px] text-slate-500">Subject/component configuration active</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase tracking-wider">
            <span>Master Exam Types</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-600 mt-2">{examTypes.length}</div>
          <span className="text-[11px] text-slate-500">{gradingSchemes.length} grading scales configured</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 bg-white rounded-xl shadow-xs px-4 flex space-x-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('assessments')}
          className={`py-3.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap ${
            activeTab === 'assessments'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Assessments Catalog ({assessments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('results')}
          className={`py-3.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap ${
            activeTab === 'results'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-600" />
          <span>Final Results & Reports</span>
        </button>

        <button
          onClick={() => setActiveTab('exam_types')}
          className={`py-3.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap ${
            activeTab === 'exam_types'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Master Exam Types ({examTypes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('grading')}
          className={`py-3.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap ${
            activeTab === 'grading'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Grading Scales & Bands ({gradingSchemes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('templates')}
          className={`py-3.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap ${
            activeTab === 'templates'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Blueprint Templates ({templates.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`py-3.5 px-3 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center space-x-2 transition-colors whitespace-nowrap ${
            activeTab === 'audit'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Audit & Compliance Log</span>
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="space-y-4">
        {activeTab === 'assessments' && (
          <AssessmentListTable
            assessments={assessments}
            session={session}
            onView={handleViewAssessment}
            onEdit={handleEditAssessment}
            onLock={handleLockAssessment}
            onUnlock={handleOpenUnlock}
            onDuplicate={handleOpenDuplicate}
            onDelete={handleDeleteAssessment}
            onOpenOperations={() => {
              if (onNavigate) {
                onNavigate('/exam-operations');
              } else {
                addToast('Open "Exam Operations" from the sidebar to manage scheduling & halls.', 'info');
              }
            }}
            onOpenMarks={() => {
              if (onNavigate) {
                onNavigate('/marks-entry');
              } else {
                addToast('Open "Marks & Grading" from the sidebar to enter or review marks.', 'info');
              }
            }}
            onCreateNew={() => {
              setAssessmentToEdit(null);
              setIsWizardOpen(true);
            }}
          />
        )}

        {activeTab === 'results' && (
          <ResultDashboard
            session={session}
          />
        )}

        {activeTab === 'exam_types' && (
          <ExamTypeList
            examTypes={examTypes}
            session={session}
            onCreateNew={() => {
              setExamTypeToEdit(null);
              setIsExamTypeModalOpen(true);
            }}
            onEdit={(et) => {
              setExamTypeToEdit(et);
              setIsExamTypeModalOpen(true);
            }}
            onRefresh={loadData}
          />
        )}

        {activeTab === 'grading' && (
          <GradingSchemeList
            schemes={gradingSchemes}
            session={session}
            onCreateNew={() => {
              setSchemeToEdit(null);
              setIsGradingModalOpen(true);
            }}
            onEdit={(s) => {
              setSchemeToEdit(s);
              setIsGradingModalOpen(true);
            }}
            onRefresh={loadData}
          />
        )}

        {activeTab === 'templates' && (
          <AssessmentTemplateList
            templates={templates}
            session={session}
            onInstantiate={(tpl) => {
              setAssessmentToEdit(null);
              setIsWizardOpen(true);
            }}
            onRefresh={loadData}
          />
        )}

        {activeTab === 'audit' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Examination Architecture — Immutable Audit Trail
              </h3>
              <span className="text-xs text-slate-500">Last 30 events</span>
            </div>

            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-6 text-center border border-dashed rounded-lg">
                No examination setup audit events recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 hover:bg-slate-50 transition-colors text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-purple-700">[{log.entityType}]</span>
                        <span className="font-semibold text-slate-800">{log.action}</span>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-600 font-medium">{log.actorName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {log.actorRole}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-1">{log.changesSummary || log.entityName || 'Examination lifecycle change'}</p>
                    </div>

                    <span className="text-[11px] text-slate-400 font-mono shrink-0">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Wizard Modal */}
      <AssessmentSetupWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        assessmentToEdit={assessmentToEdit}
        session={session}
        onSuccess={(saved) => {
          loadData();
          setSelectedAssessment(saved);
          setIsDetailModalOpen(true);
        }}
      />

      {/* Exam Type Modal */}
      <ExamTypeModal
        isOpen={isExamTypeModalOpen}
        onClose={() => setIsExamTypeModalOpen(false)}
        examTypeToEdit={examTypeToEdit}
        session={session}
        onSuccess={() => loadData()}
      />

      {/* Grading Scheme Modal */}
      <GradingSchemeModal
        isOpen={isGradingModalOpen}
        onClose={() => setIsGradingModalOpen(false)}
        schemeToEdit={schemeToEdit}
        session={session}
        onSuccess={() => loadData()}
      />

      {/* Assessment Detail Drawer/Modal */}
      <AssessmentDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        assessment={selectedAssessment}
        session={session}
        onLock={(updated) => {
          setSelectedAssessment(updated);
          loadData();
        }}
        onUnlock={(updated) => {
          setSelectedAssessment(updated);
          setIsDetailModalOpen(false);
          setIsUnlockModalOpen(true);
        }}
        onEdit={(updated) => {
          setIsDetailModalOpen(false);
          handleEditAssessment(updated);
        }}
        onDuplicate={(updated) => {
          setIsDetailModalOpen(false);
          handleOpenDuplicate(updated);
        }}
      />

      {/* Unlock Justification Modal */}
      <AssessmentUnlockModal
        isOpen={isUnlockModalOpen}
        onClose={() => setIsUnlockModalOpen(false)}
        assessment={selectedAssessment}
        session={session}
        onSuccess={(unlocked) => {
          setSelectedAssessment(unlocked);
          loadData();
        }}
      />

      {/* Duplicate Assessment Modal */}
      <AssessmentDuplicateModal
        isOpen={isDuplicateModalOpen}
        onClose={() => setIsDuplicateModalOpen(false)}
        assessment={selectedAssessment}
        session={session}
        onSuccess={(duplicated) => {
          loadData();
          setSelectedAssessment(duplicated);
          setIsDetailModalOpen(true);
        }}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Draft Assessment</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete draft assessment <span className="font-semibold text-slate-900">&quot;{deleteTarget.name}&quot;</span>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteAssessment}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Delete Assessment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
