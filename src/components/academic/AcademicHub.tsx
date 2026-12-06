import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Layers,
  CalendarCheck,
  Coffee,
  Settings,
  Sparkles,
  School,
  Building2,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  UserCheck,
  BookmarkCheck,
  Users,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { AcademicYearsView } from './AcademicYearsView';
import { TermsView } from './TermsView';
import { AcademicCalendarView } from './AcademicCalendarView';
import { AcademicHolidaysView } from './AcademicHolidaysView';
import { AcademicSettingsView } from './AcademicSettingsView';
import { AcademicLevelsView } from './AcademicLevelsView';
import { ClassesSectionsView } from './ClassesSectionsView';
import { DepartmentsView } from './DepartmentsView';
import { SubjectsView } from './SubjectsView';
import { AcademicAssignmentsView } from './AcademicAssignmentsView';
import { CurriculumView } from './CurriculumView';
import { ClassSectionRostersView } from '../enrollment/ClassSectionRostersView';
import { EnrollStudentWizardModal } from '../enrollment/EnrollStudentWizardModal';
import { StudentPromotionHub } from '../promotion/StudentPromotionHub';

export type AcademicTabKey =
  | 'years'
  | 'terms'
  | 'levels'
  | 'classes'
  | 'rosters'
  | 'promotion'
  | 'departments'
  | 'subjects'
  | 'assignments'
  | 'curriculum'
  | 'calendar'
  | 'holidays'
  | 'settings';

interface AcademicHubProps {
  session: UserSession;
  initialTab?: AcademicTabKey;
  initialAcademicYearId?: string;
}

export const AcademicHub: React.FC<AcademicHubProps> = ({
  session,
  initialTab = 'years',
  initialAcademicYearId,
}) => {
  const [activeTab, setActiveTab] = useState<AcademicTabKey>(initialTab);
  const [selectedYearId, setSelectedYearId] = useState<string | undefined>(initialAcademicYearId);
  const [selectedLevelId, setSelectedLevelId] = useState<string | undefined>(undefined);
  const [selectedClassId, setSelectedClassId] = useState<string | undefined>(undefined);
  const [selectedDeptId, setSelectedDeptId] = useState<string | undefined>(undefined);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | undefined>(undefined);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialAcademicYearId) {
      setSelectedYearId(initialAcademicYearId);
    }
  }, [initialAcademicYearId]);

  const handleNavigateToTerms = (ayId: string) => {
    setSelectedYearId(ayId);
    setActiveTab('terms');
  };

  const handleNavigateToCalendar = (ayId: string) => {
    setSelectedYearId(ayId);
    setActiveTab('calendar');
  };

  const handleNavigateToClassesFromLevel = (levelId: string) => {
    setSelectedLevelId(levelId);
    setActiveTab('classes');
  };

  const handleNavigateToSubjectsFromClass = (classId: string) => {
    setSelectedClassId(classId);
    setActiveTab('subjects');
  };

  const handleNavigateToSubjectsFromDept = (deptId: string) => {
    setSelectedDeptId(deptId);
    setActiveTab('subjects');
  };

  const handleNavigateToCurriculum = (classId?: string, subjectId?: string) => {
    if (classId) setSelectedClassId(classId);
    if (subjectId) setSelectedSubjectId(subjectId);
    setActiveTab('curriculum');
  };

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardSectionId, setWizardSectionId] = useState<string | undefined>(undefined);

  const tabs: { key: AcademicTabKey; label: string; icon: React.FC<{ className?: string }> }[] = [
    { key: 'years', label: 'Academic Years', icon: Calendar },
    { key: 'terms', label: 'Terms & Semesters', icon: Layers },
    { key: 'levels', label: 'Academic Levels', icon: GraduationCap },
    { key: 'classes', label: 'Classes & Sections', icon: School },
    { key: 'rosters', label: 'Student Rosters', icon: Users },
    { key: 'promotion', label: 'Student Promotion & Repeat', icon: Sparkles },
    { key: 'departments', label: 'Departments', icon: Building2 },
    { key: 'subjects', label: 'Subjects Catalog', icon: BookOpen },
    { key: 'assignments', label: 'Teacher Assignments', icon: UserCheck },
    { key: 'curriculum', label: 'Curriculum & Objectives', icon: BookmarkCheck },
    { key: 'calendar', label: 'Academic Calendar', icon: CalendarCheck },
    { key: 'holidays', label: 'Holidays & Recesses', icon: Coffee },
    { key: 'settings', label: 'Operational Settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Module Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold tracking-wide uppercase">
              Phase 7C Active
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">Academic Structure, Assignments & Curriculum</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
            Academic Operations & Curriculum Hub
          </h1>
        </div>

        {/* Phase Scope notice */}
        <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Curriculum Management, Class Subjects & Teacher Assignments</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 border-b border-slate-200 pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap rounded-t-xl transition border-b-2 -mb-px ${
                isActive
                  ? 'border-emerald-600 text-emerald-900 bg-emerald-50/50 shadow-2xs'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="pt-2">
        {activeTab === 'years' && (
          <AcademicYearsView
            session={session}
            onNavigateToTerms={handleNavigateToTerms}
            onNavigateToCalendar={handleNavigateToCalendar}
          />
        )}

        {activeTab === 'terms' && (
          <TermsView
            session={session}
            selectedAcademicYearId={selectedYearId}
            onSelectAcademicYear={(ayId) => setSelectedYearId(ayId)}
          />
        )}

        {activeTab === 'levels' && (
          <AcademicLevelsView
            session={session}
            onNavigateToClasses={handleNavigateToClassesFromLevel}
          />
        )}

        {activeTab === 'classes' && (
          <ClassesSectionsView
            session={session}
            initialLevelId={selectedLevelId}
            onNavigateToSubjects={handleNavigateToSubjectsFromClass}
          />
        )}

        {activeTab === 'rosters' && (
          <ClassSectionRostersView
            onOpenEnrollWizard={(secId) => {
              setWizardSectionId(secId);
              setIsWizardOpen(true);
            }}
          />
        )}

        {activeTab === 'promotion' && (
          <StudentPromotionHub />
        )}

        {activeTab === 'departments' && (
          <DepartmentsView
            session={session}
            onNavigateToSubjects={handleNavigateToSubjectsFromDept}
          />
        )}

        {activeTab === 'subjects' && (
          <SubjectsView
            session={session}
            initialClassId={selectedClassId}
            initialDepartmentId={selectedDeptId}
          />
        )}

        {activeTab === 'assignments' && (
          <AcademicAssignmentsView
            session={session}
            onNavigateToCurriculum={handleNavigateToCurriculum}
            onNavigateToClasses={() => setActiveTab('classes')}
          />
        )}

        {activeTab === 'curriculum' && (
          <CurriculumView
            session={session}
            initialClassId={selectedClassId}
            initialSubjectId={selectedSubjectId}
          />
        )}

        {activeTab === 'calendar' && (
          <AcademicCalendarView
            session={session}
            selectedAcademicYearId={selectedYearId}
            onOpenHolidays={() => setActiveTab('holidays')}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'holidays' && (
          <AcademicHolidaysView
            session={session}
            selectedAcademicYearId={selectedYearId}
          />
        )}

        {activeTab === 'settings' && (
          <AcademicSettingsView session={session} />
        )}
      </div>

      {isWizardOpen && (
        <EnrollStudentWizardModal
          isOpen={isWizardOpen}
          onClose={() => setIsWizardOpen(false)}
          onSuccess={() => setIsWizardOpen(false)}
          preselectedSectionId={wizardSectionId}
        />
      )}
    </div>
  );
};
