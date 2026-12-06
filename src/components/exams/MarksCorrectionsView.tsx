import React, { useState, useEffect } from 'react';
import {
  FileEdit,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  ArrowRight,
  History,
  AlertCircle,
  User,
  Check,
  X,
} from 'lucide-react';
import { MarksCorrectionRequest, MarksRevision } from '../../types/marks';
import { marksService } from '../../services/exams/marksService';
import { UserSession } from '../../types/auth';
import { useToast } from '../ui/Toast';

interface MarksCorrectionsViewProps {
  session: UserSession;
}

export const MarksCorrectionsView: React.FC<MarksCorrectionsViewProps> = ({ session }) => {
  const { success } = useToast();
  const [requests, setRequests] = useState<MarksCorrectionRequest[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [approveModalReq, setApproveModalReq] = useState<MarksCorrectionRequest | null>(null);
  const [rejectModalReq, setRejectModalReq] = useState<MarksCorrectionRequest | null>(null);
  const [rejectionNotes, setRejectionNotes] = useState('');
  const [historyModalMarkId, setHistoryModalMarkId] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<MarksRevision[]>([]);

  const isReviewer =
    session.primaryRole === 'super_admin' ||
    session.primaryRole === 'school_admin' ||
    session.primaryRole === 'principal' ||
    session.activeRole === 'super_admin' ||
    session.activeRole === 'school_admin' ||
    session.activeRole === 'principal';

  const refreshData = () => {
    const list = marksService.getCorrections();
    setRequests(list);
  };

  useEffect(() => {
    refreshData();
    const unsub = marksService.subscribe(refreshData);
    return () => unsub();
  }, []);

  const handleApprove = (req: MarksCorrectionRequest) => {
    setApproveModalReq(req);
  };

  const handleConfirmApprove = () => {
    if (!approveModalReq) return;
    marksService.reviewCorrection(
      { requestId: approveModalReq.id, action: 'APPROVE', reviewNotes: 'Approved by Exam Controller' },
      session
    );
    const name = approveModalReq.studentName;
    setApproveModalReq(null);
    refreshData();
    success('Correction Applied', `Marks correction approved for ${name}.`);
  };

  const handleConfirmReject = () => {
    if (!rejectModalReq) return;
    marksService.reviewCorrection(
      {
        requestId: rejectModalReq.id,
        action: 'REJECT',
        reviewNotes: rejectionNotes.trim() || 'Correction request rejected by Reviewer.',
      },
      session
    );
    setRejectModalReq(null);
    setRejectionNotes('');
    refreshData();
  };

  const handleOpenHistory = (markId: string) => {
    const revs = marksService.getRevisionsForMark(markId);
    setRevisions(revs);
    setHistoryModalMarkId(markId);
  };

  const filteredRequests = requests.filter((r) => {
    if (selectedStatus !== 'ALL' && r.status !== selectedStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = r.studentName.toLowerCase().includes(q);
      const matchRoll = r.rollNumber.toLowerCase().includes(q);
      const matchSub = r.subjectName.toLowerCase().includes(q);
      const matchReqBy = r.requestedByName.toLowerCase().includes(q);
      if (!matchName && !matchRoll && !matchSub && !matchReqBy) return false;
    }
    return true;
  });

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const appliedCount = requests.filter((r) => r.status === 'APPLIED' || r.status === 'APPROVED').length;
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;

  return (
    <div className="space-y-6">
      {/* Top Banner Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Pending Approval</p>
            <p className="text-2xl font-bold text-slate-800">{pendingCount}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Applied Corrections</p>
            <p className="text-2xl font-bold text-slate-800">{appliedCount}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg border border-rose-100">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Rejected Requests</p>
            <p className="text-2xl font-bold text-slate-800">{rejectedCount}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student, subject, teacher..."
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {['ALL', 'PENDING', 'APPLIED', 'REJECTED'].map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedStatus === status
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <FileEdit className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium text-slate-600">No marks correction requests found</p>
            <p className="text-xs mt-1">Submitted corrections and audit records will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Student & Class</th>
                  <th className="p-3.5">Subject & Component</th>
                  <th className="p-3.5">Score Change</th>
                  <th className="p-3.5">Reason & Requester</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((req) => {
                  const isPending = req.status === 'PENDING';
                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">{req.studentName}</div>
                        <div className="text-[11px] font-mono text-slate-500">Roll: {req.rollNumber}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-700">{req.subjectName}</div>
                        <div className="text-[11px] text-slate-400">
                          {req.componentName || 'Subject Paper'} • {req.assessmentName}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2 font-mono">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200">
                            {req.currentValue !== undefined ? req.currentValue : req.currentAttendanceStatus}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-800 font-bold rounded border border-amber-200">
                            {req.requestedValue !== undefined ? req.requestedValue : req.requestedAttendanceStatus}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 max-w-xs">
                        <p className="text-slate-700 truncate" title={req.reason}>
                          {req.reason}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                          <User className="w-3 h-3" />
                          <span>{req.requestedByName}</span>
                          <span>•</span>
                          <span>{new Date(req.requestedAt).toLocaleDateString()}</span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        {req.status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3" /> Pending Review
                          </span>
                        )}
                        {req.status === 'APPLIED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Applied
                          </span>
                        )}
                        {req.status === 'REJECTED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenHistory(req.markId)}
                            title="View Audit Revisions"
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <History className="w-4 h-4" />
                          </button>

                          {isPending && isReviewer && (
                            <>
                              <button
                                onClick={() => handleApprove(req)}
                                title="Approve & Apply Correction"
                                className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                onClick={() => setRejectModalReq(req)}
                                title="Reject Request"
                                className="px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approve Modal */}
      {approveModalReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-800">Approve & Apply Marks Correction</h3>
            <p className="text-xs text-slate-600">
              Confirm applying the requested score change for <strong>{approveModalReq.studentName}</strong> ({approveModalReq.subjectName})? This updates the official gradebook and creates an audit revision.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setApproveModalReq(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmApprove}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
              >
                Confirm & Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-1">Reject Correction Request</h3>
            <p className="text-xs text-slate-500 mb-4">
              Rejecting correction for <strong>{rejectModalReq.studentName}</strong> ({rejectModalReq.subjectName}).
            </p>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Rejection Remarks</label>
              <textarea
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                placeholder="Reason for rejecting this score correction..."
                rows={3}
                className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejectModalReq(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revisions History Modal */}
      {historyModalMarkId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">Mark Revision & Audit History</h3>
              </div>
              <button
                onClick={() => setHistoryModalMarkId(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
              {revisions.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No historical revisions recorded for this score.</p>
              ) : (
                revisions.map((rev) => (
                  <div key={rev.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">Version {rev.version} — {rev.changeType}</span>
                      <span className="font-mono font-bold text-indigo-700">
                        {rev.rawMarks !== undefined ? `${rev.rawMarks} marks (${rev.percentage}%)` : rev.attendanceStatus}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px]">{rev.reason || 'Record state updated'}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200">
                      <span>Changed by: {rev.changedByName} ({rev.changedByRole})</span>
                      <span>{new Date(rev.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
