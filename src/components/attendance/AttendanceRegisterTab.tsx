import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Filter,
  Download,
  Users,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { attendanceService } from '../../services/attendance/attendanceService';
import { studentEnrollmentService } from '../../services/students/studentEnrollmentService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { attendanceCalculationService } from '../../services/attendance/attendanceCalculationService';
import { attendanceSettingsService } from '../../services/attendance/attendanceSettingsService';

interface AttendanceRegisterTabProps {
  session: UserSession | null;
}

export const AttendanceRegisterTab: React.FC<AttendanceRegisterTabProps> = ({ session }) => {
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    session?.campusId && session.activeRole !== 'super_admin' ? session.campusId : 'campus_tgg_main'
  );
  const [selectedYearId, setSelectedYearId] = useState<string>(
    academicYearService.getCurrentAcademicYear()?.id || 'ay_2026_2027'
  );
  const [selectedClassId, setSelectedClassId] = useState<string>('cls_g10');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec_10a');
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-08'); // YYYY-MM

  const academicYears = useMemo(() => academicYearService.getAcademicYears(), []);
  const classes = useMemo(() => classSectionService.getClasses(), []);
  const sections = useMemo(() => {
    return classSectionService.getSections({ classId: selectedClassId, campusId: selectedCampusId });
  }, [selectedClassId, selectedCampusId]);

  const settings = useMemo(() => {
    return attendanceSettingsService.getSettings(selectedCampusId);
  }, [selectedCampusId]);

  // Compute days in selected month
  const monthDays = useMemo(() => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10); // 1-12
    const totalDays = new Date(year, month, 0).getDate();

    const days: { dateStr: string; dayNum: number; dayName: string; isWeekend: boolean; isHoliday: boolean }[] = [];
    const dayNamesShort = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(year, month - 1, d);
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isWk = attendanceCalculationService.isWeekend(dateStr, settings);
      const isHol = attendanceCalculationService.isHoliday(dateStr, selectedCampusId);

      days.push({
        dateStr,
        dayNum: d,
        dayName: dayNamesShort[dateObj.getDay()],
        isWeekend: isWk,
        isHoliday: isHol,
      });
    }

    return days;
  }, [selectedMonth, settings, selectedCampusId]);

  // Get active student roster
  const roster = useMemo(() => {
    return studentEnrollmentService.getRoster(
      selectedYearId,
      selectedCampusId,
      selectedClassId,
      selectedSectionId,
      session
    );
  }, [selectedYearId, selectedCampusId, selectedClassId, selectedSectionId, session]);

  // Query records for the entire month
  const monthRecords = useMemo(() => {
    const startDate = `${selectedMonth}-01`;
    const [yearStr, monthStr] = selectedMonth.split('-');
    const lastDay = new Date(parseInt(yearStr, 10), parseInt(monthStr, 10), 0).getDate();
    const endDate = `${selectedMonth}-${String(lastDay).padStart(2, '0')}`;

    const { records } = attendanceService.getRecords({
      campusId: selectedCampusId,
      academicYearId: selectedYearId,
      classId: selectedClassId,
      sectionId: selectedSectionId,
      startDate,
      endDate,
      pageSize: 5000,
    });

    return records;
  }, [selectedCampusId, selectedYearId, selectedClassId, selectedSectionId, selectedMonth]);

  // Navigate month
  const handlePrevMonth = () => {
    const [y, m] = selectedMonth.split('-').map((n) => parseInt(n, 10));
    const prevDate = new Date(y, m - 2, 1);
    const newStr = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(newStr);
  };

  const handleNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map((n) => parseInt(n, 10));
    const nextDate = new Date(y, m, 1);
    const newStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(newStr);
  };

  // Export CSV of the register
  const handleExportRegister = () => {
    const exportResult = attendanceService.exportAttendance(
      {
        campusId: selectedCampusId,
        academicYearId: selectedYearId,
        classId: selectedClassId,
        sectionId: selectedSectionId,
        startDate: `${selectedMonth}-01`,
        endDate: `${selectedMonth}-31`,
      },
      'csv',
      session
    );

    const blob = new Blob([exportResult.data], { type: exportResult.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_register_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 flex-1">
            {/* Campus */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Campus</label>
              <Select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                options={[
                  { value: 'campus_tgg_main', label: 'Main Campus' },
                  { value: 'campus_tgg_junior', label: 'Junior Campus' },
                ]}
                disabled={Boolean(session?.campusId && session.activeRole !== 'super_admin')}
              />
            </div>

            {/* Academic Year */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Academic Year</label>
              <Select
                value={selectedYearId}
                onChange={(e) => setSelectedYearId(e.target.value)}
                options={academicYears.map((ay) => ({
                  value: ay.id,
                  label: ay.name,
                }))}
              />
            </div>

            {/* Class */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Class</label>
              <Select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                options={classes.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </div>

            {/* Section */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Section</label>
              <Select
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                options={sections.map((s) => ({
                  value: s.id,
                  label: s.name,
                }))}
              />
            </div>
          </div>

          {/* Month Selector & Export Button */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-600"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent border-none text-xs font-bold text-slate-800 focus:outline-none px-2 cursor-pointer"
              />
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-600"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportRegister}
              className="flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* Register Grid View */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Monthly Attendance Register Matrix ({selectedMonth})
            </h3>
            <p className="text-xs text-slate-500">
              {roster?.students?.length || 0} active students in {roster?.className} {roster?.sectionName}
            </p>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
              P = Present
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold border border-rose-200">
              A = Absent
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold border border-amber-200">
              L = Late
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200">
              E = Excused
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-bold border border-purple-200">
              HD = Half Day
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-bold border border-slate-200">
              W = Weekend / H = Holiday
            </span>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm">
              <tr className="border-b border-slate-200 text-slate-700">
                <th className="py-2.5 px-3 w-12 sticky left-0 z-20 bg-slate-100">Roll</th>
                <th className="py-2.5 px-3 min-w-[180px] sticky left-12 z-20 bg-slate-100 border-r border-slate-200">
                  Student Name
                </th>
                {monthDays.map((d) => (
                  <th
                    key={d.dateStr}
                    className={`py-2 px-1 text-center min-w-[28px] border-r border-slate-200/60 ${
                      d.isWeekend ? 'bg-slate-200/70 text-slate-500' : d.isHoliday ? 'bg-amber-100/70 text-amber-800' : ''
                    }`}
                  >
                    <div className="font-bold">{d.dayNum}</div>
                    <div className="text-[9px] font-normal uppercase text-slate-400">{d.dayName}</div>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-center min-w-[60px] bg-slate-100 font-bold">P</th>
                <th className="py-2.5 px-3 text-center min-w-[60px] bg-slate-100 font-bold">A</th>
                <th className="py-2.5 px-3 text-center min-w-[70px] bg-slate-100 font-bold">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roster?.students?.map((student) => {
                const studentRecords = monthRecords.filter((r) => r.studentId === student.studentId);
                const stats = attendanceCalculationService.computePercentage(studentRecords, settings);

                return (
                  <tr key={student.studentId} className="hover:bg-slate-50/80 transition-colors">
                    {/* Roll Number Sticky */}
                    <td className="py-2 px-3 font-mono font-bold text-slate-700 sticky left-0 z-10 bg-white">
                      {student.rollNumber || '—'}
                    </td>

                    {/* Student Name Sticky */}
                    <td className="py-2 px-3 font-medium text-slate-900 sticky left-12 z-10 bg-white border-r border-slate-200">
                      <div className="truncate max-w-[170px]">{student.studentName}</div>
                    </td>

                    {/* Matrix cells for each day */}
                    {monthDays.map((d) => {
                      if (d.isHoliday) {
                        return (
                          <td
                            key={d.dateStr}
                            className="py-1 px-0.5 text-center bg-amber-50/50 text-amber-700 font-bold border-r border-slate-100"
                            title="Institutional Holiday"
                          >
                            H
                          </td>
                        );
                      }

                      if (d.isWeekend) {
                        return (
                          <td
                            key={d.dateStr}
                            className="py-1 px-0.5 text-center bg-slate-100/50 text-slate-400 font-medium border-r border-slate-100"
                          >
                            W
                          </td>
                        );
                      }

                      const rec = studentRecords.find((r) => r.date === d.dateStr);
                      if (!rec) {
                        return (
                          <td
                            key={d.dateStr}
                            className="py-1 px-0.5 text-center text-slate-300 border-r border-slate-100"
                          >
                            —
                          </td>
                        );
                      }

                      let label = 'P';
                      let cellClass = 'bg-emerald-50 text-emerald-700 font-bold';

                      if (rec.status === 'absent') {
                        label = 'A';
                        cellClass = 'bg-rose-500 text-white font-bold';
                      } else if (rec.status === 'late') {
                        label = 'L';
                        cellClass = 'bg-amber-400 text-white font-bold';
                      } else if (rec.status === 'excused' || rec.status === 'medical') {
                        label = 'E';
                        cellClass = 'bg-blue-500 text-white font-bold';
                      } else if (rec.status === 'half_day') {
                        label = 'HD';
                        cellClass = 'bg-purple-500 text-white font-bold';
                      }

                      return (
                        <td
                          key={d.dateStr}
                          className="py-1 px-0.5 text-center border-r border-slate-100"
                          title={`${rec.studentName} on ${d.dateStr}: ${rec.status.toUpperCase()}${
                            rec.notes ? ` (${rec.notes})` : ''
                          }`}
                        >
                          <span
                            className={`inline-block w-5 h-5 leading-5 rounded text-[10px] text-center ${cellClass}`}
                          >
                            {label}
                          </span>
                        </td>
                      );
                    })}

                    {/* Aggregate counts */}
                    <td className="py-2 px-3 text-center font-bold text-emerald-700 bg-emerald-50/20">
                      {stats.present}
                    </td>
                    <td className="py-2 px-3 text-center font-bold text-rose-700 bg-rose-50/20">
                      {stats.absent}
                    </td>
                    <td className="py-2 px-3 text-center font-extrabold text-slate-800">
                      {stats.percentage}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
