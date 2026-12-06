import React from 'react';
import {
  CalendarCheck,
  Clock,
  BookOpen,
  Users,
  AlertCircle,
  CheckCircle,
  Plus,
  ArrowRight,
  Download,
  Sparkles,
  Award,
  Calendar,
  Building,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { TeacherPortalTab } from './TeacherPortalLayout';
import { teacherPortalService } from '../../../services/teachers/teacherPortalService';
import { teacherService } from '../../../services/teachers/teacherService';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface TeacherPortalDashboardProps {
  session: UserSession | null;
  onNavigate: (tab: TeacherPortalTab) => void;
}

export const TeacherPortalDashboard: React.FC<TeacherPortalDashboardProps> = ({
  session,
  onNavigate,
}) => {
  const summary = teacherPortalService.getDashboardSummary(session);
  const teacher = summary.teacher;
  const homeworkList = teacher ? teacherService.getHomeworkItems(teacher.id) : [];

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-linear-to-r from-emerald-800 via-teal-800 to-emerald-950 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
          <div className="space-y-2">
            <Badge variant="emerald" size="sm" className="bg-emerald-700/80 text-emerald-100 border-none">
              Faculty Workspace
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{summary.greeting}!</h2>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl leading-relaxed">
              You have <strong className="text-white">{summary.todayClasses.length} class periods</strong> scheduled today.
              {summary.attendancePendingCount > 0
                ? ` ${summary.attendancePendingCount} class attendance log is pending submission.`
                : ' All morning attendance logs are up-to-date.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 md:pt-0">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigate('attendance')}
              className="bg-white text-emerald-900 hover:bg-emerald-50 shadow-sm font-bold border-none"
              leftIcon={<CalendarCheck className="w-4 h-4 text-emerald-700" />}
            >
              Mark Class Attendance
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigate('homework')}
              className="bg-emerald-700/80 text-white hover:bg-emerald-600 border-none"
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Create Homework
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Key Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Today's Periods</span>
            <span className="text-xl font-black text-slate-900">{summary.todayClasses.length} Scheduled</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">My Students</span>
            <span className="text-xl font-black text-slate-900">{summary.totalAssignedStudents} Enrolled</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Pending Grading</span>
            <span className="text-xl font-black text-slate-900">{summary.pendingHomeworkReviews} Tasks</span>
          </div>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Leave Remaining</span>
            <span className="text-xl font-black text-slate-900">{summary.leaveBalanceSummary.totalRemaining} Days</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Today's Schedule + Current & Next Class */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule Column (Span 2) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600" />
              Today's Teaching Schedule
            </h3>
            <button
              onClick={() => onNavigate('timetable')}
              className="text-xs text-emerald-700 font-semibold hover:underline flex items-center gap-1"
            >
              View Full Week <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {summary.todayClasses.map((cls, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  cls.isCurrent
                    ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-200 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center text-center font-bold shrink-0 ${
                      cls.isCurrent
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold leading-none">P{cls.periodNumber}</span>
                    <span className="text-xs font-black mt-0.5">{cls.startTime}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-900">{cls.subjectName}</h4>
                      {cls.isCurrent && <Badge variant="emerald" size="sm">Active Period</Badge>}
                    </div>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">
                      <strong className="text-slate-800">{cls.classSectionName}</strong> • Room: <span className="font-mono text-emerald-800">{cls.roomNumber}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 sm:pt-0">
                  {cls.attendanceMarked ? (
                    <Badge variant="emerald" size="sm" className="flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Attendance Taken
                    </Badge>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onNavigate('attendance')}
                      leftIcon={<CalendarCheck className="w-3.5 h-3.5" />}
                    >
                      Mark Attendance
                    </Button>
                  )}
                </div>
              </div>
            ))}

            {summary.todayClasses.length === 0 && (
              <div className="p-8 bg-white rounded-2xl border border-dashed border-slate-200 text-center text-slate-400 text-xs">
                No classes scheduled for today.
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Active Tasks & Shortcuts */}
        <div className="space-y-6">
          {/* Quick Shortcuts */}
          <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">Fast Actions</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => onNavigate('attendance')}
                className="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 hover:text-emerald-900 transition-all text-left font-semibold text-slate-700 flex flex-col gap-1 border border-slate-200"
              >
                <CalendarCheck className="w-4 h-4 text-emerald-600" />
                <span>Mark Attendance</span>
              </button>

              <button
                onClick={() => onNavigate('homework')}
                className="p-3 rounded-xl bg-slate-50 hover:bg-blue-50 hover:text-blue-900 transition-all text-left font-semibold text-slate-700 flex flex-col gap-1 border border-slate-200"
              >
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>New Homework</span>
              </button>

              <button
                onClick={() => onNavigate('materials')}
                className="p-3 rounded-xl bg-slate-50 hover:bg-purple-50 hover:text-purple-900 transition-all text-left font-semibold text-slate-700 flex flex-col gap-1 border border-slate-200"
              >
                <Download className="w-4 h-4 text-purple-600" />
                <span>Study Materials</span>
              </button>

              <button
                onClick={() => onNavigate('leave')}
                className="p-3 rounded-xl bg-slate-50 hover:bg-amber-50 hover:text-amber-900 transition-all text-left font-semibold text-slate-700 flex flex-col gap-1 border border-slate-200"
              >
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Request Leave</span>
              </button>
            </div>
          </div>

          {/* Active Homework Card */}
          <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">Active Homework</h3>
              <button
                onClick={() => onNavigate('homework')}
                className="text-[11px] text-emerald-700 font-semibold hover:underline"
              >
                View All
              </button>
            </div>

            <div className="space-y-2.5">
              {homeworkList.slice(0, 2).map((hw) => (
                <div key={hw.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-slate-800">{hw.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">{hw.classSectionName} • Due: {hw.dueDate}</p>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full"
                      style={{ width: `${(hw.submissionsCount / hw.totalStudents) * 100}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold block">
                    {hw.submissionsCount} of {hw.totalStudents} submitted
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
