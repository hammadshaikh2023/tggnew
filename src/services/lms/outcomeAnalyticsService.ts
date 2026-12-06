/**
 * The Great Garden School OS - Learning Outcome Analytics & Coverage Service
 * Phase 20B: Pedagogical Coverage Metrics, Domain Mastery Distributions & Factual Progress.
 */

import {
  OutcomeCoverageReport,
  OutcomeDomain,
} from '../../types/learningOutcomes';
import { learningOutcomeService } from './learningOutcomeService';
import { competencyEvidenceService } from './competencyEvidenceService';

class OutcomeAnalyticsService {
  public getOutcomeCoverageReport(
    orgId: string,
    campusId: string,
    params: {
      subjectId?: string;
      gradeId?: string;
      academicYearId?: string;
    }
  ): OutcomeCoverageReport {
    const outcomes = learningOutcomeService.getAllOutcomes(orgId, campusId, {
      subjectId: params.subjectId,
      gradeId: params.gradeId,
      status: 'ACTIVE',
    });

    const allMappings = learningOutcomeService.getAllMappings();
    const allEvidence = competencyEvidenceService.getAllEvidence(orgId, campusId, {
      subjectId: params.subjectId,
      gradeId: params.gradeId,
    });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let mappedCount = 0;
    let withEvidenceCount = 0;
    let recentEvidenceCount = 0;

    const domainStats: Partial<
      Record<
        OutcomeDomain,
        { total: number; mapped: number; evidenceCollected: number; percentage: number }
      >
    > = {};

    outcomes.forEach((outc) => {
      // Domain tracker
      if (!domainStats[outc.domain]) {
        domainStats[outc.domain] = { total: 0, mapped: 0, evidenceCollected: 0, percentage: 0 };
      }
      domainStats[outc.domain]!.total += 1;

      // Mappings
      const mappings = allMappings.filter((m) => m.outcomeId === outc.id);
      if (mappings.length > 0) {
        mappedCount += 1;
        domainStats[outc.domain]!.mapped += 1;
      }

      // Evidence
      const evd = allEvidence.filter((e) => e.outcomeIds.includes(outc.id));
      if (evd.length > 0) {
        withEvidenceCount += 1;
        domainStats[outc.domain]!.evidenceCollected += evd.length;

        const hasRecent = evd.some((e) => new Date(e.dateObserved) >= thirtyDaysAgo);
        if (hasRecent) {
          recentEvidenceCount += 1;
        }
      }
    });

    // Calculate domain percentages
    Object.keys(domainStats).forEach((key) => {
      const d = domainStats[key as OutcomeDomain]!;
      d.percentage = d.total > 0 ? Math.round((d.mapped / d.total) * 100) : 0;
    });

    const total = outcomes.length;
    const coveragePercentage = total > 0 ? Math.round((mappedCount / total) * 100) : 0;

    return {
      subjectId: params.subjectId || 'sub-science-08',
      subjectName: 'Integrated Sciences',
      gradeId: params.gradeId || 'grade-08',
      gradeName: 'Grade 8',
      academicYearId: params.academicYearId || 'ay-2025-2026',
      totalOutcomes: total,
      mappedOutcomes: mappedCount,
      unmappedOutcomes: total - mappedCount,
      outcomesWithEvidence: withEvidenceCount,
      outcomesWithoutEvidence: total - withEvidenceCount,
      outcomesWithRecentEvidence: recentEvidenceCount,
      coveragePercentage,
      domainBreakdown: domainStats,
    };
  }
}

export const outcomeAnalyticsService = new OutcomeAnalyticsService();
