import React, { useState, useEffect } from 'react';
import {
  Headphones,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Clock,
  Laptop,
  Wifi,
  Printer,
  Package,
  FileCheck2,
  GitPullRequest,
  BookOpen,
  Activity,
  Search,
  Filter,
  Plus,
  RefreshCw,
  Download,
  ShieldAlert,
  ChevronRight,
  User,
  Users,
  Building,
  CheckSquare,
  Lock,
  Globe,
  Award,
  Play,
  RotateCcw,
  Sliders,
  Database,
  ExternalLink,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  ITTicket,
  ITTicketStatus,
  ITTicketPriority,
  ITTicketType,
  ITServiceRequest,
  ITIncident,
  ITOutage,
  ITProblem,
  ITChangeRequest,
  SoftwareLicense,
  ITKnowledgeArticle,
  ITServiceStatus,
  ITSupportContract,
  ITDataQualityIssue,
  ITReportMetadata,
} from '../../types/itServiceDesk';
import {
  itTicketService,
  itServiceRequestService,
  itIncidentOutageService,
  itProblemChangeService,
  itSoftwareLicenseService,
  itKnowledgeService,
  itReportsService,
  itDataQualityService,
  itSettingsService,
  IT_REPORTS_REGISTRY,
} from '../../services/itServiceDesk';
import { CreateTicketModal } from './modals/CreateTicketModal';
import { TicketDetailModal } from './modals/TicketDetailModal';
import { CreateServiceRequestModal } from './modals/CreateServiceRequestModal';
import { ReportITIncidentModal } from './modals/ReportITIncidentModal';
import { CreateChangeRequestModal } from './modals/CreateChangeRequestModal';
import { CreateSoftwareLicenseModal } from './modals/CreateSoftwareLicenseModal';
import { AssignLicenseModal } from './modals/AssignLicenseModal';
import { PublishKnowledgeArticleModal } from './modals/PublishKnowledgeArticleModal';
import { ChangeServiceStatusModal } from './modals/ChangeServiceStatusModal';

export type ITTab =
  | 'dashboard'
  | 'tickets'
  | 'requests'
  | 'incidents'
  | 'problems'
  | 'changes'
  | 'outages'
  | 'services'
  | 'licenses'
  | 'knowledge-base'
  | 'contracts'
  | 'reports'
  | 'alerts'
  | 'settings';

interface ITServiceDeskHubProps {
  session: UserSession;
  initialTab?: ITTab;
  onNavigate?: (path: string) => void;
}

