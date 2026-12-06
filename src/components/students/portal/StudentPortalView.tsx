/**
 * The Great Garden School OS - Student Portal (Phase 9B)
 * Dedicated student hub for Lucas Lawrence / enrolled students with
 * active tabs for Homework Assignments, Attendance History, and Profile.
 */

import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  Layers,
  Sparkles,
  User,
  Shield,
  ArrowRight,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { StudentHomeworkView } from './StudentHomeworkView';
import { StudentTimetableView } from './StudentTimetableView';
import { StudentResultView } from './StudentResultView';
import { StudentFeesView } from './StudentFeesView';
import { StudentDigitalLibraryView } from './StudentDigitalLibraryView';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { cn } from '../../../utils/cn';
import { Receipt } from 'lucide-react';
import { studentService } from '../../../services/students/studentService';

interface StudentPortalViewProps {
  session: UserSession | null;
  onSwitchRole?: () => void;
}

export const StudentPortalView: React.FC<StudentPortalViewProps> = ({
  session,
  onSwitchRole,
}) => {
  const [activeTab, setActiveTab] = useState<'timetable' | 'homework' | 'results' | 'fees' | 'library' | 'profile'>('results');

  const resolvedStudent =
    (session?.userId && studentService.getStudentById(session.userId)) ||
    (session?.email &&
      studentService
        .getStudents({ page: 1, pageSize: 50 }, session)
        .students.find((s) => s.email?.toLowerCase() === session.email.toLowerCase())) ||
    studentService.getStudentById('std_001') ||
    null;

  const resolvedStudentId = resolvedStudent?.id || 'std_001';
  const resolvedStudentName = resolvedStudent?.fullName || session?.fullName || 'Lucas Lawrence';
  const resolvedAdmissionNo = resolvedStudent?.admissionNumber || 'TGG-2026-0842';
  const resolvedClassSection = resolvedStudent?.classSectionName || 'Grade 10 - Section A';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Student Portal Navigation Bar */}
      <header className="bg-slate-900 text-white px-4 sm:px-6 lg:px-8 2xl:px-10 py-3.5 border-b border-slate-800 flex items-center justify-between sticky top-0 z-40 w-full shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-lg shadow-sm">
            GG
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white leading-tight">The Great Garden School OS</h1>
              <Badge variant="emerald" size="sm">Student Portal</Badge>
            </div>
            <p className="text-[11px] text-slate-400">
              Logged in as <strong className="text-white">{resolvedStudentName}</strong> ({resolvedClassSection} • {resolvedAdmissionNo})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {onSwitchRole && (
            <Button
              variant="outline"
              size="sm"
              onClick={onSwitchRole}
              className="bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 text-xs gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Switch Role</span>
            </Button>
          )}

          <div className="w-9 h-9 rounded-full border-2 border-emerald-500 overflow-hidden bg-slate-800">
            <img
              src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80"
              alt="Lucas Lawrence"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </header>

      {/* Main Student Portal Shell */}
      <main className="flex-1 w-full min-w-0 max-w-none px-4 sm:px-6 lg:px-8 2xl:px-10 py-5 sm:py-6 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('timetable')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer',
              activeTab === 'timetable'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
            )}
          >
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Timetable & Daily Schedule</span>
          </button>

          <button
            onClick={() => setActiveTab('homework')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer',
              activeTab === 'homework'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
            )}
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Homework & Assignments</span>
          </button>

          <button
            onClick={() => setActiveTab('results')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer',
              activeTab === 'results'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
            )}
          >
            <Award className="w-4 h-4 text-emerald-400" />
            <span>Grades & Report Cards</span>
          </button>

          <button
            onClick={() => setActiveTab('fees')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer',
              activeTab === 'fees'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
            )}
          >
            <Receipt className="w-4 h-4 text-emerald-400" />
            <span>Fees & Invoices</span>
          </button>

          <button
            onClick={() => setActiveTab('library')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer',
              activeTab === 'library'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
            )}
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Digital Library</span>
            <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full font-bold">
              14C
            </span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer',
              activeTab === 'profile'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
            )}
          >
            <User className="w-4 h-4 text-emerald-400" />
            <span>Academic Profile & Roster</span>
          </button>
        </div>

        {/* Tab View Contents */}
        {activeTab === 'timetable' && (
          <StudentTimetableView session={session} studentId={resolvedStudentId} />
        )}

        {activeTab === 'homework' && (
          <StudentHomeworkView studentId={resolvedStudentId} />
        )}

        {activeTab === 'results' && (
          <StudentResultView
            studentId={resolvedStudentId}
            studentName={resolvedStudentName}
          />
        )}

        {activeTab === 'fees' && (
          <StudentFeesView
            studentId={resolvedStudentId}
            session={session}
          />
        )}

        {activeTab === 'library' && (
          <StudentDigitalLibraryView
            session={session}
            studentGrade={resolvedStudent?.gradeLevel || 'Grade 10'}
          />
        )}

        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Enrolled Academic Profile</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Student Name</span>
                <p className="text-sm font-bold text-slate-900 mt-1">{resolvedStudentName}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Admission Number</span>
                <p className="text-sm font-bold text-slate-900 mt-1">{resolvedAdmissionNo}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Class & Section</span>
                <p className="text-sm font-bold text-slate-900 mt-1">{resolvedClassSection}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 font-medium">Academic Year</span>
                <p className="text-sm font-bold text-slate-900 mt-1">{resolvedStudent?.academicYear || '2026-2027'} (Active)</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
