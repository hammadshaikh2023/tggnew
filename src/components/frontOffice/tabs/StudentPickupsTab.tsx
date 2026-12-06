import React, { useState } from 'react';
import {
  UserCheck,
  Clock,
  ShieldCheck,
  Search,
  Filter,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  GraduationCap,
  Calendar,
  LogOut,
  User,
  ShieldAlert,
} from 'lucide-react';
import {
  StudentPickupAuthorization,
  StudentReleaseRequest,
  ReleaseRequestStatus,
  EarlyReleaseReasonCategory,
} from '../../../types/frontOffice';
import { studentPickupService } from '../../../services/frontOffice/studentPickupService';
import { gateService } from '../../../services/frontOffice/gateService';
import { UserSession } from '../../../types/auth';

interface StudentPickupsTabProps {
  session: UserSession;
  onOpenAuthorizePickup: () => void;
  onOpenEarlyRelease: () => void;
}

export const StudentPickupsTab: React.FC<StudentPickupsTabProps> = ({
  session,
  onOpenAuthorizePickup,
  onOpenEarlyRelease,
}) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;
  const gates = gateService.getGates(organizationId, campusId);

  const [activeSubTab, setActiveSubTab] = useState<'releases' | 'authorizations'>('releases');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Fast Eligibility Check state
  const [checkStudentName, setCheckStudentName] = useState('');
  const [checkPersonName, setCheckPersonName] = useState('');
  const [eligibilityResult, setEligibilityResult] = useState<{
    tested: boolean;
    isAuthorized: boolean;
    message: string;
  } | null>(null);

  const authorizations = studentPickupService.getAuthorizations(organizationId, {
    campusId,
    searchQuery,
  });

  const releases = studentPickupService.getReleaseRequests(organizationId, {
    campusId,
    status: selectedStatus !== 'ALL' ? (selectedStatus as ReleaseRequestStatus) : undefined,
    searchQuery,
  });

  const handleTestEligibility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkStudentName.trim() || !checkPersonName.trim()) return;

    const matched = authorizations.find(
      (a) =>
        a.studentName.toLowerCase().includes(checkStudentName.toLowerCase().trim()) &&
        a.authorizedPersonName.toLowerCase().includes(checkPersonName.toLowerCase().trim()) &&
        a.status === 'ACTIVE'
    );

    if (matched) {
      setEligibilityResult({
        tested: true,
        isAuthorized: true,
        message: `VERIFIED: ${matched.authorizedPersonName} (${matched.relationship}) is on the active authorized roster for student ${matched.studentName} (${matched.gradeClass}). Verification: ${matched.idVerificationRequirement}.`,
      });
    } else {
      setEligibilityResult({
        tested: true,
        isAuthorized: false,
        message: `UNAUTHORIZED: No active pickup authorization on file matching "${checkPersonName}" for student "${checkStudentName}". Administrative clearance or parent call confirmation required.`,
      });
    }
  };

  const handleApproveRelease = (id: string) => {
    studentPickupService.approveReleaseRequest(id, session);
  };

  const handleRejectRelease = (id: string) => {
    const reason = window.prompt(
      'Enter administrative reason for release rejection:',
      'Insufficient parent verification or unconfirmed appointment'
    );
    if (reason) {
      studentPickupService.rejectReleaseRequest(id, reason, session);
    }
  };

  const handleExecuteGateRelease = (release: StudentReleaseRequest) => {
    const defaultGate = gates.find((g) => g.gateType === 'STUDENT' || g.gateType === 'MAIN') || gates[0];
    const gateId = defaultGate?.id || 'gate_main_01';
    const gateName = defaultGate?.name || 'Gate 1 — Main Ceremonial Gate';

    studentPickupService.executeStudentRelease(
      release.id,
      {
        gateId,
        gateName,
        officerId: session.userId,
        officerName: session.fullName || 'Duty Security Officer',
      },
      session
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Student Pickup & Early Release Gate Passes</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Authorized guardian rosters, custody safeguards, early dismissal clearance, and physical departure verification
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAuthorizePickup}
            className="px-3.5 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <UserCheck className="w-4 h-4" />
            Authorize Pickup Person
          </button>
          <button
            onClick={onOpenEarlyRelease}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Clock className="w-4 h-4" />
            Request Early Release Pass
          </button>
        </div>
      </div>

      {/* Instant Pickup Eligibility Verification Tool */}
      <div className="p-4 bg-slate-900 text-white rounded-xl shadow-md border border-slate-800">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Perimeter Security: Quick Pickup Eligibility Check
          </h3>
        </div>

        <form onSubmit={handleTestEligibility} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={checkStudentName}
            onChange={(e) => setCheckStudentName(e.target.value)}
            placeholder="Student Name (e.g. Leo Harrison)..."
            className="px-3 py-2 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
          <input
            type="text"
            required
            value={checkPersonName}
            onChange={(e) => setCheckPersonName(e.target.value)}
            placeholder="Pickup Person Name (e.g. Patricia Harrison)..."
            className="px-3 py-2 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
          >
            Verify Authorization
          </button>
        </form>

        {eligibilityResult && (
          <div
            className={`mt-3 p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
              eligibilityResult.isAuthorized
                ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                : 'bg-rose-950/70 border-rose-500/50 text-rose-200'
            }`}
          >
            {eligibilityResult.isAuthorized ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <p className="flex-1 leading-relaxed">{eligibilityResult.message}</p>
          </div>
        )}
      </div>

      {/* Sub-Tabs: Releases vs Authorizations */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveSubTab('releases')}
          className={`px-5 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeSubTab === 'releases'
              ? 'border-amber-600 text-amber-700 bg-amber-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          Early Release Passes & Gate Exits ({releases.length})
        </button>
        <button
          onClick={() => setActiveSubTab('authorizations')}
          className={`px-5 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
            activeSubTab === 'authorizations'
              ? 'border-teal-600 text-teal-700 bg-teal-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Authorized Pickup Persons Roster ({authorizations.length})
        </button>
      </div>

      {/* Tab Content 1: Early Releases */}
      {activeSubTab === 'releases' && (
        <div className="space-y-4">
          <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search releases by student, release #, or pickup person..."
                className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-500 bg-white"
              />
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="REQUESTED">Requested (Pending Review)</option>
              <option value="APPROVED">Approved (Awaiting Pickup)</option>
              <option value="RELEASED">Released (Departed Gate)</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden divide-y divide-slate-200">
            {releases.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Clock className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-medium">No early release passes found.</p>
              </div>
            ) : (
              releases.map((rel) => {
                const isRequested = rel.status === 'REQUESTED';
                const isApproved = rel.status === 'APPROVED';
                const isReleased = rel.status === 'RELEASED';

                return (
                  <div key={rel.id} className="p-4 hover:bg-slate-50 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {rel.studentName} ({rel.gradeClass})
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {rel.releaseNumber}
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isRequested
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : isApproved
                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                : isReleased
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {rel.status}
                          </span>

                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                            {rel.reasonCategory}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600">
                          Pickup Person:{' '}
                          <span className="font-semibold text-slate-800">
                            {rel.pickupPersonName} ({rel.pickupPersonRelationship}) - {rel.pickupPersonPhone}
                          </span>
                          {rel.reasonDetails && (
                            <span className="text-slate-500"> • Details: {rel.reasonDetails}</span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>
                            Requested Departure: {new Date(rel.requestedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span>Authorized by Parent: {rel.requestingGuardianName}</span>
                          {rel.releaseTime && (
                            <span className="text-emerald-700 font-bold">
                              Gate Departure: {new Date(rel.releaseTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({rel.gateName})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                        {isRequested && (
                          <>
                            <button
                              onClick={() => handleApproveRelease(rel.id)}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm"
                            >
                              Approve Pass
                            </button>
                            <button
                              onClick={() => handleRejectRelease(rel.id)}
                              className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold border border-rose-200"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {isApproved && (
                          <button
                            onClick={() => handleExecuteGateRelease(rel)}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm flex items-center gap-1.5"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Gate Departure Clearance
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab Content 2: Authorized Roster */}
      {activeSubTab === 'authorizations' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden divide-y divide-slate-200">
            {authorizations.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <UserCheck className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-medium">No pickup authorizations on file.</p>
              </div>
            ) : (
              authorizations.map((auth) => (
                <div key={auth.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">
                          {auth.authorizedPersonName} ({auth.relationship})
                        </span>
                        <span className="text-xs text-slate-500 font-mono">[{auth.phone}]</span>

                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                          {auth.status}
                        </span>
                      </div>

                      <div className="text-xs text-slate-700 font-medium">
                        Authorized to pick up student:{' '}
                        <span className="font-bold text-slate-900">
                          {auth.studentName} ({auth.gradeClass})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>Verification Rule: {auth.idVerificationRequirement}</span>
                        <span>Effective: {auth.effectiveDate}</span>
                        {auth.expiryDate && <span>Expires: {auth.expiryDate}</span>}
                        {auth.pickupTimeWindow && <span>Window: {auth.pickupTimeWindow}</span>}
                      </div>
                    </div>

                    <div className="shrink-0 self-end md:self-auto">
                      {auth.status === 'ACTIVE' && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Revoke pickup authorization for ${auth.authorizedPersonName}?`)) {
                              studentPickupService.revokeAuthorization(auth.id, 'Parent/Admin request', session);
                            }
                          }}
                          className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded text-xs font-semibold"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
