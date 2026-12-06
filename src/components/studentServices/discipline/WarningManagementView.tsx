import React, { useState, useEffect } from 'react';
import { AlertCircle, ShieldAlert, CheckCircle2, User, Clock } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentDisciplineAction } from '../../../types/studentServices';
import { studentDisciplineActionService } from '../../../services/studentServices/studentDisciplineActionService';

interface WarningManagementViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const WarningManagementView: React.FC<WarningManagementViewProps> = ({
  session,
}) => {
  const [warnings, setWarnings] = useState<StudentDisciplineAction[]>([]);

  const loadData = () => {
    const list = studentDisciplineActionService.getActions().filter((a) => a.warningLevel && a.warningLevel !== 'NONE');
    setWarnings(list);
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
          <h3 className="font-bold text-slate-900 text-sm">Official Warning Register</h3>
          <p className="text-xs text-slate-500">Graduated disciplinary warnings issued under institutional code of conduct</p>
        </div>
        <span className="text-xs font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-lg">
          {warnings.length} Active Warnings
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Verbal Warnings</span>
          <span className="text-xl font-black text-slate-900 font-mono">
            {warnings.filter((w) => w.warningLevel === 'VERBAL').length}
          </span>
          <span className="text-[10px] text-slate-400 block mt-0.5">First-Tier Redirection</span>
        </div>
        <div className="bg-amber-50/50 rounded-xl border border-amber-200 p-4">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block mb-1">Written Warnings</span>
          <span className="text-xl font-black text-amber-800 font-mono">
            {warnings.filter((w) => w.warningLevel === 'WRITTEN').length}
          </span>
          <span className="text-[10px] text-amber-600 block mt-0.5">Formal Parent Notice Attached</span>
        </div>
        <div className="bg-rose-50/50 rounded-xl border border-rose-200 p-4">
          <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block mb-1">Final Warnings</span>
          <span className="text-xl font-black text-rose-800 font-mono">
            {warnings.filter((w) => w.warningLevel === 'FINAL').length}
          </span>
          <span className="text-[10px] text-rose-600 block mt-0.5">Senior Leadership Review</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {warnings.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">No formal disciplinary warnings on record.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {warnings.map((w) => (
              <div key={w.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        w.warningLevel === 'FINAL'
                          ? 'bg-rose-100 text-rose-800'
                          : w.warningLevel === 'WRITTEN'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {w.warningLevel} WARNING
                    </span>
                    <span className="font-bold text-slate-900">{w.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({w.admissionNumber})</span>
                  </div>
                  <p className="text-slate-700 mt-1">{w.reason}</p>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Issued by {w.issuedByUserName} ({w.issuedByRole}) on {w.issuedDate} · Status: <strong>{w.status}</strong>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-slate-500 block">
                    Parent Ack: {w.parentAcknowledged ? '✅ Signed' : '⏳ Awaiting Response'}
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
