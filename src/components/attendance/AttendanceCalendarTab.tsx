import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { attendanceService } from '../../services/attendance/attendanceService';
import { studentService } from '../../services/students/studentService';
import { classSectionService } from '../../services/academic/classSectionService';
import { academicYearService } from '../../services/academic/academicYearService';
import { attendanceCalculationService } from '../../services/attendance/attendanceCalculationService';
import { attendanceSettingsService } from '../../services/attendance/attendanceSettingsService';

interface AttendanceCalendarTabProps {
  session: UserSession | null;
}

export const AttendanceCalendarTab: React.FC<AttendanceCalendarTabProps> = ({ session }) => {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );
  const [viewMode, setViewMode] = useState<'class' | 'student'>('class');
  const [selectedClassId, setSelectedClassId] = useState<string>('cls_g10');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec_10a');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('std_001');
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 7, 1)); // August 2026

  const classes = useMemo(() => classSectionService.getClasses(), []);
  const sections = useMemo(() => {
    return classSectionService.getSections({ classId: selectedClassId, campusId: selectedCampusId });
  }, [selectedClassId, selectedCampusId]);

  const allStudents = useMemo(() => studentService.getAllStudents(session), [session]);
  const settings = useMemo(() => attendanceSettingsService.getSettings(selectedCampusId), [selectedCampusId]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-11

  // Calendar cells computation
  const calendarGrid = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: { dateStr: string; dayNum: number; isCurrentMonth: boolean; isWeekend: boolean; isHoliday: boolean }[] = [];

    // Prev month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevMonthNum = month === 0 ? 12 : month;
      const prevYear = month === 0 ? year - 1 : year;
      const dStr = `${prevYear}-${String(prevMonthNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNum: d,
        isCurrentMonth: false,
        isWeekend: attendanceCalculationService.isWeekend(dStr, settings),
        isHoliday: attendanceCalculationService.isHoliday(dStr, selectedCampusId),
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNum: d,
        isCurrentMonth: true,
        isWeekend: attendanceCalculationService.isWeekend(dStr, settings),
        isHoliday: attendanceCalculationService.isHoliday(dStr, selectedCampusId),
      });
    }

    // Next month padding to fill 35 or 42 cells
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nextMonthNum = month === 11 ? 1 : month + 2;
      const nextYear = month === 11 ? year + 1 : year;
      const dStr = `${nextYear}-${String(nextMonthNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNum: d,
        isCurrentMonth: false,
        isWeekend: attendanceCalculationService.isWeekend(dStr, settings),
        isHoliday: attendanceCalculationService.isHoliday(dStr, selectedCampusId),
      });
    }

    return cells;
  }, [year, month, settings, selectedCampusId]);

  // Fetch records for this month
  const monthRecords = useMemo(() => {
    const startStr = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const endStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    if (viewMode === 'student') {
      const { records } = attendanceService.getRecords({
        studentId: selectedStudentId,
        startDate: startStr,
        endDate: endStr,
        pageSize: 500,
      });
      return records;
    } else {
      const { records } = attendanceService.getRecords({
        classId: selectedClassId,
        sectionId: selectedSectionId,
        startDate: startStr,
        endDate: endStr,
        pageSize: 5000,
      });
      return records;
    }
  }, [viewMode, selectedStudentId, selectedClassId, selectedSectionId, year, month]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  return (
    <div className="space-y-6">
      {/* Control Filter Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Toggle */}
            <div className="inline-flex rounded-lg p-1 bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('class')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                  viewMode === 'class'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Class View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('student')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                  viewMode === 'student'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student View
              </button>
            </div>

            {viewMode === 'class' ? (
              <>
                <div className="w-40">
                  <Select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    options={classes.map((c) => ({ value: c.id, label: c.name }))}
                  />
                </div>
                <div className="w-48">
                  <Select
                    value={selectedSectionId}
                    onChange={(e) => setSelectedSectionId(e.target.value)}
                    options={sections.map((s) => ({ value: s.id, label: s.name }))}
                  />
                </div>
              </>
            ) : (
              <div className="w-64">
                <Select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  options={allStudents.slice(0, 30).map((s) => ({
                    value: s.id,
                    label: `${s.fullName} (${s.admissionNumber})`,
                  }))}
                />
              </div>
            )}
          </div>

          {/* Month Navigation */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-sm text-slate-900 min-w-[140px] text-center">
              {monthNames[month]} {year}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-4">
        {/* Day of week headers */}
        <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-slate-500 uppercase">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* Date Tiles */}
        <div className="grid grid-cols-7 gap-2">
          {calendarGrid.map((cell, idx) => {
            const dayRecords = monthRecords.filter((r) => r.date === cell.dateStr);

            return (
              <div
                key={idx}
                className={`min-h-[90px] p-2 rounded-xl border transition-all flex flex-col justify-between ${
                  !cell.isCurrentMonth
                    ? 'bg-slate-50/50 border-slate-100 text-slate-300'
                    : cell.isHoliday
                    ? 'bg-amber-50/50 border-amber-200'
                    : cell.isWeekend
                    ? 'bg-slate-100/60 border-slate-200 text-slate-400'
                    : 'bg-white border-slate-200 hover:border-emerald-300 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold ${
                      cell.isCurrentMonth ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  {cell.isHoliday && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded">
                      Holiday
                    </span>
                  )}
                </div>

                {/* Content inside tile */}
                <div className="mt-1 space-y-1">
                  {cell.isCurrentMonth && !cell.isWeekend && !cell.isHoliday && (
                    <>
                      {viewMode === 'student' ? (
                        dayRecords.length > 0 ? (
                          dayRecords.map((rec) => {
                            const colors = attendanceCalculationService.getStatusColor(rec.status);
                            return (
                              <div
                                key={rec.id}
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded text-center border ${colors.bg} ${colors.border}`}
                              >
                                {rec.status.toUpperCase()}
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-[10px] text-slate-400 italic text-center">No record</div>
                        )
                      ) : (
                        dayRecords.length > 0 && (
                          <div className="text-[10px] space-y-0.5">
                            <div className="flex items-center justify-between text-emerald-700 font-semibold">
                              <span>P:</span>
                              <span>{dayRecords.filter((r) => r.status === 'present').length}</span>
                            </div>
                            <div className="flex items-center justify-between text-rose-700 font-semibold">
                              <span>A:</span>
                              <span>{dayRecords.filter((r) => r.status === 'absent').length}</span>
                            </div>
                          </div>
                        )
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
