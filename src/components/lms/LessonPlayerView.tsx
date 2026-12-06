import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Circle,
  FileText,
  Video,
  Download,
  ExternalLink,
  HelpCircle,
  Award,
  BookOpen,
  MessageSquare,
  Clock,
  Layers,
  Sparkles,
  Link as LinkIcon,
} from 'lucide-react';
import {
  LearningCourse,
  CourseModule,
  LearningLesson,
  LearningContentItem,
  LearningActivity,
  StudentLearningProgress,
  LMSQuiz,
} from '../../types/lms';
import { lmsProgressService } from '../../services/lms/lmsProgressService';
import { lmsContentService } from '../../services/lms/lmsContentService';
import { lmsActivityService } from '../../services/lms/lmsActivityService';
import { UserSession } from '../../types/auth';

interface LessonPlayerViewProps {
  course: LearningCourse;
  modules: CourseModule[];
  lessons: LearningLesson[];
  activeLessonId: string;
  onSelectLesson: (lessonId: string) => void;
  onBackToCourse: () => void;
  session: UserSession;
  onOpenQuiz: (quiz: LMSQuiz) => void;
}

export const LessonPlayerView: React.FC<LessonPlayerViewProps> = ({
  course,
  modules,
  lessons,
  activeLessonId,
  onSelectLesson,
  onBackToCourse,
  session,
  onOpenQuiz,
}) => {
  const currentLesson = lessons.find((l) => l.id === activeLessonId) || lessons[0];
  const lessonContents = currentLesson
    ? lmsContentService.getContentByLesson(currentLesson.id)
    : [];
  const lessonActivities = currentLesson
    ? lmsActivityService.getActivitiesByLesson(currentLesson.id)
    : [];

  const studentId = session.userId || 'stu-001';
  const progress = lmsProgressService.getStudentProgress(course.id, studentId);
  const isCompleted = currentLesson ? progress.completedLessonIds.includes(currentLesson.id) : false;

  // Ordered list of lessons across modules
  const allOrderedLessons: LearningLesson[] = [];
  modules.forEach((mod) => {
    const modLessons = lessons.filter((l) => l.moduleId === mod.id);
    allOrderedLessons.push(...modLessons);
  });

  const currentIndex = allOrderedLessons.findIndex((l) => l.id === currentLesson?.id);
  const prevLesson = currentIndex > 0 ? allOrderedLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < allOrderedLessons.length - 1 ? allOrderedLessons[currentIndex + 1] : null;

  const handleToggleComplete = () => {
    if (!currentLesson) return;
    lmsProgressService.markLessonComplete(course.id, studentId, currentLesson.id);
  };

  const handleContentInteraction = (content: LearningContentItem) => {
    lmsProgressService.markContentComplete(course.id, studentId, content.id);
  };

  if (!currentLesson) {
    return (
      <div className="w-full p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <p className="text-sm text-slate-500 mb-4">No published lessons available for this course.</p>
        <button
          onClick={onBackToCourse}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
        >
          Return to Course Hub
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col min-h-[calc(100vh-140px)] bg-slate-50 dark:bg-slate-950">
      {/* Top Learning Bar */}
      <header className="px-6 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBackToCourse}
            className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors shrink-0 cursor-pointer"
            title="Exit Lesson Player"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 font-mono block">
              {course.courseCode} &middot; {course.title}
            </span>
            <h1 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {currentLesson.lessonNumber}: {currentLesson.title}
            </h1>
          </div>
        </div>

        {/* Progress & Next/Prev Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2">
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-semibold">Course Progress</span>
              <span className="text-xs font-bold font-mono text-slate-800 dark:text-slate-200">
                {progress.overallCompletionPercentage}% Complete
              </span>
            </div>
            <div className="w-20 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${progress.overallCompletionPercentage}%` }}
              />
            </div>
          </div>

          <button
            onClick={handleToggleComplete}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isCompleted
                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
          </button>
        </div>
      </header>

      {/* 3-Panel Desktop Layout / Single Column Mobile */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden">
        {/* PANEL 1: Left Module & Lesson Navigation (3 cols) */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto max-h-[calc(100vh-140px)] p-4 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span>Syllabus Pacing</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {allOrderedLessons.length} Lessons
            </span>
          </div>

          <div className="space-y-4">
            {modules.map((mod) => {
              const modLessons = lessons.filter((l) => l.moduleId === mod.id);
              return (
                <div key={mod.id} className="space-y-1.5">
                  <div className="px-2 py-1 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 block truncate">
                      {mod.title}
                    </span>
                  </div>
                  <div className="space-y-1 pl-1">
                    {modLessons.map((l) => {
                      const isActive = l.id === currentLesson.id;
                      const isLCompleted = progress.completedLessonIds.includes(l.id);
                      return (
                        <button
                          key={l.id}
                          onClick={() => onSelectLesson(l.id)}
                          className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-950 dark:text-indigo-200 font-bold border border-indigo-200 dark:border-indigo-800'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isLCompleted ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                            )}
                            <span className="truncate">{l.title}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {l.estimatedMinutes}m
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* PANEL 2: Center Primary Lesson Content (6 cols) */}
        <main className="lg:col-span-6 p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
          {/* Main Lesson Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-mono font-bold border border-indigo-200 dark:border-indigo-800">
                  {currentLesson.lessonNumber}
                </span>
                <span className="text-slate-400">&bull;</span>
                <span className="text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{currentLesson.estimatedMinutes} Minutes</span>
                </span>
                <span className="text-slate-400">&bull;</span>
                <span className="text-slate-500">Version {currentLesson.version}</span>
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white leading-tight">
                {currentLesson.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {currentLesson.summary}
              </p>
            </div>

            {/* Learning Objectives Box */}
            {currentLesson.learningObjectives && currentLesson.learningObjectives.length > 0 && (
              <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/60 space-y-2">
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Instructional Learning Objectives</span>
                </span>
                <ul className="space-y-1 text-xs text-indigo-950 dark:text-indigo-200 list-disc list-inside">
                  {currentLesson.learningObjectives.map((obj, i) => (
                    <li key={i}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Student Instructions */}
            {currentLesson.studentInstructions && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Student Action & Reading Guide
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed">
                  {currentLesson.studentInstructions}
                </p>
              </div>
            )}

            {/* Attached Digital Content / Readings */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-500" />
                <span>Digital Learning Materials & Resources ({lessonContents.length})</span>
              </span>

              {lessonContents.length === 0 ? (
                <p className="text-xs text-slate-500 p-3 bg-slate-50 dark:bg-slate-800/30 rounded-xl">
                  No digital files attached to this lesson. Review teacher notes above.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {lessonContents.map((cnt) => (
                    <div
                      key={cnt.id}
                      onClick={() => handleContentInteraction(cnt)}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          {cnt.contentType === 'VIDEO' ? (
                            <Video className="w-4 h-4" />
                          ) : (
                            <FileText className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-900 dark:text-white block truncate">
                            {cnt.title}
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-2">
                            <span>{cnt.contentType}</span>
                            <span>&bull;</span>
                            <span>v{cnt.version}</span>
                            {cnt.durationMinutes && (
                              <>
                                <span>&bull;</span>
                                <span>{cnt.durationMinutes} mins</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {cnt.externalUrl ? (
                          <a
                            href={cnt.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg"
                            title="Open external resource"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : cnt.fileReference ? (
                          <a
                            href={cnt.fileReference}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-lg"
                            title="Download document"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cross-Domain Link Badges */}
            {(currentLesson.homeworkReferenceId || currentLesson.assessmentReferenceId) && (
              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800 space-y-1.5">
                <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-amber-600" />
                  <span>Integrated Academic Assignments</span>
                </span>
                <div className="flex flex-wrap gap-2 text-xs">
                  {currentLesson.homeworkReferenceId && (
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-semibold text-amber-800 dark:text-amber-300">
                      Phase 11A Homework: {currentLesson.homeworkReferenceId}
                    </span>
                  )}
                  {currentLesson.assessmentReferenceId && (
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-semibold text-amber-800 dark:text-amber-300">
                      Phase 12A Assessment: {currentLesson.assessmentReferenceId}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Previous / Next Lesson Navigation Bar */}
          <div className="flex items-center justify-between pt-2">
            {prevLesson ? (
              <button
                onClick={() => onSelectLesson(prevLesson.id)}
                className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="truncate max-w-[140px]">Prev: {prevLesson.title}</span>
              </button>
            ) : (
              <div />
            )}

            {nextLesson ? (
              <button
                onClick={() => onSelectLesson(nextLesson.id)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <span className="truncate max-w-[140px]">Next: {nextLesson.title}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onBackToCourse}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Course Unit Completed</span>
              </button>
            )}
          </div>
        </main>

        {/* PANEL 3: Right Formative Tasks & Teacher Notes (3 cols) */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 overflow-y-auto max-h-[calc(100vh-140px)] p-4 space-y-5">
          {/* Formative Checks */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-emerald-500" />
              <span>Formative Activities ({lessonActivities.length})</span>
            </span>

            {lessonActivities.length === 0 ? (
              <p className="text-xs text-slate-400 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                No interactive activities assigned to this lesson.
              </p>
            ) : (
              <div className="space-y-2.5">
                {lessonActivities.map((act) => {
                  const quiz = act.quizId ? lmsActivityService.getQuizById(act.quizId) : null;
                  return (
                    <div
                      key={act.id}
                      className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-mono">
                          {act.type}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {act.points ? `${act.points} Pts` : 'Ungraded'}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                        {act.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-2">
                        {act.instructions}
                      </p>

                      {quiz && (
                        <button
                          onClick={() => onOpenQuiz(quiz)}
                          className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>Take Formative Quiz</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Teacher Instructions Preview (Visible to Staff) */}
          {currentLesson.teacherInstructions && (
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                <span>Pedagogical Notes</span>
              </span>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {currentLesson.teacherInstructions}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
