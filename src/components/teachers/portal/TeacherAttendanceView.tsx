import React, { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Save,
  CheckCheck,
  RotateCcw,
  Users,
  UserCheck,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { Button } from '../../ui/Button';
import { Select } from '../../ui/Select';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { TeacherMyAttendanceTab } from './TeacherMyAttendanceTab';

interface TeacherAttendanceViewProps {
  session: UserSession | null;
}

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export const TeacherAttendanceView: React.FC<TeacherAttendanceViewProps> = ({ session }) => {
  const [subTab, setSubTab] = useState<'students' | 'my_attendance'>('students');

  const teacher = teacherPortalService.getTeacherForSession(session);
  const students = teacher ? teacherPortalService.getAuthorizedStudents(teacher.id, session) : [];

  const [selectedSection, setSelectedSection] = useState(
    teacher?.assignedClasses[0]?.classSectionName || 'Section 10-A (Honors)'
  );
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceState, setAttendanceState] = useState<Record<string, { status: AttendanceStatus; remarks: string }>>(() => {
    const initial: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    students.forEach((s) => {
      initial[s.id] = { status: 'present', remarks: '' };
    });
    return initial;
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceState((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status,
      },
    }));
  };

  const handleSetRemarks = (studentId: string, remarks: string) => {
    setAttendanceState((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks,
      },
    }));
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    const updated: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    students.forEach((s) => {
      updated[s.id] = {
        status,
        remarks: attendanceState[s.id]?.remarks || '',
      };
    });
    setAttendanceState(updated);
  };

  const handleSave = () => {
    const records = students.map((s) => ({
      studentId: s.id,
      studentName: s.fullName,
      status: attendanceState[s.id]?.status || 'present',
      remarks: attendanceState[s.id]?.remarks,
    }));

    teacherPortalService.markStudentAttendance(
      {
        classSectionId: 'sec_10a',
        classSectionName: selectedSection,
        date: selectedDate,
        records,
      },
      session
    );

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Stats calculation
  const total = students.length;
  const stateValues = Object.values(attendanceState) as { status: AttendanceStatus; remarks: string }[];
  const presentCount = stateValues.filter((s) => s.status === 'present').length;
  const absentCount = stateValues.filter((s) => s.status === 'absent').length;
  const lateCount = stateValues.filter((s) => s.status === 'late').length;
  const excusedCount = stateValues.filter((s) => s.status === 'excused').length;

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      {/* Subtabs Selector */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('students')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            subTab === 'students'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          Mark Student Roll Call
        </button>
        <button
          type="button"
          onClick={() => setSubTab('my_attendance')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            subTab === 'my_attendance'
              ? 'bg-emerald-800 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          My Faculty Attendance & Ingress
        </button>
      </div>

      {subTab === 'my_attendance' ? (
        <TeacherMyAttendanceTab session={session} />
      ) : (
        <>
          {/* Header & Controls for Student Roll Call */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Student Roll Call & Attendance Register</h2>
              <p className="text-slate-500 text-xs mt-0.5">
                Record classroom attendance for assigned grade sections with instant synchronization.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="w-48">
                <Select
                  label=""
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  options={[
                    { value: 'Section 10-A (Honors)', label: 'Section 10-A (Honors)' },
                    { value: 'Section 11-B (Advanced Biology)', label: 'Section 11-B (Adv. Bio)' },
                    { value: 'Section 9-C (General Science)', label: 'Section 9-C (Gen. Sci)' },
                  ]}
                />
              </div>

              <div className="w-40">
                <Input
                  label=""
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>

              <Button
                variant="primary"
                size="md"
                onClick={handleSave}
                leftIcon={<Save className="w-4 h-4" />}
              >
                Submit Roll Call
              </Button>
            </div>
          </div>

          {savedSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              Student attendance submitted successfully to school database.
            </div>
          )}

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-800 uppercase">Present</span>
                <p className="text-xl font-black text-emerald-900">{presentCount}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleMarkAll('present')}>
                All
              </Button>
            </div>

            <div className="p-3 bg-rose-50 rounded-2xl border border-rose-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-rose-800 uppercase">Absent</span>
                <p className="text-xl font-black text-rose-900">{absentCount}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleMarkAll('absent')}>
                All
              </Button>
            </div>

            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-amber-800 uppercase">Late</span>
                <p className="text-xl font-black text-amber-900">{lateCount}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleMarkAll('late')}>
                All
              </Button>
            </div>

            <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-purple-800 uppercase">Excused</span>
                <p className="text-xl font-black text-purple-900">{excusedCount}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleMarkAll('excused')}>
                All
              </Button>
            </div>
          </div>

          {/* Student Roster Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Roll Number</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4">Teacher Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {students.map((student) => {
                    const currentStatus = attendanceState[student.id]?.status || 'present';
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={student.avatarUrl}
                              alt={student.fullName}
                              className="w-7 h-7 rounded-full object-cover border border-slate-200"
                            />
                            <span className="font-bold text-slate-900">{student.fullName}</span>
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-slate-600">
                          {student.rollNumber}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
                            {(['present', 'absent', 'late', 'excused'] as AttendanceStatus[]).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleSetStatus(student.id, st)}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                                  currentStatus === st
                                    ? st === 'present'
                                      ? 'bg-emerald-600 text-white'
                                      : st === 'absent'
                                      ? 'bg-rose-600 text-white'
                                      : st === 'late'
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-purple-600 text-white'
                                    : 'text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <input
                            type="text"
                            placeholder="Optional notes..."
                            value={attendanceState[student.id]?.remarks || ''}
                            onChange={(e) => handleSetRemarks(student.id, e.target.value)}
                            className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-800"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
