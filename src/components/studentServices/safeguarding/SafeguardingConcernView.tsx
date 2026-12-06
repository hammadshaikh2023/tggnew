import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  Lock,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Shield,
  User,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { SafeguardingConcern } from '../../../types/studentServices';
import { studentSafeguardingService } from '../../../services/studentServices/studentSafeguardingService';
import { SafeguardingEscalationModal } from './SafeguardingEscalationModal';

interface SafeguardingConcernViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const SafeguardingConcernView: React.FC<SafeguardingConcernViewProps> = ({
  session,
  campusId,
}) => {
  const isAuthorized = studentSafeguardingService.hasSafeguardingAccess(session);
  const [concerns, setConcerns] = useState<SafeguardingConcern[]>([]);
  const [selectedConcern, setSelectedConcern] = useState<SafeguardingConcern | null>(null);
  const [isEscalateModalOpen, setIsEscalateModalOpen] = useState(false);

  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const loadData = () => {
    if (!isAuthorized) return;
    const list = studentSafeguardingService.getConcerns(session, {
      organizationId: orgId,
      campusId: effectiveCampusId,
    });
    setConcerns(list);
  };

  useEffect(() => {
    loadData();
    const unsub = studentSafeguardingService.subscribe(loadData);
    return unsub;
  }, [effectiveCampusId, isAuthorized]);

  if (!isAuthorized) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-xs space-y-3">
        <Lock className="w-12 h-12 text-slate-300 mx-auto" />
        <h3 className="font-bold text-slate-900 text-base">Restricted Safeguarding Access</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          Safeguarding welfare records are strictly confidential and restricted to designated safeguarding leads, counselors, and authorized senior leadership.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <h3 className="font-bold text-rose-950 text-base">Safeguarding & Student Welfare Register</h3>
          </div>
          <p className="text-xs text-rose-800 mt-1">
            Privileged register of recorded welfare concerns, immediate safety notifications, and multi-tier pastoral escalation workflows.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono font-bold bg-white text-rose-900 border border-rose-200 px-3 py-1.5 rounded-xl shadow-xs">
            {concerns.length} Logged Concerns
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {concerns.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">No active safeguarding concerns in scope.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {concerns.map((sg) => (
              <div key={sg.id} className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/50 transition">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{sg.concernNumber}</span>
                    <span className="font-bold text-slate-900 text-sm">{sg.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({sg.admissionNumber} · {sg.gradeLevel})</span>
                    {sg.immediateSafetyFlag && (
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-600 text-white rounded-md animate-pulse">
                        ⚠️ IMMEDIATE SAFETY FLAG
                      </span>
                    )}
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-800 rounded-md">
                      {sg.severity}
                    </span>
                  </div>

                  <div className="font-semibold text-slate-800">{sg.concernCategory.replace(/_/g, ' ')}</div>
                  <p className="text-slate-700 leading-relaxed max-w-2xl bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {sg.summary}
                  </p>

                  {/* Escalation history preview */}
                  {sg.escalationHistory.length > 0 && (
                    <div className="text-[11px] text-slate-600 space-y-1 bg-amber-50/40 border border-amber-200/60 p-2.5 rounded-xl">
                      <span className="font-bold text-amber-900 block">Escalation Trail:</span>
                      {sg.escalationHistory.map((esc, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="text-amber-800 font-semibold">{esc.escalatedFromRole} ➔ {esc.escalatedToRole}:</span>
                          <span>{esc.reason}</span>
                          <span className="text-slate-400 text-[10px] font-mono">({esc.escalatedAt.split('T')[0]})</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-slate-400 flex flex-wrap gap-4 pt-1">
                    <span>Reported by: {sg.reportedByUserName} ({sg.reportedByRole})</span>
                    <span>Assigned Lead: <strong>{sg.assignedSafeguardingLeadName || 'Unassigned'}</strong></span>
                    <span>Reported Date: {sg.reportedAt.split('T')[0]}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="px-3 py-1 bg-slate-900 text-white font-bold rounded-lg text-[11px]">
                    {sg.status}
                  </span>
                  {sg.status !== 'CLOSED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConcern(sg);
                        setIsEscalateModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" /> Escalate Concern
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedConcern && (
        <SafeguardingEscalationModal
          isOpen={isEscalateModalOpen}
          onClose={() => setIsEscalateModalOpen(false)}
          concern={selectedConcern}
          session={session}
          onEscalated={loadData}
        />
      )}
    </div>
  );
};
