/**
 * The Great Garden School OS - Attendance Conflict Resolution Modal (Phase 8D)
 * Provides side-by-side visual comparison between local offline edits and server state,
 * with role-authorized resolution strategies and correction request bridging.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  Server,
  Smartphone,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  FileCheck,
  Info,
  HelpCircle,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import { SyncConflictRecord, ConflictResolutionAction } from '../../types/attendanceOffline';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { conflictResolutionService } from '../../services/attendance/offline/conflictResolutionService';

interface AttendanceConflictModalProps {
  isOpen: boolean;
  onClose: () => void;
  conflict: SyncConflictRecord | null;
  session: UserSession | null;
  onResolved: () => void;
}

export const AttendanceConflictModal: React.FC<AttendanceConflictModalProps> = ({
  isOpen,
  onClose,
  conflict,
  session,
  onResolved,
}) => {
  const [resolutionNotes, setResolutionNotes] = useState<string>('');
  const [isResolving, setIsResolving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!isOpen || !conflict) return null;

  const isAdmin =
    session?.activeRole === 'super_admin' ||
    session?.activeRole === 'school_admin' ||
    session?.activeRole === 'principal' ||
    session?.activeRole === 'vice_principal';

  const handleResolve = async (action: ConflictResolutionAction) => {
    try {
      setIsResolving(true);
      setFeedback(null);
      const res = await conflictResolutionService.resolveConflict(conflict.conflictId, action, resolutionNotes);
      if (res.success) {
        setFeedback({ type: 'success', message: res.message });
        setTimeout(() => {
          onResolved();
          onClose();
        }, 1200);
      } else {
        setFeedback({ type: 'error', message: res.message });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to resolve conflict.' });
    } finally {
      setIsResolving(false);
    }
  };

  const getConflictBadge = (type: string) => {
    switch (type) {
      case 'RECORD_LOCKED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">Session Locked on Server</span>;
      case 'SERVER_UPDATED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">Concurrent Server Edit</span>;
      case 'ENROLLMENT_CHANGED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">Student Transfer / Inactive</span>;
      case 'PERMISSION_CHANGED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">Permission Revoked</span>;
      case 'ACADEMIC_YEAR_CLOSED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">Academic Year Closed</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">Synchronization Conflict</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-900 via-slate-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Attendance Conflict Review</h3>
                {getConflictBadge(conflict.conflictType)}
              </div>
              <p className="text-xs text-amber-100/80 mt-0.5">
                {conflict.className} • {conflict.sectionName} • {conflict.date} ({conflict.attendanceType})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Explanation Alert */}
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-950">Discrepancy Detected During Sync:</p>
              <p className="mt-0.5 text-amber-800">{conflict.reason}</p>
            </div>
          </div>

          {/* Student Info if specific to student */}
          {conflict.studentName && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">{conflict.studentName}</span>
                <span className="text-slate-500 font-mono">Roll: {conflict.rollNumber}</span>
              </div>
              <span className="text-slate-500">Student ID: {conflict.studentId}</span>
            </div>
          )}

          {/* Side-by-Side Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local Value (Offline Device) */}
            <div className="p-4 rounded-xl border-2 border-amber-200 bg-amber-50/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Smartphone className="w-4 h-4 text-amber-600" />
                  <span>Local Device (Offline)</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold font-mono">
                  Client Value
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {conflict.localValue.status && (
                  <div>
                    <span className="text-slate-500 block text-[11px]">Marked Status:</span>
                    <span className="font-bold uppercase text-amber-900 px-2 py-0.5 bg-white border border-amber-300 rounded inline-block mt-0.5">
                      {conflict.localValue.status}
                    </span>
                  </div>
                )}

                {conflict.localValue.sessionStatus && (
                  <div>
                    <span className="text-slate-500 block text-[11px]">Session Action:</span>
                    <span className="font-semibold text-slate-800 capitalize">
                      {conflict.localValue.sessionStatus}
                    </span>
                  </div>
                )}

                {conflict.localValue.notes && (
                  <div>
                    <span className="text-slate-500 block text-[11px]">Local Notes:</span>
                    <p className="text-slate-700 bg-white p-2 rounded border border-slate-200 text-xs italic">
                      "{conflict.localValue.notes}"
                    </p>
                  </div>
                )}

                <div className="text-[11px] text-slate-500 pt-1 border-t border-amber-200/60">
                  Recorded by: <span className="font-medium text-slate-700">{conflict.localValue.markedByName}</span>
                  <br />
                  Timestamp: <span className="font-mono">{new Date(conflict.localValue.markedAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>

            {/* Server Value (Authoritative Database) */}
            <div className="p-4 rounded-xl border-2 border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Server className="w-4 h-4 text-slate-600" />
                  <span>Server Database</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold font-mono">
                  Authoritative
                </span>
              </div>

              <div className="space-y-2 text-xs">
                {conflict.serverValue.status && (
                  <div>
                    <span className="text-slate-500 block text-[11px]">Server Status:</span>
                    <span className="font-bold uppercase text-emerald-800 px-2 py-0.5 bg-white border border-emerald-300 rounded inline-block mt-0.5">
                      {conflict.serverValue.status}
                    </span>
                  </div>
                )}

                {conflict.serverValue.locked && (
                  <div>
                    <span className="text-slate-500 block text-[11px]">Lock State:</span>
                    <span className="font-bold text-purple-700">Locked on Server</span>
                    {conflict.serverValue.lockedReason && (
                      <p className="text-slate-600 text-[11px] mt-0.5 italic">
                        Reason: {conflict.serverValue.lockedReason}
                      </p>
                    )}
                  </div>
                )}

                {conflict.serverValue.currentEnrollmentSection && (
                  <div>
                    <span className="text-slate-500 block text-[11px]">Enrollment State:</span>
                    <span className="font-semibold text-red-700">
                      {conflict.serverValue.currentEnrollmentSection}
                    </span>
                  </div>
                )}

                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                  Modified by: <span className="font-medium text-slate-700">{conflict.serverValue.updatedByName}</span>
                  <br />
                  Timestamp: <span className="font-mono">{new Date(conflict.serverValue.updatedAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Resolution Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Resolution Audit Justification / Notes (Optional)
            </label>
            <input
              type="text"
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="e.g., Verified with class teacher; accepted online attendance register."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                feedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-red-600" />}
              <span>{feedback.message}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isResolving}>
            Cancel / Review Later
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Strategy 1: Discard local & Use Server */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleResolve('USE_SERVER')}
              isLoading={isResolving}
              leftIcon={<Server className="w-3.5 h-3.5 text-slate-600" />}
            >
              Accept Server Value
            </Button>

            {/* Strategy 2: Submit Attendance Correction Request (Best for Teachers when session is locked) */}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleResolve('CREATE_CORRECTION_REQUEST')}
              isLoading={isResolving}
              leftIcon={<FileCheck className="w-3.5 h-3.5 text-amber-600" />}
            >
              Submit Correction Request
            </Button>

            {/* Strategy 3: Admin Overwrite */}
            {isAdmin && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleResolve('USE_LOCAL_OVERWRITE')}
                isLoading={isResolving}
                leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
              >
                Force Overwrite (Admin)
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
