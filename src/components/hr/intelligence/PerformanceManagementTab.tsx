/**
 * The Great Garden School OS - Performance Management & Appraisal Cycles Tab
 * Manages appraisal cycles, goal tracking, competency assessments, and calibrated scoring.
 */

import React, { useState, useEffect } from 'react';
import {
  PerformanceCycle,
  PerformanceReview,
  EmployeeGoal,
  PerformanceCompetency,
  PerformanceCycleMetrics,
} from '../../../types/hrIntelligence';
import { hrPerformanceService } from '../../../services/hr/hrPerformanceService';
import { hrAnalyticsService } from '../../../services/hr/hrAnalyticsService';
import { employeeService } from '../../../services/hr/employeeService';
import { GoalDetailModal } from './GoalDetailModal';
import { ReviewWorkflowModal } from './ReviewWorkflowModal';
import { useAuth } from '../../../context/AuthContext';
import {
  Target,
  Award,
  TrendingUp,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Search,
  Filter,
  Users,
  Star,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';

export const PerformanceManagementTab: React.FC = () => {
  const { user } = useAuth();
  const cycles = hrPerformanceService.getCycles();
  const [selectedCycleId, setSelectedCycleId] = useState(cycles[0]?.id || '');
  const [activeSubTab, setActiveSubTab] = useState<'REVIEWS' | 'GOALS' | 'COMPETENCIES'>('REVIEWS');
  const [searchTerm, setSearchTerm] = useState('');

  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [goals, setGoals] = useState<EmployeeGoal[]>([]);
  const [competencies, setCompetencies] = useState<PerformanceCompetency[]>([]);
  const [metrics, setMetrics] = useState<PerformanceCycleMetrics | null>(null);

  // Modals
  const [selectedReviewForModal, setSelectedReviewForModal] = useState<PerformanceReview | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [targetGoalForEdit, setTargetGoalForEdit] = useState<EmployeeGoal | null>(null);
  const [goalTargetEmployee, setGoalTargetEmployee] = useState<{ id: string; name: string } | null>(null);

  const allEmployees = employeeService.getAllEmployees();
  const currentCycle = cycles.find((c) => c.id === selectedCycleId) || cycles[0];

  const loadData = () => {
    if (!currentCycle) return;
    setReviews(hrPerformanceService.getReviews({ cycleId: currentCycle.id }));
    setGoals(hrPerformanceService.getGoals(undefined, currentCycle.id));
    setCompetencies(hrPerformanceService.getCompetencies());
    setMetrics(hrAnalyticsService.getPerformanceMetrics(currentCycle.id));
  };

  useEffect(() => {
    loadData();
    const unsub = hrPerformanceService.subscribe(loadData);
    return unsub;
  }, [selectedCycleId]);

  const handleOpenGoalCreate = () => {
    const defaultEmp = allEmployees[0];
    if (defaultEmp) {
      setGoalTargetEmployee({ id: defaultEmp.id, name: defaultEmp.fullName });
      setTargetGoalForEdit(null);
      setIsGoalModalOpen(true);
    }
  };

  const handleEditGoal = (g: EmployeeGoal) => {
    const emp = allEmployees.find((e) => e.id === g.employeeId);
    setGoalTargetEmployee({ id: g.employeeId, name: emp?.fullName || g.employeeId });
    setTargetGoalForEdit(g);
    setIsGoalModalOpen(true);
  };

  const filteredReviews = reviews.filter((r) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      r.employeeName.toLowerCase().includes(term) ||
      r.employeeCode.toLowerCase().includes(term) ||
      r.departmentName.toLowerCase().includes(term)
    );
  });

  return (
    <div id="performance_management_tab" className="space-y-6">
      {/* Top Banner: Cycle Selector & Cycle Status */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
            Active Appraisal Cycle
          </span>
          <div className="flex items-center gap-3 mt-1.5">
            <select
              id="select_performance_cycle"
              value={selectedCycleId}
              onChange={(e) => setSelectedCycleId(e.target.value)}
              className="text-base font-bold text-stone-900 bg-transparent border-b-2 border-emerald-600 focus:outline-hidden pr-6 py-0.5"
            >
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.academicYear})
                </option>
              ))}
            </select>
            <span className="text-xs px-2 py-0.5 bg-stone-100 text-stone-700 rounded-md font-semibold">
              Status: {currentCycle?.status}
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Window: {currentCycle?.startDate} to {currentCycle?.endDate} • Appraisal Weights:{' '}
            <strong className="text-stone-700">{currentCycle?.weightGoalPercent}% Goals</strong> +{' '}
            <strong className="text-stone-700">{currentCycle?.weightCompetencyPercent}% Competencies</strong>
          </p>
        </div>

        {/* Action button */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            id="btn_create_cycle_goal"
            onClick={handleOpenGoalCreate}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Establish Staff Goal</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Eligible Staff</p>
            <p className="text-2xl font-bold text-stone-900 mt-1">{metrics?.totalEligible ?? 0}</p>
            <p className="text-xs text-stone-400 mt-0.5">Enrolled in appraisal</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Manager Reviews</p>
            <p className="text-2xl font-bold text-blue-700 mt-1">{metrics?.managerReviewComplete ?? 0}</p>
            <p className="text-xs text-stone-400 mt-0.5">Evaluations submitted</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-purple-600 uppercase tracking-wider">Calibrated & Final</p>
            <p className="text-2xl font-bold text-purple-700 mt-1">{metrics?.finalizedCount ?? 0}</p>
            <p className="text-xs text-stone-400 mt-0.5">Committee approved</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Cycle Mean Score</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              {metrics?.averageOverallScore ? `${metrics.averageOverallScore} / 5.0` : '—'}
            </p>
            <p className="text-xs text-stone-400 mt-0.5">Institutional average</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <Star className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="tab_reviews"
            onClick={() => setActiveSubTab('REVIEWS')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'REVIEWS'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Staff Appraisals & Evaluations ({reviews.length})</span>
          </button>

          <button
            type="button"
            id="tab_goals"
            onClick={() => setActiveSubTab('GOALS')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'GOALS'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Performance Goals Register ({goals.length})</span>
          </button>

          <button
            type="button"
            id="tab_competencies"
            onClick={() => setActiveSubTab('COMPETENCIES')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'COMPETENCIES'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <Star className="w-4 h-4" />
            <span>Competency Framework ({competencies.length})</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
          <input
            type="text"
            id="search_reviews"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search staff, code, department..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* 1. Appraisals & Reviews Table */}
      {activeSubTab === 'REVIEWS' && (
        <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-700">
              <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Employee Name</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Supervisor / Manager</th>
                  <th className="px-4 py-3">Appraisal Stage</th>
                  <th className="px-4 py-3">Goal Score</th>
                  <th className="px-4 py-3">Competency Score</th>
                  <th className="px-4 py-3">Final Score</th>
                  <th className="px-4 py-3">Acknowledged</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {filteredReviews.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-stone-400">
                      No appraisal records found.
                    </td>
                  </tr>
                ) : (
                  filteredReviews.map((rev) => {
                    let stageBadge = null;
                    if (rev.status === 'COMPLETED' || rev.status === 'LOCKED') {
                      stageBadge = (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                          {rev.status === 'LOCKED' ? <Lock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                          {rev.status}
                        </span>
                      );
                    } else if (rev.status === 'CALIBRATION') {
                      stageBadge = (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded-full">
                          Calibration
                        </span>
                      );
                    } else if (rev.status === 'UNDER_MANAGER_REVIEW') {
                      stageBadge = (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full">
                          Manager Review
                        </span>
                      );
                    } else {
                      stageBadge = (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                          Self-Assessment
                        </span>
                      );
                    }

                    return (
                      <tr key={rev.id} className="hover:bg-stone-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-stone-900">{rev.employeeName}</div>
                          <div className="text-[11px] text-stone-500 font-mono">{rev.employeeCode}</div>
                        </td>
                        <td className="px-4 py-3 text-stone-700">{rev.departmentName}</td>
                        <td className="px-4 py-3 text-stone-700">{rev.managerName}</td>
                        <td className="px-4 py-3">{stageBadge}</td>
                        <td className="px-4 py-3 font-medium">
                          {rev.goalScoreWeighted !== undefined ? `${rev.goalScoreWeighted} / 5.0` : '—'}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {rev.competencyScoreWeighted !== undefined ? `${rev.competencyScoreWeighted} / 5.0` : '—'}
                        </td>
                        <td className="px-4 py-3 font-bold text-stone-900">
                          {rev.finalCalibratedScore ?? rev.overallCalculatedScore ?? '—'}
                        </td>
                        <td className="px-4 py-3">
                          {rev.employeeAcknowledgement?.confirmedReceipt ? (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Yes
                            </span>
                          ) : (
                            <span className="text-stone-400">Pending</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedReviewForModal(rev)}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <span>Open Appraisal</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. Goals List */}
      {activeSubTab === 'GOALS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((g) => {
            const emp = allEmployees.find((e) => e.id === g.employeeId);
            return (
              <div
                key={g.id}
                className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 uppercase tracking-wider">
                        {g.category}
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 mt-1">{g.title}</h4>
                      <p className="text-xs text-stone-600 mt-0.5">{g.description}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-800 font-bold text-xs">
                      {g.weight}% weight
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between text-xs text-stone-600">
                      <span>Target: <strong className="text-stone-800">{g.targetValue}</strong></span>
                      <span>Progress: <strong className="text-emerald-700">{g.progressPercent}%</strong></span>
                    </div>
                    <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-2 rounded-full transition-all"
                        style={{ width: `${g.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                  <span>Owner: <strong className="text-stone-800">{emp?.fullName || g.employeeId}</strong></span>
                  <button
                    type="button"
                    onClick={() => handleEditGoal(g)}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                  >
                    Edit / Update Progress
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Competencies Matrix */}
      {activeSubTab === 'COMPETENCIES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {competencies.map((comp) => (
            <div key={comp.id} className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 uppercase tracking-wider">
                {comp.category}
              </span>
              <h4 className="text-sm font-bold text-stone-900">{comp.name}</h4>
              <p className="text-xs text-stone-600">{comp.description}</p>
              <div className="pt-2 border-t border-stone-100 text-xs text-stone-500">
                Applicable to: {comp.applicableStaffCategories.join(', ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Goal Detail Modal */}
      {isGoalModalOpen && goalTargetEmployee && (
        <GoalDetailModal
          isOpen={isGoalModalOpen}
          cycleId={currentCycle.id}
          employeeId={goalTargetEmployee.id}
          employeeName={goalTargetEmployee.name}
          existingGoal={targetGoalForEdit}
          onClose={() => setIsGoalModalOpen(false)}
          onSuccess={() => loadData()}
        />
      )}

      {/* Review Workflow Modal */}
      {selectedReviewForModal && (
        <ReviewWorkflowModal
          isOpen={!!selectedReviewForModal}
          review={selectedReviewForModal}
          cycle={currentCycle}
          onClose={() => setSelectedReviewForModal(null)}
          onSuccess={() => loadData()}
        />
      )}
    </div>
  );
};
