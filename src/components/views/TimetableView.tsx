import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Download,
  Plus,
  Building,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Layers,
  Coffee,
  Settings,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  History,
  FileSpreadsheet,
  User,
  BarChart3,
  Sliders,
  UserCheck,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { authService } from '../../services/auth/authService';
import { timetableService } from '../../services/timetable/timetableService';
import { teacherTimetableService } from '../../services/timetable/teacherTimetableService';
import {
  TimetableWorkingDay,
  TimetablePeriod,
  TimetableBreak,
  RoomModel,
  BuildingModel,
  FloorModel,
  TimetableRuleModel,
  TimetableSettingsModel,
  TimetableTemplate,
  TimetableVersionModel,
  TimetableConflictRecord,
  BellScheduleItem,
  DayOfWeek,
} from '../../types/timetable';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

// Tab Components
import { TimetableOverviewTab } from '../timetable/TimetableOverviewTab';
import { TimetableBuilderTab } from '../timetable/TimetableBuilderTab';
import { WorkingDaysTab } from '../timetable/WorkingDaysTab';
import { PeriodsTab } from '../timetable/PeriodsTab';
import { BreaksTab } from '../timetable/BreaksTab';
import { RoomsTab } from '../timetable/RoomsTab';
import { RulesTab } from '../timetable/RulesTab';
import { ConflictsTab } from '../timetable/ConflictsTab';
import { TemplatesVersionsTab } from '../timetable/TemplatesVersionsTab';
import { TimetableSettingsTab } from '../timetable/TimetableSettingsTab';
import { TeacherTimetableTab } from '../timetable/TeacherTimetableTab';
import { TeacherAvailabilityTab } from '../timetable/TeacherAvailabilityTab';
import { TeacherWorkloadTab } from '../timetable/TeacherWorkloadTab';
import { ScheduleChangesAuditTab } from '../timetable/ScheduleChangesAuditTab';
import { SubstituteCoverageTab } from '../timetable/SubstituteCoverageTab';

export type TimetableTabKey =
  | 'overview'
  | 'builder'
  | 'teacher_timetables'
  | 'teacher_workload'
  | 'teacher_availability'
  | 'substitute_coverage'
  | 'timetable_changes'
  | 'working_days'
  | 'periods'
  | 'breaks'
  | 'rooms'
  | 'rules'
  | 'conflicts'
  | 'templates_versions'
  | 'settings';

interface TimetableViewProps {
  session?: UserSession | null;
  initialTab?: TimetableTabKey;
  onNavigate?: (path: string) => void;
}

