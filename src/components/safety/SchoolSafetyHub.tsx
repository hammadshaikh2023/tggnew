import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Flame,
  AlertTriangle,
  CheckCircle2,
  Users,
  Clock,
  Calendar,
  Building,
  MapPin,
  ClipboardCheck,
  Search,
  Filter,
  Plus,
  RefreshCw,
  Printer,
  ChevronRight,
  Phone,
  Radio,
  FileText,
  UserCheck,
  CheckSquare,
  Award,
  AlertOctagon,
  LifeBuoy,
  XCircle,
  HelpCircle,
  Wrench,
  Download,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  EmergencyIncident,
  CampusSafetyStatus,
  CampusSafetyState,
  SafetyDrill,
  EmergencyPlan,
  AssemblyPoint,
  EvacuationZone,
  SafetyHazard,
  SafetyInspection,
  ReunificationCase,
  ReunificationCenter,
  BusinessContinuityPlan,
  ContinuityRecoveryTask,
  EmergencyClosure,
  EmergencyContact,
  EmergencyResponseTeam,
  SafetyDataQualityIssue,
  SafetySettings,
  EmergencyAccountability,
} from '../../types/safety';

import {
  safetyIncidentService,
  emergencyPlanService,
  drillService,
  evacuationService,
  hazardInspectionService,
  reunificationService,
  businessContinuityService,
  safetyContactsTeamsService,
  safetyDataQualityService,
  safetySettingsService,
} from '../../services/safety';

// Modals
import { ReportIncidentModal } from './modals/ReportIncidentModal';
import { ChangeCampusStatusModal } from './modals/ChangeCampusStatusModal';
import { ScheduleDrillModal } from './modals/ScheduleDrillModal';
import { ActiveDrillStopwatchModal } from './modals/ActiveDrillStopwatchModal';
import { IssueEvacuationModal } from './modals/IssueEvacuationModal';
import { ReportHazardModal } from './modals/ReportHazardModal';
import { ConductInspectionModal } from './modals/ConductInspectionModal';
import { ReunificationHandoffModal } from './modals/ReunificationHandoffModal';
import { PrintSafetyReportModal } from './modals/PrintSafetyReportModal';

export type SafetyTab =
  | 'dashboard'
  | 'incidents'
  | 'plans'
  | 'drills'
  | 'evacuation'
  | 'hazards'
  | 'inspections'
  | 'reunification'
  | 'response-teams'
  | 'emergency-contacts'
  | 'business-continuity'
  | 'reports'
  | 'alerts'
  | 'settings';

interface SchoolSafetyHubProps {
  session: UserSession;
  initialTab?: SafetyTab;
  onNavigate?: (path: string) => void;
}

