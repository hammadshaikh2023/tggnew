import React, { useState, useMemo } from 'react';
import {
  FileCheck2,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Filter,
  UserCheck,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherAttendanceService } from '../../../services/teachers/teacherAttendanceService';
import { TeacherAttendanceCorrectionRequest } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface TeacherAttendanceCorrectionsTabProps {
  session: UserSession | null;
  selectedCampus: string;
}

export const TeacherAttendanceCorrectionsTab: React.FC<TeacherAttendanceCorrectionsTabProps> = ({
  session,
  selectedCampus,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [selectedCorrection, setSelectedCorrection] = useState<TeacherAttendanceCorrectionRequest | null>(null);
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [isReviewModalOpen, setIsReviewModalOpen] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const corrections = useMemo(() => {
    return teacherAttendanceService.getCorrections({
      campusId: selectedCampus,
      status: statusFilter,
    });
  }, [selectedCampus, statusFilter]);

  const handleOpenReview = (corr: TeacherAttendanceCorrectionRequest, action: 'approve' | 'reject') => {
    setSelectedCorrection(corr);
    setReviewAction(action);
    setReviewNotes(action === 'approve' ? 'Approved following administrative verification.' : 'Insufficient documented verification.');
    setIsReviewModalOpen(true);
  };

  const handleExecuteReview = () => {
    if (!selectedCorrection) return;

    try {
      setFeedback(null);
      teacherAttendanceService.reviewCorrection(
        selectedCorrection.id,
        reviewAction,
        reviewNotes,
        session
      );

      setIsReviewModalOpen(false);
      setSelectedCorrection(null);
      setFeedback({
        text: `Correction request #${selectedCorrection.id} was successfully ${reviewAction}d.`,
        type: 'success',
      });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Error processing correction review.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Filter Row */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Faculty Attendance Correction Review Center</h3>
          <p className="text-slate-500 text-xs mt-0.5">
            Review, authorize, or decline faculty requests for turnstile/register attendance adjustments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Request Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="applied">Approved / Applied</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center gap-2.5 font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Corrections List Cards / Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {corrections.length === 0 ? (
          <div className="py-12 text-center text-slate-400 space-y-2">
            <FileCheck2 className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-semibold">No attendance correction requests matching current filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {corrections.map((corr) => {
              const isPending = corr.status === 'pending';
              const isSelf = session?.userId === corr.teacherId && session?.activeRole === 'teacher';

              return (
                <div key={corr.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-bold text-slate-900 text-sm">{corr.teacherName}</span>
                      <span className="text-[10px] font-mono text-slate-400">({corr.employeeId})</span>
                      <Badge
                        variant={
                          corr.status === 'applied' || corr.status === 'approved'
                            ? 'emerald'
                            : corr.status === 'rejected'
                            ? 'rose'
                            : 'amber'
                        }
                        size="sm"
                      >
                        {corr.status.toUpperCase()}
                      </Badge>
                      <span className="text-slate-400 text-xs">•</span>
                      <span className="text-xs text-slate-500 font-semibold">{corr.departmentName}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <p>
                        Target Date: <strong className="text-slate-800">{corr.date}</strong>
                      </p>
                      <p>
                        Change from{' '}
                        <span className="px-1.5 py-0.5 bg-slate-100 rounded-md font-bold text-slate-700 uppercase">
                          {corr.currentStatus}
                        </span>{' '}
                        to{' '}
                        <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md font-bold uppercase">
                          {corr.requestedStatus}
                        </span>
                      </p>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl text-xs text-slate-700 border border-slate-100">
                      <span className="font-bold text-slate-500 text-[10px] uppercase block mb-0.5">Faculty Justification:</span>
                      "{corr.reason}"
                    </div>

                    {corr.reviewNotes && (
                      <div className="p-2.5 bg-emerald-50/60 rounded-xl text-[11px] text-emerald-900 border border-emerald-100">
                        <span className="font-bold">Reviewer Note:</span> {corr.reviewNotes} (Reviewed by {corr.reviewedByName})
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {isPending && (
                    <div className="flex items-center gap-2 shrink-0">
                      {isSelf ? (
                        <span className="text-[11px] text-amber-700 italic font-semibold">
                          Self-approval prohibited (Admin review required)
                        </span>
                      ) : (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-rose-700 border-rose-200 hover:bg-rose-50"
                            onClick={() => handleOpenReview(corr, 'reject')}
                            leftIcon={<XCircle className="w-3.5 h-3.5" />}
                          >
                            Decline
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleOpenReview(corr, 'approve')}
                            leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
                          >
                            Approve Correction
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedCorrection && (
        <Modal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          title={`Review Attendance Correction: ${selectedCorrection.teacherName}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <p>Faculty: <strong>{selectedCorrection.teacherName}</strong> ({selectedCorrection.employeeId})</p>
              <p>Date: <strong>{selectedCorrection.date}</strong></p>
              <p>Adjustment: <strong>{selectedCorrection.currentStatus.toUpperCase()} → {selectedCorrection.requestedStatus.toUpperCase()}</strong></p>
              <p className="text-slate-600 italic">"{selectedCorrection.reason}"</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Review Decision Notes <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Enter feedback or administrative basis for decision..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsReviewModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant={reviewAction === 'approve' ? 'primary' : 'destructive'}
                size="sm"
                onClick={handleExecuteReview}
              >
                {reviewAction === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