export const TimetableView: React.FC<TimetableViewProps> = ({
  session: propSession,
  initialTab = 'builder',
}) => {
  const currentSession: UserSession =
    propSession ||
    authService.getSession() || {
      userId: 'usr_admin_1',
      fullName: 'Sarah Sterling',
      email: 'admin@greatgarden.edu',
      activeRole: 'school_admin',
      organizationId: 'org_tgg_master',
      campusId: 'campus_main',
      availableCampuses: ['campus_main', 'campus_north'],
      permissions: ['timetable:read', 'timetable:write', 'timetable:admin'],
    };

  const [activeTab, setActiveTab] = useState<TimetableTabKey>(initialTab);
  const [selectedCampusId, setSelectedCampusId] = useState<string>(
    currentSession.campusId || 'campus_main'
  );
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState<string>('ay_2026_2027');

  // Reactive state from timetableService
  const [workingDays, setWorkingDays] = useState<TimetableWorkingDay[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriod[]>([]);
  const [breaks, setBreaks] = useState<TimetableBreak[]>([]);
  const [rooms, setRooms] = useState<RoomModel[]>([]);
  const [buildings, setBuildings] = useState<BuildingModel[]>([]);
  const [floors, setFloors] = useState<FloorModel[]>([]);
  const [rules, setRules] = useState<TimetableRuleModel[]>([]);
  const [settings, setSettings] = useState<TimetableSettingsModel>(() =>
    timetableService.getSettings(currentSession.organizationId, selectedCampusId)
  );
  const [templates, setTemplates] = useState<TimetableTemplate[]>([]);
  const [versions, setVersions] = useState<TimetableVersionModel[]>([]);
  const [conflicts, setConflicts] = useState<TimetableConflictRecord[]>([]);
  const [bellSchedule, setBellSchedule] = useState<BellScheduleItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const reloadData = () => {
    const orgId = currentSession.organizationId;
    const campId = selectedCampusId;
    const ayId = selectedAcademicYearId;

    setWorkingDays(timetableService.getWorkingDays(orgId, campId, ayId));
    setPeriods(timetableService.getPeriods(orgId, campId, ayId));
    setBreaks(timetableService.getBreaks(orgId, campId, ayId));
    setRooms(timetableService.getRooms(orgId, campId));
    setBuildings(timetableService.getBuildings(orgId, campId));
    setFloors(timetableService.getFloors(orgId, campId));
    setRules(timetableService.getRules(orgId, campId));
    setSettings(timetableService.getSettings(orgId, campId));
    setTemplates(timetableService.getTemplates(orgId, campId, ayId));
    setVersions(timetableService.getVersions(orgId, campId, ayId));
    setConflicts(timetableService.getConflicts(orgId, campId));
    setBellSchedule(timetableService.getCombinedBellSchedule(orgId, campId, ayId));
  };

  useEffect(() => {
    reloadData();
    const unsubscribe = timetableService.subscribe(() => {
      reloadData();
    });
    return () => unsubscribe();
  }, [selectedCampusId, selectedAcademicYearId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Readiness & KPIs
  const readiness = timetableService.getTimetableReadinessScore(
    currentSession.organizationId,
    selectedCampusId,
    selectedAcademicYearId
  );
  const metrics = timetableService.getTimetableMetrics(
    currentSession.organizationId,
    selectedCampusId,
    selectedAcademicYearId
  );
  const activeVersion = versions.find((v) => v.status === 'active');

  // Actions
  const handleSaveWorkingDays = (days: TimetableWorkingDay[]) => {
    timetableService.bulkUpdateWorkingDays(days, currentSession);
    showToast('Updated working days schedule configuration.');
  };

  const handleCreatePeriod = (periodData: Partial<TimetablePeriod>) => {
    timetableService.createPeriod(
      {
        organizationId: currentSession.organizationId,
        campusId: selectedCampusId,
        academicYearId: selectedAcademicYearId,
        name: periodData.name || 'New Period',
        shortName: periodData.shortName || 'NP',
        code: periodData.code || `PRD-${Date.now()}`,
        type: periodData.type || 'teaching',
        startTime: periodData.startTime || '08:00',
        endTime: periodData.endTime || '08:45',
        sequence: periodData.sequence || periods.length + 1,
        daysOfWeek: periodData.daysOfWeek || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        color: periodData.color || '#059669',
        description: periodData.description,
        status: periodData.status || 'active',
      },
      currentSession
    );
    showToast(`Created period ${periodData.name}`);
  };

  const handleUpdatePeriod = (id: string, periodData: Partial<TimetablePeriod>) => {
    timetableService.updatePeriod(id, periodData, currentSession);
    showToast('Updated period configuration.');
  };

  const handleDeletePeriod = (id: string) => {
    timetableService.deletePeriod(id, currentSession);
    showToast('Deleted academic period slot.');
  };

  const handleReorderPeriods = (orderedIds: string[]) => {
    timetableService.reorderPeriods(orderedIds, currentSession);
    showToast('Reordered period sequences.');
  };

  const handleCreateBreak = (breakData: Partial<TimetableBreak>) => {
    timetableService.createBreak(
      {
        organizationId: currentSession.organizationId,
        campusId: selectedCampusId,
        academicYearId: selectedAcademicYearId,
        name: breakData.name || 'New Break',
        shortName: breakData.shortName || 'Break',
        code: breakData.code || `BRK-${Date.now()}`,
        startTime: breakData.startTime || '12:00',
        endTime: breakData.endTime || '12:45',
        sequence: breakData.sequence || breaks.length + 1,
        applicableDays: breakData.applicableDays || ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        notes: breakData.notes,
        status: breakData.status || 'active',
      },
      currentSession
    );
    showToast(`Created break slot ${breakData.name}`);
  };

  const handleUpdateBreak = (id: string, breakData: Partial<TimetableBreak>) => {
    timetableService.updateBreak(id, breakData, currentSession);
    showToast('Updated intermission break slot.');
  };

  const handleDeleteBreak = (id: string) => {
    timetableService.deleteBreak(id, currentSession);
    showToast('Deleted intermission break slot.');
  };

  const handleCreateRoom = (roomData: Partial<RoomModel>) => {
    timetableService.createRoom(
      {
        organizationId: currentSession.organizationId,
        campusId: selectedCampusId,
        name: roomData.name || 'New Facility',
        roomNumber: roomData.roomNumber || '101',
        code: roomData.code || `RM-${Date.now()}`,
        building: roomData.building || 'Main Academic Hall',
        buildingId: roomData.buildingId || buildings[0]?.id || 'bld_main_1',
        floor: roomData.floor || 'Ground Floor',
        floorNumber: roomData.floorNumber ?? 0,
        capacity: roomData.capacity || 30,
        roomType: roomData.roomType || 'classroom',
        features: roomData.features || ['projector', 'wifi'],
        status: roomData.status || 'available',
        wingOrBlock: roomData.wingOrBlock,
        description: roomData.description,
      },
      currentSession
    );
    showToast(`Registered room ${roomData.name}`);
  };

  const handleUpdateRoom = (id: string, roomData: Partial<RoomModel>) => {
    timetableService.updateRoom(id, roomData, currentSession);
    showToast('Updated facility specifications.');
  };

  const handleDeleteRoom = (id: string) => {
    timetableService.deleteRoom(id, currentSession);
    showToast('Deleted facility record.');
  };

  const handleToggleRoomStatus = (id: string, currentStatus: string) => {
    if (currentStatus === 'available') {
      timetableService.archiveRoom(id, currentSession);
      showToast('Marked facility as Under Maintenance.');
    } else {
      timetableService.restoreRoom(id, currentSession);
      showToast('Marked facility as Available.');
    }
  };

  const handleUpdateRule = (id: string, updates: Partial<TimetableRuleModel>) => {
    timetableService.updateRule(id, updates, currentSession);
    showToast('Updated institutional collision rule.');
  };

  const handleResolveConflict = (id: string, notes: string) => {
    timetableService.resolveConflict(id, notes, currentSession);
    showToast('Marked conflict as resolved.');
  };

  const handleWaiveConflict = (id: string, reason: string) => {
    timetableService.waiveConflict(id, reason, currentSession);
    showToast('Granted policy exception waiver.');
  };

  const handleRunAudit = () => {
    const result = timetableService.runConflictAudit(
      currentSession.organizationId,
      selectedCampusId,
      currentSession
    );
    showToast(
      `Integrity audit completed: ${result.totalAudited} items scanned, ${result.newConflicts.length} new issues flagged.`
    );
  };

  const handlePublishVersion = (versionId: string) => {
    timetableService.publishVersion(versionId, currentSession);
    showToast('Master timetable version published and activated.');
  };

  const handleCreateVersion = (versionData: Partial<TimetableVersionModel>) => {
    timetableService.createVersion(
      {
        organizationId: currentSession.organizationId,
        campusId: selectedCampusId,
        academicYearId: selectedAcademicYearId,
        name: versionData.name || 'Draft Schedule',
        versionNumber: versionData.versionNumber || versions.length + 1,
        status: 'draft',
        academicTerm: 'Term 1 (Fall Semester)',
        effectiveFrom: '2026-09-01',
        effectiveTo: '2027-01-31',
        description: versionData.description,
        isLocked: false,
      },
      currentSession
    );
    showToast('Initialized new draft timetable version.');
  };

  const handleSaveSettings = (updated: Partial<TimetableSettingsModel>) => {
    timetableService.updateSettings(
      currentSession.organizationId,
      selectedCampusId,
      updated,
      currentSession
    );
    showToast('Saved timetable engine settings.');
  };

  const handleExportSchedule = () => {
    const exportData = {
      organizationId: currentSession.organizationId,
      campusId: selectedCampusId,
      academicYearId: selectedAcademicYearId,
      exportedAt: new Date().toISOString(),
      activeVersion: activeVersion?.name || 'Unpublished',
      workingDays,
      periods,
      breaks,
      rooms,
      bellSchedule,
      readinessScore: readiness.overallScore,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TheGreatGarden_Timetable_Foundation_${selectedCampusId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported timetable foundation structure to JSON.');
  };

  const totalSlotsCount = timetableService.getSlots({
    organizationId: currentSession.organizationId,
    campusId: selectedCampusId,
    academicYearId: selectedAcademicYearId,
  }).length;

  const pendingRequestsCount = teacherTimetableService
    .getRequests({ campusId: selectedCampusId, status: 'submitted' })
    .length;
  const pendingCoverageCount = teacherTimetableService
    .getSubstituteCoverageRecords(selectedCampusId, selectedAcademicYearId)
    .filter((r) => r.status === 'coverage_required').length;

  const tabs: { key: TimetableTabKey; label: string; icon: any; count?: number }[] = [
    { key: 'builder', label: 'Class Timetable Builder', icon: Layers, count: totalSlotsCount },
    { key: 'teacher_timetables', label: 'Teacher Timetables', icon: User },
    { key: 'teacher_workload', label: 'Faculty Workload', icon: BarChart3 },
    {
      key: 'teacher_availability',
      label: 'Teacher Availability',
      icon: Sliders,
      count: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
    },
    {
      key: 'substitute_coverage',
      label: 'Substitute Coverage',
      icon: UserCheck,
      count: pendingCoverageCount > 0 ? pendingCoverageCount : undefined,
    },
    { key: 'timetable_changes', label: 'Schedule Audit', icon: History },
    {
      key: 'conflicts',
      label: 'Conflict Center',
      icon: ShieldAlert,
      count: metrics.unresolvedConflictsCount,
    },
    { key: 'overview', label: 'Readiness & Timeline', icon: Sparkles },
    { key: 'working_days', label: 'Working Days', icon: Calendar, count: metrics.totalWorkingDays },
    { key: 'periods', label: 'Periods & Bell', icon: Clock, count: metrics.totalPeriods },
    { key: 'breaks', label: 'Breaks & Recess', icon: Coffee, count: metrics.totalBreaks },
    { key: 'rooms', label: 'Rooms & Facilities', icon: Building, count: metrics.totalRooms },
    { key: 'rules', label: 'Scheduling Rules', icon: ShieldCheck, count: rules.filter((r) => r.isActive).length },
    { key: 'templates_versions', label: 'Templates & Versions', icon: History, count: versions.length },
    { key: 'settings', label: 'Engine Settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-700" />
              Phase 10C Complete Timetable & Teacher Scheduling
            </span>
            {activeVersion && (
              <Badge variant="emerald" size="xs">
                Active: {activeVersion.name}
              </Badge>
            )}
            {metrics.blockingErrorsCount > 0 && (
              <Badge variant="rose" size="xs" className="flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> {metrics.blockingErrorsCount} Clash Error(s)
              </Badge>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-2 flex items-center gap-2">
            Class Timetable Builder & Scheduling Architecture
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Interactive weekly timetable builder for classes and sections with conflict avoidance, curriculum quota tracking, version diffing, and bell schedules.
          </p>
        </div>

        {/* Global Selectors & Export */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Campus Switcher */}
          <select
            value={selectedCampusId}
            onChange={(e) => setSelectedCampusId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
          >
            <option value="campus_main">Main Academic Campus</option>
            <option value="campus_north">North Junior Campus</option>
          </select>

          {/* Academic Year Switcher */}
          <select
            value={selectedAcademicYearId}
            onChange={(e) => setSelectedAcademicYearId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-emerald-600"
          >
            <option value="ay_2026_2027">2026–2027 Academic Year</option>
            <option value="ay_2025_2026">2025–2026 Academic Year</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportSchedule}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export Spec
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleRunAudit}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            Run Integrity Audit
          </Button>
        </div>
      </div>

      {/* Floating Action / Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 bg-slate-900 text-white text-xs font-semibold rounded-2xl shadow-2xl flex items-center gap-2.5 border border-slate-700 animate-in slide-in-from-bottom duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Primary Tab Navigation Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md font-extrabold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Tab Viewport */}
      <div>
        {activeTab === 'builder' && (
          <TimetableBuilderTab
            session={currentSession}
            campusId={selectedCampusId}
            academicYearId={selectedAcademicYearId}
            versions={versions}
            periods={periods}
            breaks={breaks}
            workingDays={workingDays}
            rooms={rooms}
            conflicts={conflicts}
            onReload={reloadData}
            showToast={showToast}
          />
        )}

        {activeTab === 'teacher_timetables' && (
          <TeacherTimetableTab
            campusId={selectedCampusId}
            academicYearId={selectedAcademicYearId}
            session={currentSession}
          />
        )}

        {activeTab === 'teacher_workload' && (
          <TeacherWorkloadTab
            campusId={selectedCampusId}
            academicYearId={selectedAcademicYearId}
            session={currentSession}
            onInspectTeacher={(teacherId) => {
              setActiveTab('teacher_timetables');
            }}
          />
        )}

        {activeTab === 'teacher_availability' && (
          <TeacherAvailabilityTab
            campusId={selectedCampusId}
            academicYearId={selectedAcademicYearId}
            session={currentSession}
          />
        )}

        {activeTab === 'substitute_coverage' && (
          <SubstituteCoverageTab
            campusId={selectedCampusId}
            academicYearId={selectedAcademicYearId}
            session={currentSession}
          />
        )}

        {activeTab === 'timetable_changes' && (
          <ScheduleChangesAuditTab
            campusId={selectedCampusId}
            academicYearId={selectedAcademicYearId}
            session={currentSession}
          />
        )}

        {activeTab === 'overview' && (
          <TimetableOverviewTab
            readiness={readiness}
            metrics={metrics}
            bellSchedule={bellSchedule}
            activeVersion={activeVersion}
            onNavigateTab={(tab) => setActiveTab(tab as TimetableTabKey)}
            onRunAudit={handleRunAudit}
            schoolStartTime={settings.defaultSchoolStartTime}
            schoolEndTime={settings.defaultSchoolEndTime}
          />
        )}

        {activeTab === 'working_days' && (
          <WorkingDaysTab
            workingDays={workingDays}
            onSaveDays={handleSaveWorkingDays}
            campusName={selectedCampusId === 'campus_main' ? 'Main Campus' : 'North Campus'}
          />
        )}

        {activeTab === 'periods' && (
          <PeriodsTab
            periods={periods}
            onCreatePeriod={handleCreatePeriod}
            onUpdatePeriod={handleUpdatePeriod}
            onDeletePeriod={handleDeletePeriod}
            onReorderPeriods={handleReorderPeriods}
          />
        )}

        {activeTab === 'breaks' && (
          <BreaksTab
            breaks={breaks}
            onCreateBreak={handleCreateBreak}
            onUpdateBreak={handleUpdateBreak}
            onDeleteBreak={handleDeleteBreak}
          />
        )}

        {activeTab === 'rooms' && (
          <RoomsTab
            rooms={rooms}
            buildings={buildings}
            floors={floors}
            onCreateRoom={handleCreateRoom}
            onUpdateRoom={handleUpdateRoom}
            onDeleteRoom={handleDeleteRoom}
            onToggleStatus={handleToggleRoomStatus}
          />
        )}

        {activeTab === 'rules' && (
          <RulesTab rules={rules} onUpdateRule={handleUpdateRule} />
        )}

        {activeTab === 'conflicts' && (
          <ConflictsTab
            conflicts={conflicts}
            onResolveConflict={handleResolveConflict}
            onWaiveConflict={handleWaiveConflict}
            onRunAudit={handleRunAudit}
          />
        )}

        {activeTab === 'templates_versions' && (
          <TemplatesVersionsTab
            templates={templates}
            versions={versions}
            onPublishVersion={handlePublishVersion}
            onCreateVersion={handleCreateVersion}
          />
        )}

        {activeTab === 'settings' && (
          <TimetableSettingsTab
            settings={settings}
            onSaveSettings={handleSaveSettings}
            campusName={selectedCampusId === 'campus_main' ? 'Main Campus' : 'North Campus'}
          />
        )}
      </div>
    </div>
  );
};
