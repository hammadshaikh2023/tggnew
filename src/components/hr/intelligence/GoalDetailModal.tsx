/**
 * The Great Garden School OS - Goal Detail & Creation Modal
 * Enforces goal categories, metric targets, progress tracking, and cycle weight budget.
 */

import React, { useState } from 'react';
import { EmployeeGoal, GoalCategory, GoalMetricType, GoalStatus } from '../../../types/hrIntelligence';
import { hrPerformanceService } from '../../../services/hr/hrPerformanceService';
import { useAuth } from '../../../context/AuthContext';
import { X, Target, CheckCircle2, AlertCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (goal: EmployeeGoal) => void;
  cycleId: string;
  employeeId: string;
  employeeName: string;
  existingGoal?: EmployeeGoal | null;
}

export const GoalDetailModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  cycleId,
  employeeId,
  employeeName,
  existingGoal,
}) => {
  const { user } = useAuth();

  const [title, setTitle] = useState(existingGoal?.title || '');
  const [category, setCategory] = useState<GoalCategory>(existingGoal?.category || 'PEDAGOGICAL');
  const [description, setDescription] = useState(existingGoal?.description || '');
  const [metricType, setMetricType] = useState<GoalMetricType>(existingGoal?.metricType || 'PERCENTAGE');
  const [targetValue, setTargetValue] = useState(existingGoal?.targetValue || '100%');
  const [currentValue, setCurrentValue] = useState(existingGoal?.currentValue || '0%');
  const [weight, setWeight] = useState(existingGoal?.weight ?? 25);
  const [progressPercent, setProgressPercent] = useState(existingGoal?.progressPercent ?? 0);
  const [status, setStatus] = useState<GoalStatus>(existingGoal?.status || 'APPROVED');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Goal title is required.');
      return;
    }
    if (weight <= 0 || weight > 100) {
      setError('Goal weight must be between 1% and 100%.');
      return;
    }

    try {
      if (existingGoal) {
        const updated = hrPerformanceService.updateGoal(
          existingGoal.id,
          {
            title: title.trim(),
            category,
            description: description.trim(),
            metricType,
            targetValue,
            currentValue,
            weight: Number(weight),
            progressPercent: Number(progressPercent),
            status,
          },
          user
        );
        onSuccess(updated);
      } else {
        const created = hrPerformanceService.createGoal(
          {
            cycleId,
            employeeId,
            title: title.trim(),
            category,
            description: description.trim(),
            metricType,
            targetValue,
            currentValue,
            weight: Number(weight),
            progressPercent: Number(progressPercent),
            status,
          },
          user
        );
        onSuccess(created);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save goal.');
    }
  };

  return (
    <div id="goal_detail_modal_backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="goal_detail_modal" className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-stone-50 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                {existingGoal ? 'Edit Performance Goal' : 'Establish Performance Goal'}
              </h3>
              <p className="text-xs text-stone-500">Employee: {employeeName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
              Goal Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implementation of IB Inquiry-Based Science Assessment Matrix"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
                Goal Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GoalCategory)}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                <option value="PEDAGOGICAL">Pedagogical / Teaching</option>
                <option value="OPERATIONAL">Operational / School Admin</option>
                <option value="STRATEGIC">Strategic / Institutional</option>
                <option value="PROFESSIONAL_DEVELOPMENT">Professional Development</option>
                <option value="STUDENT_OUTCOME">Student Outcome & Welfare</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
                Weight in Cycle (%) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-800 font-bold focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
              Description & Success Criteria
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Measurable milestones, observable deliverables, and timeline..."
              className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
                Target Metric
              </label>
              <input
                type="text"
                required
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="e.g. 100% aligned rubrics"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
                Current Progress Value
              </label>
              <input
                type="text"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                placeholder="e.g. 80% completed"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-stone-800"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider">
                Progress Percentage
              </label>
              <span className="font-bold text-emerald-800">{progressPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={progressPercent}
              onChange={(e) => setProgressPercent(Number(e.target.value))}
              className="w-full accent-emerald-700"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{existingGoal ? 'Update Goal' : 'Save Goal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
