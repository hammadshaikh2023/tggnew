import React, { useState, useEffect } from 'react';
import {
  FileText,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  User,
  ShieldCheck,
} from 'lucide-react';
import { AttendanceCorrectionRequest } from '../../../types/workforceOperations';
import { UserSession } from '../../../types/auth';
import { workforceAttendanceService } from '../../../services/hr/workforceAttendanceService';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface CorrectionRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
}

export const CorrectionRequestsModal: React.FC<CorrectionRequestsModalProps> = ({
  isOpen,
  onClose,
  session,
}) => {
  const [requests, setRequests] = useState<AttendanceCorrectionRequest[]>([]);
  const [selectedReq, setSelectedReq] = useState<AttendanceCorrectionRequest | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [reviewNotes, setReviewNotes] = useState('');

  const loadData = () => {
    setRequests(workforceAttendanceService.getCorrectionRequests());
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    try {
      workforceAttendanceService.reviewCorrectionRequest(
        selectedReq.id,
        reviewAction,
        reviewNotes,
        session
      );
      setSelectedReq(null);
      setReviewNotes('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to review correction');
    }
  };

  const pendingRequests = requests.filter((r) => r.status === 'SUBMITTED');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Attendance Correction Requests Queue
              </h2>
              <Badge variant="amber" size="sm">
                {pendingRequests.length} Pending
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Review employee-submitted requests to adjust check-in, check-out, or status discrepancies.
            </p>
          </div>
          <Button variant="outline" size="xs" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3">
          {requests.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-semibold">No correction requests in the queue.</p>
            </div>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white transition-all space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{req.employeeName}</span>
                    <span className="font-mono text-[11px] text-slate-500">({req.employeeCode})</span>
                    <span className="font-mono text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {req.date}
                    </span>
                  </div>

                  <Badge
                    variant={
                      req.status === 'APPROVED'
                        ? 'emerald'
                        : req.status === 'REJECTED'
                        ? 'rose'
                        : 'amber'
                    }
                    size="xs"
                    dot
                  >
                    {req.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Correction Applied To:</span>
                    <span className="font-semibold text-slate-700">
                      {req.requestedCheckIn ? `Check-in: ${req.requestedCheckIn}` : ''}
                      {req.requestedCheckOut ? ` | Check-out: ${req.requestedCheckOut}` : ''}
                      {req.requestedStatus ? ` | Status: ${req.requestedStatus}` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Employee Justification:</span>
                    <span className="text-slate-700 italic truncate block" title={req.reason}>
                      "{req.reason}"
                    </span>
                  </div>
                </div>

                {req.status === 'SUBMITTED' && (
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-emerald-700 hover:bg-emerald-50"
                      onClick={() => {
                        setSelectedReq(req);
                        setReviewAction('approve');
                        setReviewNotes('Approved with verified supervisor validation.');
                      }}
                    >
                      Approve Correction
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-rose-700 hover:bg-rose-50"
                      onClick={() => {
                        setSelectedReq(req);
                        setReviewAction('reject');
                        setReviewNotes('Insufficient evidence for requested correction.');
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Action review form if selected */}
        {selectedReq && (
          <div className="pt-3 border-t border-slate-200">
            <form onSubmit={handleReview} className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  {reviewAction === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'} for {selectedReq.employeeName}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedReq(null)}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Reviewer Notes & Audit Justification
                </label>
                <input
                  type="text"
                  required
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full text-xs py-1.5 px-3 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="submit"
                  variant={reviewAction === 'approve' ? 'primary' : 'outline'}
                  size="xs"
                >
                  Save {reviewAction === 'approve' ? 'Approval' : 'Rejection'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
