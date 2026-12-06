import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  BookOpen,
  Layers,
  FileText,
  HelpCircle,
  MessageSquare,
  Video,
  Calendar,
  CheckCircle2,
  Clock,
  Activity,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Download,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  ChevronRight,
  User,
  Users,
  Play,
  RotateCcw,
  Sliders,
  ExternalLink,
  Lock,
  Eye,
  FileCheck2,
  CheckSquare,
  Award,
  Sparkles,
  Target,
  FileSpreadsheet,
  Radio,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  LearningCourse,
  CourseModule,
  LearningLesson,
  LearningContentItem,
  LearningActivity,
  LMSQuiz,
  LMSQuestion,
  LearningDiscussion,
  DiscussionPost,
  VirtualClassroomSession,
  LessonPlan,
  StudentLearningProgress,
  LMSDataQualityIssue,
  LMSSettings,
  CourseStatus,
} from '../../types/lms';
import {
  lmsCourseService,
  lmsContentService,
  lmsActivityService,
  lmsDiscussionService,
  lmsVirtualClassroomService,
  lmsLessonPlanService,
  lmsProgressService,
  lmsDataQualityService,
  lmsReportsService,
  lmsSearchService,
  lmsOfflineService,
  lmsAnalyticsService,
  lmsIntegrationService,
  LMS_REPORTS_REGISTRY,
} from '../../services/lms';
import { CreateCourseModal } from './modals/CreateCourseModal';
import { CreateModuleModal } from './modals/CreateModuleModal';
import { CreateLessonModal } from './modals/CreateLessonModal';
import { CreateContentModal } from './modals/CreateContentModal';
import { CreateQuizModal } from './modals/CreateQuizModal';
import { TakeQuizModal } from './modals/TakeQuizModal';
import { CreateLessonPlanModal } from './modals/CreateLessonPlanModal';
import { ScheduleVirtualClassModal } from './modals/ScheduleVirtualClassModal';
import { PublishConfirmModal } from './modals/PublishConfirmModal';
import { LessonPlayerView } from './LessonPlayerView';
import { LearningOutcomesTab } from './phase20b/LearningOutcomesTab';
import { RubricsTab } from './phase20b/RubricsTab';
import { FormativeGradebookTab } from './phase20b/FormativeGradebookTab';
import { CompetencyEvidenceTab } from './phase20b/CompetencyEvidenceTab';
import { LearningPortfoliosTab } from './phase20b/LearningPortfoliosTab';
import { AcademicModerationTab } from './phase20b/AcademicModerationTab';
import { LiveSessionsTab } from './phase20c/LiveSessionsTab';

export type LMSTab =
  | 'dashboard'
  | 'courses'
  | 'modules'
  | 'lessons'
  | 'content'
  | 'activities'
  | 'quizzes'
  | 'question-bank'
  | 'discussions'
  | 'lesson-plans'
  | 'calendar'
  | 'virtual-classrooms'
  | 'live-sessions'
  | 'progress'
  | 'outcomes'
  | 'rubrics'
  | 'gradebook'
  | 'evidence'
  | 'portfolios'
  | 'moderation'
  | 'analytics'
  | 'reports'
  | 'alerts'
  | 'settings';

interface LMSHubProps {
  session: UserSession;
  initialTab?: LMSTab;
  onNavigate?: (path: string) => void;
}

