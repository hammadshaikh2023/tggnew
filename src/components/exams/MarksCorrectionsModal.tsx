import React, { useState } from 'react';
import { X, FileEdit, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AttendanceEligibilityStatus, StudentComponentMark } from '../../types/marks';

interface MarksCorrectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  mark: StudentComponentMark | null;
  onSubmit: (payload: {
    markId: string;
    requestedValue?: number;
    requestedAttendanceStatus?: AttendanceEligibilityStatus;
    reason: string;
  }) => void;
}

export const MarksCorrectionsModal: React.FC<MarksCorrectionsModalProps> = ({
  isOpen,
  onClose,
  mark,
  onSubmit,
}) => {
  if (!isOpen || !mark) return null;

  const [requestedValue, setRequestedValue] = useState<string>(
    mark.rawMarks !== undefined ? mark.rawMarks.toString() : ''
  );
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceEligibilityStatus>(
    mark.attendanceStatus
  );
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!reason || reason.trim().length < 8) {
      setError('Please provide a specific academic or administrative reason for this correction request (minimum 8 characters).');
      return;
    }

    let parsedVal: number | undefined = undefined;
    if (attendanceStatus === 'PRESENT') {
      if (requestedValue === '') {
        setError('Please provide a requested numeric mark value for present status.');
        return;
      }
      parsedVal = parseFloat(requestedValue);
      if (isNaN(parsedVal) || parsedVal < 0) {
        setError('Marks must be a non-negative number.');
        return;
      }
      if (parsedVal > mark.maximumMarks) {
        setError(`Marks cannot exceed component maximum of ${mark.maximumMarks}.`);
        return;
      }
    }

    onSubmit({
      markId: mark.id,
      requestedValue: parsedVal,
      requestedAttendanceStatus: attendanceStatus,
      reason: reason.trim(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 text-amber-700 rounded-lg border border-amber-100">
              <FileEdit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Marks Correction Request</h3>
              <p className="text-xs text-slate-500">Formal auditable post-submission score change</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Student Info Card */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">{mark.studentName}</span>
              <span className="text-xs font-mono text-slate-500">Roll: {mark.rollNumber}</span>
            </div>
            <p className="text-xs text-slate-500">
              {mark.subjectName} {mark.componentName ? `— ${mark.componentName}` : ''}
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs">
              <span className="text-slate-600">
                Current Record: <strong className="font-mono">{mark.attendanceStatus === 'PRESENT' ? mark.rawMarks : mark.attendanceStatus}</strong> / {mark.maximumMarks}
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600">
                Status: <span className="font-medium text-amber-700">{mark.status}</span>
              </span>
            </div>
          </div>

          {/* Attendance Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Attendance Eligibility
            </label>
            <select
              value={attendanceStatus}
              onChange={(e) => setAttendanceStatus(e.target.value as AttendanceEligibilityStatus)}
              className="w-full text-sm p-2.5 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
            >
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent (AB)</option>
              <option value="EXCUSED">Excused (EXC)</option>
              <option value="EXEMPT">Exempt (EXM)</option>
            </select>
          </div>

          {/* Requested Value */}
          {attendanceStatus === 'PRESENT' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Corrected Raw Marks
                </label>
                <span className="text-xs text-slate-400">Max: {mark.maximumMarks}</span>
              </div>
              <input
                type="number"
                step="0.5"
                min="0"
                max={mark.maximumMarks}
                value={requestedValue}
                onChange={(e) => setRequestedValue(e.target.value)}
                placeholder="Enter corrected score"
                className="w-full text-sm font-mono p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                required
              />
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Reason for Correction <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Provide justification (e.g. Scrip retotaling verified, section 3 question missed during optical scan, medical certificate verified)..."
              rows={3}
              className="w-full text-sm p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              required
            />
            <p className="text-xs text-slate-400 mt-1">
              Correction requests are forwarded to the Exam Controller / Principal for formal approval.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm transition-colors"
            >
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
