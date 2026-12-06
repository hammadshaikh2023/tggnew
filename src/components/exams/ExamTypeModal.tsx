/**
 * The Great Garden School OS - Exam Type Modal (Phase 11A)
 * Create and edit master exam types with validation and defaults.
 */

import React, { useState, useEffect } from 'react';
import { X, Save, AlertCircle, Clock, Award, ShieldAlert } from 'lucide-react';
import {
  ExamType,
  ExamCategory,
  AssessmentNature,
  GradingMethod,
  CreateExamTypePayload,
  UpdateExamTypePayload,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { examTypeService } from '../../services/exams/examTypeService';
import { useToast } from '../ui/Toast';

interface ExamTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  examTypeToEdit?: ExamType | null;
  session: UserSession;
  onSuccess: (saved: ExamType) => void;
}

export const ExamTypeModal: React.FC<ExamTypeModalProps> = ({
  isOpen,
  onClose,
  examTypeToEdit,
  session,
  onSuccess,
}) => {
  const { addToast } = useToast();
  const isEditing = Boolean(examTypeToEdit);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ExamCategory>('SUMMATIVE');
  const [assessmentNature, setAssessmentNature] = useState<AssessmentNature>('EXAM');
  const [defaultDuration, setDefaultDuration] = useState<number>(90);
  const [defaultMaximumMarks, setDefaultMaximumMarks] = useState<number>(100);
  const [defaultPassingMarks, setDefaultPassingMarks] = useState<number>(40);
  const [defaultGradingMethod, setDefaultGradingMethod] = useState<GradingMethod>('LETTER_GRADE');
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (examTypeToEdit) {
      setName(examTypeToEdit.name);
      setCode(examTypeToEdit.code);
      setDescription(examTypeToEdit.description || '');
      setCategory(examTypeToEdit.category);
      setAssessmentNature(examTypeToEdit.assessmentNature);
      setDefaultDuration(examTypeToEdit.defaultDuration);
      setDefaultMaximumMarks(examTypeToEdit.defaultMaximumMarks);
      setDefaultPassingMarks(examTypeToEdit.defaultPassingMarks);
      setDefaultGradingMethod(examTypeToEdit.defaultGradingMethod);
      setDisplayOrder(examTypeToEdit.displayOrder);
      setStatus(examTypeToEdit.status);
    } else {
      setName('');
      setCode('');
      setDescription('');
      setCategory('SUMMATIVE');
      setAssessmentNature('EXAM');
      setDefaultDuration(90);
      setDefaultMaximumMarks(100);
      setDefaultPassingMarks(40);
      setDefaultGradingMethod('LETTER_GRADE');
      setDisplayOrder(1);
      setStatus('active');
    }
    setError(null);
  }, [examTypeToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Exam Type Name is required.');
      return;
    }
    if (!code.trim()) {
      setError('Exam Type Code is required.');
      return;
    }
    if (defaultPassingMarks > defaultMaximumMarks) {
      setError('Passing marks cannot exceed maximum marks.');
      return;
    }

    try {
      if (isEditing && examTypeToEdit) {
        const payload: UpdateExamTypePayload = {
          name,
          code,
          description,
          category,
          assessmentNature,
          defaultDuration: Number(defaultDuration),
          defaultMaximumMarks: Number(defaultMaximumMarks),
          defaultPassingMarks: Number(defaultPassingMarks),
          defaultGradingMethod,
          displayOrder: Number(displayOrder),
          status,
        };
        const updated = examTypeService.updateExamType(examTypeToEdit.id, payload, session);
        addToast(`Exam type "${updated.name}" updated successfully.`, 'success');
        onSuccess(updated);
      } else {
        const payload: CreateExamTypePayload = {
          name,
          code,
          description,
          category,
          assessmentNature,
          defaultDuration: Number(defaultDuration),
          defaultMaximumMarks: Number(defaultMaximumMarks),
          defaultPassingMarks: Number(defaultPassingMarks),
          defaultGradingMethod,
          displayOrder: Number(displayOrder),
        };
        const created = examTypeService.createExamType(payload, session);
        addToast(`Exam type "${created.name}" created successfully.`, 'success');
        onSuccess(created);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'An error occurred while saving.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-600/30 border border-purple-400/40 rounded-lg text-purple-300">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                {isEditing ? 'Edit Exam Type' : 'Create Master Exam Type'}
              </h2>
              <p className="text-xs text-slate-300">
                Phase 11A — Canonical assessment classification and duration rules
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-sm text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {examTypeToEdit?.isSystemDefined && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center space-x-2 text-xs text-amber-800">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                This is a System-Defined Master Exam Type. Core structural identifiers are protected.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Exam Type Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Mid-Term Examination"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Official Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g., MIDTERM"
                disabled={examTypeToEdit?.isSystemDefined}
                className="w-full px-3 py-2 text-sm uppercase font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 disabled:bg-slate-100"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              Description & Purpose
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Educational scope, syllabus coverage, and institutional guidelines..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Pedagogical Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExamCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="SUMMATIVE">SUMMATIVE (Major Term/Annual Outcome)</option>
                <option value="FORMATIVE">FORMATIVE (Continuous Learning Benchmark)</option>
                <option value="PRACTICAL">PRACTICAL (Hands-on Lab & Application)</option>
                <option value="ORAL">ORAL (Speaking & Viva Voce)</option>
                <option value="PROJECT">PROJECT (Inquiry & Capstone Artifact)</option>
                <option value="DIAGNOSTIC">DIAGNOSTIC (Baseline Aptitude & Placement)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Assessment Nature
              </label>
              <select
                value={assessmentNature}
                onChange={(e) => setAssessmentNature(e.target.value as AssessmentNature)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="EXAM">Formal Examination Paper</option>
                <option value="TEST">Classroom Period Test</option>
                <option value="QUIZ">Short Concept Quiz</option>
                <option value="PRACTICAL">Lab Experiment Execution</option>
                <option value="ORAL">Oral Defense / Interview</option>
                <option value="PROJECT">Project Milestone Evaluation</option>
                <option value="ASSIGNMENT">Graded Coursework Assignment</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1 flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>Default Duration</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={defaultDuration}
                  onChange={(e) => setDefaultDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 pr-12 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
                <span className="absolute right-3 top-2 text-xs text-slate-500">mins</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Default Max Marks
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={defaultMaximumMarks}
                onChange={(e) => setDefaultMaximumMarks(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Default Passing Marks
              </label>
              <input
                type="number"
                min={0}
                max={defaultMaximumMarks}
                value={defaultPassingMarks}
                onChange={(e) => setDefaultPassingMarks(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Default Grading Method
              </label>
              <select
                value={defaultGradingMethod}
                onChange={(e) => setDefaultGradingMethod(e.target.value as GradingMethod)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="LETTER_GRADE">Letter Grade (A*–U)</option>
                <option value="GPA">GPA Scale (4.0)</option>
                <option value="PERCENTAGE">Percentage Only (%)</option>
                <option value="MARKS_ONLY">Raw Marks Only</option>
                <option value="PASS_FAIL">Competency Pass/Fail</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Display Order
              </label>
              <input
                type="number"
                min={1}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center space-x-2 transition-colors shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Save Changes' : 'Create Exam Type'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
