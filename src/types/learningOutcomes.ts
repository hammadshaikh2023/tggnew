/**
 * The Great Garden School OS - Learning Outcomes & Formative Assessment Subsystem
 * Phase 20B: Learning Outcomes, Rubric Templates, Formative Gradebook,
 * Competency Evidence, Academic Moderation, Student Portfolios & Outcome Coverage.
 *
 * NOTE: This subsystem governs formative learning, pedagogical feedback, rubrics,
 * and competency evidence. Official examination marks, report cards, and GPA
 * remain strictly authoritative in AssessmentService / ResultService.
 */

// ============================================================================
// 1. DOMAINS & STATUS ENUMS
// ============================================================================

export type OutcomeDomain =
  | 'KNOWLEDGE'
  | 'UNDERSTANDING'
  | 'APPLICATION'
  | 'ANALYSIS'
  | 'COMMUNICATION'
  | 'PROBLEM_SOLVING'
  | 'PRACTICAL_SKILL'
  | 'COLLABORATION'
  | 'CREATIVE_WORK'
  | 'DIGITAL_LITERACY'
  | 'OTHER';

export type OutcomeLevel = 'INTRODUCTORY' | 'DEVELOPING' | 'PROFICIENT' | 'ADVANCED';

export type OutcomeStatus = 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export type RubricTemplateStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';

export type EvidenceType =
  | 'WORK_SAMPLE'
  | 'OBSERVATION'
  | 'AUDIO_VIDEO'
  | 'ARTIFACT'
  | 'SELF_REFLECTION'
  | 'QUIZ_RESULT'
  | 'PROJECT'
  | 'PERFORMANCE';

export type EvidenceStatus = 'PENDING_REVIEW' | 'VERIFIED' | 'MODERATED' | 'ARCHIVED';

export type MasteryScale = 'NOT_ASSESSED' | 'EMERGING' | 'DEVELOPING' | 'PROFICIENT' | 'ADVANCED';

export type ModerationStatus = 'APPROVED' | 'ADJUSTED' | 'RETURNED_FOR_REVISION';

// ============================================================================
// 2. LEARNING OUTCOME MODEL
// ============================================================================

export interface OutcomeVersionRecord {
  version: number;
  changedAt: string;
  changedBy: string;
  changeSummary: string;
  previousTitle: string;
  previousDescription: string;
}

export interface LearningOutcome {
  id: string;
  outcomeNumber: string; // TGG-LO-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  academicYearId: string;
  subjectId: string;
  subjectName?: string;
  gradeId: string;
  gradeName?: string;
  curriculumReferenceId?: string;
  code: string; // e.g. SCI-8-LO-01
  title: string;
  description: string;
  domain: OutcomeDomain;
  level: OutcomeLevel;
  status: OutcomeStatus;
  version: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  versionHistory?: OutcomeVersionRecord[];
}

// ============================================================================
// 3. OUTCOME MAPPING MODEL
// ============================================================================

export interface OutcomeMapping {
  id: string;
  outcomeId: string;
  curriculumId?: string;
  subjectId: string;
  gradeId: string;
  courseId?: string;
  courseName?: string;
  moduleId?: string;
  moduleTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  activityId?: string;
  activityTitle?: string;
  weight?: number;
  mappedAt: string;
  mappedBy: string;
}

// ============================================================================
// 4. RUBRIC TEMPLATE & CRITERIA MODELS
// ============================================================================

export interface RubricLevel {
  id: string;
  levelNumber: number; // 1 to 4 or 5
  name: string; // e.g. Beginning, Developing, Proficient, Exemplary
  description: string;
  points: number; // 1, 2, 3, 4
  descriptorGuidance: string;
}

export interface RubricCriterion {
  id: string;
  code: string; // e.g. CRIT-01
  title: string;
  description: string;
  weight: number; // percentage or relative points
  outcomeId?: string; // Linked learning outcome
  levels: RubricLevel[];
}