export const LMSHub: React.FC<LMSHubProps> = ({
  session,
  initialTab = 'dashboard',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<LMSTab>(initialTab);
  const organizationId = session.organizationId || 'org-main';
  const campusId = session.campusId || 'campus-main';

  // State
  const [courses, setCourses] = useState<LearningCourse[]>([]);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessons, setLessons] = useState<LearningLesson[]>([]);
  const [contentItems, setContentItems] = useState<LearningContentItem[]>([]);
  const [activities, setActivities] = useState<LearningActivity[]>([]);
  const [quizzes, setQuizzes] = useState<LMSQuiz[]>([]);
  const [questions, setQuestions] = useState<LMSQuestion[]>([]);
  const [discussions, setDiscussions] = useState<LearningDiscussion[]>([]);
  const [sessions, setSessions] = useState<VirtualClassroomSession[]>([]);
  const [lessonPlans, setLessonPlans] = useState<LessonPlan[]>([]);
  const [dqIssues, setDqIssues] = useState<LMSDataQualityIssue[]>([]);

  // Selected contexts
  const [selectedCourseId, setSelectedCourseId] = useState<string>('crs-sci-8');
  const [playerLessonId, setPlayerLessonId] = useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals state
  const [isCreateCourseOpen, setIsCreateCourseOpen] = useState(false);
  const [isCreateModuleOpen, setIsCreateModuleOpen] = useState(false);
  const [isCreateLessonOpen, setIsCreateLessonOpen] = useState(false);
  const [isCreateContentOpen, setIsCreateContentOpen] = useState(false);
  const [isCreateQuizOpen, setIsCreateQuizOpen] = useState(false);
  const [isCreatePlanOpen, setIsCreatePlanOpen] = useState(false);
  const [isScheduleClassOpen, setIsScheduleClassOpen] = useState(false);
  const [activeQuizToTake, setActiveQuizToTake] = useState<LMSQuiz | null>(null);
  const [lessonToPublish, setLessonToPublish] = useState<LearningLesson | null>(null);

  // Reports
  const [selectedReportId, setSelectedReportId] = useState('rep-01');

  // Discussion state
  const [activeDiscussionId, setActiveDiscussionId] = useState<string>('disc-501');
  const [discussionReplyText, setDiscussionReplyText] = useState('');

  const loadAllData = () => {
    const cList = lmsCourseService.getCourses(organizationId, campusId);
    setCourses(cList);

    const activeCourse = cList.find((c) => c.id === selectedCourseId) || cList[0];
    if (activeCourse) {
      setModules(lmsCourseService.getModulesByCourse(activeCourse.id));
      setLessons(lmsCourseService.getLessonsByCourse(activeCourse.id));
      setContentItems(lmsContentService.getContentByCourse(activeCourse.id));
      setActivities(lmsActivityService.getActivitiesByCourse(activeCourse.id));
      setQuizzes(lmsActivityService.getQuizzesByCourse(activeCourse.id));
      setDiscussions(lmsDiscussionService.getDiscussionsByCourse(activeCourse.id));
      setSessions(lmsVirtualClassroomService.getSessionsByCourse(activeCourse.id));
    }

    setQuestions(lmsActivityService.getQuestions(organizationId, campusId));
    setLessonPlans(lmsLessonPlanService.getLessonPlans(organizationId, campusId));
    setDqIssues(lmsDataQualityService.scanIssues(organizationId));
  };

  useEffect(() => {
    loadAllData();
  }, [organizationId, campusId, selectedCourseId]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleTabChange = (tabId: LMSTab) => {
    setActiveTab(tabId);
    setPlayerLessonId(null);
    if (onNavigate) {
      onNavigate(`/lms/${tabId}`);
    }
  };

  const handlePublishConfirmed = () => {
    if (!lessonToPublish) return;
    lmsCourseService.publishLesson(lessonToPublish.id, session);
    setLessonToPublish(null);
    loadAllData();
  };

  const handlePostReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discussionReplyText.trim() || !activeDiscussionId) return;

    lmsDiscussionService.addPost(
      {
        discussionId: activeDiscussionId,
        authorId: session.userId || 'usr-reply',
        authorName: session.fullName || 'User Contributor',
        authorRole: session.activeRole.toUpperCase(),
        content: discussionReplyText.trim(),
      },
      session
    );

    setDiscussionReplyText('');
    loadAllData();
  };

  const activeCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];

  // If in Lesson Player view:
  if (playerLessonId && activeCourse) {
    return (
      <LessonPlayerView
        course={activeCourse}
        modules={modules}
        lessons={lessons}
        activeLessonId={playerLessonId}
        onSelectLesson={(lId) => setPlayerLessonId(lId)}
        onBackToCourse={() => setPlayerLessonId(null)}
        session={session}
        onOpenQuiz={(q) => setActiveQuizToTake(q)}
      />
    );
  }

  // KPIs
  const activeCoursesCount = courses.filter((c) => c.status === 'ACTIVE').length;
  const publishedLessonsCount = lessons.filter((l) => l.status === 'PUBLISHED').length;
  const totalContentCount = contentItems.length;
  const totalQuizzesCount = quizzes.length;
  const liveSessionsCount = sessions.filter((s) => s.status === 'LIVE' || s.status === 'SCHEDULED').length;
  const pendingPlansCount = lessonPlans.filter((lp) => lp.status === 'SUBMITTED').length;

  return (
    <div className="w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Primary LMS Header */}
      <header className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-900/20">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Learning Management System (LMS)
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                Phase 20A & 20B Enterprise
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Digital classrooms, learning outcomes, rubrics, formative gradebook, competency evidence & portfolios.
            </p>
          </div>
        </div>

        {/* Global Hub Controls */}
        <div className="flex items-center gap-2">
          {/* Active Course Selector */}
          {courses.length > 0 && (
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 max-w-[220px] truncate"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.courseCode} — {c.title}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={loadAllData}
            title="Refresh Learning State"
            className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => setIsCreateCourseOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Course</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs Bar */}
      <nav className="px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex overflow-x-auto gap-1 text-xs font-semibold shrink-0 select-none no-scrollbar">
        {[
          { id: 'dashboard', label: 'LMS Command Center', icon: Activity },
          { id: 'courses', label: `Courses (${courses.length})`, icon: GraduationCap },
          { id: 'modules', label: `Modules & Units (${modules.length})`, icon: Layers },
          { id: 'lessons', label: `Lessons (${lessons.length})`, icon: BookOpen },
          { id: 'content', label: `Digital Content (${contentItems.length})`, icon: FileText },
          { id: 'activities', label: `Formative Activities (${activities.length})`, icon: Award },
          { id: 'quizzes', label: `Quizzes (${quizzes.length})`, icon: HelpCircle },
          { id: 'question-bank', label: `Question Bank (${questions.length})`, icon: CheckSquare },
          { id: 'discussions', label: `Discussions (${discussions.length})`, icon: MessageSquare },
          { id: 'lesson-plans', label: `Lesson Plans (${lessonPlans.length})`, icon: FileCheck2 },
          { id: 'calendar', label: 'Learning Calendar', icon: Calendar },
          { id: 'virtual-classrooms', label: `Virtual Labs (${sessions.length})`, icon: Video },
          { id: 'live-sessions', label: 'Live Teaching & Operations', icon: Radio },
          { id: 'progress', label: 'Student Progress', icon: CheckCircle2 },
          { id: 'outcomes', label: 'Learning Outcomes', icon: Target },
          { id: 'rubrics', label: 'Rubric Templates', icon: FileCheck2 },
          { id: 'gradebook', label: 'Formative Gradebook', icon: FileSpreadsheet },
          { id: 'evidence', label: 'Competency Evidence', icon: Sparkles },
          { id: 'portfolios', label: 'Student Portfolios', icon: GraduationCap },
          { id: 'moderation', label: 'Academic Moderation', icon: ShieldCheck },
          { id: 'analytics', label: 'Analytics', icon: Sparkles },
          { id: 'reports', label: '30 LMS Reports', icon: Download },
          { id: 'alerts', label: `Integrity Scans (${dqIssues.length})`, icon: ShieldAlert },
          { id: 'settings', label: 'Settings', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id as LMSTab)}
              className={`py-3 px-3 border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Workspace Body */}
      <main className="flex-1 p-6 space-y-6">
        {/* ================================================================= */}
        {/* 1. DASHBOARD / COMMAND CENTER */}
        {/* ================================================================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Operational KPI Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <button
                onClick={() => handleTabChange('courses')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Active Courses</span>
                <span className="text-xl font-extrabold text-indigo-600 font-mono">{activeCoursesCount}</span>
                <span className="text-[10px] text-indigo-500 font-semibold block mt-0.5">Class Cohorts</span>
              </button>
              <button
                onClick={() => handleTabChange('lessons')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Published Lessons</span>
                <span className="text-xl font-extrabold text-emerald-600 font-mono">{publishedLessonsCount}</span>
                <span className="text-[10px] text-emerald-500 font-semibold block mt-0.5">Live Delivery</span>
              </button>
              <button
                onClick={() => handleTabChange('content')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Digital Resources</span>
                <span className="text-xl font-extrabold text-blue-600 font-mono">{totalContentCount}</span>
                <span className="text-[10px] text-blue-500 font-semibold block mt-0.5">PDFs, Labs, Videos</span>
              </button>
              <button
                onClick={() => handleTabChange('quizzes')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Formative Quizzes</span>
                <span className="text-xl font-extrabold text-purple-600 font-mono">{totalQuizzesCount}</span>
                <span className="text-[10px] text-purple-500 font-semibold block mt-0.5">Auto-Graded Checks</span>
              </button>
              <button
                onClick={() => handleTabChange('virtual-classrooms')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Virtual Sessions</span>
                <span className="text-xl font-extrabold text-orange-600 font-mono">{liveSessionsCount}</span>
                <span className="text-[10px] text-orange-500 font-semibold block mt-0.5">Live Laboratories</span>
              </button>
              <button
                onClick={() => handleTabChange('lesson-plans')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Lesson Plans</span>
                <span className="text-xl font-extrabold text-cyan-600 font-mono">{pendingPlansCount}</span>
                <span className="text-[10px] text-cyan-500 font-semibold block mt-0.5">Pedagogical Review</span>
              </button>
            </div>

            {/* Featured Active Course Banner */}
            {activeCourse && (
              <div className="bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white border border-indigo-800/50 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-xs font-bold border border-indigo-400/30">
                      {activeCourse.courseCode}
                    </span>
                    <span className="text-xs text-indigo-200 font-semibold">
                      {activeCourse.gradeName} &middot; {activeCourse.className} &middot; {activeCourse.subjectName}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold tracking-tight">{activeCourse.title}</h2>
                  <p className="text-xs text-indigo-200 leading-relaxed">{activeCourse.description}</p>
                  <p className="text-[11px] text-indigo-300">
                    Lead Instructor: <strong className="text-white">{activeCourse.teacherName}</strong>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                  <button
                    onClick={() => {
                      if (lessons.length > 0) {
                        setPlayerLessonId(lessons[0].id);
                      }
                    }}
                    className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Launch Course Player</span>
                  </button>
                  <button
                    onClick={() => setIsCreateLessonOpen(true)}
                    className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Lesson</span>
                  </button>
                </div>
              </div>
            )}

            {/* Split Grid: Today's Lessons & Formative Quizzes */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Active Course Lessons */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <span>Instructional Lesson Queue</span>
                  </h3>
                  <button
                    onClick={() => handleTabChange('lessons')}
                    className="text-xs text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    View All ({lessons.length}) &rarr;
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lessons.slice(0, 4).map((l) => (
                    <div
                      key={l.id}
                      onClick={() => setPlayerLessonId(l.id)}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-xl cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-[11px] font-bold text-indigo-600">{l.lessonNumber}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                            {l.status}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{l.estimatedMinutes} mins</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{l.title}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {l.status === 'DRAFT' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setLessonToPublish(l);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Formative Assessments */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-purple-500" />
                    <span>Formative Quizzes & Comprehension Checks</span>
                  </h3>
                  <button
                    onClick={() => handleTabChange('quizzes')}
                    className="text-xs text-purple-600 font-bold hover:underline cursor-pointer"
                  >
                    View All ({quizzes.length}) &rarr;
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {quizzes.slice(0, 3).map((q) => (
                    <div key={q.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-[11px] font-bold text-purple-600">{q.quizNumber}</span>
                          <span className="text-[10px] text-slate-400">{q.questionIds.length} Questions</span>
                          <span className="text-[10px] text-slate-400">{q.timeLimitMinutes}m Limit</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{q.title}</p>
                      </div>

                      <button
                        onClick={() => setActiveQuizToTake(q)}
                        className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-bold text-xs rounded-xl border border-indigo-200 dark:border-indigo-800 shrink-0 cursor-pointer transition-colors"
                      >
                        Launch
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 2. COURSES CATALOG */}
        {/* ================================================================= */}
        {activeTab === 'courses' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Instructional Course Spaces</h2>
                <p className="text-xs text-slate-500">Subject-bound digital learning spaces across academic classes.</p>
              </div>
              <button
                onClick={() => setIsCreateCourseOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Course</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs flex flex-col justify-between"
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-lg border border-indigo-200 dark:border-indigo-800">
                        {c.courseCode}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        {c.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{c.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.description}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                      <div className="flex justify-between">
                        <span>Cohort:</span>
                        <strong className="text-slate-800 dark:text-slate-200">{c.gradeName} &bull; {c.className}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Subject:</span>
                        <strong className="text-slate-800 dark:text-slate-200">{c.subjectName}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Lead Instructor:</span>
                        <strong className="text-slate-800 dark:text-slate-200">{c.teacherName}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setSelectedCourseId(c.id);
                        handleTabChange('lessons');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                    >
                      Manage Syllabus
                    </button>
                    <button
                      onClick={() => {
                        setSelectedCourseId(c.id);
                        const courseLessons = lmsCourseService.getLessonsByCourse(c.id);
                        if (courseLessons.length > 0) {
                          setPlayerLessonId(courseLessons[0].id);
                        } else {
                          handleTabChange('lessons');
                        }
                      }}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Enter Course</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 3. MODULES & UNITS */}
        {/* ================================================================= */}
        {activeTab === 'modules' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Curriculum Modules & Units ({activeCourse?.courseCode})
                </h2>
                <p className="text-xs text-slate-500">Sequential unit structure and prerequisite pacing.</p>
              </div>
              <button
                onClick={() => setIsCreateModuleOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add Module</span>
              </button>
            </div>

            <div className="space-y-3">
              {modules.map((m) => {
                const modLessons = lessons.filter((l) => l.moduleId === m.id);
                return (
                  <div
                    key={m.id}
                    className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center">
                          {m.order}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{m.title}</h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {m.visibility}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400">{m.description}</p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                      <span>{modLessons.length} Lesson(s) enrolled</span>
                      <button
                        onClick={() => handleTabChange('lessons')}
                        className="text-indigo-600 font-bold hover:underline"
                      >
                        Inspect Lessons &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 4. LESSONS REGISTER & EDITOR */}
        {/* ================================================================= */}
        {activeTab === 'lessons' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Lesson Register ({activeCourse?.courseCode})
                </h2>
                <p className="text-xs text-slate-500">Instructional delivery units, version history, and publication state.</p>
              </div>
              <button
                onClick={() => setIsCreateLessonOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create Lesson</span>
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Lesson ID</th>
                    <th className="px-4 py-3 font-semibold">Title</th>
                    <th className="px-4 py-3 font-semibold">Duration</th>
                    <th className="px-4 py-3 font-semibold">Version</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Integrations</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lessons.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-bold text-indigo-600">{l.lessonNumber}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{l.title}</td>
                      <td className="px-4 py-3 text-slate-500">{l.estimatedMinutes} mins</td>
                      <td className="px-4 py-3 font-mono">v{l.version}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            l.status === 'PUBLISHED'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] text-slate-500">
                        {l.homeworkReferenceId && <span className="mr-1">HW:{l.homeworkReferenceId}</span>}
                        {l.assessmentReferenceId && <span>ASM:{l.assessmentReferenceId}</span>}
                        {!l.homeworkReferenceId && !l.assessmentReferenceId && '—'}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {l.status === 'DRAFT' && (
                          <button
                            onClick={() => setLessonToPublish(l)}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                          >
                            Publish
                          </button>
                        )}
                        <button
                          onClick={() => setPlayerLessonId(l.id)}
                          className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 font-bold rounded-lg hover:bg-indigo-100 cursor-pointer"
                        >
                          Launch Player
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 5. DIGITAL CONTENT */}
        {/* ================================================================= */}
        {activeTab === 'content' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Digital Learning Content</h2>
                <p className="text-xs text-slate-500">Versioned materials, safe external references, and offline packages.</p>
              </div>
              <button
                onClick={() => setIsCreateContentOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Attach Content</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {contentItems.map((cnt) => (
                <div
                  key={cnt.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono">
                        {cnt.contentType}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">Version {cnt.version}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{cnt.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2">{cnt.description}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold">
                      {cnt.availableOffline ? 'Offline Pack Safe' : 'Online Stream'}
                    </span>
                    {cnt.externalUrl ? (
                      <a
                        href={cnt.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 font-bold flex items-center gap-1 hover:underline"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : cnt.fileReference ? (
                      <a
                        href={cnt.fileReference}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-600 font-bold flex items-center gap-1 hover:underline"
                      >
                        <span>Download</span>
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 6. ACTIVITIES & FORMATIVE CHECKS */}
        {/* ================================================================= */}
        {activeTab === 'activities' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Formative Learning Activities</h2>
                <p className="text-xs text-slate-500">Reflective journals, exit tickets, and check-for-understanding tasks.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activities.map((act) => (
                <div
                  key={act.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-emerald-600">{act.activityNumber}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      {act.type}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{act.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{act.instructions}</p>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <span>Due: {act.availability.dueDate || 'Flexible'}</span>
                    <span className="font-semibold">{act.gradingMode}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 7. QUIZZES */}
        {/* ================================================================= */}
        {activeTab === 'quizzes' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Formative Quizzes</h2>
                <p className="text-xs text-slate-500">Timed checks with deterministic auto-scoring engine.</p>
              </div>
              <button
                onClick={() => setIsCreateQuizOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create Quiz</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {quizzes.map((q) => (
                <div
                  key={q.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-purple-600">{q.quizNumber}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                        {q.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{q.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2">{q.instructions}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 font-mono">
                      {q.questionIds.length} Qs &bull; {q.timeLimitMinutes}m
                    </span>
                    <button
                      onClick={() => setActiveQuizToTake(q)}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Attempt Quiz
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 8. QUESTION BANK */}
        {/* ================================================================= */}
        {activeTab === 'question-bank' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Question Bank Repository</h2>
                <p className="text-xs text-slate-500">Taxonomy-tagged questions, difficulty tiers, and version control.</p>
              </div>
            </div>

            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-600">{q.id}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {q.questionType}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                        {q.difficulty}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">Version {q.version}</span>
                  </div>

                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{q.questionText}</p>

                  {q.choices && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {q.choices.map((ch) => (
                        <div
                          key={ch.id}
                          className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300"
                        >
                          {ch.text}
                        </div>
                      ))}
                    </div>
                  )}

                  {q.explanation && (
                    <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800 italic">
                      Explanation: {q.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 9. DISCUSSIONS */}
        {/* ================================================================= */}
        {activeTab === 'discussions' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Course Discussion Forums</h2>
                <p className="text-xs text-slate-500">Moderated academic forums scoped exclusively to enrolled cohorts.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Forum Topics */}
              <div className="space-y-3">
                {discussions.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => setActiveDiscussionId(d.id)}
                    className={`p-4 rounded-2xl border text-xs cursor-pointer transition-colors ${
                      activeDiscussionId === d.id
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 text-indigo-950 dark:text-indigo-200'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold">{d.topic}</span>
                      <span className="text-[10px] font-mono text-slate-500">{d.postCount} Posts</span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{d.prompt}</p>
                  </div>
                ))}
              </div>

              {/* Active Thread Posts */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {discussions.find((d) => d.id === activeDiscussionId)?.topic || 'Select a Discussion'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {discussions.find((d) => d.id === activeDiscussionId)?.prompt}
                    </p>
                  </div>

                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {lmsDiscussionService.getPosts(activeDiscussionId).map((p) => (
                      <div
                        key={p.id}
                        className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/60 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">{p.authorName}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold">
                              {p.authorRole}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{p.content}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <form onSubmit={handlePostReply} className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Write an academic response or question..."
                    value={discussionReplyText}
                    onChange={(e) => setDiscussionReplyText(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Reply
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 10. LESSON PLANS */}
        {/* ================================================================= */}
        {activeTab === 'lesson-plans' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Curricular Lesson Plans</h2>
                <p className="text-xs text-slate-500">Instructional step breakdown, differentiation notes and coordinator review.</p>
              </div>
              <button
                onClick={() => setIsCreatePlanOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>New Lesson Plan</span>
              </button>
            </div>

            <div className="space-y-4">
              {lessonPlans.map((lp) => (
                <div
                  key={lp.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-bold text-indigo-600">{lp.planNumber}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {lp.status}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">{lp.lessonDate}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{lp.topic}</h3>
                    </div>

                    <div className="text-right text-xs">
                      <span className="text-slate-500 block">Instructor</span>
                      <strong className="text-slate-800 dark:text-slate-200">{lp.teacherName}</strong>
                    </div>
                  </div>

                  {/* Teaching Steps Timeline */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {lp.teachingSteps.map((st) => (
                      <div
                        key={st.step}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-indigo-600">Step {st.step}</span>
                          <span className="font-mono text-slate-400">{st.durationMinutes}m</span>
                        </div>
                        <h4 className="font-semibold text-slate-900 dark:text-white">{st.title}</h4>
                        <p className="text-[11px] text-slate-500">{st.description}</p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <span>Objectives: {lp.learningObjectives.join(', ')}</span>
                    {lp.approvedBy && (
                      <span className="font-semibold text-emerald-600">Approved by {lp.approvedBy}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 11. VIRTUAL CLASSROOM SESSIONS */}
        {/* ================================================================= */}
        {activeTab === 'virtual-classrooms' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Virtual Classroom Sessions</h2>
                <p className="text-xs text-slate-500">Live video laboratories with provider abstraction & recording attachments.</p>
              </div>
              <button
                onClick={() => setIsScheduleClassOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Schedule Session</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-orange-600">{s.sessionNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        s.status === 'LIVE'
                          ? 'bg-rose-500 text-white animate-pulse'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{s.courseTitle}</p>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Provider:</span>
                      <strong className="text-slate-800 dark:text-slate-200">{s.meetingProvider}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Scheduled:</span>
                      <span className="font-mono">{s.scheduledStart.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <a
                      href={s.meetingReference}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Join Room</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* PHASE 20B: LEARNING OUTCOMES */}
        {/* ================================================================= */}
        {activeTab === 'outcomes' && <LearningOutcomesTab session={session} />}

        {/* ================================================================= */}
        {/* PHASE 20B: RUBRICS */}
        {/* ================================================================= */}
        {activeTab === 'rubrics' && <RubricsTab session={session} />}

        {/* ================================================================= */}
        {/* PHASE 20B: FORMATIVE GRADEBOOK */}
        {/* ================================================================= */}
        {activeTab === 'gradebook' && <FormativeGradebookTab session={session} />}

        {/* ================================================================= */}
        {/* PHASE 20B: COMPETENCY EVIDENCE */}
        {/* ================================================================= */}
        {activeTab === 'evidence' && <CompetencyEvidenceTab session={session} />}

        {/* ================================================================= */}
        {/* PHASE 20B: LEARNING PORTFOLIOS */}
        {/* ================================================================= */}
        {activeTab === 'portfolios' && <LearningPortfoliosTab session={session} />}

        {/* ================================================================= */}
        {/* PHASE 20B: ACADEMIC MODERATION */}
        {/* ================================================================= */}
        {activeTab === 'moderation' && <AcademicModerationTab session={session} />}

        {/* ================================================================= */}
        {/* PHASE 20C: LIVE TEACHING & DIGITAL CLASSROOM OPERATIONS */}
        {/* ================================================================= */}
        {activeTab === 'live-sessions' && <LiveSessionsTab currentUser={session} />}

        {/* ================================================================= */}
        {/* 12. 30 LMS REPORTS */}
        {/* ================================================================= */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">30 LMS Analytical & Compliance Reports</h2>
                <p className="text-xs text-slate-500">Enterprise audit registers, completion matrices, and utilization summaries.</p>
              </div>

              <button
                onClick={() => {
                  const csv = lmsReportsService.exportReportCsv(selectedReportId, organizationId, campusId);
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${selectedReportId}-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Report (CSV)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Reports Registry Menu */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1 max-h-[600px] overflow-y-auto">
                {LMS_REPORTS_REGISTRY.map((rep) => (
                  <button
                    key={rep.id}
                    onClick={() => setSelectedReportId(rep.id)}
                    className={`w-full text-left p-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                      selectedReportId === rep.id
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 font-bold border border-indigo-200 dark:border-indigo-800'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="block truncate">{rep.title}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{rep.category}</span>
                  </button>
                ))}
              </div>

              {/* Report Data Output Table */}
              <div className="lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                {(() => {
                  const repMeta = LMS_REPORTS_REGISTRY.find((r) => r.id === selectedReportId);
                  const reportData = lmsReportsService.generateReportData(selectedReportId, organizationId, campusId);

                  return (
                    <>
                      <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                        <span className="text-xs font-mono font-bold text-indigo-600">{repMeta?.code}</span>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{repMeta?.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{repMeta?.description}</p>
                      </div>

                      <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800 sticky top-0">
                            <tr>
                              {reportData.headers.map((h, i) => (
                                <th key={i} className="px-3.5 py-2.5 font-semibold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {reportData.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                                {row.map((val, cIdx) => (
                                  <td key={cIdx} className="px-3.5 py-2.5 text-slate-700 dark:text-slate-300">
                                    {String(val)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 13. DATA QUALITY & INTEGRITY ALERTS */}
        {/* ================================================================= */}
        {activeTab === 'alerts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">LMS Data Quality & Integrity Engine</h2>
                <p className="text-xs text-slate-500">Autonomous scanner identifying unlinked courses, missing modules and unsafe URLs.</p>
              </div>
            </div>

            <div className="space-y-3">
              {dqIssues.length === 0 ? (
                <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">All LMS Data Quality Scans Passed</h3>
                  <p className="text-xs text-slate-500 mt-1">Zero orphaned records or invalid links detected across your course library.</p>
                </div>
              ) : (
                dqIssues.map((iss) => (
                  <div
                    key={iss.id}
                    className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            iss.severity === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {iss.severity}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{iss.title}</h4>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{iss.description}</p>
                      <p className="text-[11px] text-indigo-600 font-semibold">{iss.suggestedAction}</p>
                    </div>

                    <button
                      onClick={() => {
                        lmsDataQualityService.rectifyIssue(iss.id);
                        loadAllData();
                      }}
                      className="px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Mark Rectified
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 14. SETTINGS */}
        {/* ================================================================= */}
        {activeTab === 'settings' && (
          <div className="max-w-3xl space-y-6 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">LMS Institutional Settings</h2>
              <p className="text-xs text-slate-500">Configure moderation thresholds, file limits and forum access policies.</p>
            </div>

            <div className="space-y-4 text-xs">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    Require Academic Coordinator Approval for Lesson Plans
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Teacher lesson plans must be formally signed off prior to curricular delivery.
                  </span>
                </div>
                <input type="checkbox" defaultChecked className="rounded text-indigo-600 focus:ring-indigo-500" />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    Enable Downloadable Offline Learning Packs
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Allow students to cache verified readings and lesson summaries locally via PWA IndexedDB.
                  </span>
                </div>
                <input type="checkbox" defaultChecked className="rounded text-indigo-600 focus:ring-indigo-500" />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    Guardian Read-Only Curriculum Visibility
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Permit authenticated parents to observe enrolled lesson objectives without access to student forums.
                  </span>
                </div>
                <input type="checkbox" defaultChecked className="rounded text-indigo-600 focus:ring-indigo-500" />
              </label>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <CreateCourseModal
        isOpen={isCreateCourseOpen}
        onClose={() => setIsCreateCourseOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <CreateModuleModal
        isOpen={isCreateModuleOpen}
        onClose={() => setIsCreateModuleOpen(false)}
        onSuccess={loadAllData}
        courseId={selectedCourseId}
        existingCount={modules.length}
        session={session}
      />

      <CreateLessonModal
        isOpen={isCreateLessonOpen}
        onClose={() => setIsCreateLessonOpen(false)}
        onSuccess={loadAllData}
        courseId={selectedCourseId}
        modules={modules}
        session={session}
      />

      <CreateContentModal
        isOpen={isCreateContentOpen}
        onClose={() => setIsCreateContentOpen(false)}
        onSuccess={loadAllData}
        courseId={selectedCourseId}
        lessons={lessons}
        session={session}
      />

      <CreateQuizModal
        isOpen={isCreateQuizOpen}
        onClose={() => setIsCreateQuizOpen(false)}
        onSuccess={loadAllData}
        courseId={selectedCourseId}
        questions={questions}
        session={session}
      />

      {activeQuizToTake && (
        <TakeQuizModal
          isOpen={true}
          onClose={() => setActiveQuizToTake(null)}
          quiz={activeQuizToTake}
          session={session}
          onAttemptCompleted={loadAllData}
        />
      )}

      <CreateLessonPlanModal
        isOpen={isCreatePlanOpen}
        onClose={() => setIsCreatePlanOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <ScheduleVirtualClassModal
        isOpen={isScheduleClassOpen}
        onClose={() => setIsScheduleClassOpen(false)}
        onSuccess={loadAllData}
        courses={courses}
        lessons={lessons}
        session={session}
      />

      {lessonToPublish && activeCourse && (
        <PublishConfirmModal
          isOpen={true}
          onClose={() => setLessonToPublish(null)}
          onConfirm={handlePublishConfirmed}
          lesson={lessonToPublish}
          course={activeCourse}
        />
      )}
    </div>
  );
};
