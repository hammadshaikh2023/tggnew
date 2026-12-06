/**
 * The Great Garden School OS - Student TimetableView (Phase 10D)
 * Responsive student schedule view deriving dynamically from canonical slots,
 * with day/week navigation, live period indicator, operational changes, and print/export.
 */

import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Info,
  CheckCircle2,
  CalendarDays,
  Coffee,
  Utensils,
  ArrowRight,
  ShieldCheck,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  ResolvedStudentDaySchedule,
  ResolvedStudentPeriod,
  StudentTimetableWeeklyView,
  TimetableOperationalOverride,
  Weekday,
} from '../../../types/timetable';
import { studentTimetableService, MyDayOverview } from '../../../services/timetable/studentTimetableService';
import { timetableOverrideService } from '../../../services/timetable/timetableOverrideService';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { cn } from '../../../utils/cn';

interface StudentTimetableViewProps {
  session: UserSession | null;
  studentId?: string;
}

export const StudentTimetableView: React.FC<StudentTimetableViewProps> = ({
  session,
  studentId = 'std_001',
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [daySchedule, setDaySchedule] = useState<ResolvedStudentDaySchedule | null>(null);
  const [weeklySchedule, setWeeklySchedule] = useState<StudentTimetableWeeklyView | null>(null);
  const [myDayOverview, setMyDayOverview] = useState<MyDayOverview | null>(null);
  const [recentChanges, setRecentChanges] = useState<TimetableOperationalOverride[]>([]);
  const [showChangesModal, setShowChangesModal] = useState(false);
  const [filterSubject, setFilterSubject] = useState<string>('all');

  // Load timetable data
  const loadData = () => {
    const daily = studentTimetableService.resolveDailySchedule(studentId, selectedDate, session);
    setDaySchedule(daily);

    const weekly = studentTimetableService.resolveWeeklySchedule(studentId, selectedDate, session);
    setWeeklySchedule(weekly);

    const overview = studentTimetableService.getMyDaySchedule(studentId, session);
    setMyDayOverview(overview);

    const changes = studentTimetableService.getScheduleChangesForStudent(studentId, session);
    setRecentChanges(changes);
  };

  useEffect(() => {
    loadData();
    // Subscribe to operational override changes
    const unsub = timetableOverrideService.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, [selectedDate, studentId, session]);

  // Quick jump helper
  const handleDateChange = (offsetDays: number) => {
    const current = new Date(selectedDate + 'T12:00:00Z');
    current.setDate(current.getDate() + offsetDays);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const handleJumpToToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  // Export CSV helper
  const handleExportCsv = () => {
    const csvContent = studentTimetableService.exportWeeklyTimetableCsv(studentId, session);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Student_Timetable_${daySchedule?.date || 'week'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print helper
  const handlePrint = () => {
    window.print();
  };

  // Filter periods by subject if daily
  const displayPeriods = (daySchedule?.periods || []).filter((p) => {
    if (filterSubject === 'all') return true;
    if (p.isBreak) return true;
    return p.subjectId === filterSubject || p.subjectName?.toLowerCase().includes(filterSubject.toLowerCase());
  });

  const uniqueSubjects = Array.from(
    new Set(
      (weeklySchedule?.days || [])
        .flatMap((d) => d.periods)
        .filter((p) => !p.isBreak && p.subjectName)
        .map((p) => p.subjectName!)
    )
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">Student Timetable & Schedule</h2>
            <Badge variant="emerald" size="sm">
              {weeklySchedule ? `${weeklySchedule.className} • ${weeklySchedule.sectionName}` : 'Grade 10-A'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Canonical, date-aware schedule with real-time operational updates, classroom locations, and substitute faculty notices.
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

          {/* Schedule Changes Button */}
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
            <span className="hidden sm:inline">Export CSV</span>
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

      {/* Date Navigation & Day Selector */}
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

        {/* Day of Week Quick Switcher */}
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

      {/* Today's Live Status Overview Cards */}
      {myDayOverview && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Current Class */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/80 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Current Period
              </span>
              <Badge variant="emerald" size="sm">
                {myDayOverview.currentPeriod ? myDayOverview.currentPeriod.periodName : 'Passing / Interval'}
              </Badge>
            </div>
            {myDayOverview.currentPeriod ? (
              <div className="mt-2.5">
                <h4 className="text-base font-bold text-slate-900 leading-tight">
                  {myDayOverview.currentPeriod.subjectName}
                </h4>
                <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>{myDayOverview.currentPeriod.teacherName}</span>
                </p>
                <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{myDayOverview.currentPeriod.roomName}</span>
                  <span className="text-[10px] text-slate-400">({myDayOverview.currentPeriod.startTime} - {myDayOverview.currentPeriod.endTime})</span>
                </p>
              </div>
            ) : (
              <div className="mt-2 text-xs text-slate-600">
                No class currently in session. Consult daily schedule for upcoming bell timings.
              </div>
            )}
          </div>

          {/* Next Class */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Next Up
              </span>
              {myDayOverview.nextPeriod && (
                <Badge variant="secondary" size="sm">
                  {myDayOverview.nextPeriod.startTime}
                </Badge>
              )}
            </div>
            {myDayOverview.nextPeriod ? (
              <div className="mt-2.5">
                <h4 className="text-base font-bold text-slate-900 leading-tight">
                  {myDayOverview.nextPeriod.subjectName}
                </h4>
                <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>{myDayOverview.nextPeriod.teacherName}</span>
                </p>
                <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{myDayOverview.nextPeriod.roomName}</span>
                </p>
              </div>
            ) : (
              <div className="mt-2 text-xs text-slate-500">
                All scheduled classes completed for the day. Have a restful evening!
              </div>
            )}
          </div>

          {/* Daily Summary & Alerts */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Today's Progress
                </span>
                <span className="text-xs font-semibold text-slate-700">
                  {myDayOverview.completedClassesToday} of {myDayOverview.totalClassesToday} completed
                </span>
              </div>
              {/* Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all"
                  style={{
                    width: `${myDayOverview.totalClassesToday > 0 ? (myDayOverview.completedClassesToday / myDayOverview.totalClassesToday) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            {myDayOverview.todayNotices.length > 0 ? (
              <div className="mt-3 p-2 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span className="line-clamp-2">{myDayOverview.todayNotices[0]}</span>
              </div>
            ) : (
              <div className="mt-3 text-[11px] text-slate-500 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>No operational changes scheduled for today.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter by Subject */}
      {uniqueSubjects.length > 0 && viewMode === 'daily' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Filter Subject:</span>
          <button
            onClick={() => setFilterSubject('all')}
            className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-all',
              filterSubject === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            All Subjects
          </button>
          {uniqueSubjects.map((sub) => (
            <button
              key={sub}
              onClick={() => setFilterSubject(sub)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-all whitespace-nowrap',
                filterSubject === sub
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              )}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {/* HOLIDAY NOTICE (IF APPLICABLE) */}
      {daySchedule?.isHoliday && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mx-auto text-amber-600 mb-3">
            <CalendarDays className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-amber-950">{daySchedule.holidayName || 'Official School Holiday'}</h3>
          <p className="text-xs text-amber-800 max-w-md mx-auto mt-1">
            {daySchedule.holidayDescription || 'Campus is closed for instructional activities. No timetable classes scheduled.'}
          </p>
          <div className="mt-3">
            <Badge variant="amber" size="sm">Academic Calendar Notice</Badge>
          </div>
        </div>
      )}

      {/* WEEKEND / NON-SCHOOL DAY */}
      {!daySchedule?.isSchoolDay && !daySchedule?.isHoliday && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center mx-auto text-slate-600 mb-3">
            <Coffee className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">{daySchedule?.dayName || 'Weekend'} — Non-Instructional Day</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            There are no scheduled academic timetable sessions on this date. Use the day for self-study and rest.
          </p>
        </div>
      )}

      {/* DAILY VIEW (PERIOD TIMELINE) */}
      {viewMode === 'daily' && daySchedule?.isSchoolDay && (
        <div className="space-y-3">
          {displayPeriods.map((period, idx) => {
            // Break Render
            if (period.isBreak) {
              return (
                <div
                  key={`break_${idx}`}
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
                      <p className="text-[11px] text-amber-700">Recreation, nutrition, and restorative wellness</p>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-amber-800 bg-amber-100/60 px-2.5 py-1 rounded-lg">
                    {period.startTime} – {period.endTime}
                  </div>
                </div>
              );
            }

            // Normal / Overridden Period Card
            const isCancelled = period.operationalStatus === 'cancelled';
            const isRoomChanged = period.operationalStatus === 'room_changed';
            const isSubstitute = period.operationalStatus === 'substitute' || period.isSubstitute;

            return (
              <div
                key={period.periodId || idx}
                className={cn(
                  'bg-white rounded-2xl p-4 border transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4',
                  period.isCurrent
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/10'
                    : isCancelled
                    ? 'border-rose-200 bg-rose-50/20 opacity-75'
                    : 'border-slate-200 hover:border-slate-300'
                )}
              >
                {/* Left: Period Badge & Subject */}
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className={cn(
                    'w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 font-bold',
                    period.isCurrent
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : isCancelled
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-slate-100 text-slate-700'
                  )}>
                    <span className="text-[10px] uppercase font-semibold leading-none">P{period.periodNumber}</span>
                    <span className="text-xs font-bold leading-tight mt-0.5">{period.periodNumber}</span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={cn(
                        'text-base font-bold text-slate-900',
                        isCancelled && 'line-through text-slate-400'
                      )}>
                        {period.subjectName}
                      </h3>
                      <Badge variant="secondary" size="sm">{period.subjectCode}</Badge>

                      {/* Operational Badges */}
                      {period.isCurrent && (
                        <Badge variant="emerald" size="sm">In Progress</Badge>
                      )}
                      {isCancelled && (
                        <Badge variant="rose" size="sm">Cancelled</Badge>
                      )}
                      {isRoomChanged && (
                        <Badge variant="amber" size="sm">Room Relocated</Badge>
                      )}
                      {isSubstitute && (
                        <Badge variant="purple" size="sm">Substitute Faculty</Badge>
                      )}
                    </div>

                    {/* Operational Notice Text */}
                    {period.operationalNote && (
                      <p className="text-xs font-medium text-amber-700 mt-1 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 shrink-0" />
                        <span>{period.operationalNote}</span>
                      </p>
                    )}

                    {/* Instructor & Location */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1.5">
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {period.teacherName}
                          {isSubstitute && period.originalTeacherName && (
                            <span className="text-[11px] text-slate-400 ml-1">
                              (covering for {period.originalTeacherName})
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

                {/* Right: Time & Sequence */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1 justify-end">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{period.startTime} – {period.endTime}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      50 min session
                    </div>
                  </div>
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
                        ☕ Morning Nutrition & Recess
                      </td>
                    </tr>
                  );
                }
                if (item === 'lunch') {
                  return (
                    <tr key="lun" className="bg-amber-50/40 text-amber-900 font-medium">
                      <td className="p-2.5 font-bold text-[11px]">12:45 - 13:30</td>
                      <td colSpan={5} className="p-2.5 text-center text-xs font-bold text-amber-800">
                        🍽️ Lunch Break & Wellness Interval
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

      {/* SCHEDULE NOTICES & CHANGES MODAL */}
      {showChangesModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
                  <Bell className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Schedule Changes & Notices</h3>
              </div>
              <button
                onClick={() => setShowChangesModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Live updates regarding class relocations, temporary cancellations, or faculty substitutes scheduled for your section.
            </p>

            <div className="space-y-3 mt-2">
              {recentChanges.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  No active operational changes for your section. All classes will run per the master schedule.
                </div>
              ) : (
                recentChanges.map((change) => (
                  <div
                    key={change.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{change.periodName}</span>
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
                      <span className="text-[11px] font-semibold text-slate-600">{change.date}</span>
                    </div>

                    <p className="text-xs font-medium text-slate-800">
                      {change.publicNote || change.reason}
                    </p>

                    <div className="text-[11px] text-slate-500 flex items-center gap-3 pt-1">
                      {change.replacementRoomName && (
                        <span>New Room: <strong>{change.replacementRoomName}</strong></span>
                      )}
                      {change.replacementTeacherName && (
                        <span>Substitute: <strong>{change.replacementTeacherName}</strong></span>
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
