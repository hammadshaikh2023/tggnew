/**
 * The Great Garden School OS - Learning Management System (LMS)
 * Phase 20A: Digital Classroom, Courses, Modules, Lessons, Digital Content,
 * Formative Activities, Quizzes, Question Bank, Discussions, Lesson Plans,
 * Virtual Classrooms, Progress Tracking, Learning Analytics & Quality Scans.
 */

// ============================================================================
// 1. COURSE DEFINITIONS & STATUS
// ============================================================================

export type CourseStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
export type CourseVisibility = 'RESTRICTED' | 'CLASS_ONLY' | 'CAMPUS_WIDE';

export interface LearningObjective {
  id: string;
  code: string;
  description: string;
  expectedOutcome: string;
  sequence: number;
}

export interface CourseCompletionRule {
  type: 'ALL_LESSONS' | 'MIN_PERCENTAGE' | 'QUIZ_AND_ACTIVITIES' | 'MANUAL_TEACHER_SIGN_OFF';
  minimumPercentage?: number;
  requiredQuizIds?: string[];
}

export interface LearningCourse {
  id: string;
  courseNumber: string; // TGG-LMS-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  academicYearId: string;
  termId?: string;

  // Academic linkages (references canonical academic structure)
  gradeId: string;
  gradeName: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;
  subjectId: string;
  subjectName: string;

  // Teacher ownership (references canonical teacher structure)
  teacherId: string;
  teacherName: string;
  teachingTeam?: Array<{ teacherId: string; teacherName: string; role: 'CO_TEACHER' | 'ASSISTANT' }>;

  courseCode: string;
  title: string;
  description: string;
  coverImage?: string;
  learningObjectives: LearningObjective[];

  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: CourseStatus;
  visibility: CourseVisibility;

  completionRule: CourseCompletionRule;
  sequentialDrip: boolean; // Drip learning requirement
  allowDiscussions: boolean;
  isArchived: boolean;

  createdBy: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

// ============================================================================
// 2. COURSE PARTICIPANTS & ENROLLMENT REFERENCE
// ============================================================================

export type CourseEnrollmentStatus = 'ACTIVE' | 'PENDING' | 'COMPLETED' | 'WITHDRAWN';

export interface CourseEnrollment {
  id: string;
  organizationId: string;
  campusId: string;
  courseId: string;
  studentId: string;
  studentName: string;
  studentRollNumber?: string;
  gradeId: string;
  classId?: string;
  sectionId?: string;
  status: CourseEnrollmentStatus;
  enrolledAt: string;
  completedAt?: string;
  overallProgressPercentage: number;
}

// ============================================================================
// 3. COURSE MODULES & UNITS
// ============================================================================

export type ModuleVisibility = 'DRAFT' | 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED';

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  description: string;
  order: number;
  startDate?: string;
  endDate?: string;
  visibility: ModuleVisibility;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  prerequisiteModuleId?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 4. LEARNING LESSONS & VERSIONING
// ============================================================================

export type LessonStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';

export interface LessonVersion {
  versionNumber: number;
  summary: string;
  learningObjectives: string[];
  teacherInstructions?: string;
  studentInstructions?: string;
  changeSummary: string;
  createdBy: string;
  createdAt: string;
}

export interface LearningLesson {
  id: string;
  lessonNumber: string; // TGG-LES-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  courseId: string;
  moduleId: string;

  title: string;
  summary: string;
  learningObjectives: string[];
  teacherInstructions?: string;
  studentInstructions?: string;
  estimatedMinutes: number;
  scheduledDate?: string; // YYYY-MM-DD

  // Content & activity references
  contentReferences: string[]; // Content IDs
  activityReferences: string[]; // Activity IDs
  prerequisites: string[]; // Lesson IDs that must be completed first

  status: LessonStatus;
  visibility: 'ENROLLED' | 'PUBLIC_CAMPUS' | 'TEACHER_DRAFT';
  version: number;
  versionHistory: LessonVersion[];

  // External Cross-Domain Integrations
  homeworkReferenceId?: string; // Phase 11A Homework linkage
  assessmentReferenceId?: string; // Phase 12A Assessment linkage
  timetablePeriodId?: string; // Phase 10 Timetable slot linkage
  digitalLibraryResourceId?: string; // Phase 14 Library reference

  publishedAt?: string;
  reviewedBy?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. LESSON PLANS (CURRICULAR TEACHING STEPS)
// ============================================================================

export type LessonPlanStatus = 'DRAFT' | 'SUBMITTED' | 'REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export interface TeachingStep {
  step: number;
  title: string;
  durationMinutes: number;
  description: string;
  teacherAction: string;
  studentAction: string;
}

export interface LessonPlan {
  id: string;
  planNumber: string; // TGG-LP-YYYY-NNNNNN
  organizationId: string;
  campusId: string;

  courseId?: string;
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  classId?: string;
  className?: string;
  sectionId?: string;
  sectionName?: string;

