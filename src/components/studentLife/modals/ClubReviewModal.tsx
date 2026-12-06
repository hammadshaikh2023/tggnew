import React, { useState } from 'react';
import { X, Check, XCircle, FileText } from 'lucide-react';
import { ClubMembership } from '../../../types/studentLife';
import { studentClubService } from '../../../services/studentLife/studentClubService';
import { UserSession } from '../../../types/auth';

interface ClubReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReviewed: () => void;
  membership: ClubMembership | null;
  session?: UserSession | null;
}

export const ClubReviewModal: React.FC<ClubReviewModalProps> = ({
  isOpen,
  onClose,
  onReviewed,
  membership,
  session,
}) => {
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !membership) return null;

  const handleAction = (action: 'APPROVED' | 'REJECTED') => {
    setError(null);
    try {
      studentClubService.reviewApplication(membership.id, action, notes.trim() || undefined, session);
      onReviewed();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to review application.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Review Club Application</h2>
              <p className="text-xs text-slate-500">Faculty Advisor Decision Workflow</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Club:</span>
              <span className="font-semibold text-slate-900">{membership.clubName}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Applicant:</span>
              <span className="font-semibold text-slate-900">
                {membership.studentName} ({membership.admissionNumber})
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Grade Level:</span>
              <span className="font-medium text-slate-800">{membership.gradeLevel}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Applied On:</span>
              <span className="font-mono text-slate-700">{membership.joinedDate}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Applicant Motivation Statement
            </label>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 italic">
              {membership.applicationStatement || 'No statement provided by student.'}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Advisor Feedback / Review Notes (Optional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Approved. Assigned to hardware subsystem track..."
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleAction('REJECTED')}
              className="px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors flex items-center gap-1"
            >
              <XCircle className="w-3.5 h-3.5" />
              Reject Application
            </button>
            <button
              type="button"
              onClick={() => handleAction('APPROVED')}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Approve Member
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
