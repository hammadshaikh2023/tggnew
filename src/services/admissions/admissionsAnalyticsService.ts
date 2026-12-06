/**
 * The Great Garden School OS - Admissions Analytics & Pipeline Metrics Service
 * Computes deterministic statistics, pipeline conversion funnels, source attribution, and workload distribution.
 * Strictly free of automated/predictive scoring or ranking of children.
 */

import { admissionCycleService } from './admissionCycleService';
import { prospectService } from './prospectService';
import { applicantService } from './applicantService';
import { admissionApplicationService } from './admissionApplicationService';

export interface AdmissionsKpiSummary {
  totalCycles: number;
  openCycles: number;
  totalOfferings: number;
  totalCapacity: number;
  totalEnrolledOrApplied: number;
  capacityUtilizationPct: number;
  totalProspects: number;
  convertedProspects: number;
  prospectConversionRate: number;
  totalApplicants: number;
  totalApplications: number;
  submittedApplications: number;
  underReviewApplications: number;
  incompleteApplications: number;
  draftApplications: number;
  waitlistedApplications: number;
  completeApplicationsRate: number;
}

export interface PipelineStageCount {
  stage: string;
  count: number;
  color: string;
  description: string;
}

export interface SourceDistribution {
  source: string;
  count: number;
  percentage: number;
}

export interface OfficerWorkload {
  officerName: string;
  assignedCount: number;
  underReviewCount: number;
  incompleteCount: number;
}

class AdmissionsAnalyticsService {
  public getKpis(orgId: string = 'org_the_great_garden', campusId?: string): AdmissionsKpiSummary {
    const cycles = admissionCycleService.getCycles({ organizationId: orgId, campusId });
    const offerings = admissionCycleService.getOfferings({ organizationId: orgId, campusId });
    const prospects = prospectService.getProspects({ organizationId: orgId, campusId });
    const applicants = applicantService.getApplicants({ organizationId: orgId, campusId });
    const applications = admissionApplicationService.getApplications({ organizationId: orgId, campusId });

    const openCycles = cycles.filter((c) => c.status === 'OPEN').length;
    const totalCapacity = offerings.reduce((acc, o) => acc + (o.applicationCapacity || 0), 0);
    const totalEnrolledOrApplied = offerings.reduce((acc, o) => acc + (o.applicationCount || 0), 0);
    const capacityUtilizationPct = totalCapacity > 0 ? Math.round((totalEnrolledOrApplied / totalCapacity) * 100) : 0;

    const totalProspects = prospects.length;
    const convertedProspects = prospects.filter((p) => p.status === 'CONVERTED').length;
    const prospectConversionRate = totalProspects > 0 ? Math.round((convertedProspects / totalProspects) * 100) : 0;

    const submittedApplications = applications.filter((a) => a.status === 'SUBMITTED').length;
    const underReviewApplications = applications.filter((a) => a.status === 'UNDER_ADMIN_REVIEW').length;
    const incompleteApplications = applications.filter((a) => a.status === 'INCOMPLETE').length;
    const draftApplications = applications.filter((a) => a.status === 'DRAFT' || a.status === 'IN_PROGRESS').length;
    const waitlistedApplications = applications.filter((a) => a.status === 'WAITLISTED').length;

    const completeCount = applications.filter((a) => a.completenessStatus === 'COMPLETE').length;
    const completeApplicationsRate = applications.length > 0 ? Math.round((completeCount / applications.length) * 100) : 0;

    return {
      totalCycles: cycles.length,
      openCycles,
      totalOfferings: offerings.length,
      totalCapacity,
      totalEnrolledOrApplied,
      capacityUtilizationPct,
      totalProspects,
      convertedProspects,
      prospectConversionRate,
      totalApplicants: applicants.length,
      totalApplications: applications.length,
      submittedApplications,
      underReviewApplications,
      incompleteApplications,
      draftApplications,
      waitlistedApplications,
      completeApplicationsRate,
    };
  }

  public getPipelineStages(orgId: string = 'org_the_great_garden', campusId?: string): PipelineStageCount[] {
    const prospects = prospectService.getProspects({ organizationId: orgId, campusId });
    const applications = admissionApplicationService.getApplications({ organizationId: orgId, campusId });

    return [
      {
        stage: 'Inquiries & Leads',
        count: prospects.filter((p) => ['NEW', 'CONTACTED', 'INTERESTED'].includes(p.status)).length,
        color: 'slate',
        description: 'New leads and early prospective parent inquiries',
      },
      {
        stage: 'Draft / In-Progress',
        count: applications.filter((a) => ['DRAFT', 'IN_PROGRESS'].includes(a.status)).length,
        color: 'amber',
        description: 'Parent initiated forms not yet formally submitted',
      },
      {
        stage: 'Submitted (Intake)',
        count: applications.filter((a) => a.status === 'SUBMITTED').length,
        color: 'blue',
        description: 'Submitted applications awaiting administrative allocation',
      },
      {
        stage: 'Under Staff Review',
        count: applications.filter((a) => a.status === 'UNDER_ADMIN_REVIEW').length,
        color: 'purple',
        description: 'Under active verification by Admissions Officer',
      },
      {
        stage: 'Incomplete / Awaiting Docs',
        count: applications.filter((a) => a.status === 'INCOMPLETE').length,
        color: 'rose',
        description: 'Missing mandatory transcripts or certificates',
      },
      {
        stage: 'Waitlisted',
        count: applications.filter((a) => a.status === 'WAITLISTED').length,
        color: 'teal',
        description: 'Held in reserve list due to offering capacity limits',
      },
    ];
  }

  public getSourceDistribution(orgId: string = 'org_the_great_garden', campusId?: string): SourceDistribution[] {
    const applications = admissionApplicationService.getApplications({ organizationId: orgId, campusId });
    const counts: Record<string, number> = {};

    applications.forEach((a) => {
      counts[a.source] = (counts[a.source] || 0) + 1;
    });

    const total = applications.length || 1;
    return Object.entries(counts).map(([source, count]) => ({
      source,
      count,
      percentage: Math.round((count / total) * 100),
    }));
  }

  public getOfficerWorkloads(orgId: string = 'org_the_great_garden', campusId?: string): OfficerWorkload[] {
    const applications = admissionApplicationService.getApplications({ organizationId: orgId, campusId });
    const map: Record<string, { total: number; underReview: number; incomplete: number }> = {};

    for (const a of applications) {
      const name = a.assignedAdmissionsOfficerName || 'Unassigned Queue';
      if (!map[name]) {
        map[name] = { total: 0, underReview: 0, incomplete: 0 };
      }
      map[name].total += 1;
      if (a.status === 'UNDER_ADMIN_REVIEW') map[name].underReview += 1;
      if (a.status === 'INCOMPLETE') map[name].incomplete += 1;
    }

    return Object.entries(map).map(([officerName, stats]) => ({
      officerName,
      assignedCount: stats.total,
      underReviewCount: stats.underReview,
      incompleteCount: stats.incomplete,
    }));
  }
}

export const admissionsAnalyticsService = new AdmissionsAnalyticsService();
