import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Filter,
  Sliders,
  ShieldCheck,
  User,
  Inbox,
  FileText,
  Building,
} from 'lucide-react';
import {
  TeacherAvailabilityProfile,
  TeacherAvailabilityRequest,
} from '../../types/timetable';
import { UserSession } from '../../types/auth';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import { teacherService } from '../../services/teachers/teacherService';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { EditTeacherAvailabilityModal } from './EditTeacherAvailabilityModal';

interface TeacherAvailabilityTabProps {
  campusId: string;
  academicYearId: string;
  session: UserSession | null;
}

export const TeacherAvailabilityTab: React.FC<TeacherAvailabilityTabProps> = ({
  campusId,
  academicYearId,
  session,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'profiles' | 'requests'>('requests');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedProfile, setSelectedProfile] = useState<TeacherAvailabilityProfile | null>(null);
  const [reviewingRequest, setReviewingRequest] = useState<TeacherAvailabilityRequest | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'approved' | 'rejected'>('approved');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [refreshKey, setRefreshKey] = useState<number>(0);

  const profiles = teacherTimetableService.getProfiles(campusId);
  const requests = teacherTimetableService.getRequests({ campusId, status: statusFilter });

  const pendingRequestsCount = teacherTimetableService
    .getRequests({ campusId, status: 'submitted' })
    .length;

  const filteredProfiles = profiles.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.teacherName.toLowerCase().includes(q) ||
      p.teacherCode?.toLowerCase().includes(q) ||
      p.notes?.toLowerCase().includes(q)
    );
  });

  const handleOpenReview = (req: TeacherAvailabilityRequest, decision: 'approved' | 'rejected') => {
    setReviewingRequest(req);
    setReviewDecision(decision);
    setReviewNotes(
      decision === 'approved'
        ? 'Approved in accordance with institutional policy.'
        : 'Unable to accommodate due to curriculum scheduling constraints.'
    );
  };

  const handleConfirmReview = () => {
    if (!reviewingRequest || !session) return;
    try {
      teacherTimetableService.reviewAvailabilityRequest(
        reviewingRequest.id,
        reviewDecision,
        reviewNotes,
        session
      );
      setReviewingRequest(null);
      setRefreshKey((k) => k + 1);
    } catch (e: any) {
      alert(e.message || 'Failed to review request.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Subtab Switcher */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Teacher Availability & Preference Governance
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure contracted working days, time slot restrictions, and review faculty availability requests.
          </p>
        </div>

        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-2xl border border-slate-200 self-start sm:self-auto">
          <button
            onClick={() => setActiveSubTab('requests')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'requests'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            Change Requests Queue
            {pendingRequestsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-extrabold">
                {pendingRequestsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveSubTab('profiles')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'profiles'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Faculty Availability Profiles ({profiles.length})
          </button>
        </div>
      </div>

      {/* SUBTAB 1: CHANGE REQUESTS QUEUE */}
      {activeSubTab === 'requests' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-emerald-400" />
              <span className="font-black text-xs uppercase tracking-wider">
                Availability & Preference Change Requests
              </span>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  statusFilter === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter('submitted')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  statusFilter === 'submitted'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Pending Review ({pendingRequestsCount})
              </button>
              <button
                onClick={() => setStatusFilter('approved')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  statusFilter === 'approved'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Approved
              </button>
              <button
                onClick={() => setStatusFilter('rejected')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  statusFilter === 'rejected'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Declined
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3">
            {requests.map((req) => {
              const isPending = req.status === 'submitted';

              return (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all bg-slate-50/50 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-200 border border-slate-300 flex items-center justify-center font-bold text-slate-700 text-xs">
                        {req.teacherName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">
                            {req.teacherName}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {req.teacherCode}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            • {req.departmentName || 'Academic Faculty'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 font-semibold mt-0.5 flex items-center gap-2">
                          <span>Target:</span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-900 font-bold">
                            {req.dayOfWeek.toUpperCase()} • {req.periodName}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {req.requestedPreference === 'unavailable' ? (
                        <Badge variant="rose" size="xs">
                          Request: UNAVAILABLE
                        </Badge>
                      ) : req.requestedPreference === 'preferred' ? (
                        <Badge variant="emerald" size="xs">
                          Request: PREFERRED
                        </Badge>
                      ) : (
                        <Badge variant="amber" size="xs">
                          Request: DISCOURAGED
                        </Badge>
                      )}

                      {req.status === 'submitted' ? (
                        <Badge variant="amber" size="xs">
                          Pending Review
                        </Badge>
                      ) : req.status === 'approved' ? (
                        <Badge variant="emerald" size="xs">
                          Approved
                        </Badge>
                      ) : (
                        <Badge variant="rose" size="xs">
                          Declined
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Justification & Dates */}
                  <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="font-bold uppercase tracking-wider">
                        Category: {req.reasonType.replace('_', ' ').toUpperCase()}
                      </span>
                      <span>
                        Effective: {req.effectiveFrom} to {req.effectiveUntil}
                      </span>
                    </div>
                    <p className="text-slate-800 italic">{req.reasonDetails}</p>
                    {req.reviewNotes && (
                      <div className="pt-1.5 border-t border-slate-100 text-[11px] text-slate-600">
                        <span className="font-bold text-slate-700">Admin Remarks:</span>{' '}
                        {req.reviewNotes} (by {req.reviewedByName})
                      </div>
                    )}
                  </div>

                  {/* Actions for Pending Requests */}
                  {isPending && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handleOpenReview(req, 'rejected')}
                        className="text-rose-600 border-rose-200 hover:bg-rose-50"
                        leftIcon={<XCircle className="w-3.5 h-3.5" />}
                      >
                        Decline
                      </Button>
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={() => handleOpenReview(req, 'approved')}
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        Approve & Apply
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}

            {requests.length === 0 && (
              <div className="p-8 text-center text-slate-400 italic text-xs">
                No availability requests found matching the selected filter.
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: FACULTY PROFILES DIRECTORY */}
      {activeSubTab === 'profiles' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden space-y-3">
          <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span className="font-black text-xs uppercase tracking-wider">
                Faculty Availability & Constraints Directory
              </span>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search profiles..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-emerald-500 placeholder-slate-400"
              />
            </div>
          </div>

          <div className="p-4 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">
                  <th className="py-2.5 px-3">Faculty Member</th>
                  <th className="py-2.5 px-3">Contract Days</th>
                  <th className="py-2.5 px-3">Max Weekly</th>
                  <th className="py-2.5 px-3">Max Daily</th>
                  <th className="py-2.5 px-3">Consecutive</th>
                  <th className="py-2.5 px-3">Slot Rules</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProfiles.map((prof) => {
                  const unavailableCount = prof.slots.filter(
                    (s) => s.preference === 'unavailable'
                  ).length;
                  const preferredCount = prof.slots.filter(
                    (s) => s.preference === 'preferred'
                  ).length;

                  return (
                    <tr key={prof.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{prof.teacherName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {prof.teacherCode || 'Faculty'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {prof.workingDays.map((d) => (
                            <span
                              key={d}
                              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-extrabold text-[9px] uppercase"
                            >
                              {d.substring(0, 3)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {prof.maxWeeklyPeriods} prds
                      </td>
                      <td className="py-3 px-3 text-slate-700">{prof.maxDailyPeriods} prds</td>
                      <td className="py-3 px-3 text-slate-700">
                        Max {prof.maxConsecutivePeriods} in row
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 text-[10px]">
                          {unavailableCount > 0 && (
                            <Badge variant="rose" size="xs">
                              {unavailableCount} Blocked
                            </Badge>
                          )}
                          {preferredCount > 0 && (
                            <Badge variant="emerald" size="xs">
                              {preferredCount} Preferred
                            </Badge>
                          )}
                          {prof.slots.length === 0 && (
                            <span className="text-slate-400 italic">No restrictions</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setSelectedProfile(prof)}
                          leftIcon={<Sliders className="w-3 h-3" />}
                        >
                          Edit Profile
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Request Modal */}
      {reviewingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-xs tracking-tight">
                {reviewDecision === 'approved' ? 'Approve' : 'Decline'} Availability Request
              </h3>
              <button
                onClick={() => setReviewingRequest(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900">
                  {reviewingRequest.teacherName}
                </span>
                <p className="text-slate-600">
                  Target: {reviewingRequest.dayOfWeek.toUpperCase()} •{' '}
                  {reviewingRequest.periodName} ({reviewingRequest.requestedPreference})
                </p>
                <p className="text-slate-500 italic text-[11px] pt-1">
                  "{reviewingRequest.reasonDetails}"
                </p>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">
                  Administrator Remarks to Faculty Member
                </label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReviewingRequest(null)}
                >
                  Cancel
                </Button>
                <Button
                  variant={reviewDecision === 'approved' ? 'primary' : 'danger'}
                  size="sm"
                  onClick={handleConfirmReview}
                >
                  Confirm {reviewDecision === 'approved' ? 'Approval' : 'Decline'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {selectedProfile && (
        <EditTeacherAvailabilityModal
          profile={selectedProfile}
          session={session}
          onClose={() => setSelectedProfile(null)}
          onSave={() => {
            setSelectedProfile(null);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
};