  teacherId: string;
  teacherName: string;
  lessonDate: string; // YYYY-MM-DD
  topic: string;
  learningObjectives: string[];
  priorKnowledge?: string;
  materials: string[];
  teachingSteps: TeachingStep[];
  differentiationNotes?: string;

  // Integrated checks
  assessmentCheckReference?: string;
  homeworkReference?: string;
  reflection?: string;

  status: LessonPlanStatus;
  reviewerNotes?: string;
  approvedBy?: string;
  approvedAt?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. DIGITAL LEARNING CONTENT & VERSION CONTROL
// ============================================================================

export type LearningContentType =
  | 'TEXT'
  | 'PDF'
  | 'DOCUMENT'
  | 'PRESENTATION'
  | 'SPREADSHEET_REFERENCE'
  | 'IMAGE'
  | 'AUDIO'
  | 'VIDEO'
  | 'EXTERNAL_LINK'
  | 'EMBED_REFERENCE'
  | 'INTERACTIVE_REFERENCE'
  | 'FILE_DOWNLOAD';

export type ContentStatus = 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED';

export interface ContentVersion {
  versionNumber: number;
  title: string;
  fileReference?: string;
  externalUrl?: string;
  changeSummary: string;
  createdBy: string;
  createdAt: string;
  publishedAt?: string;
}

export interface LearningContentItem {
  id: string;
  organizationId: string;
  campusId: string;
  courseId: string;
  moduleId: string;
  lessonId: string;

  title: string;
  description: string;
  contentType: LearningContentType;

  fileReference?: string;
  fileSizeMb?: number;
  fileMimeType?: string;
  externalUrl?: string;
  safeValidated: boolean;

  durationMinutes?: number;
  thumbnail?: string;
  author: string;
  version: number;
  versions: ContentVersion[];

  visibility: 'ENROLLED_ONLY' | 'COURSE_PUBLIC' | 'TEACHER_ONLY';
  publishAt?: string;
  expiryAt?: string;
  status: ContentStatus;
  availableOffline: boolean;

  // Media Specifics (Accessible controls, transcripts)
  mediaDetails?: {
    durationSeconds?: number;
    captionsUrl?: string;
    transcript?: string;
    language?: string;
  };

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. FORMATIVE ACTIVITIES
// ============================================================================

export type LearningActivityType =
  | 'QUIZ'
  | 'POLL'
  | 'REFLECTION'
  | 'DISCUSSION'
  | 'QUESTION'
  | 'CHECK_FOR_UNDERSTANDING'
  | 'INTERACTIVE_REFERENCE'
  | 'READING_CHECK';

export type ActivityStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';

export interface LearningActivity {
  id: string;
  activityNumber: string; // TGG-ACT-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  courseId: string;
  moduleId?: string;
  lessonId?: string;

  type: LearningActivityType;
  title: string;
  instructions: string;

  availability: {
    startDate?: string;
    dueDate?: string;
    closeDate?: string;
  };

  attemptPolicy: {
    maxAttempts: number;
    allowRetake: boolean;
  };

  gradingMode: 'FORMATIVE_UNGRADED' | 'AUTO_GRADED' | 'TEACHER_REVIEW';
  points?: number;
  timeLimitMinutes?: number;
  status: ActivityStatus;

  quizId?: string;
  discussionId?: string;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 8. QUIZ ENGINE & QUESTION BANK
// ============================================================================

export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'MULTIPLE_SELECT'
  | 'TRUE_FALSE'
  | 'SHORT_TEXT'
  | 'MATCHING'
  | 'ORDERING';

export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface QuestionChoice {
  id: string;
  text: string;
}

export interface QuestionVersion {
  versionNumber: number;
  questionText: string;
  choices?: QuestionChoice[];
  correctAnswer: any;
  explanation?: string;
  changeSummary: string;
  createdAt: string;
}

export interface LMSQuestion {
  id: string;
  organizationId: string;
  campusId: string;
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  topic: string;
  difficulty: QuestionDifficulty;
  questionType: QuestionType;
  questionText: string;
  choices?: QuestionChoice[];
  correctAnswer: any; // Server-side validated, masked for students!
  explanation?: string;
  tags: string[];
  authorId: string;
  authorName: string;
  status: 'ACTIVE' | 'ARCHIVED';
  version: number;
  versions: QuestionVersion[];
  createdAt: string;
  updatedAt: string;
}

export interface LMSQuiz {
  id: string;
  quizNumber: string; // TGG-QUIZ-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  courseId: string;
  lessonId?: string;

  title: string;
  instructions: string;
  questionIds: string[];
  timeLimitMinutes?: number;
  maxAttempts: number;
  randomizeQuestions: boolean;
  feedbackPolicy: 'IMMEDIATE' | 'AFTER_SUBMISSION' | 'ON_CLOSE' | 'NEVER';
  passingScorePercentage?: number;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';

