import React, { useState } from 'react';
import {
  Users,
  GraduationCap,
  FileText,
  Calendar,
  Layers,
  CheckSquare,
  MessageSquare,
  Paperclip,
  BarChart3,
  ShieldAlert,
  Settings,
  Plus,
  Search,
  Filter,
  Download,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building,
  UserCheck,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  AdmissionApplication,
  AdmissionApplicationStatus,
  Applicant,
  Prospect,
  AdmissionSource,
  DuplicateCheckResult,
} from '../../types/admissions';
import { admissionCycleService } from '../../services/admissions/admissionCycleService';
import { prospectService } from '../../services/admissions/prospectService';
import { applicantService } from '../../services/admissions/applicantService';
import { admissionApplicationService } from '../../services/admissions/admissionApplicationService';
import { admissionsAnalyticsService } from '../../services/admissions/admissionsAnalyticsService';
import { admissionTaskService } from '../../services/admissions/admissionTaskService';
import { admissionCommunicationService } from '../../services/admissions/admissionCommunicationService';
import { admissionDocumentService } from '../../services/admissions/admissionDocumentService';
import { admissionsDataQualityService } from '../../services/admissions/admissionsDataQualityService';
import { admissionsSettingsService } from '../../services/admissions/admissionsSettingsService';
import { admissionsReportService } from '../../services/admissions/admissionsReportService';
import { admissionDuplicateService } from '../../services/admissions/admissionDuplicateService';

import { AdmissionApplicationDetailModal } from './AdmissionApplicationDetailModal';
import { AdmissionsDuplicateReviewModal } from './AdmissionsDuplicateReviewModal';
import { NewProspectModal } from './NewProspectModal';
import { NewApplicationModal } from './NewApplicationModal';
import { ApplicantSelfServiceView } from './ApplicantSelfServiceView';
import { AdmissionEvaluationManagementView } from './AdmissionEvaluationManagementView';
import { AdmissionDecisionsView } from './AdmissionDecisionsView';
import { EnrollmentConversionHub } from './enrollment/EnrollmentConversionHub';
import { Award, Sparkles, Megaphone, TrendingUp } from 'lucide-react';
import { AdmissionsExecutiveDashboard } from './analytics/AdmissionsExecutiveDashboard';
import { AdmissionsCampaignManagementView } from './campaigns/AdmissionsCampaignManagementView';
import { AdmissionsSlaQueueView } from './sla/AdmissionsSlaQueueView';
import { AdmissionsCommunicationCenter } from './communication/AdmissionsCommunicationCenter';
import { AdmissionsAlertCenter } from './alerts/AdmissionsAlertCenter';
import { AdmissionsReportCenterView } from './reports/AdmissionsReportCenterView';
import { AdmissionsHistoricalCycleView } from './analytics/AdmissionsHistoricalCycleView';
import { admissionAlertService } from '../../services/admissions/admissionAlertService';

interface AdmissionsHubProps {
  session: UserSession | null;
  initialTab?: string;
}