export const ITServiceDeskHub: React.FC<ITServiceDeskHubProps> = ({
  session,
  initialTab = 'dashboard',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<ITTab>(initialTab);
  const organizationId = session.organizationId || 'org-main';

  // Primary Data State
  const [tickets, setTickets] = useState<ITTicket[]>([]);
  const [requests, setRequests] = useState<ITServiceRequest[]>([]);
  const [incidents, setIncidents] = useState<ITIncident[]>([]);
  const [outages, setOutages] = useState<ITOutage[]>([]);
  const [problems, setProblems] = useState<ITProblem[]>([]);
  const [changes, setChanges] = useState<ITChangeRequest[]>([]);
  const [licenses, setLicenses] = useState<SoftwareLicense[]>([]);
  const [articles, setArticles] = useState<ITKnowledgeArticle[]>([]);
  const [serviceStatuses, setServiceStatuses] = useState<ITServiceStatus[]>([]);
  const [contracts, setContracts] = useState<ITSupportContract[]>([]);
  const [dataQualityIssues, setDataQualityIssues] = useState<ITDataQualityIssue[]>([]);

  // Filtering & Search
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>('ALL');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState<string>('ALL');
  const [ticketTypeFilter, setTicketTypeFilter] = useState<string>('ALL');

  // Modals state
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<ITTicket | null>(null);
  const [isCreateRequestOpen, setIsCreateRequestOpen] = useState(false);
  const [isReportIncidentOpen, setIsReportIncidentOpen] = useState(false);
  const [isCreateChangeOpen, setIsCreateChangeOpen] = useState(false);
  const [isCreateLicenseOpen, setIsCreateLicenseOpen] = useState(false);
  const [licenseToAssign, setLicenseToAssign] = useState<SoftwareLicense | null>(null);
  const [isPublishKbOpen, setIsPublishKbOpen] = useState(false);
  const [isChangeStatusOpen, setIsChangeStatusOpen] = useState(false);

  // Reports
  const [selectedReportId, setSelectedReportId] = useState<string>('rep-01');

  const loadAllData = () => {
    setTickets(itTicketService.getTickets(organizationId));
    setRequests(itServiceRequestService.getRequests(organizationId));
    setIncidents(itIncidentOutageService.getIncidents(organizationId));
    setOutages(itIncidentOutageService.getOutages(organizationId));
    setProblems(itProblemChangeService.getProblems(organizationId));
    setChanges(itProblemChangeService.getChanges(organizationId));
    setLicenses(itSoftwareLicenseService.getLicenses(organizationId));
    setArticles(itKnowledgeService.getArticles());
    setServiceStatuses(itIncidentOutageService.getServiceStatuses());
    setContracts(itSoftwareLicenseService.getContracts(organizationId));
    setDataQualityIssues(itDataQualityService.scanIssues(organizationId));

    if (selectedTicket) {
      const refreshed = itTicketService.getTicketById(selectedTicket.id);
      if (refreshed) setSelectedTicket(refreshed);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [organizationId]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleTabChange = (tabId: ITTab) => {
    setActiveTab(tabId);
    if (onNavigate) {
      onNavigate(`/it/${tabId}`);
    }
  };

  // Operational Dashboard KPIs
  const openTicketsCount = tickets.filter((t) => t.status !== 'RESOLVED' && t.status !== 'CLOSED' && t.status !== 'CANCELLED').length;
  const urgentTicketsCount = tickets.filter((t) => (t.priority === 'CRITICAL' || t.priority === 'URGENT') && t.status !== 'RESOLVED' && t.status !== 'CLOSED').length;
  const unassignedTicketsCount = tickets.filter((t) => !t.assignedTechnicianId && t.status !== 'RESOLVED' && t.status !== 'CLOSED').length;
  const slaBreachesCount = tickets.filter((t) => t.slaStatus === 'BREACHED' || t.slaStatus === 'OVERDUE').length;
  const activeIncidentsCount = incidents.filter((i) => i.status !== 'RESOLVED' && i.status !== 'CLOSED').length;
  const activeOutagesCount = outages.filter((o) => o.status === 'ACTIVE').length;
  const pendingRequestsCount = requests.filter((r) => r.status === 'SUBMITTED' || r.status === 'REVIEW' || r.status === 'FULFILMENT').length;
  const expiringLicensesCount = licenses.filter((l) => l.status === 'EXPIRING_SOON' || l.status === 'EXPIRED').length;

  // Filtered Tickets Queue
  const filteredTickets = tickets.filter((t) => {
    if (ticketStatusFilter !== 'ALL' && t.status !== ticketStatusFilter) return false;
    if (ticketPriorityFilter !== 'ALL' && t.priority !== ticketPriorityFilter) return false;
    if (ticketTypeFilter !== 'ALL' && t.type !== ticketTypeFilter) return false;
    if (ticketSearch) {
      const q = ticketSearch.toLowerCase();
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        (t.assetTag && t.assetTag.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const priorityBadgeClasses: Record<ITTicketPriority, string> = {
    CRITICAL: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30 font-bold',
    URGENT: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30 font-bold',
    HIGH: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 font-bold',
    NORMAL: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30',
    LOW: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30',
  };

  const statusBadgeClasses: Record<ITTicketStatus, string> = {
    NEW: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
    TRIAGED: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
    ASSIGNED: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30',
    IN_PROGRESS: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-bold',
    ON_HOLD: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
    PENDING_USER: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
    PENDING_VENDOR: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30',
    RESOLVED: 'bg-emerald-600 text-white font-bold',
    CLOSED: 'bg-slate-600 text-white font-medium',
    CANCELLED: 'bg-slate-400/20 text-slate-500 border-slate-400/30 line-through',
    REOPENED: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 font-bold',
  };

  const currentReportResult = itReportsService.generateReport(selectedReportId, organizationId);

  return (
    <div className="w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Banner / System Status Alert if Active Outage */}
      {activeOutagesCount > 0 && (
        <div className="bg-rose-600 text-white px-6 py-2.5 text-xs font-semibold flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 animate-bounce" />
            <span>
              ACTIVE TECHNOLOGY DISRUPTION: {outages.find((o) => o.status === 'ACTIVE')?.service} — {outages.find((o) => o.status === 'ACTIVE')?.publicSummary}
            </span>
          </div>
          <button
            onClick={() => handleTabChange('outages')}
            className="underline hover:text-rose-100 font-bold flex items-center gap-1 cursor-pointer"
          >
            <span>View Outage Board</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Primary Header */}
      <header className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-900/20">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                IT Service Desk & Digital Operations
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                Phase 19D Enterprise
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Technology helpdesk, classroom AV, network infrastructure, software licensing & SLA command center.
            </p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={loadAllData}
            title="Refresh IT Operations"
            className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => setIsCreateRequestOpen(true)}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Package className="w-4 h-4" />
            <span>Request Service</span>
          </button>

          <button
            onClick={() => setIsCreateTicketOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Ticket</span>
          </button>
        </div>
      </header>

      {/* Full-Width Workspace Navigation Tabs */}
      <nav className="px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex overflow-x-auto gap-1 text-xs font-semibold shrink-0 select-none no-scrollbar">
        {[
          { id: 'dashboard', label: 'Command Center', icon: Activity },
          { id: 'tickets', label: `Ticket Queue (${tickets.length})`, icon: Headphones },
          { id: 'requests', label: `Service Catalog (${requests.length})`, icon: Package },
          { id: 'incidents', label: `Incidents (${incidents.length})`, icon: Flame },
          { id: 'problems', label: `Problem Records (${problems.length})`, icon: Database },
          { id: 'changes', label: `Change Control (${changes.length})`, icon: GitPullRequest },
          { id: 'outages', label: `Outages (${outages.length})`, icon: AlertTriangle },
          { id: 'services', label: 'Service Status', icon: Activity },
          { id: 'licenses', label: `Software Licenses (${licenses.length})`, icon: FileCheck2 },
          { id: 'knowledge-base', label: `Knowledge Base (${articles.length})`, icon: BookOpen },
          { id: 'contracts', label: `Contracts & SLA (${contracts.length})`, icon: Award },
          { id: 'reports', label: '30 IT Reports', icon: Download },
          { id: 'alerts', label: `Data Integrity (${dataQualityIssues.length})`, icon: ShieldAlert },
          { id: 'settings', label: 'Settings', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id as ITTab)}
              className={`py-3 px-3 border-b-2 flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Workspace Body */}
      <main className="flex-1 p-6 space-y-6">
        {/* ================================================================= */}
        {/* 1. DASHBOARD: IT COMMAND CENTER */}
        {/* ================================================================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              <button
                onClick={() => handleTabChange('tickets')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Open Tickets</span>
                <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono">{openTicketsCount}</span>
                <span className="text-[10px] text-indigo-600 font-semibold block mt-0.5">Active Queue</span>
              </button>
              <button
                onClick={() => handleTabChange('tickets')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Urgent / Critical</span>
                <span className="text-xl font-extrabold text-rose-600 font-mono">{urgentTicketsCount}</span>
                <span className="text-[10px] text-rose-600 font-semibold block mt-0.5">P1 / P2 Severity</span>
              </button>
              <button
                onClick={() => handleTabChange('tickets')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Unassigned</span>
                <span className="text-xl font-extrabold text-amber-600 font-mono">{unassignedTicketsCount}</span>
                <span className="text-[10px] text-amber-600 font-semibold block mt-0.5">Triage Needed</span>
              </button>
              <button
                onClick={() => handleTabChange('tickets')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">SLA Breaches</span>
                <span className="text-xl font-extrabold text-red-600 font-mono">{slaBreachesCount}</span>
                <span className="text-[10px] text-red-500 font-semibold block mt-0.5">Overdue Horizon</span>
              </button>
              <button
                onClick={() => handleTabChange('incidents')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Active Incidents</span>
                <span className="text-xl font-extrabold text-orange-600 font-mono">{activeIncidentsCount}</span>
                <span className="text-[10px] text-orange-500 font-semibold block mt-0.5">Disruptions</span>
              </button>
              <button
                onClick={() => handleTabChange('outages')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Active Outages</span>
                <span className="text-xl font-extrabold text-purple-600 font-mono">{activeOutagesCount}</span>
                <span className="text-[10px] text-purple-500 font-semibold block mt-0.5">Downtime</span>
              </button>
              <button
                onClick={() => handleTabChange('requests')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Catalog Requests</span>
                <span className="text-xl font-extrabold text-emerald-600 font-mono">{pendingRequestsCount}</span>
                <span className="text-[10px] text-emerald-500 font-semibold block mt-0.5">Fulfillment</span>
              </button>
              <button
                onClick={() => handleTabChange('licenses')}
                className="p-3.5 text-left bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Expiring Licenses</span>
                <span className="text-xl font-extrabold text-cyan-600 font-mono">{expiringLicensesCount}</span>
                <span className="text-[10px] text-cyan-500 font-semibold block mt-0.5">&lt; 30 Days</span>
              </button>
            </div>

            {/* Status Board Quick Peek */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-500" />
                    <span>Campus Technology Health & System Status</span>
                  </h3>
                  <p className="text-xs text-slate-500">Live operational status across core campus digital infrastructure.</p>
                </div>
                <button
                  onClick={() => setIsChangeStatusOpen(true)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition-colors"
                >
                  Update Service Status
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {serviceStatuses.slice(0, 6).map((srv) => (
                  <div
                    key={srv.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between"
                  >
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">{srv.serviceName}</span>
                    <div className="flex items-center gap-1.5 mt-2">
                      <div className={`w-2 h-2 rounded-full ${srv.status === 'OPERATIONAL' ? 'bg-emerald-500' : srv.status === 'DEGRADED' ? 'bg-amber-500' : 'bg-rose-500'}`} />
                      <span className={`text-[11px] font-bold ${srv.status === 'OPERATIONAL' ? 'text-emerald-600' : srv.status === 'DEGRADED' ? 'text-amber-600' : 'text-rose-600'}`}>
                        {srv.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Split Sections: Recent Incidents vs Priority Tickets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Critical & High Priority Tickets */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Headphones className="w-4 h-4 text-indigo-500" />
                    <span>Priority Support Queue (Urgent & In-Progress)</span>
                  </h3>
                  <button onClick={() => handleTabChange('tickets')} className="text-xs text-indigo-600 font-bold hover:underline cursor-pointer">
                    View All &rarr;
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tickets.slice(0, 4).map((tkt) => (
                    <div
                      key={tkt.id}
                      onClick={() => setSelectedTicket(tkt)}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 rounded-lg cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-[11px] font-bold text-indigo-600">{tkt.ticketNumber}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border ${priorityBadgeClasses[tkt.priority]}`}>{tkt.priority}</span>
                          <span className="text-[10px] text-slate-500 truncate">{tkt.location}</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{tkt.title}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`text-[10px] px-2 py-0.5 rounded border block ${statusBadgeClasses[tkt.status]}`}>
                          {tkt.status}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          Tech: {tkt.assignedTechnicianName?.split(' ')[0] || 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Major Technology Incidents */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Flame className="w-4 h-4 text-rose-500" />
                    <span>Active Incidents & Disruptions</span>
                  </h3>
                  <button onClick={() => handleTabChange('incidents')} className="text-xs text-rose-600 font-bold hover:underline cursor-pointer">
                    View Incidents &rarr;
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {incidents.slice(0, 3).map((inc) => (
                    <div key={inc.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-rose-600">{inc.incidentNumber}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                            {inc.severity}
                          </span>
                          <span className="text-[11px] text-slate-500 font-semibold">{inc.affectedService}</span>
                        </div>
                        <span className="font-bold text-xs text-slate-700 dark:text-slate-300">{inc.status}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{inc.title}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{inc.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 2. TICKETS: ENTERPRISE TICKET QUEUE */}
        {/* ================================================================= */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            {/* Filter Toolbar */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-1 min-w-[280px]">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={ticketSearch}
                    onChange={(e) => setTicketSearch(e.target.value)}
                    placeholder="Search by ticket #, title, requester, asset tag, or room..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={ticketStatusFilter}
                  onChange={(e) => setTicketStatusFilter(e.target.value)}
                  className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="NEW">NEW</option>
                  <option value="TRIAGED">TRIAGED</option>
                  <option value="ASSIGNED">ASSIGNED</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="ON_HOLD">ON_HOLD</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>

                <select
                  value={ticketPriorityFilter}
                  onChange={(e) => setTicketPriorityFilter(e.target.value)}
                  className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  <option value="ALL">All Priorities</option>
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="URGENT">URGENT</option>
                  <option value="HIGH">HIGH</option>
                  <option value="NORMAL">NORMAL</option>
                  <option value="LOW">LOW</option>
                </select>

                <select
                  value={ticketTypeFilter}
                  onChange={(e) => setTicketTypeFilter(e.target.value)}
                  className="px-2.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  <option value="ALL">All Categories</option>
                  <option value="CLASSROOM_TECHNOLOGY">Classroom AV</option>
                  <option value="HARDWARE_SUPPORT">Hardware</option>
                  <option value="NETWORK_SUPPORT">Network / Wi-Fi</option>
                  <option value="PRINTER_SUPPORT">Printers</option>
                  <option value="SOFTWARE_SUPPORT">Software</option>
                  <option value="INCIDENT">Incident</option>
                </select>
              </div>
            </div>

            {/* Ticket Table */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Ticket #</th>
                      <th className="px-4 py-3">Subject / Issue</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Requester</th>
                      <th className="px-4 py-3">Assigned Tech</th>
                      <th className="px-4 py-3">SLA Status</th>
                      <th className="px-4 py-3">Location / Asset</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredTickets.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                          No IT support tickets match the current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredTickets.map((tkt) => (
                        <tr
                          key={tkt.id}
                          onClick={() => setSelectedTicket(tkt)}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {tkt.ticketNumber}
                          </td>
                          <td className="px-4 py-3 max-w-[280px]">
                            <div className="font-bold text-slate-900 dark:text-white truncate">{tkt.title}</div>
                            <div className="text-[11px] text-slate-400 truncate">{tkt.category} &bull; {tkt.service}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-[10px] px-2 py-0.5 rounded border ${priorityBadgeClasses[tkt.priority]}`}>
                              {tkt.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-[10px] px-2 py-0.5 rounded border ${statusBadgeClasses[tkt.status]}`}>
                              {tkt.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{tkt.requesterName}</div>
                            <div className="text-[10px] text-slate-400 truncate">{tkt.department}</div>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                            {tkt.assignedTechnicianName || (
                              <span className="text-amber-600 font-semibold text-[11px]">Unassigned</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                              {tkt.slaStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-slate-700 dark:text-slate-300 truncate max-w-[150px]">{tkt.location}</div>
                            {tkt.assetTag && (
                              <div className="text-[10px] font-mono text-indigo-500 font-bold">{tkt.assetTag}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTicket(tkt);
                              }}
                              className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white rounded text-[11px] font-bold transition-colors"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 3. REQUESTS: SERVICE CATALOG & FULFILLMENT */}
        {/* ================================================================= */}
        {activeTab === 'requests' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Service Requisitions</h3>
                <p className="text-xs text-slate-500">Track formal device provisioning, software approvals, and classroom setups.</p>
              </div>
              <button
                onClick={() => setIsCreateRequestOpen(true)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Service Request</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {requests.map((req) => (
                <div key={req.id} className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-emerald-600">{req.requestNumber}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {req.status}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{req.serviceTitle}</h4>
                    <p className="text-[11px] text-slate-500">Requested by {req.requesterName} ({req.department})</p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg line-clamp-2">
                    {req.businessJustification}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span>Target: {req.targetCompletionDate || 'Flexible'}</span>
                    <span>Approver: {req.approverName || 'Pending'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 4. INCIDENTS: IT INCIDENTS & MAJOR INCIDENT BRIDGE */}
        {/* ================================================================= */}
        {activeTab === 'incidents' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Technology Incidents Register</h3>
                <p className="text-xs text-slate-500">Log outages, network backbone issues, and initiate Major Incident command.</p>
              </div>
              <button
                onClick={() => setIsReportIncidentOpen(true)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Declare Incident</span>
              </button>
            </div>

            <div className="space-y-3">
              {incidents.map((inc) => (
                <div key={inc.id} className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800">
                        {inc.incidentNumber}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-600 text-white">
                        {inc.severity}
                      </span>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {inc.affectedService}
                      </span>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
                      {inc.status}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{inc.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{inc.description}</p>

                  {inc.majorIncidentDetails?.isMajorIncident && (
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-lg text-xs space-y-1">
                      <span className="font-bold text-rose-800 dark:text-rose-300 block">Major Incident Command:</span>
                      <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                        <span>Commander: {inc.majorIncidentDetails.incidentCommander}</span>
                        <span>Technical Lead: {inc.majorIncidentDetails.technicalLead}</span>
                        <span>Impacted Users: ~{inc.majorIncidentDetails.impactedUserCountEstimated}</span>
                      </div>
                    </div>
                  )}

                  {/* Incident Timeline Snippet */}
                  <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                    Latest Timeline Note: {inc.timeline[0]?.description} ({new Date(inc.timeline[0]?.timestamp || inc.createdAt).toLocaleTimeString()})
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 5. PROBLEMS: PROBLEM MANAGEMENT */}
        {/* ================================================================= */}
        {activeTab === 'problems' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Known Error Database & Root-Cause Problems</h3>
            <div className="space-y-3">
              {problems.map((p) => (
                <div key={p.id} className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-purple-600">{p.problemNumber}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                      {p.status}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg">
                    <div>
                      <span className="font-semibold block text-slate-500">Root Cause:</span>
                      <span>{p.rootCause || 'Under investigation'}</span>
                    </div>
                    <div>
                      <span className="font-semibold block text-slate-500">Temporary Workaround:</span>
                      <span>{p.workaround || 'None recorded'}</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Linked to {p.relatedIncidentIds.length} incidents and {p.relatedTicketIds.length} tickets.
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 6. CHANGES: REQUEST FOR CHANGE (RFC) */}
        {/* ================================================================= */}
        {activeTab === 'changes' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Change Advisory Board (CAB) & RFC Queue</h3>
                <p className="text-xs text-slate-500">Manage production changes with mandatory rollback contingency plans.</p>
              </div>
              <button
                onClick={() => setIsCreateChangeOpen(true)}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Submit RFC Change</span>
              </button>
            </div>

            <div className="space-y-3">
              {changes.map((chg) => (
                <div key={chg.id} className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-purple-600">{chg.changeNumber}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                        Risk: {chg.risk}
                      </span>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                      {chg.status}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{chg.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{chg.description}</p>
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 rounded-lg text-xs space-y-1">
                    <span className="font-bold text-amber-900 dark:text-amber-300 block">Verified Rollback Contingency:</span>
                    <p className="text-[11px] text-slate-700 dark:text-slate-300">{chg.rollbackPlan}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 7. OUTAGES: OUTAGE BOARD & MAINTENANCE WINDOWS */}
        {/* ================================================================= */}
        {activeTab === 'outages' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Active Technology Outages & Maintenance Windows</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {outages.map((o) => (
                <div key={o.id} className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-indigo-600">{o.outageNumber}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${o.status === 'ACTIVE' ? 'bg-rose-600 text-white' : 'bg-blue-600 text-white'}`}>
                      {o.status}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{o.service}</h4>
                    <p className="text-xs text-slate-500">{o.publicSummary}</p>
                  </div>
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div>Zones: {o.affectedZones.join(', ')}</div>
                    <div>Est. Restoration: {new Date(o.estimatedRestoration).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 8. SERVICES: SYSTEM STATUS PAGE */}
        {/* ================================================================= */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Institutional Service Status Board</h3>
                <p className="text-xs text-slate-500">Live operational transparency across all school services.</p>
              </div>
              <button
                onClick={() => setIsChangeStatusOpen(true)}
                className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-bold"
              >
                Change Service Status
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {serviceStatuses.map((s) => (
                <div key={s.id} className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{s.serviceName}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${s.status === 'OPERATIONAL' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {s.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{s.message}</p>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Updated: {new Date(s.lastUpdated).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 9. LICENSES: SOFTWARE PRODUCT & SEAT MANAGEMENT */}
        {/* ================================================================= */}
        {activeTab === 'licenses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Software License Inventory & Seat Utilization</h3>
                <p className="text-xs text-slate-500">Avoid seat oversubscription and audit academic compliance.</p>
              </div>
              <button
                onClick={() => setIsCreateLicenseOpen(true)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register License</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {licenses.map((lic) => {
                const utilRate = lic.quantityPurchased > 0 ? Math.round((lic.quantityAssigned / lic.quantityPurchased) * 100) : 0;
                return (
                  <div key={lic.id} className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-blue-600">{lic.licenseNumber}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${lic.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {lic.status}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{lic.softwareProductName}</h4>
                      <p className="text-[11px] text-slate-400">Publisher: {lic.publisher} &bull; Vendor: {lic.vendorName}</p>
                    </div>

                    {/* Utilization Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">Seat Utilization ({utilRate}%)</span>
                        <span className="font-mono font-bold">{lic.quantityAssigned} / {lic.quantityPurchased}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${utilRate > 90 ? 'bg-rose-500' : 'bg-blue-500'}`}
                          style={{ width: `${Math.min(utilRate, 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>Available Seats: {lic.quantityAvailable}</span>
                        <span>Expires: {lic.endDate}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                      <button
                        onClick={() => setLicenseToAssign(lic)}
                        className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold text-xs rounded-lg hover:bg-indigo-100"
                      >
                        + Assign Seat
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 10. KNOWLEDGE BASE: SELF SERVICE */}
        {/* ================================================================= */}
        {activeTab === 'knowledge-base' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Self-Service IT Knowledge Base</h3>
                <p className="text-xs text-slate-500">Verified institutional technical procedures, printer guides, and Wi-Fi tips.</p>
              </div>
              <button
                onClick={() => setIsPublishKbOpen(true)}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publish Article</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {articles.map((art) => (
                <div key={art.id} className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-teal-600">{art.articleNumber}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      Audience: {art.audience}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{art.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{art.content}</p>
                  <ol className="list-decimal list-inside text-xs text-slate-600 dark:text-slate-400 space-y-1 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg">
                    {art.steps.slice(0, 3).map((st, i) => (
                      <li key={i} className="line-clamp-1">{st}</li>
                    ))}
                  </ol>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t">
                    <span>Views: {art.viewCount} &bull; Helpful: {art.helpfulVotes}</span>
                    <button
                      onClick={() => itKnowledgeService.voteHelpful(art.id)}
                      className="text-teal-600 hover:underline font-bold"
                    >
                      Helpful 👍
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 11. CONTRACTS & SLA */}
        {/* ================================================================= */}
        {activeTab === 'contracts' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Vendor IT Support Contracts & Hardware Warranties</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {contracts.map((cnt) => (
                <div key={cnt.id} className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-indigo-600">{cnt.contractNumber}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">{cnt.status}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{cnt.vendorName}</h4>
                  <p className="text-xs text-slate-500">{cnt.serviceCategory}</p>
                  <div className="text-xs bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg space-y-1">
                    <div>SLA: <span className="font-semibold">{cnt.slaCommitment}</span></div>
                    <div>Support Hours: <span className="font-semibold">{cnt.supportHours}</span></div>
                    <div>Contact: <span className="font-mono">{cnt.contactPhone}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 12. REPORTS: 30 ENTERPRISE IT REPORTS */}
        {/* ================================================================= */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Select IT Report:</label>
                <select
                  value={selectedReportId}
                  onChange={(e) => setSelectedReportId(e.target.value)}
                  className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border rounded-lg max-w-md font-medium"
                >
                  {IT_REPORTS_REGISTRY.map((rep) => (
                    <option key={rep.id} value={rep.id}>
                      [{rep.category}] {rep.title}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => {
                  const csv = itReportsService.exportReportToCsv(currentReportResult);
                  const blob = new Blob([csv], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${selectedReportId}_export.csv`;
                  a.click();
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            {/* Render Selected Report Table */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 dark:text-white">
                  {IT_REPORTS_REGISTRY.find((r) => r.id === selectedReportId)?.title}
                </span>
                <span className="text-slate-500 font-mono">Total Records: {currentReportResult.totalCount}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-950/60 border-b text-[11px] font-bold text-slate-500 uppercase">
                    <tr>
                      {currentReportResult.headers.map((h, i) => (
                        <th key={i} className="px-4 py-2.5">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {currentReportResult.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        {currentReportResult.headers.map((h, i) => (
                          <td key={i} className="px-4 py-2.5 font-medium">{row[h]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 13. ALERTS & DATA INTEGRITY */}
        {/* ================================================================= */}
        {activeTab === 'alerts' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">IT System Data Quality & Compliance Audits</h3>
            <div className="space-y-3">
              {dataQualityIssues.map((iss) => (
                <div key={iss.id} className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        {iss.severity}
                      </span>
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{iss.title}</span>
                    </div>
                    <p className="text-xs text-slate-500">{iss.description}</p>
                    <p className="text-[11px] text-indigo-600 font-semibold mt-1">Suggested Fix: {iss.suggestedAction}</p>
                  </div>
                  <button
                    onClick={() => {
                      itDataQualityService.resolveIssue(iss.id, session);
                      loadAllData();
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shrink-0"
                  >
                    Mark Resolved
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* 14. SETTINGS: SLA POLICIES & RETENTION */}
        {/* ================================================================= */}
        {activeTab === 'settings' && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-w-3xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Institutional IT Service Desk Parameters</h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="font-semibold block mb-1">Ticket Record Retention Policy</span>
                <span className="text-slate-500">5 years for standard tickets; 7 years for cyber-security and network outage records.</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="font-semibold block mb-1">Auto-Triage Rule Engine</span>
                <span className="text-emerald-600 font-bold">ACTIVE — Classroom technology routed to AV Team; Wi-Fi routed to Networks.</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                <span className="font-semibold block mb-1">Change Advisory Board Policy</span>
                <span className="text-slate-500">Mandatory backout rollback plan required for all Medium, High, and Critical RFC changes.</span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ALL MODALS */}
      <CreateTicketModal
        isOpen={isCreateTicketOpen}
        onClose={() => setIsCreateTicketOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <TicketDetailModal
        isOpen={!!selectedTicket}
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onUpdated={loadAllData}
        session={session}
      />

      <CreateServiceRequestModal
        isOpen={isCreateRequestOpen}
        onClose={() => setIsCreateRequestOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <ReportITIncidentModal
        isOpen={isReportIncidentOpen}
        onClose={() => setIsReportIncidentOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <CreateChangeRequestModal
        isOpen={isCreateChangeOpen}
        onClose={() => setIsCreateChangeOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <CreateSoftwareLicenseModal
        isOpen={isCreateLicenseOpen}
        onClose={() => setIsCreateLicenseOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <AssignLicenseModal
        isOpen={!!licenseToAssign}
        license={licenseToAssign}
        onClose={() => setLicenseToAssign(null)}
        onSuccess={loadAllData}
        session={session}
      />

      <PublishKnowledgeArticleModal
        isOpen={isPublishKbOpen}
        onClose={() => setIsPublishKbOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />

      <ChangeServiceStatusModal
        isOpen={isChangeStatusOpen}
        onClose={() => setIsChangeStatusOpen(false)}
        onSuccess={loadAllData}
        session={session}
      />
    </div>
  );
};
