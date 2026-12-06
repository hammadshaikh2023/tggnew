import React, { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ListOrdered,
  History,
  Users,
  FileCheck,
  Calendar,
  Settings,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Briefcase,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { authService } from '../../services/auth/authService';

// Phase 8A: Student Attendance
import { AttendanceDashboardTab } from '../attendance/AttendanceDashboardTab';
import { MarkAttendanceTab } from '../attendance/MarkAttendanceTab';
import { AttendanceRegisterTab } from '../attendance/AttendanceRegisterTab';
import { AttendanceHistoryTab } from '../attendance/AttendanceHistoryTab';
import { StudentAttendanceTab } from '../attendance/StudentAttendanceTab';
import { AttendanceCorrectionsTab } from '../attendance/AttendanceCorrectionsTab';
import { AttendanceCalendarTab } from '../attendance/AttendanceCalendarTab';
import { AttendanceSettingsTab } from '../attendance/AttendanceSettingsTab';

// Phase 8B: Teacher Attendance
import { TeacherAttendanceDashboardTab } from '../attendance/teacher/TeacherAttendanceDashboardTab';
import { MarkTeacherAttendanceTab } from '../attendance/teacher/MarkTeacherAttendanceTab';
import { TeacherAttendanceRegisterTab } from '../attendance/teacher/TeacherAttendanceRegisterTab';
import { TeacherAttendanceHistoryTab } from '../attendance/teacher/TeacherAttendanceHistoryTab';
import { TeacherAttendanceCorrectionsTab } from '../attendance/teacher/TeacherAttendanceCorrectionsTab';

// Phase 8C: Attendance Analytics, Risk, Reports & Intelligence
import { AttendanceAnalyticsTab } from '../attendance/AttendanceAnalyticsTab';
import { AttendanceRiskTab } from '../attendance/AttendanceRiskTab';
import { AttendanceReportsTab } from '../attendance/AttendanceReportsTab';
import { AttendanceAlertsTab } from '../attendance/AttendanceAlertsTab';
import { AttendanceDataQualityTab } from '../attendance/AttendanceDataQualityTab';

// Phase 8D: Offline-First Sync Center & Conflicts
import { AttendanceSyncCenterTab } from '../attendance/AttendanceSyncCenterTab';
import {
  BarChart3,
  ShieldAlert,
  FileSpreadsheet,
  Bell,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';

export type AttendanceMode = 'students' | 'teachers';

export type StudentAttendanceTabType =
  | 'dashboard'
  | 'mark'
  | 'register'
  | 'sync_center'
  | 'analytics'
  | 'risk'
  | 'reports'
  | 'alerts'
  | 'data_quality'
  | 'history'
  | 'students'
  | 'corrections'
  | 'calendar'
  | 'settings';

export type TeacherAttendanceTabType =
  | 't_dashboard'
  | 't_mark'
  | 't_register'
  | 't_history'
  | 't_corrections';

interface AttendanceViewProps {
  session?: UserSession | null;
  initialMode?: AttendanceMode;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  session: propSession,
  initialMode = 'students',
}) => {
  const session = propSession || authService.getSession();
  const [attendanceMode, setAttendanceMode] = useState<AttendanceMode>(initialMode);

  // Active sub-tabs
  const [activeStudentTab, setActiveStudentTab] = useState<StudentAttendanceTabType>('dashboard');
  const [activeTeacherTab, setActiveTeacherTab] = useState<TeacherAttendanceTabType>('t_dashboard');

  // Teacher Attendance Shared State
  const [teacherCampus, setTeacherCampus] = useState<string>('campus_tgg_main');
  const [teacherDate, setTeacherDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Student Cross-tab navigation state
  const [navTargetClassId, setNavTargetClassId] = useState<string | undefined>();
  const [navTargetSectionId, setNavTargetSectionId] = useState<string | undefined>();
  const [navTargetDate, setNavTargetDate] = useState<string | undefined>();
  const [navTargetRecordId, setNavTargetRecordId] = useState<string | undefined>();
  const [navTargetStudentId, setNavTargetStudentId] = useState<string | undefined>();

  // Handlers for cross-tab drilldowns
  const handleNavigateToMark = (classId?: string, sectionId?: string, date?: string) => {
    setNavTargetClassId(classId);
    setNavTargetSectionId(sectionId);
    setNavTargetDate(date);
    setActiveStudentTab('mark');
  };

  const handleNavigateToCorrection = (recordId: string) => {
    setNavTargetRecordId(recordId);
    setActiveStudentTab('corrections');
  };

  const handleNavigateToStudent = (studentId: string) => {
    setNavTargetStudentId(studentId);
    setActiveStudentTab('students');
  };

  const studentTabs: { id: StudentAttendanceTabType; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Overview & KPIs', icon: LayoutDashboard },
    { id: 'mark', label: 'Mark Attendance', icon: CalendarCheck },
    { id: 'register', label: 'Monthly Register', icon: ListOrdered },
    { id: 'sync_center', label: 'Sync & Offline Center', icon: RefreshCw },
    { id: 'analytics', label: 'Analytics & Trends', icon: BarChart3 },
    { id: 'risk', label: 'Risk & Absenteeism', icon: ShieldAlert },
    { id: 'reports', label: 'Reports & Exports', icon: FileSpreadsheet },
    { id: 'alerts', label: 'Alerts & Rules', icon: Bell },
    { id: 'data_quality', label: 'Data Quality & Audit', icon: CheckCircle },
    { id: 'history', label: 'Records & Audit', icon: History },
    { id: 'students', label: 'Student Profiles', icon: Users },
    { id: 'corrections', label: 'Corrections', icon: FileCheck },
    { id: 'calendar', label: 'Calendar Grid', icon: Calendar },
    { id: 'settings', label: 'Policies & Rules', icon: Settings },
  ];

  const teacherTabs: { id: TeacherAttendanceTabType; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 't_dashboard', label: 'Overview & KPIs', icon: LayoutDashboard },
    { id: 't_mark', label: 'Daily Faculty Register', icon: CalendarCheck },
    { id: 't_register', label: 'Monthly Matrix', icon: ListOrdered },
    { id: 't_history', label: 'History & Logs', icon: History },
    { id: 't_corrections', label: 'Corrections Review', icon: FileCheck },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Phase 8A, 8B & 8C — Unified School Attendance, Analytics & Risk Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {attendanceMode === 'students' ? 'Student Attendance Engine' : 'Teacher & Faculty Attendance'}
            </h1>
            <p className="text-emerald-100/80 text-sm max-w-2xl">
              {attendanceMode === 'students'
                ? 'Daily & period roll call recording, immutable audit locking, institutional percentage calculations, and parent-linked absence alerts.'
                : 'Turnstile check-in tracking, daily staff registers, authorized leave synchronizations, and correction review workflows.'}
            </p>
          </div>

          {/* Top-Right Mode Switcher */}
          <div className="flex items-center bg-black/30 backdrop-blur-md p-1.5 rounded-2xl border border-white/10 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setAttendanceMode('students')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                attendanceMode === 'students'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-200 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-4 h-4" />
              Students
            </button>
            <button
              type="button"
              onClick={() => setAttendanceMode('teachers')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                attendanceMode === 'teachers'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-emerald-200 hover:text-white hover:bg-white/5'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Teachers & Staff
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-200 scrollbar-none">
        {attendanceMode === 'students' ? (
          studentTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeStudentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveStudentTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-800 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })
        ) : (
          teacherTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTeacherTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTeacherTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-800 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Active Tab View Content */}
      <div className="transition-all duration-200">
        {attendanceMode === 'students' ? (
          <>
            {activeStudentTab === 'dashboard' && (
              <AttendanceDashboardTab
                session={session}
                onNavigateToMark={handleNavigateToMark}
                onNavigateToHistory={() => setActiveStudentTab('history')}
                onNavigateToCorrections={() => setActiveStudentTab('corrections')}
              />
            )}

            {activeStudentTab === 'mark' && (
              <MarkAttendanceTab
                session={session}
                initialClassId={navTargetClassId}
                initialSectionId={navTargetSectionId}
                initialDate={navTargetDate}
              />
            )}

            {activeStudentTab === 'register' && <AttendanceRegisterTab session={session} />}

            {activeStudentTab === 'sync_center' && (
              <AttendanceSyncCenterTab
                session={session}
                onNavigateToMark={handleNavigateToMark}
              />
            )}

            {activeStudentTab === 'analytics' && (
              <AttendanceAnalyticsTab
                session={session}
                onNavigateToRisk={() => setActiveStudentTab('risk')}
                onNavigateToReports={() => setActiveStudentTab('reports')}
              />
            )}

            {activeStudentTab === 'risk' && <AttendanceRiskTab session={session} />}

            {activeStudentTab === 'reports' && <AttendanceReportsTab session={session} />}

            {activeStudentTab === 'alerts' && <AttendanceAlertsTab session={session} />}

            {activeStudentTab === 'data_quality' && (
              <AttendanceDataQualityTab
                session={session}
                onNavigateToMark={() => setActiveStudentTab('mark')}
              />
            )}

            {activeStudentTab === 'history' && (
              <AttendanceHistoryTab
                session={session}
                onNavigateToCorrection={handleNavigateToCorrection}
              />
            )}

            {activeStudentTab === 'students' && (
              <StudentAttendanceTab
                session={session}
                initialStudentId={navTargetStudentId}
                onNavigateToHistory={() => setActiveStudentTab('history')}
              />
            )}

            {activeStudentTab === 'corrections' && (
              <AttendanceCorrectionsTab
                session={session}
                initialRecordId={navTargetRecordId}
              />
            )}

            {activeStudentTab === 'calendar' && <AttendanceCalendarTab session={session} />}

            {activeStudentTab === 'settings' && <AttendanceSettingsTab session={session} />}
          </>
        ) : (
          <>
            {activeTeacherTab === 't_dashboard' && (
              <TeacherAttendanceDashboardTab
                session={session}
                selectedCampus={teacherCampus}
                selectedDate={teacherDate}
                onNavigateTab={(tab) => {
                  if (tab === 't_mark') setActiveTeacherTab('t_mark');
                  else if (tab === 't_register') setActiveTeacherTab('t_register');
                  else if (tab === 't_corrections') setActiveTeacherTab('t_corrections');
                  else if (tab === 't_history') setActiveTeacherTab('t_history');
                }}
              />
            )}

            {activeTeacherTab === 't_mark' && (
              <MarkTeacherAttendanceTab
                session={session}
                selectedCampus={teacherCampus}
                selectedDate={teacherDate}
                onChangeDate={setTeacherDate}
                onChangeCampus={setTeacherCampus}
              />
            )}

            {activeTeacherTab === 't_register' && (
              <TeacherAttendanceRegisterTab
                session={session}
                selectedCampus={teacherCampus}
              />
            )}

            {activeTeacherTab === 't_history' && (
              <TeacherAttendanceHistoryTab
                session={session}
                selectedCampus={teacherCampus}
              />
            )}

            {activeTeacherTab === 't_corrections' && (
              <TeacherAttendanceCorrectionsTab
                session={session}
                selectedCampus={teacherCampus}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};
