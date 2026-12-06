import React, { useState, useEffect } from 'react';
import { UserCheck, Plus, CheckCircle2, Clock, XCircle, ChevronRight, AlertTriangle } from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentServiceReferral, ReferralStatus } from '../../../types/studentServices';
import { studentReferralService } from '../../../services/studentServices/studentReferralService';
import { ReferralCreateModal } from './ReferralCreateModal';

interface ReferralQueueViewProps {
  session: UserSession | null;
  campusId?: string;
  onNavigateCase?: (caseId: string) => void;
}

export const ReferralQueueView: React.FC<ReferralQueueViewProps> = ({
  session,
  campusId,
  onNavigateCase,
}) => {
  const [referrals, setReferrals] = useState<StudentServiceReferral[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const loadData = () => {
    const list = studentReferralService.getReferrals({
      organizationId: orgId,
      campusId: effectiveCampusId,
      status: selectedStatus === 'ALL' ? undefined : (selectedStatus as ReferralStatus),
    });
    setReferrals(list);
  };

  useEffect(() => {
    loadData();
    const unsub = studentReferralService.subscribe(loadData);
    return unsub;
  }, [effectiveCampusId, selectedStatus]);

  const handleUpdateStatus = (id: string, status: ReferralStatus) => {
    studentReferralService.updateReferralStatus(id, status, undefined, undefined, session);
    loadData();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Staff Referral Intake Queue</h3>
          <p className="text-xs text-slate-500">Teacher and coordinator referrals into Student Services and pastoral departments</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="REVIEWING">Reviewing</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="DECLINED">Declined</option>
          </select>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" /> Submit Referral
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {referrals.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">No referrals currently in queue.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {referrals.map((ref) => (
              <div key={ref.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{ref.referralNumber}</span>
                    <span className="font-bold text-slate-900">{ref.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({ref.admissionNumber} · {ref.gradeLevel})</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        ref.urgency === 'IMMEDIATE_SAFETY'
                          ? 'bg-rose-100 text-rose-800'
                          : ref.urgency === 'URGENT'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ref.urgency}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-800">{ref.reason}</div>
                  <p className="text-slate-600 max-w-xl">{ref.specificConcerns}</p>
                  <div className="text-[11px] text-slate-400 flex flex-wrap gap-4 pt-1">
                    <span>Referred by: {ref.referredByUserName} ({ref.referredByRole})</span>
                    <span>To: <strong>{ref.destinationDepartment.replace('_', ' ')}</strong></span>
                    <span>Date: {ref.submittedAt.split('T')[0]}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {ref.status === 'SUBMITTED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(ref.id, 'ACCEPTED')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition"
                      >
                        Accept into Case
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(ref.id, 'DECLINED')}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-[11px] transition"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {ref.status === 'ACCEPTED' && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      Accepted (Case Active)
                    </span>
                  )}

                  {ref.status === 'DECLINED' && (
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                      Declined
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ReferralCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        session={session}
        campusId={effectiveCampusId}
        onCreated={loadData}
      />
    </div>
  );
};
