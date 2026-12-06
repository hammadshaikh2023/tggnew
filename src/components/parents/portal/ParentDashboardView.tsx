import React from 'react';
import {
  Calendar,
  FileText,
  Award,
  DollarSign,
  Clock,
  Bell,
  MessageSquare,
  LifeBuoy,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  ArrowUpRight,
  FileCheck,
} from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { parentPortalService } from '../../../services/parents/parentPortalService';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

interface ParentDashboardViewProps {
  child: StudentSummaryForParent;
  onNavigate: (tab: any) => void;
  session: UserSession | null;
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  child,
  onNavigate,
  session,
}) => {
  const attendance = parentPortalService.getChildAttendance(child.id, session);
  const homeworkList = parentPortalService.getChildHomework(child.id, session);
  const pendingHw = homeworkList.filter((h) => h.status === 'Pending');
  const notices = parentPortalService.getNotices();
  const timetable = parentPortalService.getChildTimetable(child.id, session);
  const todaysClasses = timetable[0]?.periods.filter((p) => !p.isBreak) || [];

  return (
    <div className="space-y-5">
      {/* Greeting Banner */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white shadow-lg space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider bg-emerald-950/50 text-emerald-200 px-2 py-0.5 rounded-md">
                Parent Portal
              </span>
              <span className="text-xs text-emerald-100 font-medium">Academic Year 2026–2027</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white mt-1">
              Welcome to {child.firstName}&apos;s Academic Hub
            </h2>
            <p className="text-xs text-emerald-100/90 mt-0.5">
              Class Teacher: <span className="font-semibold">{child.classTeacherName}</span> • Campus: {child.campusName}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Badge variant="emerald" size="sm">
              Enrolled Active
            </Badge>
          </div>
        </div>

        {/* 4 Hero Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          <button
            onClick={() => onNavigate('attendance')}
            className="p-3 bg-white/10 hover:bg-white/15 backdrop-blur-md rounded-2xl text-left transition-all border border-white/10 cursor-pointer"
          >
            <div className="flex items-center justify-between text-emerald-200">
              <Calendar className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase">Attendance</span>
            </div>
            <p className="text-xl font-black text-white mt-1">{attendance?.attendancePercentage || 97.5}%</p>
            <span className="text-[10px] text-emerald-200 block">Present today</span>
          </button>

          <button
            onClick={() => onNavigate('homework')}
            className="p-3 bg-white/10 hover:bg-white/15 backdrop-blur-md rounded-2xl text-left transition-all border border-white/10 cursor-pointer"
          >
            <div className="flex items-center justify-between text-emerald-200">
              <FileText className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase">Homework</span>
            </div>
            <p className="text-xl font-black text-white mt-1">{pendingHw.length} Due</p>
            <span className="text-[10px] text-emerald-200 block">Problem Sets</span>
          </button>

          <button
            onClick={() => onNavigate('exams')}
            className="p-3 bg-white/10 hover:bg-white/15 backdrop-blur-md rounded-2xl text-left transition-all border border-white/10 cursor-pointer"
          >
            <div className="flex items-center justify-between text-emerald-200">
              <Award className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase">GPA</span>
            </div>
            <p className="text-xl font-black text-white mt-1">{child.gpa.toFixed(2)}</p>
            <span className="text-[10px] text-emerald-200 block">High Distinction</span>
          </button>

          <button
            onClick={() => onNavigate('fees')}
            className="p-3 bg-white/10 hover:bg-white/15 backdrop-blur-md rounded-2xl text-left transition-all border border-white/10 cursor-pointer"
          >
            <div className="flex items-center justify-between text-emerald-200">
              <DollarSign className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase">Tuition</span>
            </div>
            <p className="text-xl font-black text-white mt-1">${child.feeBalanceDue}</p>
            <span className="text-[10px] text-emerald-200 block">All cleared</span>
          </button>
        </div>
      </div>

      {/* Quick Action Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigate('requests')}
          className="p-3 bg-white hover:bg-emerald-50/50 border border-slate-200 rounded-2xl text-left flex items-center justify-between shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <LifeBuoy className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 group-hover:text-emerald-700">Submit Leave</p>
              <p className="text-[10px] text-slate-400">Absence note</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('fees')}
          className="p-3 bg-white hover:bg-emerald-50/50 border border-slate-200 rounded-2xl text-left flex items-center justify-between shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 group-hover:text-purple-700">Pay Invoices</p>
              <p className="text-[10px] text-slate-400">Term fees</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-purple-600" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('messages')}
          className="p-3 bg-white hover:bg-emerald-50/50 border border-slate-200 rounded-2xl text-left flex items-center justify-between shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700">Message Teacher</p>
              <p className="text-[10px] text-slate-400">Direct inquiry</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('pickups')}
          className="p-3 bg-white hover:bg-emerald-50/50 border border-slate-200 rounded-2xl text-left flex items-center justify-between shadow-xs transition-all cursor-pointer group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 group-hover:text-amber-700">Pickup Pass</p>
              <p className="text-[10px] text-slate-400">Gate security</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-amber-600" />
        </button>
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column: Today's Schedule & Pending Homework */}
        <div className="lg:col-span-2 space-y-5">
          {/* Today's Schedule */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-sm">Today&apos;s Academic Schedule</CardTitle>
                <p className="text-xs text-slate-500">Period timetable for Thursday</p>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigate('timetable')}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                Full Week
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {todaysClasses.slice(0, 4).map((p, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-start justify-between text-xs"
                  >
                    <div>
                      <span className="text-[10px] font-bold text-emerald-700">
                        {p.startTime} – {p.endTime}
                      </span>
                      <p className="font-bold text-slate-900 mt-0.5">{p.subject}</p>
                      <p className="text-[10px] text-slate-500">
                        {p.teacher} • {p.room}
                      </p>
                    </div>
                    <Badge variant="slate" size="xs">
                      P-{p.periodNumber}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Pending Homework */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-sm">Active Homework & Assignments</CardTitle>
                <p className="text-xs text-slate-500">Upcoming deliverables and problem sets</p>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigate('homework')}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                View All
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {pendingHw.map((hw) => (
                <div
                  key={hw.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-700">
                      {hw.subjectName}
                    </span>
                    <h4 className="font-bold text-slate-900 leading-snug">{hw.title}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{hw.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant="amber" size="xs">
                      Due {hw.dueDate}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Broadcast Notices & Official Documents */}
        <div className="space-y-5">
          {/* Recent School Notices */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-sm">School Bulletins</CardTitle>
                <p className="text-xs text-slate-500">Announcements from campus leadership</p>
              </div>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onNavigate('notices')}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                All
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {notices.slice(0, 2).map((n) => (
                <div
                  key={n.id}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">{n.publishDate}</span>
                    <Badge variant={n.priority === 'urgent' ? 'rose' : 'emerald'} size="xs">
                      {n.priority.toUpperCase()}
                    </Badge>
                  </div>
                  <h4 className="font-bold text-slate-900 leading-tight">{n.title}</h4>
                  <p className="text-[11px] text-slate-600 line-clamp-2">{n.message}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Quick Support Card */}
          <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
            <div className="flex items-center gap-2">
              <LifeBuoy className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold">School Administration Helpdesk</h4>
            </div>
            <p className="text-[11px] text-slate-300">
              Need to submit a medical leave note or request an official transcript certificate?
            </p>
            <Button
              variant="outline"
              size="xs"
              onClick={() => onNavigate('requests')}
              className="w-full bg-slate-800 text-white border-slate-700 hover:bg-slate-700"
            >
              Open Requests Portal
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
