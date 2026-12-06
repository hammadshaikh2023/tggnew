import React from 'react';
import { X, AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { LearningLesson, LearningCourse } from '../../../types/lms';

interface PublishConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  lesson: LearningLesson;
  course: LearningCourse;
}

export const PublishConfirmModal: React.FC<PublishConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  lesson,
  course,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Confirm Lesson Publication</h3>
              <p className="text-[11px] text-slate-500">Curricular verification checklist</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Target Course:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{course.courseCode} — {course.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Class & Section:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{course.className || 'All Sections'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Lesson ID & Title:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                {lesson.lessonNumber}: {lesson.title}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Audience Scope:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">Enrolled Students & Guardians</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Attached Digital Content:</span>
              <span className="font-mono font-bold">{lesson.contentReferences.length} Item(s)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Formative Activities:</span>
              <span className="font-mono font-bold">{lesson.activityReferences.length} Task(s)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Publication Timestamp:</span>
              <span className="font-mono">{new Date().toLocaleString()}</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Once published, this lesson becomes live for enrolled students. Subsequent content modifications will automatically create tracked version records (v2, v3) in the canonical audit ledger.
          </p>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="px-4 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Confirm & Publish</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
