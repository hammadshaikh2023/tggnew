import React, { useState, useMemo } from 'react';
import {
  FileCheck,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Plus,
  ShieldCheck,
  MessageSquare,
  Search,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { AttendanceCorrectionRequest, AttendanceStatus } from '../../types/attendance';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { attendanceService } from '../../services/attendance/attendanceService';
import { attendanceCalculationService } from '../../services/attendance/attendanceCalculationService';

interface AttendanceCorrectionsTabProps {
  session: UserSession | null;
  targetRecordId?: string;
  onClearTargetRecord?: () => void;
}

export const AttendanceCorrectionsTab: React.FC<AttendanceCorrectionsTabProps> = ({
  session,
  targetRecordId,
  onClearTargetRecord,
}) => {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Review Modal State
  const [activeReviewRequest, setActiveReviewRequest] = useState<AttendanceCorrectionRequest | null>(null);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // New Request Modal State
  const [isNewRequestModalOpen, setIsNewRequestModalOpen] = useState<boolean>(Boolean(targetRecordId));
  const [recordIdInput, setRecordIdInput] = useState<string>(targetRecordId || '');
  const [requestedStatus, setRequestedStatus] = useState<AttendanceStatus>('excused');
  const [correctionReason, setCorrectionReason] = useState<string>('');

  const corrections = useMemo(() => {
    return attendanceService.getCorrections({
      campusId: selectedCampusId,
      status: selectedStatus !== 'all' ? selectedStatus : undefined,
    });
  }, [selectedCampusId, selectedStatus]);

  const filteredCorrections = useMemo(() => {
    if (!searchQuery.trim()) return corrections;
    const q = searchQuery.toLowerCase().trim();
    return corrections.filter(
      (c) =>
        c.studentName.toLowerCase().includes(q) ||
        c.admissionNumber.toLowerCase().includes(q) ||
        c.reason.toLowerCase().includes(q) ||
        c.className.toLowerCase().includes(q)
    );
  }, [corrections, searchQuery]);

  const canReview =
    session?.activeRole === 'super_admin' ||
    session?.activeRole === 'school_admin' ||
    session?.activeRole === 'principal' ||
    session?.activeRole === 'academic_coordinator';

  // Handle Review submission
  const handleExecuteReview = () => {
    if (!activeReviewRequest) return;
    if (!reviewNotes.trim()) {
      setFeedback({ type: 'error', message: 'Please provide administrator review notes.' });
      return;
    }

    try {
      attendanceService.reviewCorrectionRequest(
        activeReviewRequest.id,
        reviewAction,
        reviewNotes,
        session
      );
      setActiveReviewRequest(null);
      setReviewNotes('');
      setFeedback({
        type: 'success',
        message: `Attendance correction request ${reviewAction}d successfully and ledger adjusted.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to review request.' });
    }
  };

  // Handle Create Request submission
  const handleCreateRequest = () => {
    if (!recordIdInput.trim()) {
      setFeedback({ type: 'error', message: 'Valid Attendance Record ID is required.' });
      return;
    }
    if (!correctionReason.trim()) {
      setFeedback({ type: 'error', message: 'Please provide a clear justification reason.' });
      return;
    }

    try {
      attendanceService.createCorrectionRequest(
        {
          attendanceRecordId: recordIdInput.trim(),
          requestedStatus,
          reason: correctionReason.trim(),
        },
        session
      );

      setIsNewRequestModalOpen(false);
      setRecordIdInput('');
      setCorrectionReason('');
      if (onClearTargetRecord) onClearTargetRecord();
      setFeedback({
        type: 'success',
        message: 'Attendance correction request submitted for administrative approval.',
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create correction request.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="w-48">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Filter by Status</label>
              <Select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as any)}
                options={[
                  { value: 'all', label: 'All Requests' },
                  { value: 'pending', label: 'Pending Review' },
                  { value: 'approved', label: 'Approved' },
                  { value: 'rejected', label: 'Rejected' },
                ]}
              />
            </div>

            <div className="w-64">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Search Requests</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Student name, roll, or reason..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsNewRequestModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Request Correction
          </Button>
        </div>

        {/* Feedback alert */}
        {feedback && (
          <div
            className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border border-rose-200 text-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs">
                <th className="py-3 px-4">Date & Student</th>
                <th className="py-3 px-4">Class & Section</th>
                <th className="py-3 px-4 text-center">Current Status</th>
                <th className="py-3 px-4 text-center">Requested Status</th>
                <th className="py-3 px-4">Reason / Notes</th>
                <th className="py-3 px-4">Requested By</th>
                <th className="py-3 px-4 text-center">Workflow State</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCorrections.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 text-sm">
                    No attendance correction requests match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredCorrections.map((req) => {
                  const currentColors = attendanceCalculationService.getStatusColor(req.currentStatus);
                  const requestedColors = attendanceCalculationService.getStatusColor(req.requestedStatus);

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Date & Student */}
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs font-bold text-slate-900">{req.date}</div>
                        <div className="font-semibold text-slate-800 text-xs mt-0.5">{req.studentName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{req.admissionNumber}</div>
                      </td>

                      {/* Class */}
                      <td className="py-3 px-4 text-xs text-slate-700">
                        <div>{req.className}</div>
                        <div className="text-[11px] text-slate-500">{req.sectionName}</div>
                      </td>

                      {/* Current Status */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${currentColors.bg} ${currentColors.border}`}
                        >
                          {req.currentStatus.toUpperCase()}
                        </span>
                      </td>

                      {/* Requested Status */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold border ${requestedColors.bg} ${requestedColors.border}`}
                        >
                          → {req.requestedStatus.toUpperCase()}
                        </span>
                      </td>

                      {/* Reason */}
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                        <p className="line-clamp-2">{req.reason}</p>
                        {req.reviewNotes && (
                          <div className="text-[10px] text-slate-500 mt-1 italic">
                            Reviewer note: "{req.reviewNotes}"
                          </div>
                        )}
                      </td>

                      {/* Requested By */}
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{req.requestedByName}</div>
                        <div className="text-[10px] text-slate-400 capitalize">{req.requestedByRole}</div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center">
                        {req.status === 'pending' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        ) : req.status === 'approved' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle className="w-3 h-3" /> Approved
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 border border-rose-200">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        {req.status === 'pending' && canReview ? (
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => {
                              setActiveReviewRequest(req);
                              setReviewAction('approve');
                              setReviewNotes('');
                            }}
                            className="text-xs"
                          >
                            Review
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Completed</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {activeReviewRequest && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-emerald-700">
              <div className="p-2.5 bg-emerald-100 rounded-xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Review Attendance Correction</h3>
                <p className="text-xs text-slate-500">
                  {activeReviewRequest.studentName} ({activeReviewRequest.date})
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-700">
              <div>
                <strong>Class & Section:</strong> {activeReviewRequest.className} - {activeReviewRequest.sectionName}
              </div>
              <div>
                <strong>Requested Shift:</strong>{' '}
                <span className="font-bold text-rose-700">{activeReviewRequest.currentStatus.toUpperCase()}</span> →{' '}
                <span className="font-bold text-emerald-700">{activeReviewRequest.requestedStatus.toUpperCase()}</span>
              </div>
              <div>
                <strong>Requester Justification:</strong> "{activeReviewRequest.reason}"
              </div>
              <div>
                <strong>Requested By:</strong> {activeReviewRequest.requestedByName} ({activeReviewRequest.requestedByRole})
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Decision</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setReviewAction('approve')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                      reviewAction === 'approve'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    ✓ Approve & Apply
                  </button>

                  <button
                    type="button"
                    onClick={() => setReviewAction('reject')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                      reviewAction === 'reject'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    ✕ Reject Request
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrative Review Notes <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="State the rationale for approval or rejection (e.g. Medical slip verified)..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setActiveReviewRequest(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleExecuteReview}
                className={reviewAction === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}
              >
                Execute Decision
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* New Correction Request Modal */}
      {isNewRequestModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-blue-700">
              <div className="p-2.5 bg-blue-100 rounded-xl">
                <Plus className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Submit Attendance Correction</h3>
                <p className="text-xs text-slate-500">Submit adjustment for administrative review</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attendance Record ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. att_rec_..."
                  value={recordIdInput}
                  onChange={(e) => setRecordIdInput(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Requested Status</label>
                <Select
                  value={requestedStatus}
                  onChange={(e) => setRequestedStatus(e.target.value as any)}
                  options={[
                    { value: 'present', label: 'Present' },
                    { value: 'absent', label: 'Absent' },
                    { value: 'late', label: 'Late / Tardy' },
                    { value: 'excused', label: 'Excused / Medical' },
                    { value: 'half_day', label: 'Half Day' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Justification Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Explain why this record needs adjustment (e.g. Physician note submitted, bus delay)..."
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsNewRequestModalOpen(false);
                  if (onClearTargetRecord) onClearTargetRecord();
                }}
              >
                Cancel
              </Button>
              <Button variant="primary" onClick={handleCreateRequest} className="bg-blue-600 hover:bg-blue-700">
                Submit Request
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
