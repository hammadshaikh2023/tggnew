import React from 'react';
import { X, CheckCircle2, Circle, Calendar, User, Clock, HeartHandshake } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentSupportPlan } from '../../../types/studentServices';
import { studentSupportPlanService } from '../../../services/studentServices/studentSupportPlanService';

interface SupportPlanDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: StudentSupportPlan;
  session: UserSession | null;
  onUpdated: () => void;
}

export const SupportPlanDetailModal: React.FC<SupportPlanDetailModalProps> = ({
  isOpen,
  onClose,
  plan,
  session,
  onUpdated,
}) => {
  if (!isOpen) return null;

  const handleToggleMilestone = (actionId: string) => {
    studentSupportPlanService.toggleActionMilestone(plan.id, actionId, session);
    onUpdated();
  };

  const handleCompletePlan = () => {
    studentSupportPlanService.updatePlanStatus(plan.id, 'COMPLETED', 'All educational and behavioral milestones successfully achieved.', session);
    onUpdated();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="p-6 bg-slate-900 text-white flex items-start justify-between">
          <div>
            <span className="font-mono text-xs font-bold text-slate-400 bg-slate-800 px-2.5 py-0.5 rounded-md">
              {plan.planNumber}
            </span>
            <h2 className="text-lg font-bold text-white mt-1">{plan.title}</h2>
            <p className="text-xs text-slate-400">
              Student: <strong className="text-slate-200">{plan.studentName}</strong> ({plan.admissionNumber}) · {plan.gradeLevel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-slate-700">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <h4 className="font-bold text-slate-900 text-xs">Educational Objective</h4>
            <p className="leading-relaxed text-slate-600">{plan.objective}</p>
            <div className="text-[11px] text-slate-400 flex flex-wrap gap-4 pt-1">
              <span>Start Date: {plan.startDate}</span>
              <span>Target Date: {plan.targetDate}</span>
              <span>Review Date: <strong>{plan.reviewDate}</strong></span>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-slate-900 text-xs mb-2">Milestone Action Items</h4>
            <div className="space-y-2">
              {plan.actions.map((act) => (
                <div
                  key={act.id}
                  onClick={() => handleToggleMilestone(act.id)}
                  className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
                >
                  <button
                    type="button"
                    className="mt-0.5 text-emerald-600 focus:outline-hidden"
                  >
                    {act.isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 fill-emerald-600 text-white" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-300" />
                    )}
                  </button>
                  <div className="flex-1">
                    <span className={act.isCompleted ? 'line-through text-slate-400 font-medium' : 'text-slate-800 font-semibold'}>
                      {act.description}
                    </span>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Responsible: {act.responsibleStaffName} · Due: {act.targetDate}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <span className="text-xs text-slate-500">
              Status: <strong className="text-slate-800 font-mono">{plan.status}</strong>
            </span>
            {plan.status !== 'COMPLETED' && (
              <button
                type="button"
                onClick={handleCompletePlan}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition"
              >
                Mark Plan Completed
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
