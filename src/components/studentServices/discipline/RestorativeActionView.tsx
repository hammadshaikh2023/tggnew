import React, { useState, useEffect } from 'react';
import { HeartHandshake, Plus, CheckCircle2, Clock, Calendar, Users, MessageSquare } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentRestorativeAction } from '../../../types/studentServices';
import { studentDisciplineActionService } from '../../../services/studentServices/studentDisciplineActionService';

interface RestorativeActionViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const RestorativeActionView: React.FC<RestorativeActionViewProps> = ({
  session,
}) => {
  const [restoratives, setRestoratives] = useState<StudentRestorativeAction[]>([]);

  const loadData = () => {
    setRestoratives(studentDisciplineActionService.getRestorativeActions());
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
          <h3 className="font-bold text-slate-900 text-sm">Restorative Justice & Mediation Actions</h3>
          <p className="text-xs text-slate-500">Mediated dialogue, peer agreements, apologies, and constructive community repair</p>
        </div>
        <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-lg">
          {restoratives.length} Restorative Sessions
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {restoratives.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">No restorative actions recorded.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {restoratives.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{r.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({r.admissionNumber})</span>
                    <span className="font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md text-[10px]">
                      {r.restorativeType.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-slate-700 font-medium">{r.agreementSummary}</p>
                  {r.reflectionNotes && (
                    <p className="text-slate-500 italic text-[11px]">"{r.reflectionNotes}"</p>
                  )}
                  <div className="text-[11px] text-slate-400 flex flex-wrap gap-4 pt-1">
                    <span>Facilitator: {r.facilitatorUserName} ({r.facilitatorRole})</span>
                    <span>Date: {r.scheduledDate} {r.scheduledTime || ''}</span>
                    <span>Participants: {r.participants.join(', ')}</span>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase ${
                      r.outcome === 'SUCCESSFUL'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.outcome === 'PARTIALLY_SUCCESSFUL'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.outcome}
                  </span>
                  {r.followUpDate && (
                    <span className="text-[10px] text-slate-400 block mt-1">
                      Follow-up: {r.followUpDate}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
