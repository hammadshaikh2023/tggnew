/**
 * The Great Garden School OS - HR Performance Management & Appraisals Service
 * Enforces strict objective-based evaluation (goals, competencies, self-assessments,
 * manager reviews, calibration, employee acknowledgement, and development plans)
 * maintaining absolute separation from student grades or attendance punishment.
 */

import {
  PerformanceCycle,
  PerformanceCycleStatus,
  EmployeeGoal,
  CompetencyDefinition,
  CompetencyAssessmentItem,
  PerformanceReview,
  PerformanceReviewStatus,
  EmployeeDevelopmentPlan,
  EmployeeTrainingRecord,
} from '../../types/hrIntelligence';
import { StaffCategory } from '../../types/employee';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { employeeService } from './employeeService';
import {
  SEED_PERFORMANCE_CYCLES,
  SEED_COMPETENCIES,
  SEED_EMPLOYEE_GOALS,
  SEED_PERFORMANCE_REVIEWS,
  SEED_DEVELOPMENT_PLANS,
  SEED_TRAINING_RECORDS,
} from '../../db/hrIntelligenceSeeds';

const STORAGE_KEYS = {
  CYCLES: 'tgg_hr_perf_cycles_v1',
  COMPETENCIES: 'tgg_hr_perf_competencies_v1',
  GOALS: 'tgg_hr_perf_goals_v1',
  REVIEWS: 'tgg_hr_perf_reviews_v1',
  DEV_PLANS: 'tgg_hr_perf_dev_plans_v1',
  TRAINING: 'tgg_hr_perf_training_v1',
};

class HrPerformanceService {
  private cycles: PerformanceCycle[] = [];
  private competencies: CompetencyDefinition[] = [];
  private goals: EmployeeGoal[] = [];
  private reviews: PerformanceReview[] = [];
  private devPlans: EmployeeDevelopmentPlan[] = [];
  private trainingRecords: EmployeeTrainingRecord[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.loadState();
  }

