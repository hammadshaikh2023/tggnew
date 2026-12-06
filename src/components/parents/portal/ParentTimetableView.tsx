/**
 * The Great Garden School OS - Parent TimetableView (Phase 10D)
 * Security-hardened parent timetable view deriving from canonical slots with
 * real-time operational change visibility, substitute faculty notices, and print/export.
 */

import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  MapPin,
  User,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  ChevronLeft,
  ChevronRight,
  Info,
  Coffee,
  Utensils,
  CalendarDays,
  Bell,
  CheckCircle2,
} from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { UserSession } from '../../../types/auth';
import { parentTimetableService } from '../../../services/timetable/parentTimetableService';
import { timetableOverrideService } from '../../../services/timetable/timetableOverrideService';
import {
  ResolvedStudentDaySchedule,
  StudentTimetableWeeklyView,
  TimetableOperationalOverride,
} from '../../../types/timetable';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { cn } from '../../../utils/cn';

interface ParentTimetableViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentTimetableView: React.FC<ParentTimetableViewProps> = ({
  child,
  session,
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [dailySchedule, setDailySchedule] = useState<ResolvedStudentDaySchedule | null>(null);
  const [weeklySchedule, setWeeklySchedule] = useState<StudentTimetableWeeklyView | null>(null);
  const [recentChanges, setRecentChanges] = useState<TimetableOperationalOverride[]>([]);
  const [showChangesModal, setShowChangesModal] = useState(false);

  // Load child timetable
  const loadData = () => {
    const daily = parentTimetableService.getChildDailySchedule(child.id, selectedDate, session);
    setDailySchedule(daily);

    const weekly = parentTimetableService.getChildWeeklySchedule(child.id, selectedDate, session);
    setWeeklySchedule(weekly);

    const changes = parentTimetableService.getChildScheduleChanges(child.id, session);
    setRecentChanges(changes);
  };

  useEffect(() => {
    loadData();
    const unsub = timetableOverrideService.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, [child.id, selectedDate, session]);

  const handleDateChange = (offsetDays: number) => {
    const current = new Date(selectedDate + 'T12:00:00Z');
    current.setDate(current.getDate() + offsetDays);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const handleJumpToToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  const handleExportCsv = () => {
    const csvContent = parentTimetableService.exportChildTimetableCsv(child.id, session);
    if (!csvContent) return;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Timetable_${child.fullName.replace(/\s+/g, '_')}_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600" />
              <span>Weekly Academic Timetable</span>
            </h2>
            <Badge variant="emerald" size="sm">
              {child.fullName} ({child.gradeLevel})
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Canonical schedule for {child.fullName} with verified classroom assignments, faculty, and administrative schedule notices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setViewMode('daily')}
              className={cn(
                'px-3 py-1.5 rounded-lg transition-all cursor-pointer',
                viewMode === 'daily'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Daily Schedule
            </button>
            <button
              onClick={() => setViewMode('weekly')}
              className={cn(
                'px-3 py-1.5 rounded-lg transition-all cursor-pointer',
                viewMode === 'weekly'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Weekly Grid
            </button>
          </div>

          {/* Schedule Changes */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowChangesModal(true)}
            className="text-xs border-slate-200 hover:bg-slate-50 gap-1.5 relative"
          >
            <Bell className="w-3.5 h-3.5 text-amber-500" />
            <span>Notices ({recentChanges.length})</span>
            {recentChanges.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 absolute -top-1 -right-1" />
            )}
          </Button>

          {/* Export & Print */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="text-xs border-slate-200 hover:bg-slate-50 gap-1.5"
            title="Download CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Export</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="text-xs border-slate-200 hover:bg-slate-50 gap-1.5"
            title="Print Schedule"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">Print</span>
          </Button>
        </div>
      </div>

      {/* Date Navigator */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDateChange(-1)}
            className="h-9 w-9 p-0"
            title="Previous Day"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDateChange(1)}
            className="h-9 w-9 p-0"
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleJumpToToday}
            className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200"
          >
            Today
          </Button>
        </div>

        {/* Day Selector */}
        {weeklySchedule && (
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {weeklySchedule.days.map((d) => {
              const isSelected = d.date === selectedDate;
              return (
                <button
                  key={d.date}
                  onClick={() => setSelectedDate(d.date)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer',
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                  )}
                >
                  <span>{d.dayName.substring(0, 3)}</span>
                  <span className={cn('text-[10px] px-1.5 py-0.2 rounded-md', isSelected ? 'bg-slate-800 text-emerald-400' : 'bg-slate-200 text-slate-600')}>
                    {d.periods.filter((p) => !p.isBreak).length}
                  </span>
                  {d.hasOverrides && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Notice on this day" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* HOLIDAY NOTICE */}
      {dailySchedule?.isHoliday && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mx-auto text-amber-600 mb-3">
            <CalendarDays className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-amber-950">{dailySchedule.holidayName || 'Official School Holiday'}</h3>
          <p className="text-xs text-amber-800 max-w-md mx-auto mt-1">
            {dailySchedule.holidayDescription || 'Instructional classes are suspended on this date per the academic calendar.'}
          </p>
        </div>
      )}

      {/* DAILY VIEW */}
      {viewMode === 'daily' && dailySchedule?.isSchoolDay && !dailySchedule.isHoliday && (
        <div className="space-y-3">
          {dailySchedule.periods.map((period, idx) => {
            if (period.isBreak) {
              return (
                <div
                  key={`brk_${idx}`}
                  className="bg-amber-50/70 border border-dashed border-amber-300/80 rounded-2xl p-3.5 flex items-center justify-between text-amber-900"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                      {period.periodName.toLowerCase().includes('lunch') ? (
                        <Utensils className="w-4 h-4" />
                      ) : (
                        <Coffee className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold">{period.periodName} • {period.breakName}</h4>
                      <p className="text-[11px] text-amber-700">Supervised dining and restorative break</p>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-amber-800 bg-amber-100/60 px-2.5 py-1 rounded-lg">
                    {period.startTime} – {period.endTime}
                  </div>
                </div>
              );
            }

            const isCancelled = period.operationalStatus === 'cancelled';
            const isRoomChanged = period.operationalStatus === 'room_changed';
            const isSubstitute = period.operationalStatus === 'substitute' || period.isSubstitute;

            return (
              <div
                key={period.periodId || idx}
                className={cn(
                  'p-4 rounded-2xl border transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                  period.isCurrent
                    ? 'bg-emerald-50/20 border-emerald-500 ring-2 ring-emerald-500/20'
                    : isCancelled
                    ? 'bg-rose-50/30 border-rose-200 opacity-75'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                )}
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0',
                      period.isCurrent
                        ? 'bg-emerald-600 text-white'
                        : isCancelled
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-700'
                    )}
                  >
                    P{period.periodNumber}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className={cn('text-sm font-bold text-slate-900', isCancelled && 'line-through text-slate-400')}>
                        {period.subjectName}
                      </h4>
                      {period.subjectCode && (
                        <Badge variant="secondary" size="sm">{period.subjectCode}</Badge>
                      )}
                      {period.isCurrent && (
                        <Badge variant="emerald" size="sm">Current Session</Badge>
                      )}
                      {isCancelled && (
                        <Badge variant="rose" size="sm">Cancelled</Badge>
                      )}
                      {isRoomChanged && (
                        <Badge variant="amber" size="sm">Room Relocated</Badge>
                      )}
                      {isSubstitute && (
                        <Badge variant="purple" size="sm">Substitute Instructor</Badge>
                      )}
                    </div>

                    {period.operationalNote && (
                      <p className="text-xs text-amber-800 font-medium mt-1 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 shrink-0" />
                        <span>{period.operationalNote}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {period.teacherName}
                          {isSubstitute && period.originalTeacherName && (
                            <span className="text-[11px] text-slate-400 ml-1">
                              (substituting for {period.originalTeacherName})
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span className={cn(isRoomChanged && 'font-bold text-amber-800')}>
                          {period.roomName}
                        </span>
                        {isRoomChanged && period.originalRoomName && (
                          <span className="text-[11px] line-through text-slate-400">
                            was {period.originalRoomName}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Badge variant="slate" size="sm">
                    {period.startTime} – {period.endTime}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* WEEKLY GRID VIEW */}
      {viewMode === 'weekly' && weeklySchedule && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[750px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-3 text-xs font-bold text-slate-700 uppercase tracking-wider w-28">Period</th>
                {weeklySchedule.days.map((day) => (
                  <th key={day.date} className="p-3 text-xs font-bold text-slate-700 uppercase tracking-wider">
                    <div className="flex items-center justify-between">
                      <span>{day.dayName}</span>
                      <span className="text-[10px] text-slate-400 font-normal">{day.date.substring(5)}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {[1, 2, 3, 'recess', 4, 5, 'lunch', 6, 7].map((item, idx) => {
                if (item === 'recess') {
                  return (
                    <tr key="rec" className="bg-amber-50/40 text-amber-900 font-medium">
                      <td className="p-2.5 font-bold text-[11px]">10:40 - 11:00</td>
                      <td colSpan={5} className="p-2.5 text-center text-xs font-bold text-amber-800">
                        ☕ Morning Recess
                      </td>
                    </tr>
                  );
                }
                if (item === 'lunch') {
                  return (
                    <tr key="lun" className="bg-amber-50/40 text-amber-900 font-medium">
                      <td className="p-2.5 font-bold text-[11px]">12:45 - 13:30</td>
                      <td colSpan={5} className="p-2.5 text-center text-xs font-bold text-amber-800">
                        🍽️ Lunch Break
                      </td>
                    </tr>
                  );
                }

                const periodNum = item as number;
                return (
                  <tr key={`p_${periodNum}`} className="hover:bg-slate-50/60">
                    <td className="p-3 font-bold text-slate-900 whitespace-nowrap bg-slate-50/30">
                      Period {periodNum}
                    </td>
                    {weeklySchedule.days.map((day) => {
                      const period = day.periods.find((p) => p.periodNumber === periodNum && !p.isBreak);
                      if (!day.isSchoolDay || day.isHoliday) {
                        return (
                          <td key={day.date} className="p-3 text-slate-400 bg-slate-50/40 italic">
                            {day.holidayName ? `Holiday: ${day.holidayName}` : 'Off'}
                          </td>
                        );
                      }

                      if (!period) {
                        return <td key={day.date} className="p-3 text-slate-400 italic">Free</td>;
                      }

                      const isCancelled = period.operationalStatus === 'cancelled';
                      const isRoomChanged = period.operationalStatus === 'room_changed';
                      const isSubstitute = period.operationalStatus === 'substitute';

                      return (
                        <td key={day.date} className={cn('p-3 align-top', period.isCurrent && 'bg-emerald-50/50')}>
                          <div className={cn('font-bold text-slate-900', isCancelled && 'line-through text-slate-400')}>
                            {period.subjectName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {period.teacherName}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center justify-between">
                            <span className={cn(isRoomChanged && 'font-bold text-amber-700')}>{period.roomName}</span>
                            {isSubstitute && <span className="text-[9px] text-purple-600 font-bold">Sub</span>}
                            {isRoomChanged && <span className="text-[9px] text-amber-600 font-bold">Moved</span>}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* NOTICES MODAL */}
      {showChangesModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
                  <Bell className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Classroom & Faculty Notices</h3>
              </div>
              <button
                onClick={() => setShowChangesModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 mt-2">
              {recentChanges.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No active operational changes scheduled for this class section.
                </div>
              ) : (
                recentChanges.map((change) => (
                  <div
                    key={change.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{change.periodName} ({change.date})</span>
                      <Badge
                        variant={
                          change.changeType === 'cancelled'
                            ? 'rose'
                            : change.changeType === 'room_changed'
                            ? 'amber'
                            : 'purple'
                        }
                        size="sm"
                      >
                        {change.changeType.replace('_', ' ')}
                      </Badge>
                    </div>

                    <p className="text-slate-700 font-medium">
                      {change.publicNote || change.reason}
                    </p>

                    <div className="text-[11px] text-slate-500 flex items-center gap-3 pt-1">
                      {change.replacementRoomName && (
                        <span>Location: <strong>{change.replacementRoomName}</strong></span>
                      )}
                      {change.replacementTeacherName && (
                        <span>Instructor: <strong>{change.replacementTeacherName}</strong></span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowChangesModal(false)}
                className="text-xs"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
