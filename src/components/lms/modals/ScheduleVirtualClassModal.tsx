import React, { useState } from 'react';
import { X, Video, Shield } from 'lucide-react';
import { LearningCourse, LearningLesson, MeetingProvider } from '../../../types/lms';
import { lmsVirtualClassroomService } from '../../../services/lms/lmsVirtualClassroomService';
import { UserSession } from '../../../types/auth';

interface ScheduleVirtualClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  courses: LearningCourse[];
  lessons: LearningLesson[];
  session: UserSession;
}

export const ScheduleVirtualClassModal: React.FC<ScheduleVirtualClassModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  courses,
  lessons,
  session,
}) => {
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || '');
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [title, setTitle] = useState('');
  const [scheduledStart, setScheduledStart] = useState(
    new Date(Date.now() + 3600000).toISOString().slice(0, 16)
  );
  const [scheduledEnd, setScheduledEnd] = useState(
    new Date(Date.now() + 7200000).toISOString().slice(0, 16)
  );
  const [meetingProvider, setMeetingProvider] = useState<MeetingProvider>('INTERNAL_SECURE_MEET');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !selectedCourseId) return;

    const course = courses.find((c) => c.id === selectedCourseId);
    if (!course) return;

    const lesson = lessons.find((l) => l.id === selectedLessonId);
    const meetingRef = lmsVirtualClassroomService.generateMeetingReference(
      meetingProvider,
      course.id,
      title.trim()
    );

    lmsVirtualClassroomService.scheduleSession(
      {
        organizationId: session.organizationId || 'org-main',
        campusId: session.campusId || 'campus-main',
        courseId: course.id,
        courseTitle: course.title,
        lessonId: lesson?.id,
        lessonTitle: lesson?.title,
        teacherId: session.userId || 'tch-001',
        teacherName: session.fullName || 'Lead Instructor',
        title: title.trim(),
        scheduledStart,
        scheduledEnd,
        meetingProvider,
        meetingReference: meetingRef,
      },
      session
    );

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Schedule Virtual Classroom</h3>
              <p className="text-[11px] text-slate-500">Live online interactive learning session</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Course Target <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Associated Lesson (Optional)
            </label>
            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
            >
              <option value="">None / Standalone Virtual Review</option>
              {lessons
                .filter((l) => !selectedCourseId || l.courseId === selectedCourseId)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lessonNumber}: {l.title}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Session Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Live Lab: Microscope Slide Preparation & Stomata Count"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Scheduled Start <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Scheduled End <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledEnd}
                onChange={(e) => setScheduledEnd(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Meeting Provider Adapter
            </label>
            <select
              value={meetingProvider}
              onChange={(e) => setMeetingProvider(e.target.value as MeetingProvider)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold"
            >
              <option value="INTERNAL_SECURE_MEET">The Great Garden Secure WebRTC Classroom</option>
              <option value="GOOGLE_MEET_REF">Google Meet Workspace Reference</option>
              <option value="TEAMS_REF">Microsoft Teams Education Reference</option>
              <option value="ZOOM_REF">Zoom Institutional Room Reference</option>
            </select>
          </div>

          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-start gap-2">
            <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
              Provider abstraction keeps meeting host tokens and credentials securely server-side. Enrolled students will receive authorized join links at class start.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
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
              Schedule Session
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
