import React, { useState } from 'react';
import { UserSession } from '../../../types/auth';
import { TeacherPortalLayout, TeacherPortalTab } from './TeacherPortalLayout';
import { TeacherPortalDashboard } from './TeacherPortalDashboard';
import { TeacherMyClassesView } from './TeacherMyClassesView';
import { TeacherMyStudentsView } from './TeacherMyStudentsView';
import { TeacherAttendanceView } from './TeacherAttendanceView';
import { TeacherHomeworkView } from './TeacherHomeworkView';
import { TeacherTimetableView } from './TeacherTimetableView';
import { TeacherStudyMaterialsView } from './TeacherStudyMaterialsView';
import { TeacherLeaveView } from './TeacherLeaveView';
import { TeacherPerformanceView } from './TeacherPerformanceView';
import { TeacherDigitalLibraryView } from './TeacherDigitalLibraryView';

interface TeacherPortalViewProps {
  session: UserSession | null;
  onSwitchRole?: () => void;
}

export const TeacherPortalView: React.FC<TeacherPortalViewProps> = ({
  session,
  onSwitchRole,
}) => {
  const [currentTab, setCurrentTab] = useState<TeacherPortalTab>('dashboard');

  return (
    <TeacherPortalLayout
      currentTab={currentTab}
      onTabChange={setCurrentTab}
      session={session}
      onSwitchRole={onSwitchRole}
    >
      {currentTab === 'dashboard' && (
        <TeacherPortalDashboard session={session} onNavigate={setCurrentTab} />
      )}
      {currentTab === 'classes' && (
        <TeacherMyClassesView session={session} onNavigate={setCurrentTab} />
      )}
      {currentTab === 'students' && (
        <TeacherMyStudentsView session={session} />
      )}
      {currentTab === 'attendance' && (
        <TeacherAttendanceView session={session} />
      )}
      {currentTab === 'homework' && (
        <TeacherHomeworkView session={session} />
      )}
      {currentTab === 'exams' && (
        <div className="w-full space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Assessments & Examination Gradebook</h2>
          <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-2">
            <p className="font-bold text-slate-800 text-sm">Upcoming Term Assessments</p>
            <p className="text-slate-500 text-xs">Term 1 Assessment papers are scheduled for September 24, 2026.</p>
          </div>
        </div>
      )}
      {currentTab === 'timetable' && (
        <TeacherTimetableView session={session} />
      )}
      {currentTab === 'materials' && (
        <TeacherStudyMaterialsView session={session} />
      )}
      {currentTab === 'library' && (
        <TeacherDigitalLibraryView session={session} />
      )}
      {currentTab === 'leave' && (
        <TeacherLeaveView session={session} />
      )}
      {currentTab === 'performance' && (
        <TeacherPerformanceView session={session} />
      )}
    </TeacherPortalLayout>
  );
};
