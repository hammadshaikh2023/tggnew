import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Download,
  Filter,
  Users,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherAttendanceService } from '../../../services/teachers/teacherAttendanceService';
import { teacherService } from '../../../services/teachers/teacherService';
import { TeacherAttendanceStatus } from '../../../types/teacherAttendance';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';

interface TeacherAttendanceRegisterTabProps {
  session: UserSession | null;
  selectedCampus: string;
}

export const TeacherAttendanceRegisterTab: React.FC<TeacherAttendanceRegisterTabProps> = ({
  session,
  selectedCampus,
}) => {
  const [selectedMonthYear, setSelectedMonthYear] = useState<string>('2026-08');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');

  const departments = useMemo(() => teacherService.getDepartments(), []);

  const registerData = useMemo(() => {
    return teacherAttendanceService.getMonthlyRegister(
      selectedCampus === 'all' ? 'campus_tgg_main' : selectedCampus,
      'ay_2026_2027',
      selectedMonthYear,
      selectedDepartment,
      session
    );
  }, [selectedCampus, selectedMonthYear, selectedDepartment, session]);

  const handlePrevMonth = () => {
    const [y, m] = selectedMonthYear.split('-').map(Number);
    const prevDate = new Date(y, m - 2, 1);
    const newY = prevDate.getFullYear();
    const newM = (prevDate.getMonth() + 1).toString().padStart(2, '0');
    setSelectedMonthYear(`${newY}-${newM}`);
  };

  const handleNextMonth = () => {
    const [y, m] = selectedMonthYear.split('-').map(Number);
    const nextDate = new Date(y, m, 1);
    const newY = nextDate.getFullYear();
    const newM = (nextDate.getMonth() + 1).toString().padStart(2, '0');
    setSelectedMonthYear(`${newY}-${newM}`);
  };

  const handleExportCsv = () => {
    const csvContent = teacherAttendanceService.exportAttendanceToCsv({
      campusId: selectedCampus,
      departmentId: selectedDepartment,
      startDate: `${selectedMonthYear}-01`,
      endDate: `${selectedMonthYear}-31`,
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Teacher_Attendance_Register_${selectedMonthYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (statusObj?: { status: TeacherAttendanceStatus; checkIn?: string }) => {
    if (!statusObj) return <span className="text-slate-300">-</span>;

    switch (statusObj.status) {
      case 'present':
        return (
          <span
            className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[9px] flex items-center justify-center mx-auto"
            title={`Present (${statusObj.checkIn || '08:00'})`}
          >
            P
          </span>
        );
      case 'absent':
        return (
          <span
            className="w-5 h-5 rounded-md bg-rose-100 text-rose-800 font-bold text-[9px] flex items-center justify-center mx-auto"
            title="Absent"
          >
            A
          </span>
        );
      case 'late':
        return (
          <span
            className="w-5 h-5 rounded-md bg-amber-100 text-amber-800 font-bold text-[9px] flex items-center justify-center mx-auto"
            title={`Late Ingress (${statusObj.checkIn || 'Tardy'})`}
          >
            L
          </span>
        );
      case 'half_day':
        return (
          <span
            className="w-5 h-5 rounded-md bg-purple-100 text-purple-800 font-bold text-[9px] flex items-center justify-center mx-auto"
            title="Half Day"
          >
            HD
          </span>
        );
      case 'on_leave':
        return (
          <span
            className="w-5 h-5 rounded-md bg-blue-100 text-blue-800 font-bold text-[9px] flex items-center justify-center mx-auto"
            title="Approved Leave"
          >
            LV
          </span>
        );
      case 'off_day':
        return <span className="text-slate-300 text-[10px]">•</span>;
      default:
        return <span className="text-slate-300 text-[10px]">-</span>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Controls & Filter Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Month Stepper */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-2xl p-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-xs px-2 text-slate-800 min-w-24 text-center">
              {new Date(`${selectedMonthYear}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-xl hover:bg-slate-200 text-slate-600 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 text-[10px] font-semibold text-slate-500 mr-2">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> P: Present
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> A: Absent
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> L: Late
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500" /> LV: Leave
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export Register (CSV)
          </Button>
        </div>
      </div>

      {/* Monthly Register Matrix Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 min-w-[200px] sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                  Faculty Member
                </th>
                {registerData.days.map((day) => {
                  const dayNum = parseInt(day.split('-')[2], 10);
                  const dow = new Date(day).toLocaleDateString('en-US', { weekday: 'narrow' });
                  const isWeekend = dow === 'S';
                  return (
                    <th
                      key={day}
                      className={`py-2 px-1 text-center min-w-[28px] border-r border-slate-100 ${
                        isWeekend ? 'bg-slate-100/70 text-slate-400' : ''
                      }`}
                    >
                      <div className="text-[9px] text-slate-400 font-normal">{dow}</div>
                      <div>{dayNum}</div>
                    </th>
                  );
                })}
                <th className="py-3 px-3 text-center bg-slate-50 font-bold border-l border-slate-200">
                  Rate %
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {registerData.rows.map((row) => (
                <tr key={row.teacher.id} className="hover:bg-slate-50/70 transition-colors">
                  {/* Teacher Info */}
                  <td className="py-2.5 px-4 sticky left-0 bg-white z-10 border-r border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={
                          row.teacher.avatarUrl ||
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'
                        }
                        alt={row.teacher.fullName}
                        className="w-7 h-7 rounded-full object-cover border border-slate-200"
                      />
                      <div className="truncate max-w-[140px]">
                        <p className="font-bold text-slate-900 truncate leading-tight">{row.teacher.fullName}</p>
                        <p className="text-[10px] text-slate-400 truncate">{row.teacher.departmentName}</p>
                      </div>
                    </div>
                  </td>

                  {/* Day Status Badges */}
                  {registerData.days.map((day) => {
                    const dow = new Date(day).getDay();
                    const isWeekend = dow === 0 || dow === 6;
                    const stObj = row.dayStatusMap[day];

                    return (
                      <td
                        key={day}
                        className={`py-2 px-0.5 text-center border-r border-slate-100 ${
                          isWeekend ? 'bg-slate-50/50' : ''
                        }`}
                      >
                        {getStatusBadge(stObj)}
                      </td>
                    );
                  })}

                  {/* Percentage Metric */}
                  <td className="py-2.5 px-3 text-center border-l border-slate-200">
                    <Badge
                      variant={
                        row.percentage >= 95 ? 'emerald' : row.percentage >= 85 ? 'blue' : 'rose'
                      }
                      size="sm"
                    >
                      {row.percentage}%
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
