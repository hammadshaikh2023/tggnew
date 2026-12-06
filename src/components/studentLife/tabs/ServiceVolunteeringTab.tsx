import React, { useState } from 'react';
import { Heart, Clock, CheckCircle2, XCircle, Plus, AlertCircle } from 'lucide-react';
import { CommunityServiceRecord } from '../../../types/studentLife';
import { studentServiceHoursService } from '../../../services/studentLife/studentServiceHoursService';
import { UserSession } from '../../../types/auth';
import { LogServiceHoursModal } from '../modals/LogServiceHoursModal';

interface ServiceVolunteeringTabProps {
  session?: UserSession | null;
}

export const ServiceVolunteeringTab: React.FC<ServiceVolunteeringTabProps> = ({ session }) => {
  const [records, setRecords] = useState<CommunityServiceRecord[]>(() =>
    studentServiceHoursService.getServiceRecords()
  );
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const refreshData = () => {
    setRecords(studentServiceHoursService.getServiceRecords());
  };

  const handleVerify = (id: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      studentServiceHoursService.verifyServiceHours(id, status, 'Verified by Faculty Lead', session);
      refreshData();
    } catch (err) {
      console.error(err);
    }
  };

  const totalVerifiedHours = records
    .filter((r) => r.verificationStatus === 'VERIFIED')
    .reduce((sum, r) => sum + r.hours, 0);

  const totalPendingHours = records
    .filter((r) => r.verificationStatus === 'PENDING')
    .reduce((sum, r) => sum + r.hours, 0);

  const pendingRecords = records.filter((r) => r.verificationStatus === 'PENDING');

  const filteredRecords = records.filter((r) => {
    if (filterStatus !== 'ALL' && r.verificationStatus !== filterStatus) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Community Service & Volunteering Hours</h2>
          <p className="text-xs text-slate-500">
            Student volunteerism records, supervisor verification, and 40-hour graduation requirement progress
          </p>
        </div>
        <button
          onClick={() => setIsLogModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Volunteer Hours
        </button>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Verified Service Hours</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {totalVerifiedHours} <span className="text-xs font-medium text-slate-500">hrs</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Confirmed by faculty mentors</p>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Pending Review</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums">
            {totalPendingHours} <span className="text-xs font-medium text-slate-500">hrs</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">{pendingRecords.length} records awaiting sign-off</p>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Graduation Standard</span>
            <Heart className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            40 <span className="text-xs font-medium text-slate-500">hrs target</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Mandatory civic engagement benchmark</p>
        </div>
      </div>

      {/* Pending Queue for Faculty */}
      {pendingRecords.length > 0 && (
        <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Awaiting Verification ({pendingRecords.length})
              </h3>
            </div>
          </div>

          <div className="space-y-2">
            {pendingRecords.map((rec) => (
              <div
                key={rec.id}
                className="p-3 bg-white rounded-lg border border-amber-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <span>{rec.studentName}</span>
                    <span className="text-slate-400 font-mono font-normal">({rec.admissionNumber})</span>
                    <span className="font-mono text-amber-700 font-semibold tabular-nums">
                      +{rec.hours} Hours
                    </span>
                  </div>
                  <div className="text-slate-700 mt-0.5">
                    <strong>{rec.activityTitle}</strong> at {rec.organizationServed}
                  </div>
                  <p className="text-slate-500 mt-0.5">{rec.description}</p>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    Supervisor: {rec.supervisorName} ({rec.supervisorContact}) · Date: {rec.date}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleVerify(rec.id, 'REJECTED')}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-md transition-colors"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleVerify(rec.id, 'VERIFIED')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md shadow-xs transition-colors"
                  >
                    Verify Hours
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Complete Service Records Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Volunteer & Community Engagement Registry</h3>
            <p className="text-xs text-slate-500">Historical records of student community contributions</p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Status:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-slate-900"
            >
              <option value="ALL">All Records</option>
              <option value="VERIFIED">Verified Only</option>
              <option value="PENDING">Pending Only</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Activity & Organization</th>
                <th className="py-2.5 px-4 text-center">Hours</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Supervisor Contact</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Verification Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {r.studentName}{' '}
                    <span className="text-slate-400 font-mono font-normal">({r.admissionNumber})</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{r.activityTitle}</div>
                    <div className="text-slate-500 text-[11px]">{r.organizationServed}</div>
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold tabular-nums text-slate-900">
                    {r.hours}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">{r.date}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {r.supervisorName} <span className="text-slate-400">({r.supervisorContact})</span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`font-semibold ${
                        r.verificationStatus === 'VERIFIED'
                          ? 'text-emerald-700'
                          : r.verificationStatus === 'PENDING'
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {r.verificationStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                    {r.verificationRemarks || '—'}
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                    No community service records match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Hours Modal */}
      <LogServiceHoursModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        onLogged={refreshData}
        session={session}
      />
    </div>
  );
};
