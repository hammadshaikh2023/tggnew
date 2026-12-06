/**
 * The Great Garden School OS - Performance Review & Appraisal Workflow Modal
 * Supports full lifecycle: Self-Assessment -> Manager Evaluation -> Committee Calibration -> Acknowledgement -> Locking.
 */

import React, { useState } from 'react';
import { PerformanceReview, PerformanceCycle } from '../../../types/hrIntelligence';
import { hrPerformanceService } from '../../../services/hr/hrPerformanceService';
import { useAuth } from '../../../context/AuthContext';
import {
  X,
  Award,
  CheckCircle2,
  Clock,
  Lock,
  Star,
  MessageSquare,
  AlertCircle,
  FileCheck,
  TrendingUp,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  review: PerformanceReview;
  cycle: PerformanceCycle;
  onSuccess: (updated: PerformanceReview) => void;
}

export const ReviewWorkflowModal: React.FC<Props> = ({
  isOpen,
  onClose,
  review,
  cycle,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [activeStepTab, setActiveStepTab] = useState<'GOALS' | 'COMPETENCIES' | 'SUMMARY'>('GOALS');

  // Goals ratings
  const [goalRatings, setGoalRatings] = useState<
    Array<{
      goalId: string;
      title: string;
      weight: number;
      selfRating?: number;
      selfComments?: string;
      managerRating?: number;
      managerComments?: string;
    }>
  >(
    review.goals.map((g) => ({
      goalId: g.goalId,
      title: g.title,
      weight: g.weight,
      selfRating: g.selfRating,
      selfComments: g.selfComments,
      managerRating: g.managerRating,
      managerComments: g.managerComments,
    }))
  );

  // Competencies ratings
  const [compRatings, setCompRatings] = useState<
    Array<{
      competencyId: string;
      name: string;
      category: string;
      selfRating?: number;
      selfComments?: string;
      managerRating?: number;
      managerComments?: string;
    }>
  >(
    review.competencies.map((c) => ({
      competencyId: c.competencyId,
      name: c.name,
      category: c.category,
      selfRating: c.selfRating,
      selfComments: c.selfComments,
      managerRating: c.managerRating,
      managerComments: c.managerComments,
    }))
  );

  // Calibration and Acknowledgement inputs
  const [calibratedScore, setCalibratedScore] = useState<number>(
    review.finalCalibratedScore ?? review.overallCalculatedScore ?? 4.0
  );
  const [calibrationNotes, setCalibrationNotes] = useState(review.calibrationNotes || '');
  const [ackComments, setAckComments] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  // Real-time score calculator
  let goalScoreWeighted = 0;
  let totalGoalWeight = 0;
  goalRatings.forEach((g) => {
    const rating = g.managerRating || g.selfRating || 0;
    goalScoreWeighted += (g.weight * rating) / 100;
    totalGoalWeight += g.weight;
  });

  let compSum = 0;
  let compCount = 0;
  compRatings.forEach((c) => {
    const rating = c.managerRating || c.selfRating;
    if (rating !== undefined) {
      compSum += rating;
      compCount++;
    }
  });
  const compAvg = compCount > 0 ? Number((compSum / compCount).toFixed(2)) : 0;

  const calculatedOverall = Number(
    (
      (cycle.weightGoalPercent * goalScoreWeighted + cycle.weightCompetencyPercent * compAvg) /
      100
    ).toFixed(2)
  );

  // Handlers
  const handleSaveSelfAssessment = () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const updated = hrPerformanceService.submitSelfAssessment(
        review.id,
        {
          goals: goalRatings.map((g) => ({
            goalId: g.goalId,
            selfRating: g.selfRating || 3,
            selfComments: g.selfComments || '',
          })),
          competencies: compRatings.map((c) => ({
            competencyId: c.competencyId,
            selfRating: c.selfRating || 3,
            selfComments: c.selfComments || '',
          })),
        },
        user
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit self-assessment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveManagerReview = () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const updated = hrPerformanceService.submitManagerEvaluation(
        review.id,
        {
          goals: goalRatings.map((g) => ({
            goalId: g.goalId,
            managerRating: g.managerRating || 3,
            managerComments: g.managerComments || '',
          })),
          competencies: compRatings.map((c) => ({
            competencyId: c.competencyId,
            managerRating: c.managerRating || 3,
            managerComments: c.managerComments || '',
          })),
        },
        user
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit manager evaluation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApplyCalibration = () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const updated = hrPerformanceService.calibrateReview(
        review.id,
        {
          calibratedScore: Number(calibratedScore),
          notes: calibrationNotes,
        },
        user
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to apply calibration');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStaffAcknowledge = () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const updated = hrPerformanceService.acknowledgeReview(review.id, ackComments, user);
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to acknowledge');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLockReview = () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const updated = hrPerformanceService.lockReview(review.id, user);
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to lock appraisal');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="review_workflow_modal_backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="review_workflow_modal" className="bg-white rounded-xl shadow-2xl max-w-3xl w-full border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-stone-50 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                {review.status}
              </span>
              <span className="text-xs text-stone-500 font-mono">{cycle.name}</span>
            </div>
            <h3 className="text-lg font-bold text-stone-900 mt-1">{review.employeeName}</h3>
            <p className="text-xs text-stone-500">
              Department: {review.departmentName} • Manager: {review.managerName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-2 px-6 py-2.5 bg-stone-100 border-b border-stone-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveStepTab('GOALS')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeStepTab === 'GOALS' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:bg-white/50'
            }`}
          >
            1. Goals Assessment ({cycle.weightGoalPercent}%)
          </button>
          <button
            type="button"
            onClick={() => setActiveStepTab('COMPETENCIES')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeStepTab === 'COMPETENCIES' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:bg-white/50'
            }`}
          >
            2. Competency Framework ({cycle.weightCompetencyPercent}%)
          </button>
          <button
            type="button"
            onClick={() => setActiveStepTab('SUMMARY')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeStepTab === 'SUMMARY' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:bg-white/50'
            }`}
          >
            3. Calibration & Sign-off
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-4 text-xs">
          {error && <div className="p-3 bg-rose-50 text-rose-800 rounded-lg">{error}</div>}

          {/* TAB 1: GOALS */}
          {activeStepTab === 'GOALS' && (
            <div className="space-y-4">
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900 flex items-center justify-between">
                <div>
                  <span className="font-bold">Weighted Goal Score:</span>{' '}
                  <span className="text-sm font-bold">{goalScoreWeighted.toFixed(2)} / 5.0</span>
                </div>
                <div className="text-[11px] text-emerald-800">Total Goal Weight: {totalGoalWeight}%</div>
              </div>

              {goalRatings.map((g, idx) => (
                <div key={g.goalId} className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-stone-900 text-sm">{g.title}</h4>
                      <p className="text-stone-500">Weight: <strong className="text-stone-700">{g.weight}%</strong></p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-stone-200">
                    {/* Self Rating */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-stone-700 uppercase">
                        Self Rating (1 to 5)
                      </label>
                      <select
                        value={g.selfRating || 3}
                        onChange={(e) => {
                          const updated = [...goalRatings];
                          updated[idx].selfRating = Number(e.target.value);
                          setGoalRatings(updated);
                        }}
                        className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-md font-bold text-stone-800"
                      >
                        <option value={5}>5 - Far Exceeded Expectations</option>
                        <option value={4}>4 - Exceeded Expectations</option>
                        <option value={3}>3 - Consistently Met Expectations</option>
                        <option value={2}>2 - Partially Met Expectations</option>
                        <option value={1}>1 - Unsatisfactory</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Staff self reflections..."
                        value={g.selfComments || ''}
                        onChange={(e) => {
                          const updated = [...goalRatings];
                          updated[idx].selfComments = e.target.value;
                          setGoalRatings(updated);
                        }}
                        className="w-full px-2 py-1 text-xs bg-white border border-stone-200 rounded-md"
                      />
                    </div>

                    {/* Manager Rating */}
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-stone-700 uppercase">
                        Manager Rating (1 to 5)
                      </label>
                      <select
                        value={g.managerRating || 3}
                        onChange={(e) => {
                          const updated = [...goalRatings];
                          updated[idx].managerRating = Number(e.target.value);
                          setGoalRatings(updated);
                        }}
                        className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-md font-bold text-stone-800"
                      >
                        <option value={5}>5 - Far Exceeded Expectations</option>
                        <option value={4}>4 - Exceeded Expectations</option>
                        <option value={3}>3 - Consistently Met Expectations</option>
                        <option value={2}>2 - Partially Met Expectations</option>
                        <option value={1}>1 - Unsatisfactory</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Supervisor observations & evidence..."
                        value={g.managerComments || ''}
                        onChange={(e) => {
                          const updated = [...goalRatings];
                          updated[idx].managerComments = e.target.value;
                          setGoalRatings(updated);
                        }}
                        className="w-full px-2 py-1 text-xs bg-white border border-stone-200 rounded-md"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 2: COMPETENCIES */}
          {activeStepTab === 'COMPETENCIES' && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 text-blue-900 flex items-center justify-between">
                <div>
                  <span className="font-bold">Average Competency Score:</span>{' '}
                  <span className="text-sm font-bold">{compAvg.toFixed(2)} / 5.0</span>
                </div>
                <div className="text-[11px] text-blue-800">Evaluated on 4 core behavioral dimensions</div>
              </div>

              {compRatings.map((c, idx) => (
                <div key={c.competencyId} className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                  <div>
                    <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">{c.category}</span>
                    <h4 className="font-bold text-stone-900 text-sm mt-0.5">{c.name}</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-stone-200">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-stone-700 uppercase">
                        Self Rating
                      </label>
                      <select
                        value={c.selfRating || 3}
                        onChange={(e) => {
                          const updated = [...compRatings];
                          updated[idx].selfRating = Number(e.target.value);
                          setCompRatings(updated);
                        }}
                        className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-md font-bold text-stone-800"
                      >
                        <option value={5}>5 - Role Model / Exemplary</option>
                        <option value={4}>4 - High Proficiency</option>
                        <option value={3}>3 - Proficient / Standard</option>
                        <option value={2}>2 - Developing</option>
                        <option value={1}>1 - Needs Development</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-stone-700 uppercase">
                        Manager Rating
                      </label>
                      <select
                        value={c.managerRating || 3}
                        onChange={(e) => {
                          const updated = [...compRatings];
                          updated[idx].managerRating = Number(e.target.value);
                          setCompRatings(updated);
                        }}
                        className="w-full px-2 py-1.5 bg-white border border-stone-300 rounded-md font-bold text-stone-800"
                      >
                        <option value={5}>5 - Role Model / Exemplary</option>
                        <option value={4}>4 - High Proficiency</option>
                        <option value={3}>3 - Proficient / Standard</option>
                        <option value={2}>2 - Developing</option>
                        <option value={1}>1 - Needs Development</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: SUMMARY & CALIBRATION */}
          {activeStepTab === 'SUMMARY' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <div className="text-[10px] uppercase font-bold text-stone-500">Goal Score ({cycle.weightGoalPercent}%)</div>
                  <div className="text-xl font-bold text-stone-900 mt-1">{goalScoreWeighted.toFixed(2)}</div>
                </div>
                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <div className="text-[10px] uppercase font-bold text-stone-500">Competency ({cycle.weightCompetencyPercent}%)</div>
                  <div className="text-xl font-bold text-stone-900 mt-1">{compAvg.toFixed(2)}</div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="text-[10px] uppercase font-bold text-emerald-700">Calculated Overall</div>
                  <div className="text-xl font-bold text-emerald-900 mt-1">{calculatedOverall} / 5.0</div>
                </div>
              </div>

              {/* Calibration Committee Section */}
              <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 space-y-3">
                <div className="flex items-center gap-2 text-purple-900 font-bold text-sm">
                  <TrendingUp className="w-4 h-4 text-purple-700" />
                  <span>Executive Calibration Committee Finalization</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-purple-900 uppercase mb-1">
                      Calibrated Final Score
                    </label>
                    <input
                      type="number"
                      step={0.05}
                      min={1}
                      max={5}
                      value={calibratedScore}
                      onChange={(e) => setCalibratedScore(Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-purple-300 rounded-lg font-bold text-purple-950 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-purple-900 uppercase mb-1">
                      Calibration Committee Notes
                    </label>
                    <input
                      type="text"
                      value={calibrationNotes}
                      onChange={(e) => setCalibrationNotes(e.target.value)}
                      placeholder="e.g. Approved during Academic Leadership calibration..."
                      className="w-full px-3 py-1.5 bg-white border border-purple-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Employee Acknowledgement Section */}
              {review.employeeAcknowledgement?.confirmedReceipt ? (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg flex items-center justify-between">
                  <div>
                    <div className="font-bold">Staff Formally Acknowledged Receipt</div>
                    <div className="text-[11px]">
                      Date: {new Date(review.employeeAcknowledgement.acknowledgedAt).toLocaleString()}
                    </div>
                    {review.employeeAcknowledgement.staffComments && (
                      <div className="italic text-stone-700 mt-1">
                        "{review.employeeAcknowledgement.staffComments}"
                      </div>
                    )}
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
              ) : (
                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                  <label className="block text-xs font-semibold text-stone-800">
                    Staff Acknowledgement Comments (Optional)
                  </label>
                  <input
                    type="text"
                    value={ackComments}
                    onChange={(e) => setAckComments(e.target.value)}
                    placeholder="Enter any feedback before confirming receipt..."
                    className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-stone-600 hover:bg-stone-200 rounded-lg font-medium"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="btn_submit_self"
              onClick={handleSaveSelfAssessment}
              disabled={isSubmitting}
              className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-semibold border border-stone-300 transition-colors"
            >
              Save Self-Assessment
            </button>

            <button
              type="button"
              id="btn_submit_mgr"
              onClick={handleSaveManagerReview}
              disabled={isSubmitting}
              className="px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition-colors"
            >
              Submit Manager Evaluation
            </button>

            <button
              type="button"
              id="btn_apply_calibration"
              onClick={handleApplyCalibration}
              disabled={isSubmitting}
              className="px-3 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-lg font-semibold transition-colors"
            >
              Authorize Calibrated Score
            </button>

            {!review.employeeAcknowledgement?.confirmedReceipt && (
              <button
                type="button"
                id="btn_ack_appraisal"
                onClick={handleStaffAcknowledge}
                disabled={isSubmitting}
                className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Acknowledge Receipt</span>
              </button>
            )}

            {review.status !== 'LOCKED' && (
              <button
                type="button"
                id="btn_lock_appraisal"
                onClick={handleLockReview}
                disabled={isSubmitting}
                className="px-3 py-2 bg-stone-900 hover:bg-black text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Appraisal</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
