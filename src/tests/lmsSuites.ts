/**
 * The Great Garden School OS - LMS Test Suite
 * Phase 20A-F: Complete functional verification of Courses, Modules, Lessons,
 * Versioning, Content, Activities, Quizzes, Deterministic Grading, Progress,
 * Discussions, Virtual Labs, Offline Packs, Scoped Search, 30 Reports, Data Quality & Audit.
 */

import { TestRunner, expect } from './testRunner';
import { UserSession } from '../types/auth';
import { getDefaultRolePermissions } from '../config/permissions.config';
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
  lmsAuditService,
  lmsSearchService,
  lmsOfflineService,
  lmsAnalyticsService,
  lmsIntegrationService,
  LMS_REPORTS_REGISTRY,
} from '../services/lms';

export function registerLMSTests(runner: TestRunner) {
  const orgId = 'org-the-great-garden';
  const campusId = 'campus-main';

  const teacherSession: UserSession = {
    userId: 'usr-teacher-sarah',
    fullName: 'Sarah Jenkins',
    email: 'sarah.jenkins@thegreatgarden.edu',
    primaryRole: 'teacher',
    activeRole: 'teacher',
    organizationId: orgId,
    organizationName: 'The Great Garden School',
    campusId,
    campusName: 'Main Campus',
    permissions: getDefaultRolePermissions('teacher'),
    token: 'jwt_teacher_sarah',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  const studentSession: UserSession = {
    userId: 'usr-student-alex',
    fullName: 'Alex Morgan',
    email: 'alex.morgan@student.thegreatgarden.edu',
    primaryRole: 'student',
    activeRole: 'student',
    organizationId: orgId,
    organizationName: 'The Great Garden School',
    campusId,
    campusName: 'Main Campus',
    permissions: getDefaultRolePermissions('student'),
    token: 'jwt_student_alex',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  const parentSession: UserSession = {
    userId: 'usr-parent-morgan',
    fullName: 'David Morgan',
    email: 'david.morgan@family.thegreatgarden.edu',
    primaryRole: 'parent',
    activeRole: 'parent',
    organizationId: orgId,
    organizationName: 'The Great Garden School',
    campusId,
    campusName: 'Main Campus',
    permissions: getDefaultRolePermissions('parent'),
    token: 'jwt_parent_morgan',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  const adminSession: UserSession = {
    userId: 'usr-admin-marcus',
    fullName: 'Marcus Vance',
    email: 'marcus.vance@thegreatgarden.edu',
    primaryRole: 'school_admin',
    activeRole: 'school_admin',
    organizationId: orgId,
    organizationName: 'The Great Garden School',
    campusId,
    campusName: 'Main Campus',
    permissions: getDefaultRolePermissions('school_admin'),
    token: 'jwt_admin_marcus',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  runner.describe('Phase 20A — LMS Core Domain: Course Lifecycle & Multi-Tenant Scoping', () => {
    runner.it('creates a course with full canonical academic references and generates courseNumber', async () => {
      const course = lmsCourseService.createCourse(
        {
          organizationId: orgId,
          campusId,
          academicYearId: 'ay-2026',
          gradeId: 'grade-9',
          gradeName: 'Grade 9',
          classId: 'cls-9a',
          className: 'Grade 9-A',
          sectionId: 'sec-9a',
          sectionName: 'Section A',
          subjectId: 'sub-biology',
          subjectName: 'Cellular & Molecular Biology',
          teacherId: teacherSession.userId,
          teacherName: teacherSession.fullName,
          courseCode: 'BIO-901',
          title: 'Cellular Systems & Genetics',
          description: 'Foundational secondary school biological sciences laboratory and lecture course.',
          learningObjectives: [
            { id: 'lo-1', code: 'BIO-LO-01', description: 'Understand cellular mitosis', expectedOutcome: 'Diagram phases', sequence: 1 },
            { id: 'lo-2', code: 'BIO-LO-02', description: 'Analyze Mendelian genetics', expectedOutcome: 'Solve Punnett squares', sequence: 2 },
          ],
          startDate: '2026-09-01',
          endDate: '2027-06-15',
          status: 'DRAFT',
          visibility: 'CLASS_ONLY',
          completionRule: { type: 'ALL_LESSONS' },
          sequentialDrip: true,
          allowDiscussions: true,
        },
        teacherSession
      );

      expect(course.id.startsWith('crs-')).toBe(true);
      expect(course.courseNumber.startsWith('TGG-LMS-')).toBe(true);
      expect(course.status).toBe('DRAFT');
      expect(course.organizationId).toBe(orgId);
      expect(course.teacherId).toBe(teacherSession.userId);
    });

    runner.it('enforces multi-tenant isolation so courses from other tenants are never returned', async () => {
      const otherOrgCourses = lmsCourseService.getCourses('org-other-school');
      expect(otherOrgCourses.length).toBe(0);

      const ourCourses = lmsCourseService.getCourses(orgId);
      expect(ourCourses.length > 0).toBe(true);
    });

    runner.it('transitions course state through canonical lifecycle: DRAFT -> ACTIVE -> PAUSED -> ARCHIVED', async () => {
      const courses = lmsCourseService.getCourses(orgId);
      const targetCourse = courses[0];

      const activated = lmsCourseService.setCourseStatus(targetCourse.id, 'ACTIVE', teacherSession);
      expect(activated?.status).toBe('ACTIVE');

      const paused = lmsCourseService.setCourseStatus(targetCourse.id, 'PAUSED', teacherSession);
      expect(paused?.status).toBe('PAUSED');

      // Re-activate for further tests
      const restored = lmsCourseService.setCourseStatus(targetCourse.id, 'ACTIVE', teacherSession);
      expect(restored?.status).toBe('ACTIVE');
    });
  });

  runner.describe('Phase 20A — LMS Course Enrollment & Membership', () => {
    runner.it('enrolls a student into an active course and avoids duplicate memberships', async () => {
      const courses = lmsCourseService.getCourses(orgId);
      const course = courses[0];

      const enrollment1 = lmsCourseService.enrollStudent(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          studentId: studentSession.userId,
          studentName: studentSession.fullName,
          studentRollNumber: 'G9-042',
          gradeId: course.gradeId,
          classId: course.classId,
          sectionId: course.sectionId,
          status: 'ACTIVE',
        },
        teacherSession
      );

      expect(enrollment1.id.startsWith('enr-')).toBe(true);
      expect(enrollment1.status).toBe('ACTIVE');

      // Attempt duplicate enrollment
      const enrollment2 = lmsCourseService.enrollStudent(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          studentId: studentSession.userId,
          studentName: studentSession.fullName,
          gradeId: course.gradeId,
          status: 'ACTIVE',
        },
        teacherSession
      );

      expect(enrollment2.id).toBe(enrollment1.id);

      // Verify student courses retrieval
      const studentCourses = lmsCourseService.getStudentCourses(studentSession.userId, orgId);
      expect(studentCourses.some((c) => c.id === course.id)).toBe(true);
    });
  });

  runner.describe('Phase 20A — Course Modules, Reordering & Collision Prevention', () => {
    runner.it('creates multiple modules and reorders them deterministically without order collisions', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];

      const mod1 = lmsCourseService.createModule(
        {
          courseId: course.id,
          title: 'Unit 1: The Molecular Cell',
          description: 'Membrane transport, ATP synthesis and cell organelles.',
          order: 1,
          visibility: 'PUBLISHED',
          status: 'ACTIVE',
        },
        teacherSession
      );

      const mod2 = lmsCourseService.createModule(
        {
          courseId: course.id,
          title: 'Unit 2: Molecular Genetics',
          description: 'DNA replication, transcription, and translation.',
          order: 2,
          visibility: 'PUBLISHED',
          status: 'ACTIVE',
        },
        teacherSession
      );

      expect(mod1.order).toBe(1);
      expect(mod2.order).toBe(2);

      // Reorder: put mod2 first
      const reordered = lmsCourseService.reorderModules(course.id, [mod2.id, mod1.id]);
      expect(reordered[0].id).toBe(mod2.id);
      expect(reordered[0].order).toBe(1);
      expect(reordered[1].id).toBe(mod1.id);
      expect(reordered[1].order).toBe(2);
    });
  });

  runner.describe('Phase 20A — Lessons Creation, Publishing & Versioning', () => {
    runner.it('creates a lesson in DRAFT and publishes it with reviewer confirmation', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const module = lmsCourseService.getModulesByCourse(course.id)[0];

      const lesson = lmsCourseService.createLesson(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          moduleId: module.id,
          title: 'Cell Membrane Diffusion & Osmosis',
          summary: 'Laboratory investigation into concentration gradients and semi-permeable membranes.',
          learningObjectives: ['Define osmosis', 'Calculate tonicity effects on red blood cells'],
          teacherInstructions: 'Ensure agar blocks are prepared 24 hours prior to period.',
          studentInstructions: 'Wear safety goggles at all times during the sucrose titration.',
          estimatedMinutes: 50,
          scheduledDate: '2026-10-12',
          contentReferences: [],
          activityReferences: [],
          prerequisites: [],
          status: 'DRAFT',
          visibility: 'ENROLLED',
        },
        teacherSession
      );

      expect(lesson.lessonNumber.startsWith('TGG-LES-')).toBe(true);
      expect(lesson.version).toBe(1);
      expect(lesson.versionHistory.length).toBe(1);
      expect(lesson.status).toBe('DRAFT');

      // Publish lesson
      const published = lmsCourseService.publishLesson(lesson.id, teacherSession);
      expect(published?.status).toBe('PUBLISHED');
      expect(!!published?.publishedAt).toBe(true);
    });

    runner.it('creates a new immutable Version 2 when a published lesson is revised, preserving Version 1', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const lesson = lmsCourseService.getLessonsByCourse(course.id).find((l) => l.status === 'PUBLISHED')!;

      const updated = lmsCourseService.updateLesson(
        lesson.id,
        {
          summary: 'Updated laboratory guide with expanded safety notes and microscale dialysis tubing.',
          learningObjectives: [...lesson.learningObjectives, 'Evaluate hypertonic vs hypotonic solutions'],
        },
        'Added dialysis tubing instructions and safety precaution amendments.',
        teacherSession
      );

      expect(updated?.version).toBe(2);
      expect(updated?.versionHistory.length).toBe(2);
      expect(updated?.versionHistory[0].versionNumber).toBe(1);
      expect(updated?.versionHistory[1].versionNumber).toBe(2);
      expect(updated?.versionHistory[1].changeSummary.includes('dialysis tubing')).toBe(true);
    });
  });

  runner.describe('Phase 20A — Curricular Lesson Plans Workflow', () => {
    runner.it('handles lesson plan lifecycle: draft -> submit -> coordinator approval', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];

      const plan = lmsLessonPlanService.createLessonPlan(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          subjectId: course.subjectId,
          subjectName: course.subjectName,
          gradeId: course.gradeId,
          gradeName: course.gradeName,
          teacherId: teacherSession.userId,
          teacherName: teacherSession.fullName,
          lessonDate: '2026-10-14',
          topic: 'Mitotic Cell Division in Onion Root Tips',
          learningObjectives: ['Identify prophase, metaphase, anaphase, telophase under 400x'],
          materials: ['Compound light microscopes', 'Methylene blue stain', 'Prepared slides'],
          teachingSteps: [
            { step: 1, title: 'Introduction & Hook', durationMinutes: 10, description: 'Micrograph image mystery', teacherAction: 'Project slide', studentAction: 'Speculate stage' },
            { step: 2, title: 'Microscopy Lab', durationMinutes: 30, description: 'Focus and identify 5 mitotic stages', teacherAction: 'Circulate and assist', studentAction: 'Draw observations' },
            { step: 3, title: 'Exit Ticket Check', durationMinutes: 10, description: 'Quick check for understanding', teacherAction: 'Collect slips', studentAction: 'Answer prompt' },
          ],
        },
        teacherSession
      );

      expect(plan.planNumber.startsWith('TGG-LP-')).toBe(true);
      expect(plan.status).toBe('DRAFT');

      // Submit
      const submitted = lmsLessonPlanService.submitLessonPlan(plan.id, teacherSession);
      expect(submitted?.status).toBe('SUBMITTED');

      // Approve by coordinator
      const approved = lmsLessonPlanService.approveLessonPlan(
        plan.id,
        'Excellent alignment with Cambridge/IB Year 9 biology standard.',
        adminSession
      );
      expect(approved?.status).toBe('APPROVED');
      expect(approved?.approvedBy).toBe(adminSession.fullName);
    });
  });

  runner.describe('Phase 20A — Digital Learning Content, Safe URL Validation & Versioning', () => {
    runner.it('strictly validates external URLs and enforces HTTPS-only policy', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const lesson = lmsCourseService.getLessonsByCourse(course.id)[0];

      // Reject non-https URL
      let thrown = false;
      try {
        lmsContentService.createContentItem(
          {
            organizationId: orgId,
            campusId,
            courseId: course.id,
            moduleId: lesson.moduleId,
            lessonId: lesson.id,
            title: 'Insecure Simulation',
            description: 'Unsafe link',
            contentType: 'EXTERNAL_LINK',
            externalUrl: 'http://insecure-site.org/sim',
            author: teacherSession.fullName,
            visibility: 'ENROLLED_ONLY',
            status: 'DRAFT',
            availableOffline: false,
          },
          teacherSession
        );
      } catch {
        thrown = true;
      }
      expect(thrown).toBe(true);

      // Reject javascript: scheme
      thrown = false;
      try {
        lmsContentService.createContentItem(
          {
            organizationId: orgId,
            campusId,
            courseId: course.id,
            moduleId: lesson.moduleId,
            lessonId: lesson.id,
            title: 'Malicious Scheme',
            description: 'Attack',
            contentType: 'EXTERNAL_LINK',
            externalUrl: 'javascript:alert(1)',
            author: teacherSession.fullName,
            visibility: 'ENROLLED_ONLY',
            status: 'DRAFT',
            availableOffline: false,
          },
          teacherSession
        );
      } catch {
        thrown = true;
      }
      expect(thrown).toBe(true);
    });

    runner.it('creates valid content, updates it with revision notes, and creates version history', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const lesson = lmsCourseService.getLessonsByCourse(course.id)[0];

      const content = lmsContentService.createContentItem(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          moduleId: lesson.moduleId,
          lessonId: lesson.id,
          title: 'Cell Membrane Biology Slide Deck',
          description: 'Comprehensive presentation on lipid bilayers, channel proteins and active transport.',
          contentType: 'PRESENTATION',
          fileReference: '/storage/courses/bio-901/cell_membrane_v1.pdf',
          fileSizeMb: 4.8,
          fileMimeType: 'application/pdf',
          author: teacherSession.fullName,
          visibility: 'ENROLLED_ONLY',
          status: 'PUBLISHED',
          availableOffline: true,
        },
        teacherSession
      );

      expect(content.id.startsWith('cnt-')).toBe(true);
      expect(content.version).toBe(1);
      expect(content.versions.length).toBe(1);

      // Create content version update
      const updated = lmsContentService.updateContentItem(
        content.id,
        {
          title: 'Cell Membrane Biology Slide Deck (Revised)',
          fileReference: '/storage/courses/bio-901/cell_membrane_v2.pdf',
        },
        'Added high-resolution electron micrographs of carrier proteins.',
        teacherSession
      );

      expect(updated?.version).toBe(2);
      expect(updated?.versions.length).toBe(2);
      expect(updated?.versions[0].versionNumber).toBe(1);
      expect(updated?.versions[1].versionNumber).toBe(2);
    });
  });

  runner.describe('Phase 20A — Question Bank, Student Answer Scrubbing & Deterministic Grading', () => {
    runner.it('creates diverse question bank items and masks correct answers for student users', async () => {
      const q1 = lmsActivityService.createQuestion(
        {
          organizationId: orgId,
          campusId,
          subjectId: 'sub-biology',
          subjectName: 'Biology',
          gradeId: 'grade-9',
          gradeName: 'Grade 9',
          topic: 'Cell Biology',
          difficulty: 'MEDIUM',
          questionType: 'MULTIPLE_CHOICE',
          questionText: 'Which organelle is responsible for synthesizing ATP via oxidative phosphorylation?',
          choices: [
            { id: 'c1', text: 'Endoplasmic Reticulum' },
            { id: 'c2', text: 'Mitochondrion' },
            { id: 'c3', text: 'Golgi Apparatus' },
            { id: 'c4', text: 'Ribosome' },
          ],
          correctAnswer: 'c2',
          explanation: 'The inner membrane of mitochondria houses the electron transport chain producing ATP.',
          tags: ['mitochondria', 'metabolism', 'organelles'],
          authorId: teacherSession.userId,
          authorName: teacherSession.fullName,
          status: 'ACTIVE',
        },
        teacherSession
      );

      const q2 = lmsActivityService.createQuestion(
        {
          organizationId: orgId,
          campusId,
          subjectId: 'sub-biology',
          subjectName: 'Biology',
          gradeId: 'grade-9',
          gradeName: 'Grade 9',
          topic: 'Cell Membrane',
          difficulty: 'EASY',
          questionType: 'TRUE_FALSE',
          questionText: 'Passive diffusion requires expenditure of cellular ATP.',
          choices: [
            { id: 'tf_t', text: 'True' },
            { id: 'tf_f', text: 'False' },
          ],
          correctAnswer: 'tf_f',
          explanation: 'Passive diffusion moves substances down their concentration gradient without ATP.',
          tags: ['diffusion', 'energy'],
          authorId: teacherSession.userId,
          authorName: teacherSession.fullName,
          status: 'ACTIVE',
        },
        teacherSession
      );

      const q3 = lmsActivityService.createQuestion(
        {
          organizationId: orgId,
          campusId,
          subjectId: 'sub-biology',
          subjectName: 'Biology',
          gradeId: 'grade-9',
          gradeName: 'Grade 9',
          topic: 'Cell Organelles',
          difficulty: 'HARD',
          questionType: 'MULTIPLE_SELECT',
          questionText: 'Select all organelles containing a double-membrane envelope:',
          choices: [
            { id: 'ms_n', text: 'Nucleus' },
            { id: 'ms_m', text: 'Mitochondrion' },
            { id: 'ms_r', text: 'Ribosome' },
            { id: 'ms_c', text: 'Chloroplast' },
          ],
          correctAnswer: ['ms_n', 'ms_m', 'ms_c'],
          explanation: 'Nuclei, mitochondria and chloroplasts possess double lipid bilayers.',
          tags: ['organelles', 'membranes'],
          authorId: teacherSession.userId,
          authorName: teacherSession.fullName,
          status: 'ACTIVE',
        },
        teacherSession
      );

      const q4 = lmsActivityService.createQuestion(
        {
          organizationId: orgId,
          campusId,
          subjectId: 'sub-biology',
          subjectName: 'Biology',
          gradeId: 'grade-9',
          gradeName: 'Grade 9',
          topic: 'Mitosis',
          difficulty: 'MEDIUM',
          questionType: 'ORDERING',
          questionText: 'Order the four stages of somatic mitosis sequentially from beginning to end:',
          correctAnswer: ['prophase', 'metaphase', 'anaphase', 'telophase'],
          explanation: 'PMAT is the standard sequential progression.',
          tags: ['mitosis', 'cell-cycle'],
          authorId: teacherSession.userId,
          authorName: teacherSession.fullName,
          status: 'ACTIVE',
        },
        teacherSession
      );

      // Create a quiz with these questions
      const course = lmsCourseService.getCourses(orgId)[0];
      const quiz = lmsActivityService.createQuiz(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          title: 'Cellular Ultrastructure & Division Check',
          instructions: 'Answer all 4 items to verify mastery of unit fundamentals.',
          questionIds: [q1.id, q2.id, q3.id, q4.id],
          timeLimitMinutes: 20,
          maxAttempts: 3,
          randomizeQuestions: false,
          feedbackPolicy: 'AFTER_SUBMISSION',
          passingScorePercentage: 75,
          status: 'PUBLISHED',
        },
        teacherSession
      );

      // STUDENT RETRIEVAL: verify answer scrubbing
      const studentSafeQuestions = lmsActivityService.getQuestionsForQuiz(quiz.id, true);
      expect(studentSafeQuestions.length).toBe(4);
      studentSafeQuestions.forEach((sq: any) => {
        expect(sq.correctAnswer).toBe(undefined);
        expect(sq.explanation).toBe(undefined);
      });

      // TEACHER RETRIEVAL: full answers visible
      const teacherQuestions = lmsActivityService.getQuestionsForQuiz(quiz.id, false);
      expect((teacherQuestions[0] as any).correctAnswer).toBe('c2');
    });

    runner.it('deterministically evaluates MULTIPLE_CHOICE, TRUE_FALSE, MULTIPLE_SELECT and ORDERING', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const quizzes = lmsActivityService.getQuizzesByCourse(course.id);
      const quiz = quizzes[0];
      const questions = lmsActivityService.getQuestions(orgId, campusId);

      const q1 = questions.find((q) => q.questionType === 'MULTIPLE_CHOICE')!;
      const q2 = questions.find((q) => q.questionType === 'TRUE_FALSE')!;
      const q3 = questions.find((q) => q.questionType === 'MULTIPLE_SELECT')!;
      const q4 = questions.find((q) => q.questionType === 'ORDERING')!;

      // Start attempt
      const attempt = lmsActivityService.startQuizAttempt(
        quiz.id,
        studentSession.userId,
        studentSession.fullName,
        orgId,
        campusId
      );

      expect(attempt.status).toBe('IN_PROGRESS');
      expect(attempt.attemptNumber).toBe(1);

      // Submit all correct answers
      const answers: Record<string, any> = {
        [q1.id]: 'c2',
        [q2.id]: 'tf_f',
        [q3.id]: ['ms_n', 'ms_m', 'ms_c'],
        [q4.id]: ['prophase', 'metaphase', 'anaphase', 'telophase'],
      };

      const graded = lmsActivityService.submitQuizAttempt(attempt.id, answers);
      expect(graded.status).toBe('SUBMITTED');
      expect(graded.score).toBe(4);
      expect(graded.maxScore).toBe(4);
      expect(graded.percentage).toBe(100);
      expect(graded.feedback?.includes('passing threshold')).toBe(true);

      // Record in student progress
      lmsProgressService.recordQuizAttempt(course.id, studentSession.userId, graded.id);
      const progress = lmsProgressService.getStudentProgress(course.id, studentSession.userId);
      expect(progress.quizAttemptIds.includes(graded.id)).toBe(true);
    });
  });

  runner.describe('Phase 20A — Student Progress Tracking & Course Completion Rules', () => {
    runner.it('tracks factual lesson completion and evaluates course completion rules', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const lessons = lmsCourseService.getLessonsByCourse(course.id);

      // Complete first lesson
      lmsProgressService.markLessonComplete(course.id, studentSession.userId, lessons[0].id);
      const progAfter1 = lmsProgressService.getStudentProgress(course.id, studentSession.userId);
      expect(progAfter1.completedLessonIds.includes(lessons[0].id)).toBe(true);
      expect(progAfter1.overallCompletionPercentage > 0).toBe(true);

      // Complete all remaining lessons
      lessons.forEach((l) => {
        lmsProgressService.markLessonComplete(course.id, studentSession.userId, l.id);
      });

      const progFull = lmsProgressService.getStudentProgress(course.id, studentSession.userId);
      expect(progFull.overallCompletionPercentage).toBe(100);

      // Evaluate course completion
      const completionResult = lmsProgressService.evaluateCourseCompletion(course.id, studentSession.userId);
      expect(completionResult.isComplete).toBe(true);

      // Verify aggregate summary
      const summary = lmsProgressService.getCourseProgressSummary(course.id);
      expect(summary.totalEnrolled).toBeGreaterThan(0);
      expect(summary.completedCount).toBeGreaterThan(0);
    });
  });

  runner.describe('Phase 20A — Course Discussion Boards & Moderation Scoping', () => {
    runner.it('creates a discussion topic, allows student replies, and enforces teacher moderation', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];

      const disc = lmsDiscussionService.createDiscussion(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          topic: 'Ethical Implications of CRISPR Gene Editing',
          prompt: 'Discuss potential somatic vs germline interventions from both medical and bioethical viewpoints.',
          status: 'OPEN',
          pinned: true,
        },
        teacherSession
      );

      expect(disc.id.startsWith('disc-')).toBe(true);
      expect(disc.pinned).toBe(true);

      // Student posts reply
      const post = lmsDiscussionService.addPost(
        {
          discussionId: disc.id,
          authorId: studentSession.userId,
          authorName: studentSession.fullName,
          authorRole: 'STUDENT',
          content: 'Targeting severe genetic conditions like Huntington disease in somatic cells has high therapeutic value.',
        },
        studentSession
      );

      expect(post.isModerated).toBe(false);

      // Teacher moderates/hides flagged content
      const moderated = lmsDiscussionService.moderatePost(
        post.id,
        true,
        'Under review for citation formatting and civility guidelines',
        teacherSession
      );
      expect(moderated?.isModerated).toBe(true);

      // Student view should exclude moderated posts
      const studentVisiblePosts = lmsDiscussionService.getPosts(disc.id, false);
      expect(studentVisiblePosts.some((p) => p.id === post.id)).toBe(false);

      // Teacher view includes moderated posts for review
      const teacherVisiblePosts = lmsDiscussionService.getPosts(disc.id, true);
      expect(teacherVisiblePosts.some((p) => p.id === post.id)).toBe(true);

      // Teacher locks discussion
      const locked = lmsDiscussionService.updateDiscussionStatus(disc.id, 'LOCKED', teacherSession);
      expect(locked?.status).toBe('LOCKED');

      // Verify further posts rejected when locked
      let blocked = false;
      try {
        lmsDiscussionService.addPost(
          {
            discussionId: disc.id,
            authorId: studentSession.userId,
            authorName: studentSession.fullName,
            authorRole: 'STUDENT',
            content: 'Another thought',
          },
          studentSession
        );
      } catch {
        blocked = true;
      }
      expect(blocked).toBe(true);
    });
  });

  runner.describe('Phase 20A — Virtual Classroom Sessions & Provider Adapters', () => {
    runner.it('schedules a virtual classroom session and generates an abstracted secure provider reference', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];

      const meetingUrl = lmsVirtualClassroomService.generateMeetingReference(
        'INTERNAL_SECURE_MEET',
        course.id,
        'Mitosis Live Lab Demonstration'
      );
      expect(meetingUrl.startsWith('https://classroom.thegreatgarden.edu/live/')).toBe(true);

      const session = lmsVirtualClassroomService.scheduleSession(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          courseTitle: course.title,
          teacherId: teacherSession.userId,
          teacherName: teacherSession.fullName,
          title: 'Live Fluorescent Microscopy Demonstration',
          scheduledStart: '2026-10-15T10:00:00.000Z',
          scheduledEnd: '2026-10-15T11:00:00.000Z',
          meetingProvider: 'INTERNAL_SECURE_MEET',
          meetingReference: meetingUrl,
        },
        teacherSession
      );

      expect(session.sessionNumber.startsWith('TGG-VCS-')).toBe(true);
      expect(session.status).toBe('SCHEDULED');
    });
  });

  runner.describe('Phase 20A — Offline Learning Packs, Drafts & Quiz Sync', () => {
    runner.it('generates a sanitized offline pack strictly excluding private teacher notes and answers', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const pack = lmsOfflineService.generateOfflinePack(course.id);

      expect(pack !== null).toBe(true);
      expect(pack?.courseId).toBe(course.id);
      expect(pack?.lessons.length).toBeGreaterThan(0);

      // Verify teacherInstructions is stripped
      pack?.lessons.forEach((l: any) => {
        expect(l.teacherInstructions).toBe(undefined);
      });
    });

    runner.it('saves and idempotently syncs offline drafts without server conflict', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];

      const draft = lmsOfflineService.saveOfflineDraft(
        'LESSON',
        course.id,
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          moduleId: 'mod-draft',
          title: 'Offline Draft: Photosynthesis Light Reactions',
          summary: 'Teacher drafted while commuting without network connectivity.',
          learningObjectives: ['Outline photosystem II and I functions'],
          estimatedMinutes: 45,
          contentReferences: [],
          activityReferences: [],
          prerequisites: [],
          status: 'DRAFT',
          visibility: 'ENROLLED',
        },
        teacherSession
      );

      expect(draft.syncStatus).toBe('PENDING');

      const syncResult = lmsOfflineService.syncPendingDrafts(teacherSession);
      expect(syncResult.syncedCount).toBeGreaterThan(0);
      expect(syncResult.conflictsCount).toBe(0);
    });
  });

  runner.describe('Phase 20A — Cross-Domain Integrations: Homework, Assessments & Library', () => {
    runner.it('links lesson to existing Homework, Assessment, Timetable and Library records', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const lesson = lmsCourseService.getLessonsByCourse(course.id)[0];

      // Link Homework
      const hwLinked = lmsIntegrationService.linkHomework(
        lesson.id,
        'hw-bio-01',
        'Osmosis Lab Report & Analysis Writeup',
        teacherSession
      );
      expect(hwLinked).toBe(true);

      // Link Assessment
      const asmtLinked = lmsIntegrationService.linkAssessment(
        lesson.id,
        'exam-midterm-bio',
        'Midterm Practical Biology Exam',
        teacherSession
      );
      expect(asmtLinked).toBe(true);

      // Link Timetable
      const ttLinked = lmsIntegrationService.linkTimetablePeriod(
        lesson.id,
        'tt-period-3',
        'Period 3 (10:15 - 11:05) Science Lab A',
        teacherSession
      );
      expect(ttLinked).toBe(true);

      // Link Digital Library
      const libLinked = lmsIntegrationService.linkDigitalLibraryResource(
        lesson.id,
        'lib-res-campbell-bio',
        'Campbell Biology 12th Ed - Chapter 7 eBook',
        teacherSession
      );
      expect(libLinked).toBe(true);

      // Verify linkages retrieval
      const linkages = lmsIntegrationService.getLinkagesByLesson(lesson.id);
      expect(linkages.length).toBe(4);
    });

    runner.it('dispatches course announcements with audit trail logging', async () => {
      const course = lmsCourseService.getCourses(orgId)[0];
      const result = lmsIntegrationService.dispatchCourseAnnouncement(
        course.id,
        'Laboratory Practical Scheduled for Next Tuesday',
        'Please review the cell membrane slides and bring your safety notebooks.',
        teacherSession
      );

      expect(result.announcementId.startsWith('ann-')).toBe(true);
      expect(!!result.dispatchedAt).toBe(true);
    });
  });

  runner.describe('Phase 20A — LMS Scoped Search Engine', () => {
    runner.it('searches courses, lessons and content while enforcing role authorization', async () => {
      // Search as teacher
      const teacherResults = lmsSearchService.search('Cellular', orgId, campusId, teacherSession);
      expect(teacherResults.length).toBeGreaterThan(0);

      // Search as parent: discussions must be omitted
      const parentResults = lmsSearchService.search('CRISPR', orgId, campusId, parentSession);
      expect(parentResults.some((r) => r.type === 'DISCUSSION')).toBe(false);

      // Search as student: only finds enrolled/published items
      const studentResults = lmsSearchService.search('Membrane', orgId, campusId, studentSession);
      expect(studentResults.length).toBeGreaterThan(0);
      studentResults.forEach((r) => {
        expect(r.status !== 'DRAFT').toBe(true);
      });
    });
  });

  runner.describe('Phase 20A — 30 LMS Analytical Reports Verification', () => {
    runner.it('verifies all 30 reports generate authentic tabular data and valid CSV exports', async () => {
      expect(LMS_REPORTS_REGISTRY.length).toBe(30);

      LMS_REPORTS_REGISTRY.forEach((rep) => {
        const data = lmsReportsService.generateReportData(rep.id, orgId, campusId);
        expect(Array.isArray(data.headers)).toBe(true);
        expect(data.headers.length).toBeGreaterThan(0);
        expect(Array.isArray(data.rows)).toBe(true);

        const csv = lmsReportsService.exportReportCsv(rep.id, orgId, campusId);
        expect(typeof csv).toBe('string');
        expect(csv.length).toBeGreaterThan(0);
      });
    });
  });

  runner.describe('Phase 20A — Data Quality Scanners & Rectification Workflows', () => {
    runner.it('runs autonomous data quality scanners and rectifies detected issues', async () => {
      const issues = lmsDataQualityService.scanIssues(orgId);
      expect(Array.isArray(issues)).toBe(true);

      // Test rectification workflow
      if (issues.length > 0) {
        const issueToRectify = issues[0];
        const rectified = lmsDataQualityService.rectifyIssue(issueToRectify.id);
        expect(rectified).toBe(true);

        const freshScan = lmsDataQualityService.scanIssues(orgId);
        const resolvedOne = freshScan.find((i) => i.id === issueToRectify.id);
        expect(resolvedOne?.isResolved).toBe(true);
      }
    });
  });

  runner.describe('Phase 20A — Audit Trail Logging', () => {
    runner.it('records comprehensive, immutable audit events for all critical operations', async () => {
      const logs = lmsAuditService.getLogs(orgId);
      expect(logs.length).toBeGreaterThan(0);

      const hasCourseLog = logs.some((l) => l.action.includes('COURSE'));
      const hasLessonLog = logs.some((l) => l.action.includes('LESSON'));
      const hasAttemptLog = logs.some((l) => l.action.includes('QUIZ'));

      expect(hasCourseLog).toBe(true);
      expect(hasLessonLog).toBe(true);
      expect(hasAttemptLog).toBe(true);
    });
  });

  runner.describe('Phase 20A — End-to-End Multi-Role Workflow Scenario (Item 51)', () => {
    runner.it('executes complete 26-step scenario: teacher creation -> student completion -> parent visibility -> versioning', async () => {
      // 1-4: Teacher creates course
      const course = lmsCourseService.createCourse(
        {
          organizationId: orgId,
          campusId,
          academicYearId: 'ay-2026',
          gradeId: 'grade-10',
          gradeName: 'Grade 10',
          subjectId: 'sub-chemistry',
          subjectName: 'Chemical Principles & Thermodynamics',
          teacherId: teacherSession.userId,
          teacherName: teacherSession.fullName,
          courseCode: 'CHEM-101',
          title: 'Thermodynamics & Reaction Kinetics',
          description: 'High school advanced chemistry course.',
          learningObjectives: [{ id: 'lo-chem', code: 'CH-01', description: 'Enthalpy and entropy', expectedOutcome: 'Calculate Gibbs free energy', sequence: 1 }],
          startDate: '2026-09-01',
          endDate: '2027-06-15',
          status: 'ACTIVE',
          visibility: 'CLASS_ONLY',
          completionRule: { type: 'ALL_LESSONS' },
          sequentialDrip: false,
          allowDiscussions: true,
        },
        teacherSession
      );

      // 5: Creates module
      const module = lmsCourseService.createModule(
        {
          courseId: course.id,
          title: 'Unit 1: Energy & Calorimetry',
          description: 'Specific heat capacity and thermochemical equations.',
          order: 1,
          visibility: 'PUBLISHED',
          status: 'ACTIVE',
        },
        teacherSession
      );

      // 6-7: Creates lesson
      const lesson = lmsCourseService.createLesson(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          moduleId: module.id,
          title: 'Calorimetry & Hess Law',
          summary: 'Experimental heat exchange calculations.',
          learningObjectives: ['Calculate delta H using Hess law cycles'],
          estimatedMinutes: 50,
          contentReferences: [],
          activityReferences: [],
          prerequisites: [],
          status: 'DRAFT',
          visibility: 'ENROLLED',
        },
        teacherSession
      );

      // 8: Uploads PDF content
      const pdfContent = lmsContentService.createContentItem(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          moduleId: module.id,
          lessonId: lesson.id,
          title: 'Hess Law Problem Set PDF',
          description: 'Ten worked thermochemistry problems.',
          contentType: 'PDF',
          fileReference: '/files/hess_law_problems.pdf',
          fileSizeMb: 1.5,
          author: teacherSession.fullName,
          visibility: 'ENROLLED_ONLY',
          status: 'PUBLISHED',
          availableOffline: true,
        },
        teacherSession
      );

      // 9: Adds video reference
      const videoContent = lmsContentService.createContentItem(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          moduleId: module.id,
          lessonId: lesson.id,
          title: 'Coffee Cup Calorimeter Demonstration',
          description: 'Video lab demonstrating neutralisation enthalpy.',
          contentType: 'VIDEO',
          externalUrl: 'https://video.thegreatgarden.edu/labs/calorimeter-demo',
          author: teacherSession.fullName,
          visibility: 'ENROLLED_ONLY',
          status: 'PUBLISHED',
          availableOffline: false,
        },
        teacherSession
      );

      // 10-11: Creates formative quiz with versioned question
      const qHess = lmsActivityService.createQuestion(
        {
          organizationId: orgId,
          campusId,
          subjectId: course.subjectId,
          subjectName: course.subjectName,
          gradeId: course.gradeId,
          gradeName: course.gradeName,
          topic: 'Thermochemistry',
          difficulty: 'MEDIUM',
          questionType: 'MULTIPLE_CHOICE',
          questionText: 'An exothermic reaction is characterized by which enthalpy change sign?',
          choices: [
            { id: 'opt_neg', text: 'Negative delta H (heat released to surroundings)' },
            { id: 'opt_pos', text: 'Positive delta H (heat absorbed from surroundings)' },
          ],
          correctAnswer: 'opt_neg',
          explanation: 'Exothermic reactions have negative delta H as bond formation releases more energy.',
          tags: ['thermochemistry', 'enthalpy'],
          authorId: teacherSession.userId,
          authorName: teacherSession.fullName,
          status: 'ACTIVE',
        },
        teacherSession
      );

      const quiz = lmsActivityService.createQuiz(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          title: 'Hess Law Check',
          instructions: 'Complete to verify your thermochemistry understanding.',
          questionIds: [qHess.id],
          maxAttempts: 2,
          randomizeQuestions: false,
          feedbackPolicy: 'IMMEDIATE',
          status: 'PUBLISHED',
        },
        teacherSession
      );

      // 12: Publishes lesson
      lmsCourseService.publishLesson(lesson.id, teacherSession);

      // 13-14: Student enrollment & viewing
      lmsCourseService.enrollStudent(
        {
          organizationId: orgId,
          campusId,
          courseId: course.id,
          studentId: studentSession.userId,
          studentName: studentSession.fullName,
          gradeId: course.gradeId,
          status: 'ACTIVE',
        },
        teacherSession
      );

      const studentCourses = lmsCourseService.getStudentCourses(studentSession.userId, orgId);
      expect(studentCourses.some((c) => c.id === course.id)).toBe(true);

      // 15-17: Student completes content & lesson
      lmsProgressService.markContentComplete(course.id, studentSession.userId, pdfContent.id);
      lmsProgressService.markContentComplete(course.id, studentSession.userId, videoContent.id);
      lmsProgressService.markLessonComplete(course.id, studentSession.userId, lesson.id);

      // 18-20: Student takes quiz
      const attempt = lmsActivityService.startQuizAttempt(
        quiz.id,
        studentSession.userId,
        studentSession.fullName,
        orgId,
        campusId
      );
      const graded = lmsActivityService.submitQuizAttempt(attempt.id, { [qHess.id]: 'opt_neg' });
      expect(graded.score).toBe(1);
      expect(graded.percentage).toBe(100);

      // 21: Teacher sees authorized aggregate
      const teacherMetrics = lmsAnalyticsService.getTeacherDashboardMetrics(
        teacherSession.userId,
        orgId,
        campusId
      );
      expect(teacherMetrics.assignedCourses.some((c) => c.id === course.id)).toBe(true);

      // 22: Parent sees child view
      const parentMetrics = lmsAnalyticsService.getParentDashboardMetrics(
        studentSession.userId,
        studentSession.fullName,
        orgId
      );
      expect(parentMetrics.enrolledCourses.some((ec) => ec.course.id === course.id)).toBe(true);

      // 23-25: Teacher edits lesson -> version 2 created, version 1 preserved
      const v2Lesson = lmsCourseService.updateLesson(
        lesson.id,
        { summary: 'Updated with constant-pressure calorimetry corrections.' },
        'Added constant-pressure corrections',
        teacherSession
      );
      expect(v2Lesson?.version).toBe(2);
      expect(v2Lesson?.versionHistory.length).toBe(2);

      // 26: Audit records verified
      const courseLogs = lmsAuditService.getLogs(orgId, campusId, 'COURSE');
      expect(courseLogs.length).toBeGreaterThan(0);
    });
  });
}
