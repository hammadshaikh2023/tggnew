import React, { useState, useMemo } from 'react';
import {
  CalendarCheck,
  CheckCircle,
  XCircle,
  Clock,
  Briefcase,
  AlertCircle,
  FileCheck2,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { teacherAttendanceService } from '../../../services/teachers/teacherAttendanceService';
import { TeacherAttendanceRecordItem, TeacherAttendanceCorrectionRequest } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';

interface TeacherMyAttendanceTabProps {
  session: UserSession | null;
}

export const TeacherMyAttendanceTab: React.FC<TeacherMyAttendanceTabProps> = ({ session }) => {
  const teacher = teacherPortalService.getTeacherForSession(session);
  const teacherId = teacher?.id || 't_001';

  const [selectedMonth, setSelectedMonth] = useState<string>('2026-08');
  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState<boolean>(false);
  const [targetDate, setTargetDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [requestedStatus, setRequestedStatus] = useState<'present' | 'absent' | 'late' | 'half_day' | 'excused'>('present');
  const [correctionReason, setCorrectionReason] = useState<string>('');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Load teacher's personal records
  const myRecords = useMemo(() => {
    return teacherAttendanceService.getTeacherHistory(teacherId, selectedMonth);
  }, [teacherId, selectedMonth]);

  // Load teacher's corrections
  const myCorrections = useMemo(() => {
    return teacherAttendanceService.getCorrections({ teacherId });
  }, [teacherId]);

  // Stats calculation
  const totalDays = myRecords.length;
  const presentDays = myRecords.filter((r) => r.status === 'present').length;
  const lateDays = myRecords.filter((r) => r.status === 'late').length;
  const leaveDays = myRecords.filter((r) => r.status === 'on_leave').length;
  const attendanceRate = totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

  const handleSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionReason.trim()) {
      setFeedback({ text: 'Please explain the reason for the correction.', type: 'error' });
      return;
    }

    try {
      setFeedback(null);
      teacherAttendanceService.submitCorrectionRequest(
        {
          teacherId,
          date: targetDate,
          requestedStatus,
          reason: correctionReason,
        },
        session
      );

      setIsCorrectionModalOpen(false);
      setCorrectionReason('');
      setFeedback({
        text: 'Attendance correction request submitted to School Administration for review.',
        type: 'success',
      });
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to submit correction.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Attendance Rate</span>
          <div className="mt-2">
            <span className="text-2xl font-black text-emerald-900">{attendanceRate}%</span>
            <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">Faculty Ingress Target: 95%</p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Days Present</span>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-800">{presentDays}</span>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Recorded Sessions</p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tardy Ingress</span>
          <div className="mt-2">
            <span className="text-2xl font-black text-amber-700">{lateDays}</span>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">After 08:15 Scan</p>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Authorized Leaves</span>
          <div className="mt-2">
            <span className="text-2xl font-black text-blue-700">{leaveDays}</span>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Approved Quota</p>
          </div>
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

      {/* Attendance History Table with Action */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Personal Faculty Ingress & Attendance History</h3>
            <p className="text-slate-500 text-xs">Official Turnstile Check-In / Check-Out Timestamps</p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCorrectionModalOpen(true)}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Request Correction
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-center">Check-In</th>
                <th className="py-2.5 px-3 text-center">Check-Out</th>
                <th className="py-2.5 px-3">Administrative Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {myRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No attendance records for selected period.
                  </td>
                </tr>
              ) : (
                myRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{rec.date}</td>
                    <td className="py-2.5 px-3 text-center">
                      <Badge
                        variant={
                          rec.status === 'present'
                            ? 'emerald'
                            : rec.status === 'late'
                            ? 'amber'
                            : rec.status === 'on_leave'
                            ? 'blue'
                            : 'rose'
                        }
                        size="sm"
                      >
                        {rec.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono">{rec.checkInTime || '-'}</td>
                    <td className="py-2.5 px-3 text-center font-mono">{rec.checkOutTime || '-'}</td>
                    <td className="py-2.5 px-3 text-slate-500 text-[11px]">{rec.notes || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submitted Corrections Tracker */}
      {myCorrections.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
          <h4 className="font-bold text-xs text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-teal-700" />
            My Correction Requests ({myCorrections.length})
          </h4>

          <div className="space-y-2">
            {myCorrections.map((corr) => (
              <div key={corr.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">
                    Date: {corr.date} — Requested: {corr.requestedStatus.toUpperCase()}
                  </span>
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
                </div>
                <p className="text-[11px] text-slate-600">Reason: "{corr.reason}"</p>
                {corr.reviewNotes && (
                  <p className="text-[10px] text-emerald-700 font-semibold">
                    Admin Feedback: {corr.reviewNotes} (Reviewed by {corr.reviewedByName})
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Request Correction Modal */}
      <Modal
        isOpen={isCorrectionModalOpen}
        onClose={() => setIsCorrectionModalOpen(false)}
        title="Submit Faculty Attendance Correction"
      >
        <form onSubmit={handleSubmitCorrection} className="space-y-4 text-xs">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Target Date</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Requested Attendance Status</label>
            <select
              value={requestedStatus}
              onChange={(e) => setRequestedStatus(e.target.value as any)}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-semibold"
            >
              <option value="present">Present (On Time)</option>
              <option value="late">Late Arrival (Exempt)</option>
              <option value="half_day">Half Day Duty</option>
              <option value="excused">Excused School Duty / Seminar</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Detailed Justification <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="e.g. Turnstile scanner failed to log ingress at 08:00 AM due to network error..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsCorrectionModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