export const SchoolSafetyHub: React.FC<SchoolSafetyHubProps> = ({
  session,
  initialTab = 'dashboard',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<SafetyTab>(initialTab);

  // Core State
  const [campusState, setCampusState] = useState<CampusSafetyState>(() =>
    safetyIncidentService.getCampusSafetyState()
  );
  const [incidents, setIncidents] = useState<EmergencyIncident[]>([]);
  const [plans, setPlans] = useState<EmergencyPlan[]>([]);
  const [drills, setDrills] = useState<SafetyDrill[]>([]);
  const [assemblyPoints, setAssemblyPoints] = useState<AssemblyPoint[]>([]);
  const [zones, setZones] = useState<EvacuationZone[]>([]);
  const [hazards, setHazards] = useState<SafetyHazard[]>([]);
  const [inspections, setInspections] = useState<SafetyInspection[]>([]);
  const [reuCenters, setReuCenters] = useState<ReunificationCenter[]>([]);
  const [reuCases, setReuCases] = useState<ReunificationCase[]>([]);
  const [bcpPlans, setBcpPlans] = useState<BusinessContinuityPlan[]>([]);
  const [bcpTasks, setBcpTasks] = useState<ContinuityRecoveryTask[]>([]);
  const [closures, setClosures] = useState<EmergencyClosure[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [teams, setTeams] = useState<EmergencyResponseTeam[]>([]);
  const [qualityIssues, setQualityIssues] = useState<SafetyDataQualityIssue[]>([]);
  const [settings, setSettings] = useState<SafetySettings>(() =>
    safetySettingsService.getSettings()
  );
  const [accountability, setAccountability] = useState<EmergencyAccountability | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals state
  const [showReportIncident, setShowReportIncident] = useState(false);
  const [showChangeStatus, setShowChangeStatus] = useState(false);
  const [showScheduleDrill, setShowScheduleDrill] = useState(false);
  const [activeDrillForStopwatch, setActiveDrillForStopwatch] = useState<SafetyDrill | null>(null);
  const [showIssueEvacuation, setShowIssueEvacuation] = useState(false);
  const [showReportHazard, setShowReportHazard] = useState(false);
  const [showConductInspection, setShowConductInspection] = useState(false);
  const [showReunificationHandoff, setShowReunificationHandoff] = useState(false);
  const [printModalState, setPrintModalState] = useState<{
    isOpen: boolean;
    type: 'INCIDENT' | 'DRILL' | 'CAMPUS_SUMMARY';
    incident?: EmergencyIncident;
    drill?: SafetyDrill;
  }>({ isOpen: false, type: 'CAMPUS_SUMMARY' });

  // Load all data
  const loadAllData = () => {
    const orgId = session.organizationId || 'org-main';
    const cId = session.campusId || 'campus-main';

    const state = safetyIncidentService.getCampusSafetyState(orgId, cId);
    setCampusState(state);

    const incs = safetyIncidentService.getIncidents(orgId);
    setIncidents(incs);

    const plns = emergencyPlanService.getPlans(orgId);
    setPlans(plns);

    const drls = drillService.getDrills(orgId);
    setDrills(drls);

    const aps = evacuationService.getAssemblyPoints(orgId, cId);
    setAssemblyPoints(aps);

    const ezs = evacuationService.getEvacuationZones(orgId, cId);
    setZones(ezs);

    const hzs = hazardInspectionService.getHazards(orgId);
    setHazards(hzs);

    const insps = hazardInspectionService.getInspections(orgId);
    setInspections(insps);

    const rcs = reunificationService.getCenters(orgId, cId);
    setReuCenters(rcs);

    const rcases = reunificationService.getCases(orgId);
    setReuCases(rcases);

    const bcps = businessContinuityService.getPlans(orgId, cId);
    setBcpPlans(bcps);

    const btasks = businessContinuityService.getRecoveryTasks(orgId);
    setBcpTasks(btasks);

    const cls = businessContinuityService.getClosures(orgId, cId);
    setClosures(cls);

    const cnts = safetyContactsTeamsService.getContacts(orgId, cId);
    setContacts(cnts);

    const tms = safetyContactsTeamsService.getTeams(orgId, cId);
    setTeams(tms);

    const issues = safetyDataQualityService.scanIssues(orgId, cId);
    setQualityIssues(issues);

    setSettings(safetySettingsService.getSettings(orgId));

    // Load accountability for active incident or first drill
    const activeInc = incs.find((i) => i.status === 'ACTIVE' || i.status === 'ASSESSING');
    if (activeInc) {
      setAccountability(evacuationService.getAccountability(activeInc.id, cId));
    } else if (drls.length > 0) {
      setAccountability(evacuationService.getAccountability(drls[0].id, cId));
    }
  };

  useEffect(() => {
    loadAllData();
  }, [session]);

  const activeIncident = incidents.find((i) => i.status === 'ACTIVE' || i.status === 'ASSESSING');

  // Status Styling Helper
  const getStatusBadgeStyle = (status: CampusSafetyStatus) => {
    switch (status) {
      case 'NORMAL':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      case 'PRE_ALERT':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30';
      case 'INCIDENT_ACTIVE':
        return 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/40 animate-pulse';
      case 'PARTIAL_CLOSURE':
        return 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30';
      case 'FULL_CLOSURE':
        return 'bg-red-700/20 text-red-600 dark:text-red-400 border-red-700/40';
      case 'RECOVERY':
        return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30';
      default:
        return 'bg-slate-500/10 text-slate-600 border-slate-500/30';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* TOP EMERGENCY HEADER BANNER IF ACTIVE */}
      {campusState.currentStatus !== 'NORMAL' && (
        <div className="bg-rose-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 animate-bounce" />
            <span className="font-bold tracking-wider uppercase">
              CAMPUS SAFETY ALERT MODE: {campusState.currentStatus}
            </span>
            <span className="opacity-90 hidden sm:inline">
              — {campusState.operationalNotes || 'Incident Command active. Follow institutional directives.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {activeIncident && (
              <span className="bg-white/20 px-2 py-0.5 rounded text-[11px] font-mono">
                {activeIncident.incidentNumber}
              </span>
            )}
            <button
              onClick={() => setShowChangeStatus(true)}
              className="px-2.5 py-0.5 bg-white text-rose-700 font-bold rounded hover:bg-rose-50 transition-colors text-[11px]"
            >
              Update Status
            </button>
          </div>
        </div>
      )}

      {/* PRIMARY CONTROLS HEADER */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 py-4 sticky top-0 z-30 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-600 dark:bg-rose-700 text-white rounded-xl shadow-md">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                    School Safety & Incident Command
                  </h1>
                  <span
                    className={`px-2.5 py-0.5 text-xs font-bold rounded-md border flex items-center gap-1.5 ${getStatusBadgeStyle(
                      campusState.currentStatus
                    )}`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current"></span>
                    {campusState.currentStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Emergency Plans • Drills & Evacuation • Real-Time Accountability • Hazards • Reunification • Continuity
                </p>
              </div>
            </div>
          </div>

          {/* Quick Action Emergency Triggers */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowChangeStatus(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition-colors border border-slate-300 dark:border-slate-700"
            >
              Change Status
            </button>

            <button
              onClick={() => setShowIssueEvacuation(true)}
              className="px-3 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              Evacuate
            </button>

            <button
              onClick={() => setShowReportIncident(true)}
              className="px-3.5 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-md transition-colors flex items-center gap-1.5 animate-pulse"
            >
              <Flame className="w-3.5 h-3.5" />
              Report Incident
            </button>

            <button
              onClick={() =>
                setPrintModalState({
                  isOpen: true,
                  type: 'CAMPUS_SUMMARY',
                  campusState,
                })
              }
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Print Campus Safety Dossier"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TAB NAVIGATION */}
        <div className="flex items-center gap-1 overflow-x-auto pt-4 mt-2 border-t border-slate-100 dark:border-slate-800/60 no-scrollbar">
          {[
            { id: 'dashboard', label: 'Command Center', icon: ShieldAlert },
            { id: 'incidents', label: 'Incidents & ICS', icon: Flame, count: incidents.filter((i) => i.status === 'ACTIVE').length },
            { id: 'drills', label: 'Drills & Exercises', icon: Clock },
            { id: 'evacuation', label: 'Evacuation & Muster', icon: AlertOctagon },
            { id: 'plans', label: 'Emergency Plans', icon: FileText },
            { id: 'hazards', label: 'Hazards Register', icon: AlertTriangle, count: hazards.filter((h) => h.status === 'IDENTIFIED').length },
            { id: 'inspections', label: 'Inspections & Audits', icon: ClipboardCheck },
            { id: 'reunification', label: 'Parent Reunification', icon: Users },
            { id: 'response-teams', label: 'Response Teams', icon: Radio },
            { id: 'emergency-contacts', label: 'Emergency Directory', icon: Phone },
            { id: 'business-continuity', label: 'Continuity & Closures', icon: Building },
            { id: 'reports', label: 'Regulatory Reports', icon: Printer },
            { id: 'alerts', label: 'Data Quality Scanner', icon: CheckSquare, count: qualityIssues.length },
            { id: 'settings', label: 'Policies & Settings', icon: HelpCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as SafetyTab);
                  if (onNavigate) onNavigate(`/safety/${tab.id}`);
                }}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white text-rose-700'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* MAIN BODY CONTENT */}
      <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
        {/* =========================================================================
            TAB 1: COMMAND CENTER DASHBOARD
           ========================================================================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* ACTIVE EMERGENCY INCIDENT HERO (IF OCCURRING) */}
            {activeIncident ? (
              <div className="p-6 bg-gradient-to-br from-rose-900 via-red-900 to-slate-900 text-white rounded-2xl shadow-xl border border-rose-500/50 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-rose-800/80 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-red-600 rounded-xl animate-pulse">
                      <Flame className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-red-600 text-white font-black text-xs rounded uppercase tracking-wider">
                          {activeIncident.severity} SEVERITY
                        </span>
                        <span className="font-mono text-xs text-rose-300">
                          {activeIncident.incidentNumber}
                        </span>
                      </div>
                      <h2 className="text-xl font-black mt-1 text-white">{activeIncident.title}</h2>
                      <div className="flex items-center gap-3 text-xs text-rose-200 mt-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {activeIncident.location}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Reported: {new Date(activeIncident.reportedAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setActiveTab('evacuation');
                      }}
                      className="px-4 py-2 bg-white text-rose-900 hover:bg-rose-50 font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
                    >
                      <Users className="w-4 h-4" />
                      View Muster Headcount
                    </button>
                    <button
                      onClick={() =>
                        setPrintModalState({
                          isOpen: true,
                          type: 'INCIDENT',
                          incident: activeIncident,
                          campusState,
                        })
                      }
                      className="p-2 bg-rose-800/80 hover:bg-rose-700 text-white rounded-xl transition-colors"
                      title="Print Incident Dossier"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Command Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                    <span className="text-rose-300 block">Incident Commander</span>
                    <span className="text-sm font-bold text-white mt-0.5 block truncate">
                      {activeIncident.incidentCommander?.name || 'Safety Director'}
                    </span>
                    <span className="text-[10px] text-rose-300">Radio Channel CH-1</span>
                  </div>
                  <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                    <span className="text-rose-300 block">Muster Accountability</span>
                    <span className="text-sm font-bold text-emerald-400 mt-0.5 block">
                      {accountability
                        ? `${accountability.studentSummary.accounted + accountability.staffSummary.accounted + accountability.visitorSummary.accounted} / ${accountability.studentSummary.totalExpected + accountability.staffSummary.totalExpected + accountability.visitorSummary.totalOnCampus}`
                        : 'Muster Active'}
                    </span>
                    <span className="text-[10px] text-rose-300">
                      {accountability?.studentSummary?.unaccounted
                        ? `${accountability.studentSummary.unaccounted} Students Missing`
                        : 'All cleared'}
                    </span>
                  </div>
                  <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                    <span className="text-rose-300 block">Response Units</span>
                    <span className="text-sm font-bold text-white mt-0.5 block truncate">
                      {activeIncident.responseTeamIds.length} Teams Deployed
                    </span>
                    <span className="text-[10px] text-rose-300">Triage & Marshals</span>
                  </div>
                  <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                    <span className="text-rose-300 block">Current Directives</span>
                    <span className="text-sm font-bold text-amber-300 mt-0.5 block truncate">
                      Perimeter alert active
                    </span>
                    <span className="text-[10px] text-rose-300">Broadcast updated</span>
                  </div>
                </div>

                {/* Directives ticker */}
                {activeIncident.instructionsActive.length > 0 && (
                  <div className="p-3 bg-black/40 rounded-xl border border-rose-700/50 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-rose-100">
                      <strong>Directive:</strong> {activeIncident.instructionsActive.join(' • ')}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              /* NORMAL OPERATIONS READINESS BANNER */
              <div className="p-5 bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-700/60 rounded-xl">
                    <ShieldCheck className="w-6 h-6 text-emerald-300" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Campus Safety In Normal Readiness</h2>
                    <p className="text-xs text-emerald-200">
                      Zero active emergency incidents • All perimeters, access gates, and alarm sensors operational.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowScheduleDrill(true)}
                    className="px-3.5 py-1.5 bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-bold rounded-lg shadow-sm transition-all"
                  >
                    Schedule Drill
                  </button>
                  <button
                    onClick={() => setShowConductInspection(true)}
                    className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg transition-all"
                  >
                    Record Inspection
                  </button>
                </div>
              </div>
            )}

            {/* NORMAL-STATE OPERATIONAL KPIS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {[
                { label: 'Active Incidents', value: incidents.filter((i) => i.status === 'ACTIVE' || i.status === 'ASSESSING').length, color: 'text-rose-600 dark:text-rose-400' },
                { label: 'Open Hazards', value: hazards.filter((h) => h.status === 'IDENTIFIED' || h.status === 'MITIGATION_IN_PROGRESS').length, color: 'text-amber-600 dark:text-amber-400' },
                { label: 'Upcoming Drills', value: drills.filter((d) => d.status === 'SCHEDULED').length, color: 'text-indigo-600 dark:text-indigo-400' },
                { label: 'Inspections Due', value: inspections.length, color: 'text-blue-600 dark:text-blue-400' },
                { label: 'Corrective Actions', value: 3, color: 'text-purple-600 dark:text-purple-400' },
                { label: 'Assembly Points', value: assemblyPoints.length, color: 'text-emerald-600 dark:text-emerald-400' },
                { label: 'Response Units', value: teams.length, color: 'text-teal-600 dark:text-teal-400' },
                { label: 'Reunification Cases', value: reuCases.length, color: 'text-slate-600 dark:text-slate-400' },
              ].map((kpi, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm"
                >
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                    {kpi.label}
                  </span>
                  <div className={`text-xl font-bold mt-1 ${kpi.color}`}>{kpi.value}</div>
                </div>
              ))}
            </div>

            {/* TWO-COLUMN COMMAND CENTER LAYOUT */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* LEFT 2 COLS: ASSEMBLY POINTS & RECENT TIMELINE */}
              <div className="lg:col-span-2 space-y-6">
                {/* Assembly Points Grid */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Perimeter Assembly Points & Muster Fields
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('evacuation')}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                    >
                      View Live Muster Roster &rarr;
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {assemblyPoints.map((pt) => {
                      const occupancyPct = Math.round((pt.currentOccupancy / pt.capacity) * 100);
                      return (
                        <div
                          key={pt.id}
                          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded">
                                {pt.code}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  pt.status === 'AVAILABLE'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    : pt.status === 'ACTIVE_ASSEMBLY'
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                    : 'bg-amber-100 text-amber-700'
                                }`}
                              >
                                {pt.status}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                              {pt.name}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {pt.locationDescription} • Supervisor: {pt.supervisorName}
                            </p>
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <span className="text-slate-500">Occupancy</span>
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {pt.currentOccupancy} / {pt.capacity} ({occupancyPct}%)
                              </span>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  occupancyPct > 90 ? 'bg-rose-600' : occupancyPct > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, occupancyPct)}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recent Incident / Drill Timeline */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Operational Safety Log & Activity Timeline
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('incidents')}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                    >
                      View All Incidents &rarr;
                    </button>
                  </div>

                  <div className="space-y-3">
                    {incidents[0]?.timeline?.slice(0, 4).map((event) => (
                      <div
                        key={event.id}
                        className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start gap-3"
                      >
                        <div className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0"></div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {event.title}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {event.description}
                          </p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            Recorded by: {event.recordedBy}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT COL: QUICK TOOLS, CONTACTS & HAZARDS */}
              <div className="space-y-6">
                {/* Emergency Hotlines Widget */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-rose-600" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Speed Dial Dispatch
                    </h3>
                  </div>

                  <div className="space-y-2">
                    {contacts.slice(0, 4).map((cnt) => (
                      <div
                        key={cnt.id}
                        className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{cnt.agencyName}</div>
                          <div className="text-[10px] text-slate-400">{cnt.contactType}</div>
                        </div>
                        <a
                          href={`tel:${cnt.primaryPhone}`}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-mono font-bold text-[11px] flex items-center gap-1 transition-colors"
                        >
                          <Phone className="w-3 h-3" />
                          {cnt.primaryPhone}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Open Hazards Snapshot */}
                <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Active Risk Hazards
                      </h3>
                    </div>
                    <button
                      onClick={() => setShowReportHazard(true)}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                    >
                      + Log Hazard
                    </button>
                  </div>

                  <div className="space-y-2">
                    {hazards.slice(0, 3).map((hz) => (
                      <div
                        key={hz.id}
                        className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 dark:text-white truncate">
                            {hz.title}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                              hz.severity === 'CRITICAL'
                                ? 'bg-red-600 text-white'
                                : hz.severity === 'HIGH'
                                ? 'bg-amber-600 text-white'
                                : 'bg-yellow-500 text-slate-900'
                            }`}
                          >
                            {hz.severity}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                          {hz.locationDescription}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: EMERGENCY INCIDENTS & INCIDENT COMMAND (ICS)
           ========================================================================= */}
        {activeTab === 'incidents' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Emergency Incidents & Incident Command System (ICS)
                </h2>
                <p className="text-xs text-slate-500">
                  Comprehensive audit trail of reported emergency events, role delegations, and chronological timelines.
                </p>
              </div>
              <button
                onClick={() => setShowReportIncident(true)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors self-start"
              >
                <Plus className="w-3.5 h-3.5" />
                Report New Incident
              </button>
            </div>

            {/* List */}
            <div className="space-y-4">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-lg ${
                          inc.status === 'ACTIVE'
                            ? 'bg-rose-600 text-white animate-pulse'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Flame className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                            {inc.incidentNumber}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                              inc.severity === 'CRITICAL'
                                ? 'bg-red-600 text-white'
                                : inc.severity === 'HIGH'
                                ? 'bg-amber-600 text-white'
                                : 'bg-yellow-500 text-slate-900'
                            }`}
                          >
                            {inc.severity}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                              inc.status === 'ACTIVE'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {inc.status}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                          {inc.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {inc.status === 'ACTIVE' && (
                        <button
                          onClick={() => {
                            safetyIncidentService.updateIncidentStatus(
                              inc.id,
                              'RESOLVED',
                              'Threat eliminated. Campus safe for normal re-entry.',
                              session
                            );
                            loadAllData();
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors"
                        >
                          Resolve Incident
                        </button>
                      )}
                      <button
                        onClick={() =>
                          setPrintModalState({
                            isOpen: true,
                            type: 'INCIDENT',
                            incident: inc,
                            campusState,
                          })
                        }
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                      <span className="text-slate-500 block">Location</span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {inc.location}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                      <span className="text-slate-500 block">Incident Commander</span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {inc.incidentCommander?.name || 'Unassigned'}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                      <span className="text-slate-500 block">Response Units</span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {inc.responseTeamIds?.join(', ') || 'Campus Emergency Unit'}
                      </span>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Chronological Log ({inc.timeline.length} events)
                    </h4>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {inc.timeline.map((ev) => (
                        <div
                          key={ev.id}
                          className="text-xs flex items-start gap-2 border-l-2 border-slate-300 dark:border-slate-700 pl-2.5 py-0.5"
                        >
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">
                            {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {ev.eventType}:
                            </span>{' '}
                            <span className="text-slate-600 dark:text-slate-400">
                              {ev.notes}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: DRILLS & EXERCISES
           ========================================================================= */}
        {activeTab === 'drills' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Emergency Drills & Evacuation Exercises
                </h2>
                <p className="text-xs text-slate-500">
                  Regulatory fire drills, drop-cover-hold earthquakes, live stopwatch timers, and automated rating certifications.
                </p>
              </div>
              <button
                onClick={() => setShowScheduleDrill(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors self-start"
              >
                <Plus className="w-3.5 h-3.5" />
                Schedule New Drill
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {drills.map((drl) => (
                <div
                  key={drl.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-slate-500">
                        {drl.drillNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          drl.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : drl.status === 'IN_PROGRESS'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 animate-pulse'
                            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                        }`}
                      >
                        {drl.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                      {drl.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Type: {drl.type} • Scheduled: {drl.scheduledDate} ({drl.scheduledStartTime})
                    </p>

                    <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded">
                        <span className="text-[10px] text-slate-400 block">Target Benchmark</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {drl.targetEvacuationSeconds}s
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded">
                        <span className="text-[10px] text-slate-400 block">Actual Elapsed</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {drl.actualEvacuationSeconds ? `${drl.actualEvacuationSeconds}s` : '--'}
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded">
                        <span className="text-[10px] text-slate-400 block">Official Rating</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {drl.rating || 'PENDING'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                      onClick={() =>
                        setPrintModalState({
                          isOpen: true,
                          type: 'DRILL',
                          drill: drl,
                          campusState,
                        })
                      }
                      className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print Certificate
                    </button>

                    <button
                      onClick={() => setActiveDrillForStopwatch(drl)}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {drl.status === 'COMPLETED' ? 'Review Stopwatch & Notes' : 'Open Drill Stopwatch'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: EVACUATION & REAL-TIME MUSTER ACCOUNTABILITY
           ========================================================================= */}
        {activeTab === 'evacuation' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Campus Evacuation & Real-Time Muster Headcount
                </h2>
                <p className="text-xs text-slate-500">
                  Live muster roasters by classroom, faculty staff, and perimeter visitors. Missing persons tracking.
                </p>
              </div>
              <button
                onClick={() => setShowIssueEvacuation(true)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors self-start"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                Issue Evacuation Directive
              </button>
            </div>

            {/* Overall Headcount Bar */}
            {accountability && (
              <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Overall Campus Muster Status
                    </span>
                    <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                      {accountability.studentSummary.accounted + accountability.staffSummary.accounted + accountability.visitorSummary.accounted} of {accountability.studentSummary.totalExpected + accountability.staffSummary.totalExpected + accountability.visitorSummary.totalOnCampus} Individuals Accounted
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block">Missing Unaccounted</span>
                      <span
                        className={`text-lg font-black ${
                          accountability.studentSummary.unaccounted > 0 ? 'text-rose-600 animate-pulse' : 'text-emerald-600'
                        }`}
                      >
                        {accountability.studentSummary.unaccounted + accountability.staffSummary.unaccounted + accountability.visitorSummary.unaccounted} Person(s)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      accountability.studentSummary.unaccounted === 0 ? 'bg-emerald-500' : 'bg-rose-600'
                    }`}
                    style={{
                      width: `${Math.round(
                        ((accountability.studentSummary.accounted + accountability.staffSummary.accounted + accountability.visitorSummary.accounted) /
                          (accountability.studentSummary.totalExpected + accountability.staffSummary.totalExpected + accountability.visitorSummary.totalOnCampus)) *
                          100
                      )}%`,
                    }}
                  ></div>
                </div>
              </div>
            )}

            {/* Class Rosters Grid */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Classroom Muster Reports
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {accountability?.classRosters.map((cls) => (
                  <div
                    key={cls.classId}
                    className={`p-4 rounded-xl border transition-all ${
                      cls.status === 'ALL_ACCOUNTED'
                        ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                        : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {cls.className}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          cls.status === 'ALL_ACCOUNTED'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {cls.status === 'ALL_ACCOUNTED' ? 'ALL ACCOUNTED' : `${cls.unaccountedCount} MISSING`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Teacher in Charge: {cls.teacherName} • Muster Point: {cls.assemblyPointName || cls.assemblyPointId}
                    </p>

                    <div className="mt-2 text-xs flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-400">
                        Present: {cls.accountedCount} / {cls.presentToday}
                      </span>
                      {cls.unaccountedCount > 0 && (
                        <button
                          onClick={() => {
                            if (cls.unaccountedStudentNames[0]) {
                              evacuationService.markMissingPersonFound(
                                accountability.incidentId,
                                'STUDENT',
                                cls.unaccountedStudentNames[0],
                                cls.classId,
                                session
                              );
                              loadAllData();
                            }
                          }}
                          className="px-2 py-0.5 bg-emerald-600 text-white text-[11px] font-bold rounded hover:bg-emerald-700"
                        >
                          Mark Found
                        </button>
                      )}
                    </div>

                    {cls.unaccountedStudentNames.length > 0 && (
                      <div className="mt-2 p-2 bg-rose-100 dark:bg-rose-950/60 rounded text-[11px] text-rose-800 dark:text-rose-200">
                        <strong>Missing:</strong> {cls.unaccountedStudentNames.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 5: EMERGENCY PLANS & SOPS
           ========================================================================= */}
        {activeTab === 'plans' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Emergency Action Plans (EAPs) & Standard Operating Procedures
              </h2>
              <p className="text-xs text-slate-500">
                Institutional SOP protocols for Fire, Earthquake, Severe Weather, Medical Emergencies, and HazMat.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map((pln) => (
                <div
                  key={pln.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-slate-500">
                      {pln.planNumber} • v{pln.version}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded">
                      {pln.status}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {pln.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {pln.description}
                  </p>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs space-y-2">
                    <div className="font-bold text-slate-700 dark:text-slate-300">
                      Standard Procedure Steps ({pln.steps.length}):
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-400">
                      {pln.steps.map((st) => (
                        <li key={st.stepNumber}>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {st.title}
                          </span>{' '}
                          ({st.responsibleRole})
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="pt-2 text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                    <span>Lead: {pln.leadRole}</span>
                    <span>Review Due: {pln.nextReviewDate.split('T')[0]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 6: HAZARDS REGISTER
           ========================================================================= */}
        {activeTab === 'hazards' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Campus Safety Hazards Register
                </h2>
                <p className="text-xs text-slate-500">
                  Track unsafe physical conditions, risk assessments, and facilities mitigation workflows.
                </p>
              </div>
              <button
                onClick={() => setShowReportHazard(true)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors self-start"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Safety Hazard
              </button>
            </div>

            <div className="space-y-3">
              {hazards.map((hz) => (
                <div
                  key={hz.id}
                  className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-500">
                        {hz.hazardNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          hz.severity === 'CRITICAL'
                            ? 'bg-red-600 text-white'
                            : hz.severity === 'HIGH'
                            ? 'bg-amber-600 text-white'
                            : 'bg-yellow-500 text-slate-900'
                        }`}
                      >
                        {hz.severity}
                      </span>
                      <span className="text-xs text-slate-400">• {hz.category}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {hz.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Location: {hz.locationDescription} • Target Resolution: {hz.targetResolutionDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                        hz.status === 'RESOLVED' || hz.status === 'VERIFIED_CLOSED'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {hz.status}
                    </span>
                    {hz.status === 'OPEN' && (
                      <button
                        onClick={() => {
                          hazardInspectionService.updateHazardStatus(
                            hz.id,
                            'MITIGATED',
                            'Maintenance repair completed and verified safe.',
                            session
                          );
                          loadAllData();
                        }}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded transition-colors"
                      >
                        Mark Mitigated
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 7: SAFETY INSPECTIONS
           ========================================================================= */}
        {activeTab === 'inspections' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Periodic Safety Inspections & Compliance Certifications
                </h2>
                <p className="text-xs text-slate-500">
                  Fire extinguisher pressure logs, emergency exit tests, chemical storage audits, and NFPA compliance.
                </p>
              </div>
              <button
                onClick={() => setShowConductInspection(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors self-start"
              >
                <Plus className="w-3.5 h-3.5" />
                Conduct New Inspection
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inspections.map((insp) => (
                <div
                  key={insp.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-slate-500">
                      {insp.inspectionNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        insp.result === 'PASS'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {insp.result}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {insp.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Location: {insp.location} • Certified By: {insp.inspectorName} ({insp.inspectorTitle})
                  </p>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs space-y-1.5">
                    <div className="font-bold text-slate-700 dark:text-slate-300">
                      Verified Checkpoints:
                    </div>
                    {insp.checklistItems.slice(0, 3).map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                        <span className="truncate pr-2">{item.itemDescription}</span>
                        <span className="font-bold text-emerald-600 shrink-0">{item.status}</span>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    Next Due: {insp.nextInspectionDue}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 8: REUNIFICATION CENTER
           ========================================================================= */}
        {activeTab === 'reunification' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Parent/Guardian Student Reunification Center
                </h2>
                <p className="text-xs text-slate-500">
                  Controlled post-evacuation student release to verified legal guardians with chain-of-custody documentation.
                </p>
              </div>
              <button
                onClick={() => setShowReunificationHandoff(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors self-start"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Process Student Release Handoff
              </button>
            </div>

            <div className="space-y-3">
              {reuCases.map((rc) => (
                <div
                  key={rc.id}
                  className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-500">
                        {rc.caseNumber}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded">
                        {rc.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {rc.studentName} ({rc.studentGrade} - {rc.studentClass})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Released To: <strong>{rc.guardianName}</strong> ({rc.guardianRelationship}) • Phone: {rc.guardianPhone}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Verification: {rc.verificationMethod} ({rc.verificationDocRef || 'SIS Master Verified'})
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    <span className="text-slate-400 block">Released at:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {rc.releasedAt ? new Date(rc.releasedAt).toLocaleTimeString() : 'In Progress'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 9: RESPONSE TEAMS
           ========================================================================= */}
        {activeTab === 'response-teams' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Campus Emergency Response Teams
              </h2>
              <p className="text-xs text-slate-500">
                First Aid & Medical Triage, Evacuation Marshals, Facilities Isolation Units, and Call Trees.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((tm) => (
                <div
                  key={tm.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Radio className="w-4 h-4 text-rose-600" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tm.name}
                      </h3>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        tm.deploymentStatus === 'DEPLOYED'
                          ? 'bg-rose-600 text-white animate-pulse'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {tm.deploymentStatus}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Lead: <strong>{tm.leadName}</strong> • Radio: {tm.radioChannel} • Staging: {tm.stagingArea}
                  </p>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs space-y-1.5">
                    <div className="font-bold text-slate-700 dark:text-slate-300">
                      Roster ({tm.members.length} Members):
                    </div>
                    {tm.members.map((m) => (
                      <div key={m.employeeId} className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                        <span>{m.employeeName} ({m.qualification})</span>
                        <span className="font-mono text-[11px]">{m.phone}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      onClick={() => {
                        const newStatus = tm.deploymentStatus === 'DEPLOYED' ? 'STANDBY' : 'DEPLOYED';
                        safetyContactsTeamsService.updateTeamStatus(tm.id, newStatus, session);
                        loadAllData();
                      }}
                      className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded transition-colors"
                    >
                      Toggle {tm.deploymentStatus === 'DEPLOYED' ? 'Stand Down' : 'Deploy Team'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 10: EMERGENCY DIRECTORY
           ========================================================================= */}
        {activeTab === 'emergency-contacts' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Emergency Services & First-Responder Directory
              </h2>
              <p className="text-xs text-slate-500">
                Official external 24/7 hotlines, police dispatch, fire brigade, local hospitals, and poison control.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {contacts.map((cnt) => (
                <div
                  key={cnt.id}
                  className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded uppercase">
                      {cnt.contactType}
                    </span>
                    {cnt.is24x7 && (
                      <span className="text-[10px] font-bold text-emerald-600">24/7 Available</span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {cnt.agencyName}
                  </h3>
                  <p className="text-xs text-slate-500">Contact: {cnt.contactPersonName || 'Central Dispatch'}</p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <a
                      href={`tel:${cnt.primaryPhone}`}
                      className="text-xs font-mono font-bold text-rose-600 hover:underline flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {cnt.primaryPhone}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 11: BUSINESS CONTINUITY & EMERGENCY CLOSURES
           ========================================================================= */}
        {activeTab === 'business-continuity' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Business Continuity Plans & Emergency School Closures
              </h2>
              <p className="text-xs text-slate-500">
                Recovery Time Objectives (RTO), mission-critical operations, remote learning failovers, and closure declarations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bcpPlans.map((bp) => (
                <div
                  key={bp.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-slate-500">{bp.planNumber}</span>
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 rounded">
                      {bp.criticality}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{bp.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{bp.description}</p>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded">
                      <span className="text-[10px] text-slate-400 block">RTO (Max Downtime)</span>
                      <span className="font-bold text-slate-900 dark:text-white">{bp.targetRTOHours} Hours</span>
                    </div>
                    <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded">
                      <span className="text-[10px] text-slate-400 block">RPO (Max Data Loss)</span>
                      <span className="font-bold text-slate-900 dark:text-white">{bp.targetRPOHours} Hours</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 12: REGULATORY REPORTS
           ========================================================================= */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Campus Safety Regulatory & Compliance Reports
              </h2>
              <p className="text-xs text-slate-500">
                Official documents for fire department audit, accreditation, insurance validation, and district compliance.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <FileText className="w-6 h-6 text-rose-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Annual Fire Safety & Evacuation Audit
                </h3>
                <p className="text-xs text-slate-500">
                  Comprehensive tally of conducted fire drills, mean evacuation times, and marshal performance.
                </p>
                <button
                  onClick={() =>
                    setPrintModalState({
                      isOpen: true,
                      type: 'CAMPUS_SUMMARY',
                      campusState,
                    })
                  }
                  className="w-full py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Official Document
                </button>
              </div>

              <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <ClipboardCheck className="w-6 h-6 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Monthly Life Safety Equipment Log
                </h3>
                <p className="text-xs text-slate-500">
                  Fire extinguisher inspection certifications, emergency exit battery backup checks, and AED verification.
                </p>
                <button
                  onClick={() =>
                    setPrintModalState({
                      isOpen: true,
                      type: 'CAMPUS_SUMMARY',
                      campusState,
                    })
                  }
                  className="w-full py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Official Document
                </button>
              </div>

              <div className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Hazard Mitigation & CAP Status
                </h3>
                <p className="text-xs text-slate-500">
                  Comprehensive Corrective Action Plan (CAP) register with open vs mitigated risk counts.
                </p>
                <button
                  onClick={() =>
                    setPrintModalState({
                      isOpen: true,
                      type: 'CAMPUS_SUMMARY',
                      campusState,
                    })
                  }
                  className="w-full py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Official Document
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 13: DATA QUALITY SCANNER
           ========================================================================= */}
        {activeTab === 'alerts' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Safety Data Quality & Compliance Scanner
              </h2>
              <p className="text-xs text-slate-500">
                Continuous automated audit detecting missing Incident Commanders, overdue drills, unresolved hazards, and headcount gaps.
              </p>
            </div>

            {qualityIssues.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  All Safety Data Verified & In Full Compliance
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Zero critical anomalies detected across emergency plans, drills, and incident logs.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {qualityIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-rose-200 dark:border-rose-900/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {issue.issueType.replace(/_/g, ' ')}
                          </span>
                          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 rounded">
                            {issue.severity}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          {issue.description}
                        </p>
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1">
                          <strong>Action:</strong> {issue.suggestedAction}
                        </p>
                      </div>
                    </div>

                    {(issue.issueType === 'INCIDENT_WITHOUT_COMMANDER' || issue.issueType === 'HAZARD_WITHOUT_OWNER') && (
                      <button
                        onClick={() => {
                          safetyDataQualityService.resolveIssue(issue, session);
                          loadAllData();
                        }}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow transition-colors shrink-0"
                      >
                        Auto-Remediate
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 14: SETTINGS & POLICIES
           ========================================================================= */}
        {activeTab === 'settings' && (
          <div className="p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 max-w-2xl">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Institutional Safety Policies & Thresholds
            </h2>
            <p className="text-xs text-slate-500">
              Campus safety compliance parameters, drill frequency intervals, and gate lock-down protocols.
            </p>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Mandatory Drill Interval (Days)</label>
                <input
                  type="number"
                  value={settings.drillFrequencyDays}
                  onChange={(e) =>
                    safetySettingsService.updateSettings(
                      { drillFrequencyDays: Number(e.target.value) },
                      session
                    )
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Headcount Completion Threshold (Minutes)</label>
                <input
                  type="number"
                  value={settings.automatedHeadcountThresholdMinutes}
                  onChange={(e) =>
                    safetySettingsService.updateSettings(
                      { automatedHeadcountThresholdMinutes: Number(e.target.value) },
                      session
                    )
                  }
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-lg"
                />
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg space-y-2">
                <span className="font-semibold block">Automatic Gate Interlock Policy</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.lockDownAutoNotifyGates}
                    onChange={(e) =>
                      safetySettingsService.updateSettings(
                        { lockDownAutoNotifyGates: e.target.checked },
                        session
                      )
                    }
                    className="rounded text-rose-600 focus:ring-rose-500"
                  />
                  <span>Automatically lock down and alert Campus Perimeter Gates on ACTIVE INCIDENT</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ALL MODALS */}
      {showReportIncident && (
        <ReportIncidentModal
          isOpen={showReportIncident}
          onClose={() => setShowReportIncident(false)}
          onSuccess={loadAllData}
          session={session}
        />
      )}

      {showChangeStatus && (
        <ChangeCampusStatusModal
          isOpen={showChangeStatus}
          onClose={() => setShowChangeStatus(false)}
          onSuccess={loadAllData}
          currentStatus={campusState.currentStatus}
          session={session}
        />
      )}

      {showScheduleDrill && (
        <ScheduleDrillModal
          isOpen={showScheduleDrill}
          onClose={() => setShowScheduleDrill(false)}
          onSuccess={loadAllData}
          session={session}
        />
      )}

      {activeDrillForStopwatch && (
        <ActiveDrillStopwatchModal
          isOpen={!!activeDrillForStopwatch}
          onClose={() => setActiveDrillForStopwatch(null)}
          drill={activeDrillForStopwatch}
          onSuccess={loadAllData}
          session={session}
        />
      )}

      {showIssueEvacuation && (
        <IssueEvacuationModal
          isOpen={showIssueEvacuation}
          onClose={() => setShowIssueEvacuation(false)}
          onSuccess={loadAllData}
          assemblyPoints={assemblyPoints}
          zones={zones}
          activeIncidentId={activeIncident?.id}
          session={session}
        />
      )}

      {showReportHazard && (
        <ReportHazardModal
          isOpen={showReportHazard}
          onClose={() => setShowReportHazard(false)}
          onSuccess={loadAllData}
          session={session}
        />
      )}

      {showConductInspection && (
        <ConductInspectionModal
          isOpen={showConductInspection}
          onClose={() => setShowConductInspection(false)}
          onSuccess={loadAllData}
          session={session}
        />
      )}

      {showReunificationHandoff && (
        <ReunificationHandoffModal
          isOpen={showReunificationHandoff}
          onClose={() => setShowReunificationHandoff(false)}
          onSuccess={loadAllData}
          centers={reuCenters}
          activeIncidentId={activeIncident?.id}
          session={session}
        />
      )}

      {printModalState.isOpen && (
        <PrintSafetyReportModal
          isOpen={printModalState.isOpen}
          onClose={() => setPrintModalState({ isOpen: false, type: 'CAMPUS_SUMMARY' })}
          reportType={printModalState.type}
          incident={printModalState.incident}
          drill={printModalState.drill}
          campusState={campusState}
        />
      )}
    </div>
  );
};
