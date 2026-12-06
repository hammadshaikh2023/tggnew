import React, { useState, useEffect } from 'react';
import { HeartHandshake, Plus, CheckCircle2, Clock, Calendar, User } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentSupportPlan } from '../../../types/studentServices';
import { studentSupportPlanService } from '../../../services/studentServices/studentSupportPlanService';
import { SupportPlanDetailModal } from './SupportPlanDetailModal';

interface SupportPlanViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const SupportPlanView: React.FC<SupportPlanViewProps> = ({
  session,
  campusId,
}) => {
  const [plans, setPlans] = useState<StudentSupportPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<StudentSupportPlan | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const loadData = () => {
    setPlans(studentSupportPlanService.getPlans({ organizationId: orgId, campusId: effectiveCampusId }));
  };

  useEffect(() => {
    loadData();
    const unsub = studentSupportPlanService.subscribe(loadData);
    return unsub;
  }, [effectiveCampusId]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Student Educational Support Plans</h3>
          <p className="text-xs text-slate-500">Collaborative educational, behavioral, and engagement plans with action milestones</p>
        </div>
        <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-lg">
          {plans.length} Active Plans
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((p) => {
          const completedCount = p.actions.filter((a) => a.isCompleted).length;
          const totalCount = p.actions.length;
          const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

          return (
            <div
              key={p.id}
              onClick={() => {
                setSelectedPlan(p);
                setIsDetailOpen(true);
              }}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-900">{p.planNumber}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 uppercase">
                  {p.status}
                </span>
              </div>

              <div>
                <h4 className="font-bold text-sm text-slate-900">{p.title}</h4>
                <div className="text-xs text-slate-500 mt-0.5">
                  Student: <strong className="text-slate-800">{p.studentName}</strong> ({p.admissionNumber} · {p.gradeLevel})
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {p.objective}
              </p>

              {/* Progress bar */}
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-500">Milestone Actions</span>
                  <span className="font-mono font-bold text-slate-700">{completedCount} of {totalCount} ({pct}%)</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-400 flex items-center justify-between">
                <span>Staff: {p.responsibleStaffUserName}</span>
                <span>Review Date: <strong>{p.reviewDate}</strong></span>
              </div>
            </div>
          );
        })}
      </div>

      {selectedPlan && (
        <SupportPlanDetailModal
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          plan={selectedPlan}
          session={session}
          onUpdated={() => {
            const updated = studentSupportPlanService.getPlanById(selectedPlan.id);
            if (updated) setSelectedPlan({ ...updated });
            loadData();
          }}
        />
      )}
    </div>
  );
};
