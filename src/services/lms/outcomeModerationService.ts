/**
 * The Great Garden School OS - Academic Moderation Service
 * Phase 20B: Coordinator Oversight, Inter-Rater Reliability & Formative Calibration.
 */

import { ModerationRecord, ModerationStatus } from '../../types/learningOutcomes';
import { competencyEvidenceService } from './competencyEvidenceService';
import { rubricService } from './rubricService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_MODERATION = 'tgg_lms_outcome_moderation';

function generateModerationNumber(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `TGG-MOD-${year}-${randomSuffix}`;
}

const SEED_MODERATION_RECORDS: ModerationRecord[] = [
  {
    id: 'mod-2026-001',
    moderationNumber: 'TGG-MOD-2026-701001',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    coordinatorId: 'usr-coord-evelyn',
    coordinatorName: 'Dr. Evelyn Reed',
    targetType: 'EVIDENCE',
    targetId: 'evd-2026-001',
    targetTitle: 'Cellular Respiration Microscopic Smear & Fermentation Graph',
    studentName: 'Alex Morgan',
    teacherName: 'Sarah Jenkins',
    originalLevel: 'PROFICIENT',
    moderatedLevel: 'PROFICIENT',
    status: 'APPROVED',
    comments: 'Teacher assessment strictly adheres to the Middle School STEM Rubric descriptors.',
    interRaterNotes: 'Agreement index 1.0. No calibration adjustment needed.',
    dateModerated: '2026-01-19T10:30:00Z',
  },
  {
    id: 'mod-2026-002',
    moderationNumber: 'TGG-MOD-2026-701002',
    organizationId: 'org-the-great-garden',
    campusId: 'campus-main',
    coordinatorId: 'usr-coord-evelyn',
    coordinatorName: 'Dr. Evelyn Reed',
    targetType: 'RUBRIC_ASSESSMENT',
    targetId: 'ra-2026-001',
    targetTitle: 'STEM Empirical Lab Investigation Rubric Assessment',
    studentName: 'Alex Morgan',
    teacherName: 'Sarah Jenkins',
    originalLevel: 'PROFICIENT',
    moderatedLevel: 'PROFICIENT',
    status: 'APPROVED',
    comments: 'Evaluation verified. Points distribution across criteria 1 through 4 is well documented.',
    interRaterNotes: 'High inter-rater consistency across science department faculty.',
    dateModerated: '2026-01-19T10:00:00Z',
  },
];

class OutcomeModerationService {
  private records: ModerationRecord[] = [...SEED_MODERATION_RECORDS];
  private initialized = false;

  private getStorage(): ModerationRecord[] {
    if (this.initialized) return this.records;
    this.initialized = true;
    try {
      if (typeof localStorage !== 'undefined') {
        const data = localStorage.getItem(STORAGE_KEY_MODERATION);
        if (data) {
          this.records = JSON.parse(data);
        } else {
          localStorage.setItem(STORAGE_KEY_MODERATION, JSON.stringify(this.records));
        }
      }
    } catch {
      // Memory fallback
    }
    return this.records;
  }

  private setStorage(data: ModerationRecord[]): void {
    this.records = data;
    this.initialized = true;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_MODERATION, JSON.stringify(data));
      }
    } catch {
      // Memory fallback
    }
  }

  public getModerationRecords(orgId: string, campusId?: string): ModerationRecord[] {
    const list = this.getStorage();
    return list.filter((r) => {
      if (r.organizationId !== orgId) return false;
      if (campusId && r.campusId !== campusId) return false;
      return true;
    });
  }

  public moderateEvidence(
    evidenceId: string,
    moderatedLevel: string,
    status: ModerationStatus,
    comments: string,
    interRaterNotes: string,
    session: UserSession
  ): ModerationRecord {
    const evidence = competencyEvidenceService.getEvidenceById(evidenceId);
    if (!evidence) {
      throw new Error(`Evidence with id "${evidenceId}" not found.`);
    }

    const list = this.getStorage();
    const newRecord: ModerationRecord = {
      id: `mod-${Date.now()}`,
      moderationNumber: generateModerationNumber(),
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus-main',
      coordinatorId: session.userId,
      coordinatorName: session.fullName || 'Academic Coordinator',
      targetType: 'EVIDENCE',
      targetId: evidenceId,
      targetTitle: evidence.title,
      studentName: evidence.studentName,
      teacherName: evidence.teacherName,
      originalLevel: evidence.masteryDemonstrated,
      moderatedLevel,
      status,
      comments,
      interRaterNotes,
      dateModerated: new Date().toISOString(),
    };

    list.unshift(newRecord);
    this.setStorage(list);

    // Update evidence with moderation metadata
    competencyEvidenceService.updateEvidence(
      evidenceId,
      {
        status: 'MODERATED',
        moderationComment: comments,
        moderatedBy: session.fullName || session.userId,
        moderatedAt: new Date().toISOString(),
      },
      session
    );

    return newRecord;
  }

  public moderateRubricAssessment(
    assessmentId: string,
    moderatedLevel: string,
    status: ModerationStatus,
    comments: string,
    interRaterNotes: string,
    session: UserSession
  ): ModerationRecord {
    const assessment = rubricService.getAssessmentById(assessmentId);
    if (!assessment) {
      throw new Error(`Assessment with id "${assessmentId}" not found.`);
    }

    const list = this.getStorage();
    const newRecord: ModerationRecord = {
      id: `mod-${Date.now()}`,
      moderationNumber: generateModerationNumber(),
      organizationId: session.organizationId,
      campusId: session.campusId || 'campus-main',
      coordinatorId: session.userId,
      coordinatorName: session.fullName || 'Academic Coordinator',
      targetType: 'RUBRIC_ASSESSMENT',
      targetId: assessmentId,
      targetTitle: assessment.templateName,
      studentName: assessment.studentName,
      teacherName: assessment.teacherName,
      originalLevel: assessment.masteryLevel,
      moderatedLevel,
      status,
      comments,
      interRaterNotes,
      dateModerated: new Date().toISOString(),
    };

    list.unshift(newRecord);
    this.setStorage(list);

    // Update rubric assessment
    rubricService.updateAssessment(
      assessmentId,
      {
        status: 'MODERATED',
        moderatorNotes: comments,
        moderatedBy: session.fullName || session.userId,
        moderatedAt: new Date().toISOString(),
      },
      session
    );

    return newRecord;
  }
}

export const outcomeModerationService = new OutcomeModerationService();
