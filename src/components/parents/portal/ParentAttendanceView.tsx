import React, { useState } from 'react';
import { Calendar, CheckCircle2, Clock, AlertTriangle, FileText, Plus } from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { parentPortalService } from '../../../services/parents/parentPortalService';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface ParentAttendanceViewProps {
  child: StudentSummaryForParent;
  onNavigateToLeaveRequest: () => void;
  session: UserSession | null;
}

export const ParentAttendanceView: React.FC<ParentAttendanceViewProps> = ({
  child,
  onNavigateToLeaveRequest,
  session,
}) => {
  const attendance = parentPortalService.getChildAttendance(child.id, session);
  const [filterMonth, setFilterMonth] = useState('August 2026');

  if (!attendance) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <p className="text-xs text-slate-500">Attendance records not available for this child.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" />
            Attendance & Punctuality Records
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified check-in logs, excuses, and term attendance statistics for {child.fullName}.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={onNavigateToLeaveRequest}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Submit Leave Note
        </Button>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-4 bg-emerald-50/60 border-emerald-200/80 text-center">
          <span className="text-[10px] font-extrabold uppercase text-emerald-800">Overall Rate</span>
          <p className="text-2xl font-black text-emerald-700 mt-1">{attendance.attendancePercentage}%</p>
          <span className="text-[10px] text-emerald-600 mt-0.5 block">Exemplary Standing</span>
        </Card>

        <Card className="p-4 text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400">Present</span>
          <p className="text-2xl font-black text-slate-900 mt-1">{attendance.presentDays}</p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Days in class</span>
        </Card>

        <Card className="p-4 text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400">Absent</span>
          <p className="text-2xl font-black text-rose-600 mt-1">{attendance.absentDays}</p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Unexcused</span>
        </Card>

        <Card className="p-4 text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400">Late</span>
          <p className="text-2xl font-black text-amber-600 mt-1">{attendance.lateDays}</p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Tardiness</span>
        </Card>

        <Card className="p-4 text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400">Excused</span>
          <p className="text-2xl font-black text-blue-600 mt-1">{attendance.excusedDays}</p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Medical notice</span>
        </Card>
      </div>

      {/* Daily Attendance Log */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-sm">Daily Check-In & Check-Out Timestamps</CardTitle>
            <CardDescription className="text-xs">
              Live biometric gate check-in readings.
            </CardDescription>
          </div>
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-bold text-slate-700 outline-none"
          >
            <option value="August 2026">August 2026</option>
            <option value="July 2026">July 2026</option>
            <option value="June 2026">June 2026</option>
          </select>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {attendance.recentLogs.map((log, idx) => (
              <div
                key={idx}
                className="p-3.5 flex items-center justify-between hover:bg-slate-50 text-xs transition-colors"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{log.date}</span>
                    <span className="text-[11px] text-slate-400">({log.day})</span>
                  </div>
                  {log.remarks && (
                    <p className="text-[11px] text-slate-500">{log.remarks}</p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {log.checkInTime ? (
                    <div className="text-right text-[11px] text-slate-500">
                      <span>In: {log.checkInTime}</span>
                      <span className="mx-1">•</span>
                      <span>Out: {log.checkOutTime}</span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">All-Day</span>
                  )}

                  <Badge
                    variant={
                      log.status === 'Present'
                        ? 'emerald'
                        : log.status === 'Late'
                        ? 'amber'
                        : log.status === 'Excused'
                        ? 'blue'
                        : 'rose'
                    }
                    size="xs"
                    dot
                  >
                    {log.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