  private loadState(): void {
    try {
      const c = localStorage.getItem(STORAGE_KEYS.CYCLES);
      this.cycles = c ? JSON.parse(c) : [...SEED_PERFORMANCE_CYCLES];

      const comp = localStorage.getItem(STORAGE_KEYS.COMPETENCIES);
      this.competencies = comp ? JSON.parse(comp) : [...SEED_COMPETENCIES];

      const g = localStorage.getItem(STORAGE_KEYS.GOALS);
      this.goals = g ? JSON.parse(g) : [...SEED_EMPLOYEE_GOALS];

      const r = localStorage.getItem(STORAGE_KEYS.REVIEWS);
      this.reviews = r ? JSON.parse(r) : [...SEED_PERFORMANCE_REVIEWS];

      const dp = localStorage.getItem(STORAGE_KEYS.DEV_PLANS);
      this.devPlans = dp ? JSON.parse(dp) : [...SEED_DEVELOPMENT_PLANS];

      const tr = localStorage.getItem(STORAGE_KEYS.TRAINING);
      this.trainingRecords = tr ? JSON.parse(tr) : [...SEED_TRAINING_RECORDS];
    } catch (e) {
      console.error('[HrPerformanceService] Failed to load from local storage:', e);
      this.cycles = [...SEED_PERFORMANCE_CYCLES];
      this.competencies = [...SEED_COMPETENCIES];
      this.goals = [...SEED_EMPLOYEE_GOALS];
      this.reviews = [...SEED_PERFORMANCE_REVIEWS];
      this.devPlans = [...SEED_DEVELOPMENT_PLANS];
      this.trainingRecords = [...SEED_TRAINING_RECORDS];
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CYCLES, JSON.stringify(this.cycles));
      localStorage.setItem(STORAGE_KEYS.COMPETENCIES, JSON.stringify(this.competencies));
      localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(this.goals));
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(this.reviews));
      localStorage.setItem(STORAGE_KEYS.DEV_PLANS, JSON.stringify(this.devPlans));
      localStorage.setItem(STORAGE_KEYS.TRAINING, JSON.stringify(this.trainingRecords));
      this.notifyListeners();
    } catch (e) {
      console.error('[HrPerformanceService] Failed to save state:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('[HrPerformanceService] Listener error:', err);
      }
    });
  }

  // ==========================================================================
  // PERFORMANCE CYCLES
  // ==========================================================================

  public getCycles(campusId?: string): PerformanceCycle[] {
    if (!campusId) return [...this.cycles];
    return this.cycles.filter((c) => c.campusId === campusId);
  }

  public getCycleById(id: string): PerformanceCycle | undefined {
    return this.cycles.find((c) => c.id === id);
  }

  public createCycle(
    payload: Omit<PerformanceCycle, 'id' | 'createdAt' | 'createdBy' | 'isLocked'>,
    session?: UserSession | null
  ): PerformanceCycle {
    const newCycle: PerformanceCycle = {
      ...payload,
      id: `cycle_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isLocked: false,
      createdAt: new Date().toISOString(),
      createdBy: session?.userId || 'usr_hr_01',
    };

    this.cycles.unshift(newCycle);
    this.saveState();

    auditService.log({
      organizationId: newCycle.organizationId,
      campusId: newCycle.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_PERFORMANCE_CYCLE_CREATED',
      entityType: 'PerformanceCycle',
      entityId: newCycle.id,
      entityName: newCycle.name,
      changesSummary: `Created appraisal cycle: ${newCycle.name} (${newCycle.startDate} to ${newCycle.endDate})`,
      status: 'SUCCESS',
    });

    return newCycle;
  }

  public updateCycleStatus(
    cycleId: string,
    status: PerformanceCycleStatus,
    session?: UserSession | null
  ): PerformanceCycle {
    const cycle = this.getCycleById(cycleId);
    if (!cycle) throw new Error(`Cycle ${cycleId} not found.`);
    if (cycle.isLocked) throw new Error(`Cycle ${cycle.name} is locked and cannot be modified.`);

    cycle.status = status;
    if (status === 'LOCKED') {
      cycle.isLocked = true;
    }
    this.saveState();

    auditService.log({
      organizationId: cycle.organizationId,
      campusId: cycle.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_PERFORMANCE_CYCLE_STATUS_CHANGED',
      entityType: 'PerformanceCycle',
      entityId: cycle.id,
      entityName: cycle.name,
      changesSummary: `Updated status of appraisal cycle [${cycle.name}] to ${status}`,
      status: 'SUCCESS',
    });

    return { ...cycle };
  }

  // ==========================================================================
  // GOALS MANAGEMENT
  // ==========================================================================

  public getGoals(
    params?: { employeeId?: string; cycleId?: string } | string,
    secondCycleId?: string
  ): EmployeeGoal[] {
    let result = [...this.goals];
    if (typeof params === 'string') {
      result = result.filter((g) => g.employeeId === params);
      if (secondCycleId) {
        result = result.filter((g) => g.cycleId === secondCycleId);
      }
      return result;
    }
    if (params?.employeeId) {
      result = result.filter((g) => g.employeeId === params.employeeId);
    }
    const cId = params?.cycleId || secondCycleId;
    if (cId) {
      result = result.filter((g) => g.cycleId === cId);
    }
    return result;
  }

  public getGoalById(id: string): EmployeeGoal | undefined {
    return this.goals.find((g) => g.id === id);
  }

  public createGoal(
    payload: any,
    session?: UserSession | null
  ): EmployeeGoal {
    const weight = Number(payload.weight) || 0;
    // Validate weight limit (0 - 100)
    if (weight <= 0 || weight > 100) {
      throw new Error(`Goal weight must be between 1% and 100%. Received: ${weight}%`);
    }

    const existingGoals = this.getGoals({ employeeId: payload.employeeId, cycleId: payload.cycleId });
    const currentTotalWeight = existingGoals.reduce((sum, g) => sum + g.weight, 0);

    if (currentTotalWeight + weight > 100) {
      throw new Error(
        `Total goal weights for cycle cannot exceed 100%. Current sum: ${currentTotalWeight}%, adding: ${weight}% = ${currentTotalWeight + weight}%`
      );
    }

    const now = new Date().toISOString();
    const newGoal: EmployeeGoal = {
      organizationId: payload.organizationId || 'org_the_great_garden',
      campusId: payload.campusId || 'campus_tgg_main',
      cycleId: payload.cycleId,
      employeeId: payload.employeeId,
      title: payload.title,
      description: payload.description || '',
      category: payload.category || 'ACADEMIC_EXCELLENCE',
      measurementType: payload.measurementType || payload.metricType || 'NUMERIC',
      metricType: payload.metricType || payload.measurementType || 'NUMERIC',
      targetValue: String(payload.targetValue ?? '100'),
      currentValue: String(payload.currentValue ?? '0'),
      weight,
      progressPercent: Number(payload.progressPercent) || 0,
      status: payload.status || 'ACTIVE',
      startDate: payload.startDate || now.split('T')[0],
      dueDate: payload.dueDate || new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
      id: `goal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };

    this.goals.unshift(newGoal);
    this.saveState();

    auditService.log({
      organizationId: newGoal.organizationId,
      campusId: newGoal.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_GOAL_CREATED',
      entityType: 'EmployeeGoal',
      entityId: newGoal.id,
      entityName: newGoal.title,
      changesSummary: `Created goal [${newGoal.title}] with weight ${newGoal.weight}% for employee ${newGoal.employeeId}`,
      status: 'SUCCESS',
    });

    return newGoal;
  }

  public updateGoal(
    id: string,
    updates: Partial<EmployeeGoal>,
    session?: UserSession | null
  ): EmployeeGoal {
    const goal = this.getGoalById(id);
    if (!goal) throw new Error(`Goal ${id} not found.`);

    if (updates.weight !== undefined) {
      const existingGoals = this.getGoals({ employeeId: goal.employeeId, cycleId: goal.cycleId }).filter(
        (g) => g.id !== id
      );
      const otherWeights = existingGoals.reduce((sum, g) => sum + g.weight, 0);
      if (otherWeights + updates.weight > 100) {
        throw new Error(
          `Total goal weight exceeds 100%. Other goals sum: ${otherWeights}%, proposed: ${updates.weight}%`
        );
      }
    }

    Object.assign(goal, updates);
    goal.updatedAt = new Date().toISOString();
    this.saveState();

    auditService.log({
      organizationId: goal.organizationId,
      campusId: goal.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_GOAL_UPDATED',
      entityType: 'EmployeeGoal',
      entityId: goal.id,
      entityName: goal.title,
      changesSummary: `Updated goal [${goal.title}]: Progress ${goal.progressPercent}%, Status ${goal.status}`,
      status: 'SUCCESS',
    });

    return { ...goal };
  }

  public deleteGoal(id: string, session?: UserSession | null): boolean {
    const idx = this.goals.findIndex((g) => g.id === id);
    if (idx === -1) return false;
    const removed = this.goals.splice(idx, 1)[0];
    this.saveState();

    auditService.log({
      organizationId: removed.organizationId,
      campusId: removed.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_GOAL_DELETED',
      entityType: 'EmployeeGoal',
      entityId: removed.id,
      entityName: removed.title,
      changesSummary: `Deleted goal [${removed.title}]`,
      status: 'SUCCESS',
    });

    return true;
  }

  // ==========================================================================
  // COMPETENCY FRAMEWORK
  // ==========================================================================

  public getCompetencies(): CompetencyDefinition[] {
    return [...this.competencies];
  }

  public getCompetenciesForStaffCategory(category: StaffCategory): CompetencyDefinition[] {
    return this.competencies.filter((c) => c.applicableStaffCategories.includes(category));
  }

  // ==========================================================================
  // REVIEWS & APPRAISALS WORKFLOW
  // ==========================================================================

  public getReviews(params?: {
    cycleId?: string;
    employeeId?: string;
    managerId?: string;
    status?: PerformanceReviewStatus | 'ALL';
    campusId?: string;
  }): PerformanceReview[] {
    let result = [...this.reviews];

    if (params?.cycleId) {
      result = result.filter((r) => r.cycleId === params.cycleId);
    }
    if (params?.employeeId) {
      result = result.filter((r) => r.employeeId === params.employeeId);
    }
    if (params?.managerId) {
      result = result.filter((r) => r.managerId === params.managerId);
    }
    if (params?.status && params.status !== 'ALL') {
      result = result.filter((r) => r.status === params.status);
    }
    if (params?.campusId) {
      result = result.filter((r) => r.campusId === params.campusId);
    }

    return result;
  }

  public getReviewById(id: string): PerformanceReview | undefined {
    return this.reviews.find((r) => r.id === id);
  }

  public initiateReview(
    cycleId: string,
    employeeId: string,
    managerId?: string,
    session?: UserSession | null
  ): PerformanceReview {
    const cycle = this.getCycleById(cycleId);
    if (!cycle) throw new Error(`Cycle ${cycleId} not found`);

    const existing = this.reviews.find((r) => r.cycleId === cycleId && r.employeeId === employeeId);
    if (existing) return existing;

    const emp = employeeService.getEmployeeById(employeeId);
    if (!emp) throw new Error(`Employee ${employeeId} not found`);

    const mgr = managerId
      ? employeeService.getEmployeeById(managerId)
      : emp.reportsToEmployeeId
      ? employeeService.getEmployeeById(emp.reportsToEmployeeId)
      : null;

    const applicableCompetencies = this.getCompetenciesForStaffCategory(emp.staffCategory);
    const employeeGoals = this.getGoals({ employeeId, cycleId });

    const newReview: PerformanceReview = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: emp.organizationId,
      campusId: emp.campusId,
      cycleId: cycle.id,
      cycleName: cycle.name,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullName,
      departmentName: emp.departmentName,
      staffCategory: emp.staffCategory,
      managerId: mgr?.id || 'emp_adm_001',
      managerName: mgr?.fullName || 'Beatrice Sterling (Principal)',
      status: 'PENDING_SELF_ASSESSMENT',
      goals: employeeGoals,
      competencies: applicableCompetencies.map((c) => ({
        competencyId: c.id,
        competencyName: c.name,
        category: c.category,
      })),
      isLocked: false,
    };

    this.reviews.unshift(newReview);
    this.saveState();

    auditService.log({
      organizationId: newReview.organizationId,
      campusId: newReview.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_REVIEW_INITIATED',
      entityType: 'PerformanceReview',
      entityId: newReview.id,
      entityName: `${emp.fullName} - ${cycle.name}`,
      changesSummary: `Initiated appraisal for ${emp.fullName} in cycle [${cycle.name}]`,
      status: 'SUCCESS',
    });

    return newReview;
  }

  public submitSelfAssessment(
    reviewId: string,
    payload: {
      goals: EmployeeGoal[];
      competencies: CompetencyAssessmentItem[];
      employeeSelfNotes?: string;
      employeeAchievements?: string;
      employeeChallenges?: string;
      employeeDevelopmentGoals?: string;
    },
    session?: UserSession | null
  ): PerformanceReview {
    const review = this.getReviewById(reviewId);
    if (!review) throw new Error(`Review ${reviewId} not found.`);
    if (review.isLocked) throw new Error('Cannot edit locked review.');

    review.goals = payload.goals;
    review.competencies = payload.competencies;
    review.employeeSelfNotes = payload.employeeSelfNotes;
    review.employeeAchievements = payload.employeeAchievements;
    review.employeeChallenges = payload.employeeChallenges;
    review.employeeDevelopmentGoals = payload.employeeDevelopmentGoals;
    review.status = 'SELF_ASSESSMENT_SUBMITTED';
    review.submittedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      organizationId: review.organizationId,
      campusId: review.campusId,
      actorId: session?.userId || review.employeeId,
      actorName: session?.fullName || review.employeeName,
      actorEmail: session?.email || 'employee@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'HR_REVIEW_SELF_ASSESSMENT_SUBMITTED',
      entityType: 'PerformanceReview',
      entityId: review.id,
      entityName: review.employeeName,
      changesSummary: `Submitted self-assessment for ${review.employeeName} (${review.cycleName})`,
      status: 'SUCCESS',
    });

    return { ...review };
  }

  public submitManagerReview(
    reviewId: string,
    payload: {
      goals: EmployeeGoal[];
      competencies: CompetencyAssessmentItem[];
      managerStrengths?: string;
      managerDevelopmentNeeds?: string;
      managerOverallNotes?: string;
    },
    session?: UserSession | null
  ): PerformanceReview {
    const review = this.getReviewById(reviewId);
    if (!review) throw new Error(`Review ${reviewId} not found.`);
    if (review.isLocked) throw new Error('Cannot edit locked review.');

    const cycle = this.getCycleById(review.cycleId);
    const goalWeightage = cycle?.goalWeightagePercent || 50;
    const compWeightage = cycle?.competencyWeightagePercent || 50;

    review.goals = payload.goals;
    review.competencies = payload.competencies;
    review.managerStrengths = payload.managerStrengths;
    review.managerDevelopmentNeeds = payload.managerDevelopmentNeeds;
    review.managerOverallNotes = payload.managerOverallNotes;

    // Calculate deterministic scores
    // 1. Goal Score Weighted: Sum of (Goal Weight % * Manager Rating 1-5) / 100
    let goalSum = 0;
    let totalGoalWeight = 0;
    for (const g of payload.goals) {
      const score = g.managerRatingScore || g.selfRatingScore || 3;
      goalSum += (g.weight / 100) * score;
      totalGoalWeight += g.weight;
    }
    // Normalize if total weight < 100
    const normalizedGoalScore = totalGoalWeight > 0 ? (goalSum / (totalGoalWeight / 100)) : 3.0;
    review.goalScoreWeighted = Number(normalizedGoalScore.toFixed(2));

    // 2. Competency Score Weighted: Average of all competency manager ratings
    let compSum = 0;
    let compCount = 0;
    for (const c of payload.competencies) {
      if (c.managerRating || c.agreedRating) {
        compSum += (c.agreedRating || c.managerRating)!;
        compCount++;
      }
    }
    const avgCompScore = compCount > 0 ? compSum / compCount : 3.0;
    review.competencyScoreWeighted = Number(avgCompScore.toFixed(2));

    // 3. Combined Score
    const combinedScore = (review.goalScoreWeighted * (goalWeightage / 100)) + (review.competencyScoreWeighted * (compWeightage / 100));
    review.overallCalculatedScore = Number(combinedScore.toFixed(2));
    review.finalCalibratedScore = review.overallCalculatedScore; // Initial calibrated score defaults to calculated

    review.status = 'PENDING_ACKNOWLEDGEMENT';
    review.reviewedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      organizationId: review.organizationId,
      campusId: review.campusId,
      actorId: session?.userId || review.managerId,
      actorName: session?.fullName || review.managerName,
      actorEmail: session?.email || 'manager@thegreatgarden.edu',
      actorRole: session?.activeRole || 'principal',
      action: 'HR_REVIEW_MANAGER_EVALUATION_COMPLETED',
      entityType: 'PerformanceReview',
      entityId: review.id,
      entityName: review.employeeName,
      changesSummary: `Manager evaluation completed for ${review.employeeName}. Overall Score: ${review.overallCalculatedScore}/5.0`,
      status: 'SUCCESS',
    });

    return { ...review };
  }

  public submitManagerEvaluation(
    reviewId: string,
    payload: {
      goals?: any[];
      competencies?: any[];
      managerStrengths?: string;
      managerDevelopmentNeeds?: string;
      managerOverallNotes?: string;
    },
    session?: UserSession | null
  ): PerformanceReview {
    const review = this.getReviewById(reviewId);
    if (!review) throw new Error(`Review ${reviewId} not found.`);

    const updatedGoals = review.goals.map((g) => {
      const match = payload.goals?.find((pg: any) => pg.goalId === g.id || pg.id === g.id);
      return match
        ? {
            ...g,
            managerRatingScore: match.managerRating || g.managerRatingScore,
            managerComments: match.managerComments || g.managerComments,
          }
        : g;
    });

    const updatedComps = review.competencies.map((c) => {
      const match = payload.competencies?.find((pc: any) => pc.competencyId === c.competencyId);
      return match
        ? {
            ...c,
            managerRating: match.managerRating || c.managerRating,
            managerComments: match.managerComments || c.managerComments,
          }
        : c;
    });

    return this.submitManagerReview(
      reviewId,
      {
        goals: updatedGoals,
        competencies: updatedComps,
        managerStrengths: payload.managerStrengths,
        managerDevelopmentNeeds: payload.managerDevelopmentNeeds,
        managerOverallNotes: payload.managerOverallNotes,
      },
      session
    );
  }

  public calibrateReview(
    reviewId: string,
    payload: { finalCalibratedScore?: number; calibratedScore?: number; calibrationNotes?: string; notes?: string },
    session?: UserSession | null
  ): PerformanceReview {
    const review = this.getReviewById(reviewId);
    if (!review) throw new Error(`Review ${reviewId} not found.`);
    if (review.isLocked) throw new Error('Cannot calibrate locked review.');

    const score = payload.finalCalibratedScore ?? payload.calibratedScore ?? 3.5;
    const notes = payload.calibrationNotes ?? payload.notes ?? '';

    review.finalCalibratedScore = score;
    review.calibrationNotes = notes;
    this.saveState();

    auditService.log({
      organizationId: review.organizationId,
      campusId: review.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_REVIEW_CALIBRATED',
      entityType: 'PerformanceReview',
      entityId: review.id,
      entityName: review.employeeName,
      changesSummary: `Calibrated score to ${score}/5.0 for ${review.employeeName}. Notes: ${notes}`,
      status: 'SUCCESS',
    });

    return { ...review };
  }

  public acknowledgeReview(
    reviewId: string,
    payload: { employeeComments?: string; confirmedReceipt?: boolean } | string,
    session?: UserSession | null
  ): PerformanceReview {
    const review = this.getReviewById(reviewId);
    if (!review) throw new Error(`Review ${reviewId} not found.`);

    const comments = typeof payload === 'string' ? payload : payload?.employeeComments;
    const confirmedReceipt = typeof payload === 'string' ? true : (payload?.confirmedReceipt ?? true);

    review.employeeAcknowledgement = {
      acknowledgedAt: new Date().toISOString(),
      employeeComments: comments,
      confirmedReceipt,
    };
    review.status = 'COMPLETED';
    review.completedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      organizationId: review.organizationId,
      campusId: review.campusId,
      actorId: session?.userId || review.employeeId,
      actorName: session?.fullName || review.employeeName,
      actorEmail: session?.email || 'employee@thegreatgarden.edu',
      actorRole: session?.activeRole || 'teacher',
      action: 'HR_REVIEW_ACKNOWLEDGED',
      entityType: 'PerformanceReview',
      entityId: review.id,
      entityName: review.employeeName,
      changesSummary: `Employee ${review.employeeName} acknowledged appraisal receipt for ${review.cycleName}`,
      status: 'SUCCESS',
    });

    return { ...review };
  }

  public finalizeAndLockReview(reviewId: string, session?: UserSession | null): PerformanceReview {
    const review = this.getReviewById(reviewId);
    if (!review) throw new Error(`Review ${reviewId} not found.`);

    review.status = 'LOCKED';
    review.isLocked = true;
    review.lockedAt = new Date().toISOString();

    this.saveState();

    auditService.log({
      organizationId: review.organizationId,
      campusId: review.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_REVIEW_LOCKED',
      entityType: 'PerformanceReview',
      entityId: review.id,
      entityName: review.employeeName,
      changesSummary: `Finalized and locked appraisal record for ${review.employeeName} in ${review.cycleName}`,
      status: 'SUCCESS',
    });

    return { ...review };
  }

  public lockReview(reviewId: string, session?: UserSession | null): PerformanceReview {
    return this.finalizeAndLockReview(reviewId, session);
  }

  // ==========================================================================
  // DEVELOPMENT PLANS
  // ==========================================================================

  public getDevelopmentPlans(employeeId?: string): EmployeeDevelopmentPlan[] {
    if (!employeeId) return [...this.devPlans];
    return this.devPlans.filter((dp) => dp.employeeId === employeeId);
  }

  public createDevelopmentPlan(
    payload: Partial<EmployeeDevelopmentPlan> & {
      employeeId: string;
      objective: string;
      competencyOrSkill: string;
      actionItem: string;
      targetCompletionDate: string;
    },
    session?: UserSession | null
  ): EmployeeDevelopmentPlan {
    const newPlan: EmployeeDevelopmentPlan = {
      organizationId: payload.organizationId || 'org_the_great_garden',
      campusId: payload.campusId || 'campus_tgg_main',
      employeeId: payload.employeeId,
      objective: payload.objective,
      competencyOrSkill: payload.competencyOrSkill,
      actionItem: payload.actionItem,
      trainingRecommendation: payload.trainingRecommendation,
      targetCompletionDate: payload.targetCompletionDate,
      ownerId: payload.ownerId || session?.userId || 'usr_hr_01',
      ownerName: payload.ownerName || session?.fullName || 'HR Administrator',
      status: payload.status || 'PLANNED',
      notes: payload.notes,
      id: `dp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.devPlans.unshift(newPlan);
    this.saveState();

    auditService.log({
      organizationId: newPlan.organizationId,
      campusId: newPlan.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_DEV_PLAN_CREATED',
      entityType: 'EmployeeDevelopmentPlan',
      entityId: newPlan.id,
      entityName: newPlan.objective,
      changesSummary: `Created professional development plan [${newPlan.objective}]`,
      status: 'SUCCESS',
    });

    return newPlan;
  }

  public updateDevelopmentPlan(
    id: string,
    updates: Partial<EmployeeDevelopmentPlan>,
    session?: UserSession | null
  ): EmployeeDevelopmentPlan {
    const plan = this.devPlans.find((p) => p.id === id);
    if (!plan) throw new Error(`Plan ${id} not found.`);

    Object.assign(plan, updates);
    if (updates.status === 'COMPLETED' && !plan.completedAt) {
      plan.completedAt = new Date().toISOString();
    }
    this.saveState();
    return { ...plan };
  }

  // ==========================================================================
  // TRAINING RECORDS
  // ==========================================================================

  public getTrainingRecords(employeeId?: string): EmployeeTrainingRecord[] {
    if (!employeeId) return [...this.trainingRecords];
    return this.trainingRecords.filter((t) => t.employeeId === employeeId);
  }

  public createTrainingRecord(
    payload: Omit<EmployeeTrainingRecord, 'id'>,
    session?: UserSession | null
  ): EmployeeTrainingRecord {
    const newTrn: EmployeeTrainingRecord = {
      ...payload,
      id: `trn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };

    this.trainingRecords.unshift(newTrn);
    this.saveState();

    auditService.log({
      organizationId: newTrn.organizationId,
      campusId: newTrn.campusId,
      actorId: session?.userId || 'usr_hr_01',
      actorName: session?.fullName || 'HR Administrator',
      actorEmail: session?.email || 'hr@thegreatgarden.edu',
      actorRole: session?.activeRole || 'hr_manager',
      action: 'HR_TRAINING_RECORD_CREATED',
      entityType: 'EmployeeTrainingRecord',
      entityId: newTrn.id,
      entityName: newTrn.trainingTitle,
      changesSummary: `Recorded training course: ${newTrn.trainingTitle} (${newTrn.provider})`,
      status: 'SUCCESS',
    });

    return newTrn;
  }

  public recordTraining(payload: any, session?: UserSession | null): EmployeeTrainingRecord {
    return this.createTrainingRecord(
      {
        organizationId: payload.organizationId || 'org_the_great_garden',
        campusId: payload.campusId || 'campus_tgg_main',
        employeeId: payload.employeeId,
        trainingTitle: payload.trainingTitle,
        provider: payload.provider,
        category: payload.category || 'PROFESSIONAL_DEVELOPMENT',
        startDate: payload.startDate || payload.completionDate || new Date().toISOString().split('T')[0],
        durationHours: payload.durationHours || 0,
        completionDate: payload.completionDate || new Date().toISOString().split('T')[0],
        expiryDate: payload.expiryDate,
        status: payload.status || 'COMPLETED',
        isVerified: payload.isVerified ?? false,
      },
      session
    );
  }

  public verifyTrainingRecord(id: string, isVerified: boolean, session?: UserSession | null): EmployeeTrainingRecord {
    const trn = this.trainingRecords.find((t) => t.id === id);
    if (!trn) throw new Error(`Training record ${id} not found.`);

    trn.isVerified = isVerified;
    trn.verifiedBy = session?.userId || 'usr_hr_01';
    trn.verifiedByName = session?.fullName || 'HR Administrator';
    trn.verifiedAt = new Date().toISOString();

    this.saveState();
    return { ...trn };
  }
}

export const hrPerformanceService = new HrPerformanceService();
