import React, { useState } from 'react';
import { X, FileText, Globe, Video, FileDown } from 'lucide-react';
import { LearningLesson, LearningContentType } from '../../../types/lms';
import { lmsContentService } from '../../../services/lms/lmsContentService';
import { UserSession } from '../../../types/auth';

interface CreateContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  courseId: string;
  lessons: LearningLesson[];
  session: UserSession;
}

export const CreateContentModal: React.FC<CreateContentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  courseId,
  lessons,
  session,
}) => {
  const [selectedLessonId, setSelectedLessonId] = useState(lessons[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState<LearningContentType>('PDF');
  const [urlOrRef, setUrlOrRef] = useState('');
  const [durationMinutes, setDurationMinutes] = useState<number | undefined>(undefined);
  const [availableOffline, setAvailableOffline] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim() || !selectedLessonId) return;

    const lesson = lessons.find((l) => l.id === selectedLessonId);
    if (!lesson) return;

    try {
      const isExternal = contentType === 'EXTERNAL_LINK' || contentType === 'INTERACTIVE_REFERENCE';

      lmsContentService.createContentItem(
        {
          organizationId: session.organizationId || 'org-main',
          campusId: session.campusId || 'campus-main',
          courseId,
          moduleId: lesson.moduleId,
          lessonId: lesson.id,
          title: title.trim(),
          description: description.trim(),
          contentType,
          externalUrl: isExternal ? urlOrRef.trim() : undefined,
          fileReference: !isExternal ? urlOrRef.trim() || 'https://assets.thegreatgarden.edu/documents/sample-guide.pdf' : undefined,
          durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
          author: session.fullName || 'Lead Instructor',
          visibility: 'ENROLLED_ONLY',
          status: 'PUBLISHED',
          availableOffline,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create learning content item.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 overflow-y-auto backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col my-8">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Attach Learning Content</h3>
              <p className="text-[11px] text-slate-500">Add digital resource, video, simulation or reading</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Lesson Target <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lessonNumber}: {l.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Content Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={contentType}
                onChange={(e) => setContentType(e.target.value as LearningContentType)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold"
              >
                <option value="PDF">PDF Document</option>
                <option value="DOCUMENT">Document (DOC/DOCX)</option>
                <option value="PRESENTATION">Presentation (PPTX)</option>
                <option value="VIDEO">Video Lecture / Clip</option>
                <option value="AUDIO">Audio / Pronunciation</option>
                <option value="IMAGE">High-Res Diagram / Image</option>
                <option value="EXTERNAL_LINK">Secure External URL (HTTPS)</option>
                <option value="INTERACTIVE_REFERENCE">HTML5 Interactive Lab</option>
                <option value="FILE_DOWNLOAD">Downloadable Archive / Data</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Duration (Mins, Optional)
              </label>
              <input
                type="number"
                min={1}
                placeholder="e.g. 15"
                value={durationMinutes || ''}
                onChange={(e) => setDurationMinutes(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Resource Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Laboratory Handout: Spectrophotometer Calibration"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Resource Description
            </label>
            <textarea
              rows={2}
              placeholder="Summary of contents or instructions for student reading..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {contentType === 'EXTERNAL_LINK' || contentType === 'INTERACTIVE_REFERENCE'
                ? 'External HTTPS URL *'
                : 'Storage Reference / File URL'}
            </label>
            <input
              type="text"
              placeholder={
                contentType === 'EXTERNAL_LINK' || contentType === 'INTERACTIVE_REFERENCE'
                  ? 'https://approved-learning-platform.edu/resource'
                  : 'https://assets.thegreatgarden.edu/documents/notes.pdf'
              }
              value={urlOrRef}
              onChange={(e) => setUrlOrRef(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Security note: All external resources are audited for strict HTTPS validation.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={availableOffline}
                onChange={(e) => setAvailableOffline(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Enable Offline Learning Pack Caching</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-xs cursor-pointer"
              >
                Attach Content
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