  createdAt: string;
  updatedAt: string;
}

export type QuizAttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'REVIEWED' | 'ABANDONED';

export interface LMSQuizAttempt {
  id: string;
  organizationId: string;
  campusId: string;
  quizId: string;
  courseId: string;
  studentId: string;
  studentName: string;
  attemptNumber: number;
  startedAt: string;
  submittedAt?: string;
  answers: Record<string, any>; // questionId -> answer
  score?: number;
  maxScore?: number;
  percentage?: number;
  feedback?: string;
  status: QuizAttemptStatus;
  gradedAt?: string;
  gradedBy?: string;
}

// ============================================================================
// 9. COURSE DISCUSSION BOARDS
// ============================================================================

export type DiscussionStatus = 'OPEN' | 'LOCKED' | 'ARCHIVED';

export interface DiscussionPost {
  id: string;
  discussionId: string;
  authorId: string;
  authorName: string;
  authorRole: string; // TEACHER, STUDENT, CO_TEACHER
  content: string;
  parentId?: string; // For replies
  isModerated: boolean;
  moderatedReason?: string;
  pinned: boolean;
  createdAt: string;
}

export interface LearningDiscussion {
  id: string;
  organizationId: string;
  campusId: string;
  courseId: string;
  lessonId?: string;
  topic: string;
  prompt: string;
  status: DiscussionStatus;
  pinned: boolean;
  postCount: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 10. VIRTUAL CLASSROOM SESSIONS
// ============================================================================

export type VirtualSessionStatus = 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'CANCELLED';
export type MeetingProvider = 'INTERNAL_SECURE_MEET' | 'GOOGLE_MEET_REF' | 'TEAMS_REF' | 'ZOOM_REF';

export interface VirtualClassroomSession {
  id: string;
  sessionNumber: string; // TGG-VCS-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  courseId: string;
  courseTitle: string;
  lessonId?: string;
  lessonTitle?: string;

  teacherId: string;
  teacherName: string;
  title: string;

  scheduledStart: string; // ISO
  scheduledEnd: string; // ISO
  actualStart?: string;
  actualEnd?: string;

  meetingProvider: MeetingProvider;
  meetingReference: string; // Meeting link or room token
  recordingReference?: string;
  status: VirtualSessionStatus;
  participantsCount: number;

  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 11. STUDENT LEARNING PROGRESS
// ============================================================================

export interface StudentLearningProgress {
  id: string;
  organizationId: string;
  campusId: string;
  courseId: string;
  studentId: string;
  completedLessonIds: string[];
  completedContentIds: string[];
  submittedActivityIds: string[];
  quizAttemptIds: string[];
  lastAccessedAt: string;
  overallCompletionPercentage: number;
}

export interface ContentAccessRecord {
  id: string;
  studentId: string;
  studentName: string;
  contentId: string;
  courseId: string;
  accessedAt: string;
  action: 'OPENED' | 'COMPLETED' | 'DOWNLOADED';
}

// ============================================================================
// 12. LMS INSTITUTIONAL SETTINGS
// ============================================================================

export interface LMSSettings {
  organizationId: string;
  campusId: string;
  requireCoordinatorLessonPlanApproval: boolean;
  requireAdminContentModeration: boolean;
  allowStudentCourseDiscussions: boolean;
  parentDiscussionVisibility: boolean;
  defaultPassingQuizPercentage: number;
  maxUploadFileSizeMb: number;
  offlinePacksEnabled: boolean;
  allowedExternalDomains: string[];
  updatedAt: string;
  updatedBy: string;
}

// ============================================================================
// 13. DATA QUALITY ISSUES
// ============================================================================

export type LMSDataQualitySeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface LMSDataQualityIssue {
  id: string;
  issueType:
    | 'COURSE_WITHOUT_SUBJECT'
    | 'COURSE_WITHOUT_TEACHER'
    | 'LESSON_WITHOUT_MODULE'
    | 'PUBLISHED_LESSON_WITHOUT_CONTENT'
    | 'CONTENT_WITH_UNSAFE_URL'
    | 'DUPLICATE_ENROLLMENT'
    | 'QUIZ_WITHOUT_QUESTIONS'
    | 'QUESTION_WITHOUT_ANSWER'
    | 'DISCUSSION_WITHOUT_COURSE'
    | 'VIRTUAL_SESSION_MISSING_PROVIDER'
    | 'EXPIRED_CONTENT_STILL_VISIBLE'
    | 'ORPHANED_HOMEWORK_REFERENCE';
  severity: LMSDataQualitySeverity;
  title: string;
  description: string;
  entityType: 'COURSE' | 'LESSON' | 'CONTENT' | 'QUIZ' | 'DISCUSSION' | 'SESSION';
  entityId: string;
  entityNumber?: string;
  suggestedAction: string;
  detectedAt: string;
  isResolved: boolean;
}

// ============================================================================
// 14. 30 LMS REPORTS METADATA
// ============================================================================

export interface LMSReportMetadata {
  id: string;
  code: string;
  title: string;
  category: 'COURSES' | 'LESSONS' | 'CONTENT' | 'ACTIVITIES_QUIZZES' | 'DISCUSSIONS' | 'ANALYTICS_PROGRESS';
  description: string;
}
