import React, { useState } from 'react';
import { X, BookOpen, Link as LinkIcon } from 'lucide-react';
import { CourseModule } from '../../../types/lms';
import { lmsCourseService } from '../../../services/lms/lmsCourseService';
import { UserSession } from '../../../types/auth';

interface CreateLessonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  courseId: string;
  modules: CourseModule[];
  session: UserSession;
}

export const CreateLessonModal: React.FC<CreateLessonModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  courseId,
  modules,
  session,
}) => {
  const [selectedModuleId, setSelectedModuleId] = useState(modules[0]?.id || '');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [teacherInstructions, setTeacherInstructions] = useState('');
  const [studentInstructions, setStudentInstructions] = useState('');
  const [objectiveInput, setObjectiveInput] = useState('');
  const [homeworkRef, setHomeworkRef] = useState('');
  const [assessmentRef, setAssessmentRef] = useState('');
  const [libraryRef, setLibraryRef] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !selectedModuleId) return;

    const newLesson = lmsCourseService.createLesson(
      {
        organizationId: session.organizationId || 'org-main',
        campusId: session.campusId || 'campus-main',
        courseId,
        moduleId: selectedModuleId,
        title: title.trim(),
        summary: summary.trim(),
        learningObjectives: objectiveInput.trim() ? [objectiveInput.trim()] : ['Master core lesson competencies'],
        teacherInstructions: teacherInstructions.trim() || undefined,
        studentInstructions: studentInstructions.trim() || undefined,
        estimatedMinutes: Number(estimatedMinutes) || 45,
        scheduledDate,
        contentReferences: [],
        activityReferences: [],
        prerequisites: [],
        status: publishImmediately ? 'PUBLISHED' : 'DRAFT',
        visibility: 'ENROLLED',
        publishedAt: publishImmediately ? new Date().toISOString() : undefined,
        homeworkReferenceId: homeworkRef.trim() || undefined,
        assessmentReferenceId: assessmentRef.trim() || undefined,
        digitalLibraryResourceId: libraryRef.trim() || undefined,
        createdBy: session.fullName,
      },
      session
    );

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 overflow-y-auto backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col my-8">
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Author Instructional Lesson</h2>
              <p className="text-xs text-slate-500">Create instructional delivery unit with objectives and cross-system links.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Curricular Module / Unit <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={selectedModuleId}
                onChange={(e) => setSelectedModuleId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Estimated Duration (Minutes)
              </label>
              <input
                type="number"
                min={10}
                max={180}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Lesson Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Lesson 2.1: The Mechanics of Glycolysis & Substrate Phosphorylation"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Instructional Summary & Key Concepts
            </label>
            <textarea
              rows={2}
              placeholder="Core concepts, key vocabulary, and conceptual takeaway..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Teacher Notes / Lab Safety
              </label>
              <textarea
                rows={2}
                placeholder="Facilitation tips, lab materials, pacing suggestions..."
                value={teacherInstructions}
                onChange={(e) => setTeacherInstructions(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Student Instructions
              </label>
              <textarea
                rows={2}
                placeholder="Steps for students (e.g. read pages 112-118, run simulation)..."
                value={studentInstructions}
                onChange={(e) => setStudentInstructions(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Specific Learning Objective
            </label>
            <input
              type="text"
              placeholder="e.g. Trace net ATP and NADH yield from glucose split into pyruvate"
              value={objectiveInput}
              onChange={(e) => setObjectiveInput(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          {/* Cross Domain Integration Links */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <LinkIcon className="w-3.5 h-3.5 text-indigo-500" />
              <span>Cross-System Domain References (Non-Duplicating)</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Phase 11A Homework ID</label>
                <input
                  type="text"
                  placeholder="e.g. hw-sci-04"
                  value={homeworkRef}
                  onChange={(e) => setHomeworkRef(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Phase 12A Assessment ID</label>
                <input
                  type="text"
                  placeholder="e.g. asm-quiz-02"
                  value={assessmentRef}
                  onChange={(e) => setAssessmentRef(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Phase 14 Library E-Resource</label>
                <input
                  type="text"
                  placeholder="e.g. lib-ebk-442"
                  value={libraryRef}
                  onChange={(e) => setLibraryRef(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={publishImmediately}
                onChange={(e) => setPublishImmediately(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Publish Immediately for Student Roster</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Create Lesson
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
