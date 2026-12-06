import React, { useState, useEffect } from 'react';
import { Shield, Plus, CheckCircle2, Clock, FileText, User } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentDisciplineAction } from '../../../types/studentServices';
import { studentDisciplineActionService } from '../../../services/studentServices/studentDisciplineActionService';

interface DisciplineActionViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const DisciplineActionView: React.FC<DisciplineActionViewProps> = ({
  session,
}) => {
  const [actions, setActions] = useState<StudentDisciplineAction[]>([]);

  const loadData = () => {
    setActions(studentDisciplineActionService.getActions());
  };

  useEffect(() => {
    loadData();
    const unsub = studentDisciplineActionService.subscribe(loadData);
    return unsub;
  }, []);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Discipline Action & Intervention Register</h3>
          <p className="text-xs text-slate-500">Record of formal behavioral agreements, supervised reflections, and consequences</p>
        </div>
        <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-lg">
          {actions.length} Actions Recorded
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {actions.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">No discipline actions recorded.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {actions.map((act) => (
              <div key={act.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{act.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({act.admissionNumber})</span>
                    <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md text-[10px]">
                      {act.actionType}
                    </span>
                    {act.warningLevel && act.warningLevel !== 'NONE' && (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                        {act.warningLevel} WARNING
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600">{act.reason}</p>
                  <div className="text-[11px] text-slate-400">
                    Issued by {act.issuedByUserName} on {act.issuedDate} · Effective {act.effectiveFrom} {act.effectiveTo ? `to ${act.effectiveTo}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Parent Ack: {act.parentAcknowledged ? '✅ Acknowledged' : '⏳ Pending'}
                  </span>
                  <span className="px-2.5 py-1 bg-slate-900 text-white font-bold rounded-lg text-[10px]">
                    {act.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