export const AdmissionsHub: React.FC<AdmissionsHubProps> = ({ session, initialTab = 'executive' }) => {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [selectedReportId, setSelectedReportId] = useState<string>('rep_exec_summary');
  const [selectedCampusId, setSelectedCampusId] = useState<string>(session?.campusId || 'campus_tgg_main');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals state
  const [selectedApplication, setSelectedApplication] = useState<AdmissionApplication | null>(null);
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [isNewProspectOpen, setIsNewProspectOpen] = useState(false);
  const [isNewApplicationOpen, setIsNewApplicationOpen] = useState(false);

  const [dupCheckResult, setDupCheckResult] = useState<DuplicateCheckResult | null>(null);
  const [isDupModalOpen, setIsDupModalOpen] = useState(false);

  // Settings state
  const [settings, setSettings] = useState(admissionsSettingsService.getSettings());
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const reloadData = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = selectedCampusId === 'all' ? undefined : selectedCampusId;

  // Domain data
  const kpis = admissionsAnalyticsService.getKpis(orgId, effectiveCampusId);
  const pipelineStages = admissionsAnalyticsService.getPipelineStages(orgId, effectiveCampusId);
  const officerWorkloads = admissionsAnalyticsService.getOfficerWorkloads(orgId, effectiveCampusId);
  const sourceDist = admissionsAnalyticsService.getSourceDistribution(orgId, effectiveCampusId);
  const cycles = admissionCycleService.getCycles({ organizationId: orgId, campusId: effectiveCampusId });
  const offerings = admissionCycleService.getOfferings({ organizationId: orgId, campusId: effectiveCampusId });
  const prospects = prospectService.getProspects({
    organizationId: orgId,
    campusId: effectiveCampusId,
    searchQuery: searchQuery || undefined,
  });
  const applicants = applicantService.getApplicants({
    organizationId: orgId,
    campusId: effectiveCampusId,
    searchQuery: searchQuery || undefined,
  });
  const applications = admissionApplicationService.getApplications({
    organizationId: orgId,
    campusId: effectiveCampusId,
    status: statusFilter === 'ALL' ? undefined : (statusFilter as AdmissionApplicationStatus),
    searchQuery: searchQuery || undefined,
  });
  const tasks = admissionTaskService.getTasks({ organizationId: orgId, campusId: effectiveCampusId });
  const comms = admissionCommunicationService.getCommunications({ organizationId: orgId, campusId: effectiveCampusId });
  const dqIssues = admissionsDataQualityService.runAudit(orgId);
  const reports = admissionsReportService.getAvailableReports(orgId, effectiveCampusId);
  const activeAlerts = admissionAlertService.getAlerts({ organizationId: orgId, campusId: effectiveCampusId, isResolved: false });

  const handleOpenApplication = (app: AdmissionApplication) => {
    const applicant = applicantService.getApplicantById(app.applicantId);
    if (applicant) {
      setSelectedApplication(app);
      setSelectedApplicant(applicant);
      setIsDetailModalOpen(true);
    }
  };

  const handleConvertProspect = (p: Prospect) => {
    // Run duplicate check
    const check = admissionDuplicateService.evaluateCandidate(
      {
        firstName: p.childFirstName,
        lastName: p.childLastName,
        dateOfBirth: p.childDateOfBirth,
        guardianPhone: p.parentPhone,
        guardianEmail: p.parentEmail,
      },
      applicants
    );

    if (check.confidence !== 'NO_MATCH') {
      setDupCheckResult(check);
      setIsDupModalOpen(true);
      return;
    }

    // Direct conversion
    const newApplicant = applicantService.createApplicant(
      {
        organizationId: orgId,
        campusId: p.campusId,
        campusName: p.campusName,
        admissionCycleId: p.admissionCycleId,
        firstName: p.childFirstName,
        lastName: p.childLastName,
        dateOfBirth: p.childDateOfBirth || '2020-01-01',
        gender: 'Other',
        contactEmail: p.parentEmail,
        contactPhone: p.parentPhone,
        status: 'SUBMITTED',
        priorityCategory: 'NORMAL',
        guardians: [
          {
            id: `grd_${Date.now()}`,
            applicantId: '',
            fullName: p.parentName,
            relationship: 'Mother',
            email: p.parentEmail,
            phone: p.parentPhone,
            isPrimary: true,
            isEmergencyContact: true,
            canAuthorizeAdmissions: true,
            authorizedForCommunication: true,
          },
        ],
      },
      session
    );

    const offering = offerings.find((o) => o.campusId === p.campusId) || offerings[0];
    const newApp = admissionApplicationService.createApplication(
      {
        organizationId: orgId,
        campusId: p.campusId,
        campusName: p.campusName,
        admissionCycleId: p.admissionCycleId,
        admissionCycleName: 'Academic Year 2027–2028 Main Intake',
        admissionOfferingId: offering?.id || 'offering_main_g1_2027',
        offeringDisplayName: offering?.displayName || 'Grade 1 - Main Campus',
        gradeLevelId: p.gradeInterestId || 'grade_1',
        gradeLevelName: p.gradeInterestName || 'Grade 1',
        applicantId: newApplicant.id,
        applicantNumber: newApplicant.applicantNumber,
        applicantName: newApplicant.fullName,
        applicationDate: new Date().toISOString().split('T')[0],
        submissionDate: new Date().toISOString(),
        status: 'SUBMITTED',
        source: p.source,
        priority: 'NORMAL',
        priorityCategory: 'NORMAL',
        formVersionId: 'form_v2_2027',
        answers: {
          declarationsAcknowledged: true,
          signatureDate: new Date().toISOString().split('T')[0],
        },
      },
      session
    );

    prospectService.markProspectConverted(p.id, newApplicant.id, newApp.id, session);
    reloadData();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Phase 16A • Admissions Foundation & Intake
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                Multi-Tenant • Campus Isolated
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Student Admissions & Applicant CRM
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              Upstream intake operations across Cycles, Offerings, Leads, Applicants, and Applications with deterministic duplicate detection and strict data integrity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Campus Selector */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-1 flex items-center">
              <Building className="w-4 h-4 text-slate-400 ml-2 mr-1.5" />
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-hidden pr-3 py-1 cursor-pointer"
              >
                <option value="campus_tgg_main" className="bg-slate-900">Main Campus</option>
                <option value="campus_tgg_north" className="bg-slate-900">North Campus (STEM)</option>
                <option value="campus_tgg_south" className="bg-slate-900">South Campus (Arts)</option>
                <option value="all" className="bg-slate-900">All Campuses (Enterprise)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setIsNewProspectOpen(true)}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5 border border-slate-700"
            >
              <Plus className="w-4 h-4" /> New Inquiry
            </button>

            <button
              type="button"
              onClick={() => setIsNewApplicationOpen(true)}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs transition shadow-md flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Application
            </button>
          </div>
        </div>

        {/* Real-time KPI summary bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800">
          <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] font-medium text-slate-400 block">Total Applications</span>
            <span className="text-xl font-extrabold text-white mt-0.5 block font-mono">{kpis.totalApplications}</span>
            <span className="text-[10px] text-emerald-400">{kpis.completeApplicationsRate}% Complete</span>
          </div>

          <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] font-medium text-slate-400 block">Active Prospects</span>
            <span className="text-xl font-extrabold text-white mt-0.5 block font-mono">{kpis.totalProspects}</span>
            <span className="text-[10px] text-blue-400">{kpis.prospectConversionRate}% Converted</span>
          </div>

          <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] font-medium text-slate-400 block">Under Review</span>
            <span className="text-xl font-extrabold text-purple-400 mt-0.5 block font-mono">{kpis.underReviewApplications}</span>
            <span className="text-[10px] text-slate-400">By Admissions Staff</span>
          </div>

          <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] font-medium text-slate-400 block">Incomplete / Deficient</span>
            <span className="text-xl font-extrabold text-rose-400 mt-0.5 block font-mono">{kpis.incompleteApplications}</span>
            <span className="text-[10px] text-rose-300">Action Required</span>
          </div>

          <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] font-medium text-slate-400 block">Capacity Utilization</span>
            <span className="text-xl font-extrabold text-white mt-0.5 block font-mono">{kpis.capacityUtilizationPct}%</span>
            <span className="text-[10px] text-slate-400">{kpis.totalEnrolledOrApplied}/{kpis.totalCapacity} Filled</span>
          </div>

          <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800">
            <span className="text-[11px] font-medium text-slate-400 block">Data Integrity Alerts</span>
            <span className="text-xl font-extrabold text-amber-400 mt-0.5 block font-mono">{dqIssues.length}</span>
            <span className="text-[10px] text-amber-300">Audit Validated</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs flex flex-wrap items-center gap-1">
        {[
          { id: 'executive', label: 'Executive Command', icon: TrendingUp, highlight: true },
          { id: 'overview', label: 'Intake Pipeline', icon: BarChart3 },
          { id: 'prospects', label: `Inquiries (${prospects.length})`, icon: Users },
          { id: 'applicants', label: `Applicants (${applicants.length})`, icon: UserCheck },
          { id: 'applications', label: `Applications (${applications.length})`, icon: FileText },
          { id: 'evaluations', label: 'Evaluations & Tests', icon: Award },
          { id: 'decisions', label: 'Decisions & Offers', icon: CheckSquare },
          { id: 'conversion', label: 'Enrollment & Conversion', icon: Sparkles },
          { id: 'campaigns', label: 'Campaigns & Attribution', icon: Megaphone },
          { id: 'sla', label: 'Operational SLAs', icon: Clock },
          { id: 'communication-rules', label: 'Automated Comms', icon: MessageSquare },
          { id: 'alerts', label: `Alerts (${activeAlerts.length})`, icon: AlertTriangle, isAlert: activeAlerts.length > 0 },
          { id: 'cycles', label: `Cycles & Offerings (${offerings.length})`, icon: Layers },
          { id: 'tasks', label: `Tasks (${tasks.length})`, icon: CheckSquare },
          { id: 'comms', label: `Logs (${comms.length})`, icon: MessageSquare },
          { id: 'documents', label: 'Documents', icon: Paperclip },
          { id: 'reports', label: '20 Reports & Jobs', icon: Download },
          { id: 'historical', label: 'Cycle Trends', icon: Layers },
          { id: 'data-quality', label: `Integrity (${dqIssues.length})`, icon: ShieldAlert },
          { id: 'settings', label: 'Policies', icon: Settings },
          { id: 'self-service', label: 'Portal Preview', icon: ExternalLink },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                active
                  ? tab.highlight
                    ? 'bg-emerald-600 text-white shadow-xs font-extrabold'
                    : 'bg-slate-900 text-white shadow-xs'
                  : tab.highlight
                  ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold border border-emerald-200'
                  : tab.isAlert
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* PHASE 16D: EXECUTIVE COMMAND CENTER */}
      {activeTab === 'executive' && (
        <AdmissionsExecutiveDashboard
          session={session}
          onNavigateTab={(tabId, subFilter) => {
            setActiveTab(tabId);
            if (tabId === 'reports' && subFilter) {
              setSelectedReportId(subFilter);
            }
          }}
        />
      )}

      {/* PHASE 16D: CAMPAIGNS & SOURCE ATTRIBUTION */}
      {activeTab === 'campaigns' && (
        <AdmissionsCampaignManagementView session={session} />
      )}

      {/* PHASE 16D: OPERATIONAL SLA QUEUE */}
      {activeTab === 'sla' && (
        <AdmissionsSlaQueueView
          session={session}
          onNavigateEntity={(type) => {
            if (type === 'AdmissionApplication') setActiveTab('applications');
            else if (type === 'Prospect') setActiveTab('prospects');
            else if (type === 'AdmissionOffer') setActiveTab('decisions');
          }}
        />
      )}

      {/* PHASE 16D: COMMUNICATION AUTOMATION & TEMPLATES */}
      {activeTab === 'communication-rules' && (
        <AdmissionsCommunicationCenter session={session} />
      )}

      {/* PHASE 16D: OPERATIONAL ALERT CENTER */}
      {activeTab === 'alerts' && (
        <AdmissionsAlertCenter session={session} />
      )}

      {/* PHASE 16D: HISTORICAL CYCLE COMPARISON */}
      {activeTab === 'historical' && (
        <AdmissionsHistoricalCycleView session={session} />
      )}

      {/* TAB 1: PIPELINE & KPIS OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Funnel Pipeline Visual */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Admissions Funnel Pipeline</h3>
                <p className="text-xs text-slate-500">Intake velocity and distribution across operational stages</p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                Cycle: ADM-2027-28 Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              {pipelineStages.map((stage, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                      {stage.stage}
                    </span>
                    <span className="text-2xl font-black text-slate-900 font-mono">
                      {stage.count}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 leading-tight">
                    {stage.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Offerings Capacity Status & Officer Workload */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Offering Intake Capacity</h3>
              <div className="space-y-3">
                {offerings.map((off) => {
                  const pct = Math.round((off.applicationCount / off.applicationCapacity) * 100);
                  return (
                    <div key={off.id} className="border border-slate-100 rounded-xl p-3.5 bg-slate-50/50">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-slate-800">{off.displayName}</span>
                        <span className="font-mono font-bold text-slate-600">
                          {off.applicationCount} / {off.applicationCapacity} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full ${pct >= 100 ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Staff Assignment & Workload</h3>
              <div className="space-y-3">
                {officerWorkloads.map((ow, idx) => (
                  <div key={idx} className="p-3.5 border border-slate-100 rounded-xl bg-slate-50/50 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800 block">{ow.officerName}</span>
                      <span className="text-slate-400 text-[11px]">
                        Under Review: {ow.underReviewCount} • Incomplete: {ow.incompleteCount}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-slate-900 font-mono bg-white px-3 py-1 rounded-lg border border-slate-200">
                      {ow.assignedCount} Apps
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROSPECTS & LEADS */}
      {activeTab === 'prospects' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by parent name, child name, email, phone..."
                className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsNewProspectOpen(true)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Log Inquiry
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Child Name</th>
                  <th className="p-3.5">Parent / Contact</th>
                  <th className="p-3.5">Target Grade & Campus</th>
                  <th className="p-3.5">Source</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Assigned Staff</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prospects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-3.5 font-bold text-slate-900">
                      {p.childFirstName} {p.childLastName}
                      {p.childDateOfBirth && (
                        <span className="text-[10px] text-slate-400 font-normal block">DOB: {p.childDateOfBirth}</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className="font-semibold text-slate-800 block">{p.parentName}</span>
                      <span className="text-[11px] text-slate-500">{p.parentPhone} • {p.parentEmail}</span>
                    </td>
                    <td className="p-3.5">
                      <span className="font-semibold text-slate-800 block">{p.gradeInterestName || 'Grade 1'}</span>
                      <span className="text-[11px] text-slate-400">{p.campusName}</span>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-mono text-[10px]">
                        {p.source}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'CONVERTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.status === 'CONTACTED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600">{p.assignedUserName || 'Unassigned'}</td>
                    <td className="p-3.5 text-right">
                      {p.status !== 'CONVERTED' && (
                        <button
                          type="button"
                          onClick={() => handleConvertProspect(p)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-[11px] transition shadow-xs"
                        >
                          Convert to Application
                        </button>
                      )}
                      {p.status === 'CONVERTED' && (
                        <span className="text-[11px] text-emerald-700 font-semibold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Converted
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MASTER APPLICANTS */}
      {activeTab === 'applicants' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search applicant name, applicant ID, guardian..."
                className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsNewApplicationOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> New Applicant
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Applicant Number</th>
                  <th className="p-3.5">Full Legal Name</th>
                  <th className="p-3.5">DOB & Gender</th>
                  <th className="p-3.5">Campus</th>
                  <th className="p-3.5">Primary Guardian</th>
                  <th className="p-3.5">Priority Policy</th>
                  <th className="p-3.5">Lifecycle Status</th>
                  <th className="p-3.5 text-right">Duplicate Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applicants.map((a) => {
                  const primaryG = a.guardians.find((g) => g.isPrimary) || a.guardians[0];
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5 font-mono font-bold text-slate-800">{a.applicantNumber}</td>
                      <td className="p-3.5 font-bold text-slate-900">{a.fullName}</td>
                      <td className="p-3.5 text-slate-600">{a.dateOfBirth} ({a.gender})</td>
                      <td className="p-3.5 text-slate-600">{a.campusName}</td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-800 block">{primaryG?.fullName || 'None registered'}</span>
                        <span className="text-[11px] text-slate-500">{primaryG?.phone}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-mono text-[10px]">
                          {a.priorityCategory}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-bold rounded-full text-[10px]">
                          {a.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            const res = admissionDuplicateService.evaluateCandidate(
                              {
                                applicantId: a.id,
                                firstName: a.firstName,
                                lastName: a.lastName,
                                dateOfBirth: a.dateOfBirth,
                                guardianPhone: primaryG?.phone,
                                guardianEmail: primaryG?.email,
                              },
                              applicants
                            );
                            setDupCheckResult(res);
                            setIsDupModalOpen(true);
                          }}
                          className="text-[11px] text-slate-700 hover:text-slate-900 font-semibold px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                        >
                          Audit Duplicates
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: MASTER APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by application #, student name, grade..."
                className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 border border-slate-300 rounded-xl bg-white font-medium"
              >
                <option value="ALL">All Application Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_ADMIN_REVIEW">Under Admin Review</option>
                <option value="INCOMPLETE">Incomplete / Missing Docs</option>
                <option value="DRAFT">Draft</option>
                <option value="WAITLISTED">Waitlisted</option>
              </select>

              <button
                type="button"
                onClick={() => setIsNewApplicationOpen(true)}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> New Application
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Application Number</th>
                  <th className="p-3.5">Applicant Name</th>
                  <th className="p-3.5">Grade Offering</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Completeness</th>
                  <th className="p-3.5">Priority</th>
                  <th className="p-3.5">Officer</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => handleOpenApplication(app)}
                    className="hover:bg-slate-50/80 transition cursor-pointer"
                  >
                    <td className="p-3.5 font-mono font-bold text-slate-800">{app.applicationNumber}</td>
                    <td className="p-3.5 font-bold text-slate-900">
                      {app.applicantName}
                      <span className="text-[10px] text-slate-400 block font-mono font-normal">
                        ID: {app.applicantNumber}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className="font-semibold text-slate-800 block">{app.offeringDisplayName}</span>
                      <span className="text-[10px] text-slate-400">{app.campusName}</span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          app.status === 'SUBMITTED'
                            ? 'bg-blue-100 text-blue-800'
                            : app.status === 'UNDER_ADMIN_REVIEW'
                            ? 'bg-purple-100 text-purple-800'
                            : app.status === 'INCOMPLETE'
                            ? 'bg-rose-100 text-rose-800'
                            : app.status === 'WAITLISTED'
                            ? 'bg-teal-100 text-teal-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-12 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full ${app.completenessScore === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                            style={{ width: `${app.completenessScore}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-slate-600">{app.completenessScore}%</span>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 text-slate-700">
                        {app.priorityCategory}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600">{app.assignedAdmissionsOfficerName || 'Unassigned Queue'}</td>
                    <td className="p-3.5 text-right">
                      <span className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1">
                        View Dossier <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: CYCLES & OFFERINGS */}
      {activeTab === 'cycles' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Institutional Admission Cycles</h3>
                <p className="text-xs text-slate-500">
                  Manage academic intake periods, deadlines, and state transitions (DRAFT → CONFIGURED → OPEN → CLOSED → ARCHIVED).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {cycles.map((c) => (
                <div key={c.id} className="border border-slate-200 rounded-2xl p-5 bg-white shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-100 rounded-md text-slate-800">
                      {c.code}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        c.status === 'OPEN'
                          ? 'bg-emerald-100 text-emerald-800'
                          : c.status === 'CLOSED'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{c.name}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.description}</p>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Open Date:</span>
                      <span className="font-semibold">{c.applicationOpenDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Close Date:</span>
                      <span className="font-semibold">{c.applicationCloseDate}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    {c.status === 'CONFIGURED' && (
                      <button
                        type="button"
                        onClick={() => {
                          admissionCycleService.updateCycleStatus(c.id, 'OPEN', session);
                          reloadData();
                        }}
                        className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs"
                      >
                        Publish & Open Cycle
                      </button>
                    )}
                    {c.status === 'OPEN' && (
                      <button
                        type="button"
                        onClick={() => {
                          admissionCycleService.updateCycleStatus(c.id, 'CLOSED', session);
                          reloadData();
                        }}
                        className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs"
                      >
                        Close Intake Cycle
                      </button>
                    )}
                    {c.status === 'CLOSED' && (
                      <span className="text-xs text-slate-400 w-full text-center block">
                        Intake Terminated
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Campus Offerings & Capacity Allocations</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5">Offering Code</th>
                    <th className="p-3.5">Program Display Name</th>
                    <th className="p-3.5">Campus</th>
                    <th className="p-3.5">Intake Count</th>
                    <th className="p-3.5">Total Capacity</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Adjust Capacity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {offerings.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5 font-mono font-bold text-slate-800">{o.code}</td>
                      <td className="p-3.5 font-bold text-slate-900">{o.displayName}</td>
                      <td className="p-3.5 text-slate-600">{o.campusName}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-900">{o.applicationCount}</td>
                      <td className="p-3.5 font-mono text-slate-600">{o.applicationCapacity}</td>
                      <td className="p-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            o.applicationStatus === 'FULL'
                              ? 'bg-rose-100 text-rose-800'
                              : o.applicationStatus === 'NEAR_CAPACITY'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {o.applicationStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            const newCap = prompt(`Enter new capacity limit for ${o.displayName}:`, String(o.applicationCapacity));
                            if (newCap && !isNaN(Number(newCap))) {
                              admissionCycleService.updateOfferingCapacity(o.id, Number(newCap), session);
                              reloadData();
                            }
                          }}
                          className="text-[11px] px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg"
                        >
                          Modify Capacity
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: TASKS */}
      {activeTab === 'tasks' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Verification & Follow-up Task Center</h3>
              <p className="text-xs text-slate-500">Track all admissions department action items</p>
            </div>
          </div>

          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={task.status === 'COMPLETED'}
                    onChange={(e) => {
                      admissionTaskService.updateTaskStatus(task.id, e.target.checked ? 'COMPLETED' : 'OPEN', session);
                      reloadData();
                    }}
                    className="rounded-sm text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className={`font-bold text-sm ${task.status === 'COMPLETED' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {task.title}
                    </span>
                    <span className="text-slate-500 text-xs block mt-0.5">{task.description}</span>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Application: <strong className="text-slate-700 font-mono">{task.applicationNumber}</strong> • Assigned: {task.assignedUserName} • Due: {task.dueDate}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase ${
                    task.priority === 'URGENT'
                      ? 'bg-rose-100 text-rose-800'
                      : task.priority === 'HIGH'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {task.priority}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: COMMUNICATIONS */}
      {activeTab === 'comms' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Communications Touchpoint Log</h3>
          <div className="space-y-3">
            {comms.map((c) => (
              <div key={c.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{c.subject}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 rounded-md text-slate-700">
                      {c.channel} ({c.direction})
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">{new Date(c.timestamp).toLocaleString()}</span>
                </div>
                <p className="text-slate-600 leading-relaxed">{c.summary}</p>
                <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-3">
                  <span>Logged by: <strong className="text-slate-600">{c.staffUserName}</strong></span>
                  {c.applicantName && <span>Applicant: <strong className="text-slate-600">{c.applicantName}</strong></span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: DOCUMENTS REGISTER */}
      {activeTab === 'documents' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Mandatory Document Verification Register</h3>
          </div>
          <div className="p-6">
            <p className="text-xs text-slate-500 mb-4">
              All identity certificates, academic transcripts, and medical immunization files uploaded by applicants or registrars.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {applicants.flatMap((a) => admissionDocumentService.getDocumentsForApplicant(a.id)).map((d) => (
                <div key={d.id} className="p-4 border border-slate-200 rounded-xl bg-white shadow-xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <Paperclip className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <span className="font-bold text-xs text-slate-900 block truncate max-w-[170px]">
                          {d.documentName}
                        </span>
                        <span className="text-[10px] text-slate-400">{d.documentType}</span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        d.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : d.verificationStatus === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {d.verificationStatus}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2 flex items-center justify-between">
                    <span>Uploaded: {new Date(d.uploadedAt).toLocaleDateString()}</span>
                    <span>{(d.fileSize / 1024).toFixed(0)} KB</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: 20 OFFICIAL REPORTS & SCHEDULED REPORT JOBS */}
      {activeTab === 'reports' && (
        <AdmissionsReportCenterView session={session} initialReportId={selectedReportId} />
      )}

      {/* TAB 10: DATA QUALITY & INTEGRITY */}
      {activeTab === 'data-quality' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Admissions Data Quality & Integrity Engine</h3>
              <p className="text-xs text-slate-500">
                Proactively audits multi-tenant admissions records for edge cases, orphans, invalid dates, and unassigned urgent applications.
              </p>
            </div>
            <button
              type="button"
              onClick={reloadData}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-scan Repository
            </button>
          </div>

          {dqIssues.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
              <h4 className="text-base font-bold text-slate-900">100% Repository Integrity</h4>
              <p className="text-xs text-slate-500 mt-1">
                Zero orphaned applications, no duplicate sequence numbers, and all guardians are strictly validated.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dqIssues.map((issue) => (
                <div key={issue.id} className="p-4 border border-amber-200 bg-amber-50/50 rounded-xl flex items-start justify-between gap-4 text-xs">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-900 block text-sm">{issue.title}</span>
                      <p className="text-slate-600 mt-0.5">{issue.description}</p>
                      <p className="text-[11px] text-amber-800 font-medium mt-1">
                        Remediation Action: {issue.suggestedAction}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      admissionsDataQualityService.autoRemediate(issue, session);
                      reloadData();
                    }}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-xs shrink-0 transition"
                  >
                    Auto-Remediate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 11: ADMISSIONS SETTINGS */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Admissions Numbering & Policy Settings</h3>
            <p className="text-xs text-slate-500">Configure sequence prefixes, duplicate thresholds, and document requirements</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-4 border border-slate-100 rounded-xl p-5 bg-slate-50/50">
              <h4 className="font-bold uppercase tracking-wider text-[11px] text-slate-700">Sequence Numbering Conventions</h4>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Applicant Number Prefix</label>
                <input
                  type="text"
                  value={settings.applicantNumberPrefix}
                  onChange={(e) => setSettings({ ...settings, applicantNumberPrefix: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Preview: {settings.applicantNumberPrefix}-2027-000105</span>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Application Number Prefix</label>
                <input
                  type="text"
                  value={settings.applicationNumberPrefix}
                  onChange={(e) => setSettings({ ...settings, applicationNumberPrefix: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Preview: {settings.applicationNumberPrefix}-2027-000345</span>
              </div>
            </div>

            <div className="space-y-4 border border-slate-100 rounded-xl p-5 bg-slate-50/50">
              <h4 className="font-bold uppercase tracking-wider text-[11px] text-slate-700">Document Requirements</h4>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.requireBirthCertificate}
                  onChange={(e) => setSettings({ ...settings, requireBirthCertificate: e.target.checked })}
                  className="rounded-sm text-emerald-600"
                />
                <span className="font-medium text-slate-800">Mandatory Official Birth Certificate</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.requirePreviousSchoolReport}
                  onChange={(e) => setSettings({ ...settings, requirePreviousSchoolReport: e.target.checked })}
                  className="rounded-sm text-emerald-600"
                />
                <span className="font-medium text-slate-800">Mandatory Previous School Report Card (Grades 1+)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.requireImmunizationRecord}
                  onChange={(e) => setSettings({ ...settings, requireImmunizationRecord: e.target.checked })}
                  className="rounded-sm text-emerald-600"
                />
                <span className="font-medium text-slate-800">Mandatory Immunization Records</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                admissionsSettingsService.updateSettings(settings, session);
                alert('Admissions configuration updated successfully.');
              }}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs shadow-xs"
            >
              Save Policy Configuration
            </button>
          </div>
        </div>
      )}

      {/* TAB 12: PARENT / APPLICANT PORTAL PREVIEW */}
      {activeTab === 'self-service' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 flex items-center justify-between">
            <div>
              <p className="font-bold">Applicant Self-Service Simulation Mode</p>
              <p className="text-[11px] text-amber-700">
                Viewing application <strong>{applications[0]?.applicationNumber}</strong> ({applicants[0]?.fullName}) as seen by the family. Notice that internal notes, staff tasks, and duplicate scores are strictly isolated and omitted.
              </p>
            </div>
          </div>
          {applications[0] && applicants[0] && (
            <ApplicantSelfServiceView
              application={applications[0]}
              applicant={applicants[0]}
              onRefresh={reloadData}
            />
          )}
        </div>
      )}

      {/* TAB: EVALUATIONS & ENTRANCE ASSESSMENTS (PHASE 16B) */}
      {activeTab === 'evaluations' && (
        <AdmissionEvaluationManagementView
          session={session}
          campusId={effectiveCampusId}
          applications={applications}
          applicants={applicants}
          onOpenApplication={(app) => {
            const apl = applicants.find((a) => a.id === app.applicantId) || null;
            setSelectedApplication(app);
            setSelectedApplicant(apl);
            setIsDetailModalOpen(true);
          }}
          onRefresh={reloadData}
        />
      )}

      {/* TAB: DECISION WORKFLOW, OFFERS & WAITLIST (PHASE 16B) */}
      {activeTab === 'decisions' && (
        <AdmissionDecisionsView
          session={session}
          campusId={effectiveCampusId}
          applications={applications}
          applicants={applicants}
          onOpenApplication={(app) => {
            const apl = applicants.find((a) => a.id === app.applicantId) || null;
            setSelectedApplication(app);
            setSelectedApplicant(apl);
            setIsDetailModalOpen(true);
          }}
          onRefresh={reloadData}
        />
      )}

      {/* TAB: ENROLLMENT CONVERSION, ONBOARDING & FINANCE (PHASE 16C) */}
      {activeTab === 'conversion' && (
        <EnrollmentConversionHub
          session={session}
          campusId={effectiveCampusId}
        />
      )}

      {/* MODALS */}
      <AdmissionApplicationDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        application={selectedApplication}
        applicant={selectedApplicant}
        session={session}
        onUpdated={() => {
          if (selectedApplication) {
            const updated = admissionApplicationService.getApplicationById(selectedApplication.id);
            if (updated) setSelectedApplication({ ...updated });
          }
          reloadData();
        }}
      />

      <AdmissionsDuplicateReviewModal
        isOpen={isDupModalOpen}
        onClose={() => setIsDupModalOpen(false)}
        result={dupCheckResult}
        existingApplicants={applicants}
        session={session}
        onResolved={reloadData}
      />

      <NewProspectModal
        isOpen={isNewProspectOpen}
        onClose={() => setIsNewProspectOpen(false)}
        session={session}
        onCreated={reloadData}
      />

      <NewApplicationModal
        isOpen={isNewApplicationOpen}
        onClose={() => setIsNewApplicationOpen(false)}
        session={session}
        onCreated={reloadData}
      />
    </div>
  );
};
