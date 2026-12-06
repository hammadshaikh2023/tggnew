/**
 * The Great Garden School OS - Assessment Duplicate Modal (Phase 11A)
 * Clones existing assessment structures, subject configurations, and components into next terms or years.
 */

import React, { useState } from 'react';
import { X, Copy, Calendar, AlertCircle } from 'lucide-react';
import { AssessmentModel } from '../../types/exam';
import { UserSession } from '../../types/auth';
import { assessmentService } from '../../services/exams/assessmentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { useToast } from '../ui/Toast';

interface AssessmentDuplicateModalProps {
  isOpen: boolean;
  onClose: () => void;
  assessment: AssessmentModel | null;
  session: UserSession;
  onSuccess: (duplicated: AssessmentModel) => void;
}

export const AssessmentDuplicateModal: React.FC<AssessmentDuplicateModalProps> = ({
  isOpen,
  onClose,
  assessment,
  session,
  onSuccess,
}) => {
  const { addToast } = useToast();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [termId, setTermId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  const academicYears = academicYearService.getAcademicYears(session);

  React.useEffect(() => {
    if (assessment) {
      setName(`${assessment.name} (Next Cycle)`);
      setCode(`${assessment.code}_V2`);
      setAcademicYearId(assessment.academicYearId);
      setTermId(assessment.termId || '');
      setStartDate(assessment.startDate);
      setEndDate(assessment.endDate);
      setError(null);
    }
  }, [assessment, isOpen]);

  if (!isOpen || !assessment) return null;

  const currentYearObj = academicYears.find((y) => y.id === academicYearId);
  const terms = currentYearObj?.terms || [];

  const handleDuplicate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Assessment name is required.');
      return;
    }
    if (!code.trim()) {
      setError('Official code is required.');
      return;
    }

    try {
      const selectedYear = academicYears.find((y) => y.id === academicYearId);
      const selectedTerm = terms.find((t) => t.id === termId);

      const duplicated = assessmentService.duplicateAssessment(
        assessment.id,
        {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          academicYearId,
          academicYearName: selectedYear?.name,
          termId: termId || undefined,
          termName: selectedTerm?.name,
          startDate,
          endDate,
        },
        session
      );

      addToast(`Assessment duplicated successfully as "${duplicated.name}".`, 'success');
      onSuccess(duplicated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to duplicate assessment.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-600/30 border border-purple-400/40 rounded-lg text-purple-300">
              <Copy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight">Duplicate Assessment</h2>
              <p className="text-xs text-slate-300">Clone full structure, subjects & components</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleDuplicate} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              New Assessment Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
              New Official Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 text-sm uppercase font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Academic Year
              </label>
              <select
                value={academicYearId}
                onChange={(e) => {
                  setAcademicYearId(e.target.value);
                  setTermId('');
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Term / Semester
              </label>
              <select
                value={termId}
                onChange={(e) => setTermId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="">No specific term</option>
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          </div>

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
              <Copy className="w-4 h-4" />
              <span>Duplicate as Draft</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
