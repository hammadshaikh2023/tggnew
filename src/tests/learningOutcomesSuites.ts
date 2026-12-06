/**
 * The Great Garden School OS - Learning Outcomes, Rubrics, Formative Gradebook & Evidence Test Suite
 * Phase 20B: Functional Verification of Outcomes, Versioning, Mappings, Rubric Templates,
 * Formative Assessments, Competency Evidence, Student Portfolios & Academic Moderation.
 */

import { TestRunner, expect } from './testRunner';
import { UserSession } from '../types/auth';
import { getDefaultRolePermissions } from '../config/permissions.config';
import {
  learningOutcomeService,
  rubricService,
  competencyEvidenceService,
  formativeGradebookService,
  learningPortfolioService,
  outcomeModerationService,
  outcomeAnalyticsService,
} from '../services/lms';

export function registerLearningOutcomesTests(runner: TestRunner) {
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

  const coordinatorSession: UserSession = {
    userId: 'usr-coord-evelyn',
    fullName: 'Dr. Evelyn Reed',
    email: 'evelyn.reed@thegreatgarden.edu',
    primaryRole: 'academic_coordinator',
    activeRole: 'academic_coordinator',
    organizationId: orgId,
    organizationName: 'The Great Garden School',
    campusId,
    campusName: 'Main Campus',
    permissions: getDefaultRolePermissions('academic_coordinator'),
    token: 'jwt_coord_evelyn',
    expiresAt: new Date(Date.now() + 3600000).toISOString(),
  };

  runner.describe('Phase 20B — Standards-based Learning Outcomes & Versioning', () => {
    runner.it('creates learning outcomes with TGG-LO number and initial version 1', async () => {
      const outcome = learningOutcomeService.createOutcome(
        {
          organizationId: orgId,
          campusId,
          academicYearId: 'ay-2025-2026',
          subjectId: 'sub-science-08',
          subjectName: 'Integrated Sciences',
          gradeId: 'grade-08',
          gradeName: 'Grade 8',
          code: 'SCI-8-LO-99',
          title: 'Thermodynamics in Chemical Reactions',
          description: 'Explain endothermic and exothermic phase changes using molecular kinetic models.',
          domain: 'ANALYSIS',
          level: 'PROFICIENT',
          status: 'ACTIVE',
          effectiveFrom: new Date().toISOString(),
          effectiveTo: null,
          createdBy: teacherSession.fullName,
        },
        teacherSession
      );

      expect(outcome.outcomeNumber.startsWith('TGG-LO-')).toBe(true);
      expect(outcome.version).toBe(1);
      expect(outcome.status).toBe('ACTIVE');
      expect(outcome.domain).toBe('ANALYSIS');

      const fetched = learningOutcomeService.getOutcomeById(outcome.id);
      expect(fetched?.title).toBe('Thermodynamics in Chemical Reactions');
    });

    runner.it('bumps version number and preserves version history on material changes', async () => {
      const outcome = learningOutcomeService.createOutcome(
        {
          organizationId: orgId,
          campusId,
          academicYearId: 'ay-2025-2026',
          subjectId: 'sub-science-08',
          gradeId: 'grade-08',
          code: 'SCI-8-LO-88',
          title: 'Basic Ecosystem Cycles',
          description: 'Identify carbon and nitrogen pathways.',
          domain: 'KNOWLEDGE',
          level: 'INTRODUCTORY',
          status: 'ACTIVE',
          effectiveFrom: new Date().toISOString(),
          effectiveTo: null,
          createdBy: teacherSession.fullName,
        },
        teacherSession
      );

      expect(outcome.version).toBe(1);

      // Material change: update title & description
      const updated = learningOutcomeService.updateOutcome(
        outcome.id,
        {
          title: 'Biogeochemical Cycles & Ecological Dynamics',
          description: 'Analyze quantitative trophic energy loss across carbon, nitrogen, and phosphorus cycles.',
          domain: 'ANALYSIS',
          level: 'ADVANCED',
        },
        teacherSession,
        'Elevated outcome rigor to advanced analytical expectations.'
      );

      expect(updated.version).toBe(2);
      expect(updated.versionHistory?.length).toBe(1);
      expect(updated.versionHistory?.[0].previousTitle).toBe('Basic Ecosystem Cycles');
      expect(updated.versionHistory?.[0].changeSummary).toBe('Elevated outcome rigor to advanced analytical expectations.');
    });

    runner.it('maps outcomes to course, module, lesson, and activity with weights', async () => {
      const outcome = learningOutcomeService.getAllOutcomes(orgId, campusId)[0];
      const mapping = learningOutcomeService.createMapping(
        {
          outcomeId: outcome.id,
          subjectId: outcome.subjectId,
          gradeId: outcome.gradeId,
          courseId: 'crs-sci-801',
          courseName: 'Middle School Biology & Ecology',
          lessonTitle: 'Cellular Respiration in Living Organisms',
          activityTitle: 'Yeast Fermentation & Respiration Observation Lab',
          weight: 40,
        },
        teacherSession
      );

      expect(mapping.outcomeId).toBe(outcome.id);
      expect(mapping.weight).toBe(40);

      const mappings = learningOutcomeService.getMappingsForOutcome(outcome.id);
      expect(mappings.some((m) => m.id === mapping.id)).toBe(true);

      // Clean up mapping
      learningOutcomeService.deleteMapping(mapping.id);
      const afterDelete = learningOutcomeService.getMappingsForOutcome(outcome.id);
      expect(afterDelete.some((m) => m.id === mapping.id)).toBe(false);
    });
  });

  runner.describe('Phase 20B — Multi-Criteria Rubric Templates & Assessments', () => {
    runner.it('creates rubric templates with criteria, levels, and point scales', async () => {
      const rubric = rubricService.createTemplate(
        {
          organizationId: orgId,
          campusId,
          name: 'English Analytical Essay Writing Rubric',
          description: 'Evaluates thesis clarity, textual citations, rhetoric, and grammatical flow.',
          subjectId: 'sub-english-08',
          subjectName: 'English Literature',
          gradeId: 'grade-08',
          gradeName: 'Grade 8',
          status: 'ACTIVE',
          scoringType: 'ANALYTIC',
          maxScore: 8,
          criteria: [
            {
              id: 'crit-eng-01',
              code: 'CRIT-THESIS',
              title: 'Thesis Statement & Argument Formulation',
              description: 'Clarity and defensibility of central literary claim.',
              weight: 50,
              levels: [
                { id: 'l1', levelNumber: 1, name: 'Beginning', points: 1, description: 'No clear thesis.', descriptorGuidance: 'Define main claim.' },
                { id: 'l2', levelNumber: 2, name: 'Developing', points: 2, description: 'Vague assertion.', descriptorGuidance: 'Sharpen focus.' },
                { id: 'l3', levelNumber: 3, name: 'Proficient', points: 3, description: 'Clear, defensible thesis.', descriptorGuidance: 'Meets benchmark.' },
                { id: 'l4', levelNumber: 4, name: 'Exemplary', points: 4, description: 'Nuanced, persuasive claim.', descriptorGuidance: 'Exceptional insight.' },
              ],
            },
            {
              id: 'crit-eng-02',
              code: 'CRIT-EVIDENCE',
              title: 'Textual Evidence & Citation Analysis',
              description: 'Synthesis of primary quotes with explanatory commentary.',
              weight: 50,
              levels: [
                { id: 'l5', levelNumber: 1, name: 'Beginning', points: 1, description: 'Quotes without explanation.', descriptorGuidance: 'Explain citations.' },
                { id: 'l6', levelNumber: 2, name: 'Developing', points: 2, description: 'Basic explanation provided.', descriptorGuidance: 'Deepen analysis.' },
                { id: 'l7', levelNumber: 3, name: 'Proficient', points: 3, description: 'Effective integration of evidence.', descriptorGuidance: 'Expected level.' },
                { id: 'l8', levelNumber: 4, name: 'Exemplary', points: 4, description: 'Seamless textual synthesis.', descriptorGuidance: 'Mastery demonstrated.' },
              ],
            },
          ],
          createdBy: teacherSession.fullName,
        },
        teacherSession
      );

      expect(rubric.templateNumber.startsWith('TGG-RUB-')).toBe(true);
      expect(rubric.criteria.length).toBe(2);
      expect(rubric.scoringType).toBe('ANALYTIC');

      const retrieved = rubricService.getTemplateById(rubric.id);
      expect(retrieved?.name).toBe('English Analytical Essay Writing Rubric');
    });

    runner.it('records rubric assessments calculating score, percentage, and mastery level', async () => {
      const templates = rubricService.getAllTemplates(orgId, campusId);
      const template = templates[0];

      const assessment = rubricService.createAssessment(
        {
          organizationId: orgId,
          campusId,
          templateId: template.id,
          templateName: template.name,
          studentId: 'usr-student-alex',
          studentName: 'Alex Morgan',
          teacherId: teacherSession.userId,
          teacherName: teacherSession.fullName,
          courseId: 'crs-sci-801',
          activityTitle: 'Lab Performance',
          criteriaScores: [
            {
              criterionId: template.criteria[0].id,
              criterionTitle: template.criteria[0].title,
              selectedLevelId: template.criteria[0].levels[2].id,
              levelName: template.criteria[0].levels[2].name,
              levelNumber: 3,
              pointsAwarded: 3,
              maxPoints: 4,
              qualitativeFeedback: 'Solid variable control.',
            },
          ],
          totalScore: 14,
          maxScore: 16,
          overallFeedback: 'Excellent investigative work demonstrating high rigor.',
          nextSteps: 'Explore multi-variable controls.',
          dateAssessed: new Date().toISOString(),
          status: 'PUBLISHED',
        },
        teacherSession
      );

      expect(assessment.assessmentNumber.startsWith('TGG-RA-')).toBe(true);
      expect(assessment.percentageScore).toBe(87.5);
      expect(assessment.masteryLevel).toBe('PROFICIENT');
      expect(assessment.status).toBe('PUBLISHED');
    });
  });

  runner.describe('Phase 20B — Competency Evidence, Self-Reflection & Observations', () => {
    runner.it('creates competency evidence with attachments and observations', async () => {
      const evidence = competencyEvidenceService.createEvidence(
        {
          organizationId: orgId,
          campusId,
          studentId: 'usr-student-alex',
          studentName: 'Alex Morgan',
          teacherId: teacherSession.userId,
          teacherName: teacherSession.fullName,
          subjectId: 'sub-science-08',
          gradeId: 'grade-08',
          courseId: 'crs-sci-801',
          outcomeIds: ['lo-sci-001'],
          title: 'Spectroscopy Colorimeter Calibration Lab',
          description: 'Calibration curve showing absorbance vs concentration.',
          observationNotes: 'Student calibrated baseline with deionized water before zeroing sensor.',
          evidenceType: 'WORK_SAMPLE',
          attachments: [
            {
              id: 'att-spec-01',
              fileName: 'calibration_curve.csv',
              fileType: 'text/csv',
              fileSize: '45 KB',
              url: '#',
            },
          ],
          masteryDemonstrated: 'PROFICIENT',
          teacherFeedback: 'Accurate baseline setting.',
          dateObserved: new Date().toISOString(),
          status: 'VERIFIED',
        },
        teacherSession
      );

      expect(evidence.evidenceNumber.startsWith('TGG-EVD-')).toBe(true);
      expect(evidence.attachments.length).toBe(1);
      expect(evidence.masteryDemonstrated).toBe('PROFICIENT');

      const fetched = competencyEvidenceService.getEvidenceById(evidence.id);
      expect(fetched?.title).toBe('Spectroscopy Colorimeter Calibration Lab');
    });

    runner.it('allows students to submit self-reflections with confidence ratings', async () => {
      const evidences = competencyEvidenceService.getAllEvidence(orgId, campusId);
      const evd = evidences[0];

      const updated = competencyEvidenceService.addStudentReflection(
        evd.id,
        {
          submittedAt: new Date().toISOString(),
          reflectionText: 'I discovered that holding the cuvette by the frosted sides prevents fingerprint distortion.',
          confidenceRating: 5,
          questionsRaised: 'Can this measure protein turbidity?',
        },
        teacherSession
      );

      expect(updated.studentReflection?.confidenceRating).toBe(5);
      expect(updated.studentReflection?.reflectionText.includes('fingerprint distortion')).toBe(true);
    });
  });

  runner.describe('Phase 20B — Formative Gradebook & Competency Matrix', () => {
    runner.it('aggregates outcomes matrix, mastery distributions, and class stats', async () => {
      const gradebook = formativeGradebookService.getGradebook(orgId, campusId, {
        subjectId: 'sub-science-08',
        gradeId: 'grade-08',
      });

      expect(Array.isArray(gradebook.rows)).toBe(true);
      expect(gradebook.rows.length).toBeGreaterThan(0);
      expect(Array.isArray(gradebook.outcomes)).toBe(true);
      expect(typeof gradebook.classStats.averageProgress).toBe('number');

      const firstRow = gradebook.rows[0];
      expect(typeof firstRow.studentName).toBe('string');
      expect(typeof firstRow.aggregateProgressPercentage).toBe('number');
    });

    runner.it('allows teachers to calibrate outcome grades directly from gradebook', async () => {
      const gradebook = formativeGradebookService.getGradebook(orgId, campusId, {});
      const firstRow = gradebook.rows[0];
      const outcomeId = gradebook.outcomes[0].id;

      formativeGradebookService.updateOutcomeGrade(
        firstRow.studentId,
        outcomeId,
        'ADVANCED',
        98,
        'Demonstrated mastery during lab symposium defense.',
        teacherSession
      );

      const refreshed = formativeGradebookService.getGradebook(orgId, campusId, {});
      const targetStudent = refreshed.rows.find((r) => r.studentId === firstRow.studentId);
      const targetCell = targetStudent?.outcomeScores[outcomeId];

      expect(targetCell?.currentLevel).toBe('ADVANCED');
      expect(targetCell?.scorePercentage).toBe(98);
      expect(targetCell?.latestFeedback).toBe('Demonstrated mastery during lab symposium defense.');
    });
  });

  runner.describe('Phase 20B — Student Portfolios, Goals & Badges', () => {
    runner.it('retrieves student portfolio with timeline, goals, and badges', async () => {
      const portfolio = learningPortfolioService.getPortfolioForStudent(
        'usr-student-alex',
        orgId,
        campusId
      );

      expect(portfolio.studentId).toBe('usr-student-alex');
      expect(portfolio.studentName).toBe('Alex Morgan');
      expect(Array.isArray(portfolio.goals)).toBe(true);
      expect(Array.isArray(portfolio.badges)).toBe(true);
      expect(Array.isArray(portfolio.evidenceTimeline)).toBe(true);
    });

    runner.it('adds a personal growth goal and toggles milestone completion', async () => {
      const newGoal = learningPortfolioService.addPortfolioGoal(
        'usr-student-alex',
        {
          outcomeId: 'lo-sci-001',
          outcomeCode: 'SCI-8-LO-01',
          goalText: 'Deliver an oral presentation on anaerobic cellular pathways.',
          targetDate: '2026-03-30',
        },
        teacherSession
      );

      expect(newGoal.achieved).toBe(false);

      learningPortfolioService.toggleGoalAchievement('usr-student-alex', newGoal.id);
      const portfolio = learningPortfolioService.getPortfolioForStudent(
        'usr-student-alex',
        orgId,
        campusId
      );
      const found = portfolio.goals.find((g) => g.id === newGoal.id);
      expect(found?.achieved).toBe(true);
    });
  });

  runner.describe('Phase 20B — Academic Moderation & Coverage Analytics', () => {
    runner.it('records coordinator moderation reviews with inter-rater reliability notes', async () => {
      const evidences = competencyEvidenceService.getAllEvidence(orgId, campusId);
      const evd = evidences[0];

      const modRecord = outcomeModerationService.moderateEvidence(
        evd.id,
        'PROFICIENT',
        'APPROVED',
        'Observation strictly matches Level 3 descriptors.',
        'Inter-rater agreement index 1.0 verified across science faculty.',
        coordinatorSession
      );

      expect(modRecord.moderationNumber.startsWith('TGG-MOD-')).toBe(true);
      expect(modRecord.status).toBe('APPROVED');
      expect(modRecord.coordinatorName).toBe('Dr. Evelyn Reed');

      const allRecords = outcomeModerationService.getModerationRecords(orgId, campusId);
      expect(allRecords.some((r) => r.id === modRecord.id)).toBe(true);
    });

    runner.it('generates factual outcome coverage reports without subjective student labeling', async () => {
      const coverage = outcomeAnalyticsService.getOutcomeCoverageReport(
        orgId,
        campusId,
        {
          subjectId: 'sub-science-08',
          gradeId: 'grade-08',
        }
      );

      expect(typeof coverage.totalOutcomes).toBe('number');
      expect(typeof coverage.mappedOutcomes).toBe('number');
      expect(typeof coverage.coveragePercentage).toBe('number');
      expect(typeof coverage.outcomesWithEvidence).toBe('number');
      expect(typeof coverage.outcomesWithoutEvidence).toBe('number');
      expect(typeof coverage.domainBreakdown).toBe('object');
    });
  });
}