export interface RubricTemplate {
  id: string;
  templateNumber: string; // TGG-RUB-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  name: string;
  description: string;
  subjectId: string;
  subjectName?: string;
  gradeId: string;
  gradeName?: string;
  version: number;
  status: RubricTemplateStatus;
  criteria: RubricCriterion[];
  scoringType: 'ANALYTIC' | 'HOLISTIC' | 'CHECKLIST';
  maxScore: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 5. RUBRIC ASSESSMENT (EVALUATION INSTANCE)
// ============================================================================

export interface CriterionAssessmentScore {
  criterionId: string;
  criterionTitle: string;
  selectedLevelId: string;
  levelName: string;
  levelNumber: number;
  pointsAwarded: number;
  maxPoints: number;
  qualitativeFeedback: string;
  evidenceRefId?: string;
}

export interface RubricAssessment {
  id: string;
  assessmentNumber: string; // TGG-RA-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  templateId: string;
  templateName: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  courseId?: string;
  lessonId?: string;
  activityId?: string;
  activityTitle?: string;
  criteriaScores: CriterionAssessmentScore[];
  totalScore: number;
  maxScore: number;
  percentageScore: number;
  masteryLevel: OutcomeLevel;
  overallFeedback: string;
  nextSteps: string;
  dateAssessed: string;
  status: 'DRAFT' | 'SUBMITTED' | 'MODERATED' | 'PUBLISHED';
  moderatorNotes?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 6. COMPETENCY EVIDENCE & OBSERVATIONS
// ============================================================================

export interface EvidenceAttachment {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  url: string;
}

export interface StudentSelfReflection {
  submittedAt: string;
  reflectionText: string;
  confidenceRating: number; // 1 to 5 scale
  questionsRaised?: string;
}

export interface CompetencyEvidence {
  id: string;
  evidenceNumber: string; // TGG-EVD-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  subjectId: string;
  subjectName?: string;
  gradeId: string;
  gradeName?: string;
  courseId?: string;
  lessonId?: string;
  activityId?: string;
  activityTitle?: string;
  outcomeIds: string[];
  title: string;
  description: string;
  observationNotes: string;
  evidenceType: EvidenceType;
  attachments: EvidenceAttachment[];
  masteryDemonstrated: MasteryScale;
  teacherFeedback: string;
  studentReflection?: StudentSelfReflection;
  dateObserved: string;
  status: EvidenceStatus;
  moderationComment?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// 7. FORMATIVE GRADEBOOK & STUDENT PORTFOLIO
// ============================================================================

export interface StudentOutcomeCell {
  outcomeId: string;
  outcomeCode: string;
  outcomeTitle: string;
  domain: OutcomeDomain;
  currentLevel: MasteryScale;
  scorePercentage: number;
  evidenceCount: number;
  lastAssessedDate: string;
  trend: 'UPWARD' | 'STABLE' | 'NEEDS_SUPPORT';
  latestFeedback: string;
  evidenceIds: string[];
}

export interface FormativeGradebookRow {
  studentId: string;
  studentName: string;
  rollNumber: string;
  gradeId: string;
  sectionId: string;
  subjectId: string;
  courseId: string;
  outcomeScores: Record<string, StudentOutcomeCell>;
  domainMastery: Partial<Record<OutcomeDomain, number>>;
  totalOutcomesAssessed: number;
  totalOutcomesCount: number;
  aggregateProgressPercentage: number;
}

export interface PortfolioGoal {
  id: string;
  outcomeId: string;
  outcomeCode: string;
  goalText: string;
  targetDate: string;
  achieved: boolean;
  achievedDate?: string;
}

export interface CompetencyBadge {
  id: string;
  title: string;
  description: string;
  domain: OutcomeDomain;
  earnedDate: string;
  iconName: string;
}

export interface TeacherEndorsement {
  id: string;
  teacherId: string;
  teacherName: string;
  comment: string;
  date: string;
  outcomeId?: string;
}

export interface StudentLearningPortfolio {
  studentId: string;
  studentName: string;
  gradeName: string;
  sectionName: string;
  bio?: string;
  goals: PortfolioGoal[];
  badges: CompetencyBadge[];
  endorsements: TeacherEndorsement[];
  evidenceTimeline: CompetencyEvidence[];
}

// ============================================================================
// 8. ACADEMIC MODERATION & COVERAGE REPORTING
// ============================================================================

export interface ModerationRecord {
  id: string;
  moderationNumber: string; // TGG-MOD-YYYY-NNNNNN
  organizationId: string;
  campusId: string;
  coordinatorId: string;
  coordinatorName: string;
  targetType: 'EVIDENCE' | 'RUBRIC_ASSESSMENT';
  targetId: string;
  targetTitle: string;
  studentName: string;
  teacherName: string;
  originalLevel: string;
  moderatedLevel: string;
  status: ModerationStatus;
  comments: string;
  interRaterNotes: string;
  dateModerated: string;
}

export interface OutcomeCoverageReport {
  subjectId: string;
  subjectName: string;
  gradeId: string;
  gradeName: string;
  academicYearId: string;
  totalOutcomes: number;
  mappedOutcomes: number;
  unmappedOutcomes: number;
  outcomesWithEvidence: number;
  outcomesWithoutEvidence: number;
  outcomesWithRecentEvidence: number;
  coveragePercentage: number;
  domainBreakdown: Partial<
    Record<
      OutcomeDomain,
      {
        total: number;
        mapped: number;
        evidenceCollected: number;
        percentage: number;
      }
    >
  >;
}
