import React, { useState, useMemo } from 'react';
import {
  User,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  Calendar as CalendarIcon,
  ChevronRight,
  Info,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { studentService } from '../../services/students/studentService';
import { attendanceService } from '../../services/attendance/attendanceService';
import { academicYearService } from '../../services/academic/academicYearService';
import { attendanceCalculationService } from '../../services/attendance/attendanceCalculationService';

interface StudentAttendanceTabProps {
  session: UserSession | null;
  initialStudentId?: string;
}

export const StudentAttendanceTab: React.FC<StudentAttendanceTabProps> = ({
  session,
  initialStudentId,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(initialStudentId || 'std_001');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedYearId, setSelectedYearId] = useState<string>(
    academicYearService.getCurrentAcademicYear()?.id || 'ay_2026_2027'
  );

  const academicYears = useMemo(() => academicYearService.getAcademicYears(), []);
  const allStudents = useMemo(() => studentService.getAllStudents(session), [session]);

  // Filter students for the selector/search
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return allStudents.slice(0, 50);
    const q = searchQuery.toLowerCase().trim();
    return allStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.rollNumber?.toLowerCase().includes(q)
    );
  }, [allStudents, searchQuery]);

  const selectedStudent = useMemo(() => {
    return studentService.getStudentById(selectedStudentId) || allStudents[0];
  }, [selectedStudentId, allStudents]);

  // Compute student attendance summary
  const summary = useMemo(() => {
    if (!selectedStudent) return null;
    return attendanceService.getStudentSummary(
      selectedStudent.id,
      selectedYearId,
      selectedStudent.campusId,
      session
    );
  }, [selectedStudent, selectedYearId, session]);

  // Get raw records for timeline
  const studentRecords = useMemo(() => {
    if (!selectedStudent) return [];
    const { records } = attendanceService.getRecords({
      studentId: selectedStudent.id,
      academicYearId: selectedYearId,
      pageSize: 500,
    });
    return records;
  }, [selectedStudent, selectedYearId]);

  return (
    <div className="space-y-6">
      {/* Student Selector Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="w-64">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Select Student</label>
              <Select
                value={selectedStudent?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                options={filteredStudents.map((s) => ({
                  value: s.id,
                  label: `${s.fullName} (${s.admissionNumber} · ${s.gradeLevel || 'G10'})`,
                }))}
              />
            </div>

            <div className="w-48">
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

            <div className="w-52">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Search Student Directory</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Type name or roll..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-2 py-1.5 border border-slate-200 rounded-lg text-xs w-full focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Selected Student Banner */}
        {selectedStudent && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-3">
              {selectedStudent.avatarUrl ? (
                <img
                  src={selectedStudent.avatarUrl}
                  alt={selectedStudent.fullName}
                  className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500/20"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-base">
                  {selectedStudent.fullName.charAt(0)}
                </div>
              )}
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedStudent.fullName}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono">{selectedStudent.admissionNumber}</span>
                  <span>•</span>
                  <span>{selectedStudent.gradeLevel || 'Grade 10'} - {selectedStudent.section || 'Section A'}</span>
                  <span>•</span>
                  <span className="capitalize">{selectedStudent.status}</span>
                </div>
              </div>
            </div>

            {/* Standing Badge */}
            {summary && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Standing:</span>
                {summary.statusStanding === 'exemplary' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Exemplary (95%+)
                  </span>
                ) : summary.statusStanding === 'good' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
                    <CheckCircle className="w-3.5 h-3.5 text-blue-600" /> Good Standing (75%+)
                  </span>
                ) : summary.statusStanding === 'warning' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Warning (65-74%)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> Critical Attendance (&lt;65%)
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Warning alert if consecutive absences */}
      {summary && summary.consecutiveAbsences >= 2 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-100 rounded-lg text-rose-700">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-950">Consecutive Absences Detected</h4>
              <p className="text-xs text-rose-700">
                This student has logged {summary.consecutiveAbsences} consecutive absences without medical excuse clearing.
                Automated parental SMS and counselor review workflow flagged.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards Grid */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase">Instructional Days</span>
            <div className="mt-2 text-2xl font-bold text-slate-900">{summary.totalInstructionalDays}</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm bg-emerald-50/20">
            <span className="text-xs font-semibold text-emerald-700 uppercase">Present</span>
            <div className="mt-2 text-2xl font-bold text-emerald-700">{summary.presentDays}</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-sm bg-rose-50/20">
            <span className="text-xs font-semibold text-rose-700 uppercase">Absent</span>
            <div className="mt-2 text-2xl font-bold text-rose-700">{summary.absentDays}</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-amber-100 shadow-sm bg-amber-50/20">
            <span className="text-xs font-semibold text-amber-700 uppercase">Tardy / Late</span>
            <div className="mt-2 text-2xl font-bold text-amber-700">{summary.lateDays}</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-blue-100 shadow-sm bg-blue-50/20">
            <span className="text-xs font-semibold text-blue-700 uppercase">Excused</span>
            <div className="mt-2 text-2xl font-bold text-blue-700">{summary.excusedDays}</div>
          </div>

          <div className="bg-emerald-800 text-white p-4 rounded-xl shadow-sm">
            <span className="text-xs font-semibold text-emerald-200 uppercase">Overall Rate</span>
            <div className="mt-2 text-2xl font-extrabold">{summary.attendancePercentage}%</div>
          </div>
        </div>
      )}

      {/* Month-Wise Breakdown */}
      {summary && summary.monthWiseSummary.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Monthly Attendance Breakdown</h3>
              <p className="text-xs text-slate-500">Historical performance trends by academic term month</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs">
                  <th className="py-3 px-4">Month</th>
                  <th className="py-3 px-4 text-center">Working Days</th>
                  <th className="py-3 px-4 text-center">Present</th>
                  <th className="py-3 px-4 text-center">Absent</th>
                  <th className="py-3 px-4 text-center">Late</th>
                  <th className="py-3 px-4 text-center">Excused</th>
                  <th className="py-3 px-4 text-center">Monthly Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.monthWiseSummary.map((m) => (
                  <tr key={m.month} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{m.monthName}</td>
                    <td className="py-3 px-4 text-center font-medium text-slate-700">{m.workingDays}</td>
                    <td className="py-3 px-4 text-center font-medium text-emerald-700 bg-emerald-50/20">{m.present}</td>
                    <td className="py-3 px-4 text-center font-medium text-rose-700 bg-rose-50/20">{m.absent}</td>
                    <td className="py-3 px-4 text-center font-medium text-amber-700 bg-amber-50/20">{m.late}</td>
                    <td className="py-3 px-4 text-center font-medium text-blue-700 bg-blue-50/20">{m.excused}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-extrabold text-slate-900">{m.percentage}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Individual Attendance Timeline */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Attendance Log History</h3>
            <p className="text-xs text-slate-500">Full audit log of individual roll call records</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 text-xs">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Time Check-In</th>
                <th className="py-3 px-4">Teacher Remarks / Justification</th>
                <th className="py-3 px-4">Logged By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 text-xs">
                    No attendance records found for this student in the selected academic year.
                  </td>
                </tr>
              ) : (
                studentRecords.map((r) => {
                  const colors = attendanceCalculationService.getStatusColor(r.status);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 text-xs">{r.date}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${colors.bg} ${colors.border}`}
                        >
                          {r.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-xs text-slate-600">
                        {r.checkInTime || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {r.notes || <span className="text-slate-300 italic">No notes</span>}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{r.markedByName}</div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
