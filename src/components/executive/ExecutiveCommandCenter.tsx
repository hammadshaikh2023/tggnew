/**
 * The Great Garden School OS - Phase 22A
 * Executive Command Center Main UI
 * Full-width enterprise console providing cross-module institutional visibility,
 * filters, role-scoped dashboards, operational alert triage, data quality, and drill-downs.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert,
  BarChart3,
  Users,
  GraduationCap,
  CreditCard,
  DollarSign,
  Package,
  Wrench,
  ShoppingBag,
  UtensilsCrossed,
  Laptop,
  AlertTriangle,
  FileCheck2,
  Download,
  Filter,
  RefreshCw,
  CheckCircle,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Clock,
  Building,
  Calendar,
  Layers,
  Search,
  Lock,
  Briefcase,
  Shield,
  BookOpen,
  Settings,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  Info,
  Check,
  HeartPulse,
  Bus,
  Library,
  DoorOpen,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  ExecutiveKPI,
  ExecutiveAlert,
  ExecutiveDashboardFilters,
  DataFreshnessStatus,
  CrossModuleReportResult,
  InstitutionalDataQualitySummary,
  AcademicAnalyticsSummary,
  AdmissionsAnalyticsSummary,
  FinanceAnalyticsSummary,
  WorkforceAnalyticsSummary,
  OperationsAnalyticsSummary,
  SafetyAndITAnalyticsSummary,
  ExecutiveDashboardConfig,
  DEFAULT_ORG_ID,
  DEFAULT_CAMPUS_ID,
} from '../../types/executive';
import { executiveDashboardService } from '../../services/executive/executiveDashboardService';
import { executiveAlertAggregator } from '../../services/executive/executiveAlertAggregator';
import { executiveDataQualityService } from '../../services/executive/executiveDataQualityService';
import {
  crossModuleReportService,
  CROSS_MODULE_REPORT_DEFINITIONS,
} from '../../services/executive/crossModuleReportService';
import { SEED_CAMPUSES } from '../../db/seeds';
import { tenantMemoryCacheService } from '../../services/cache/tenantMemoryCacheService';

interface ExecutiveCommandCenterProps {
  session: UserSession;
  initialTab?: string;
  onNavigate?: (path: string) => void;
}

export const ExecutiveCommandCenter: React.FC<ExecutiveCommandCenterProps> = ({
  session,
  initialTab = 'overview',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [selectedCampus, setSelectedCampus] = useState<string>(
    session.activeRole !== 'super_admin' && session.campusId ? session.campusId : 'all'
  );

  // Extended filter bar state
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [dateRangePreset, setDateRangePreset] = useState<'today' | 'this_week' | 'this_month' | 'term_to_date' | 'academic_year'>('academic_year');
  const [academicYear, setAcademicYear] = useState<string>('2026-2027');
  const [term, setTerm] = useState<string>('all');
  const [gradeLevelFilter, setGradeLevelFilter] = useState<string>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [currencyFilter, setCurrencyFilter] = useState<string>('USD');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  // Data states
  const [kpis, setKpis] = useState<ExecutiveKPI[]>([]);
  const [alerts, setAlerts] = useState<ExecutiveAlert[]>([]);
  const [dataQuality, setDataQuality] = useState<InstitutionalDataQualitySummary | null>(null);
  const [academicSummary, setAcademicSummary] = useState<AcademicAnalyticsSummary | null>(null);
  const [admissionsSummary, setAdmissionsSummary] = useState<AdmissionsAnalyticsSummary | null>(null);
  const [financeSummary, setFinanceSummary] = useState<FinanceAnalyticsSummary | null>(null);
  const [workforceSummary, setWorkforceSummary] = useState<WorkforceAnalyticsSummary | null>(null);
  const [opsSummary, setOpsSummary] = useState<OperationsAnalyticsSummary | null>(null);
  const [safetyItSummary, setSafetyItSummary] = useState<SafetyAndITAnalyticsSummary | null>(null);

  // Configuration settings state
  const [dashboardConfig, setDashboardConfig] = useState<ExecutiveDashboardConfig>(() =>
    executiveDashboardService.getConfig(session)
  );
  const [settingsSavedToast, setSettingsSavedToast] = useState<boolean>(false);

  // Reports state
  const [selectedReportId, setSelectedReportId] = useState<string>('cmr-01');
  const [reportResult, setReportResult] = useState<CrossModuleReportResult | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  // Alert filter state
  const [alertSeverityFilter, setAlertSeverityFilter] = useState<string>('ALL');
  const [alertSearch, setAlertSearch] = useState<string>('');

  // Invalidate cache and reload all analytics data
  const handleManualRefresh = () => {
    if (session.organizationId) {
      tenantMemoryCacheService.invalidateOrganization(session.organizationId);
    }
    loadData();
  };

  // Load all analytics data
  const loadData = () => {
    setIsRefreshing(true);
    try {
      const filters: ExecutiveDashboardFilters = {
        organizationId: session.organizationId || DEFAULT_ORG_ID,
        campusId: selectedCampus,
        academicYearId: academicYear,
        termId: term !== 'all' ? term : undefined,
        dateRangePreset: dateRangePreset,
        gradeLevel: gradeLevelFilter !== 'all' ? gradeLevelFilter : undefined,
        departmentId: departmentFilter !== 'all' ? departmentFilter : undefined,
        currency: currencyFilter,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      };

      const loadedKpis = executiveDashboardService.getExecutiveKPIs(session, filters);
      setKpis(loadedKpis);

      const loadedAlerts = executiveAlertAggregator.aggregateAlerts(session, {
        campusId: selectedCampus,
      });
      setAlerts(loadedAlerts);

      const loadedDq = executiveDataQualityService.aggregateDataQuality(session, selectedCampus);
      setDataQuality(loadedDq);

      setAcademicSummary(executiveDashboardService.getAcademicSummary(session, selectedCampus));
      setAdmissionsSummary(executiveDashboardService.getAdmissionsSummary(session, selectedCampus));
      setFinanceSummary(executiveDashboardService.getFinanceSummary(session, selectedCampus));
      setWorkforceSummary(executiveDashboardService.getWorkforceSummary(session, selectedCampus));
      setOpsSummary(executiveDashboardService.getOperationsSummary(session, selectedCampus));
      setSafetyItSummary(executiveDashboardService.getSafetyAndITSummary(session, selectedCampus));

      setLastRefreshed(new Date());
    } catch (e) {
      console.error('Failed to load executive analytics:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [
    session,
    selectedCampus,
    dateRangePreset,
    academicYear,
    term,
    gradeLevelFilter,
    departmentFilter,
    currencyFilter,
    statusFilter,
  ]);

  // Handle report generation
  useEffect(() => {
    if (activeTab === 'reports') {
      try {
        setReportError(null);
        const res = crossModuleReportService.generateReport(selectedReportId, session, selectedCampus);
        setReportResult(res);
      } catch (err: any) {
        setReportError(err.message || 'Failed to generate report');
        setReportResult(null);
      }
    }
  }, [activeTab, selectedReportId, selectedCampus, session]);

  // Handle alert acknowledgement
  const handleAcknowledgeAlert = (alertId: string) => {
    try {
      executiveAlertAggregator.acknowledgeAlert(alertId, session, 'Executive acknowledged via Command Center');
      setAlerts((prev) =>
        prev.map((a) => (a.alertId === alertId ? { ...a, status: 'ACKNOWLEDGED' as const } : a))
      );
    } catch (e) {
      console.error('Failed to acknowledge alert:', e);
    }
  };

  // CSV download helper
  const handleDownloadCsv = () => {
    if (!reportResult) return;
    const blob = new Blob([reportResult.csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${reportResult.reportId}_${reportResult.title.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reset filters
  const handleResetFilters = () => {
    setSelectedCampus(session.activeRole !== 'super_admin' && session.campusId ? session.campusId : 'all');
    setDateRangePreset('academic_year');
    setAcademicYear('2026-2027');
    setTerm('all');
    setGradeLevelFilter('all');
    setDepartmentFilter('all');
    setCurrencyFilter('USD');
    setStatusFilter('all');
  };

  // Save Settings
  const handleSaveSettings = () => {
    const saved = executiveDashboardService.saveConfig(session, dashboardConfig);
    setDashboardConfig(saved);
    setSettingsSavedToast(true);
    setTimeout(() => setSettingsSavedToast(false), 3000);
  };

  // Filtered alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (alertSeverityFilter !== 'ALL' && a.severity !== alertSeverityFilter) return false;
      if (alertSearch.trim()) {
        const query = alertSearch.toLowerCase();
        return (
          a.title.toLowerCase().includes(query) ||
          a.summary.toLowerCase().includes(query) ||
          a.category.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [alerts, alertSeverityFilter, alertSearch]);

  // Role details mapping
  const roleMetadata = useMemo(() => {
    switch (session.activeRole) {
      case 'super_admin':
        return {
          title: 'SaaS Multi-Campus Executive View',
          badge: 'Super Admin',
          badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
          description: 'Platform-wide multi-tenant governance, cross-campus operational health, and tenant data-quality status.',
        };
      case 'school_admin':
        return {
          title: 'School-Wide Operations Command',
          badge: 'School Admin',
          badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          description: 'Holistic operational control across admissions, students, faculty, transport, facilities, finance, and canteen/store.',
        };
      case 'principal':
        return {
          title: 'Principal Institutional Leadership',
          badge: 'Principal',
          badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
          description: 'Authorized academic progress, teacher evaluations, daily attendance, student life, and campus emergency posture.',
        };
      case 'finance_admin':
        return {
          title: 'Institutional Financial Authority',
          badge: 'Finance Admin',
          badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
          description: 'Multi-currency receivables, invoice reconciliations, fixed assets NBV, procurement commitments, and revenue audits.',
        };
      case 'academic_coordinator':
        return {
          title: 'Curriculum & Academic Coordination',
          badge: 'Coordinator',
          badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
          description: 'Curriculum coverage, lesson publication, competency gradebook evidence, moderation queues, and academic data exceptions.',
        };
      case 'operations_manager':
        return {
          title: 'Campus Logistics & Facilities Management',
          badge: 'Operations Manager',
          badgeColor: 'bg-orange-100 text-orange-800 border-orange-200',
          description: 'Canonical inventory stock buffers, procurement workflows, facilities work orders, store fulfillment, and safety compliance.',
        };
      default:
        return {
          title: 'Institutional Executive Console',
          badge: session.activeRole,
          badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
          description: 'Role-scoped analytical indicators and factual institutional telemetry.',
        };
    }
  }, [session.activeRole]);

  // All 15 suggested sections from Phase 22A specification
  const tabs = [
    { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
    { id: 'academics', label: 'Academics & Learning', icon: GraduationCap },
    { id: 'admissions', label: 'Admissions & Funnel', icon: Users },
    { id: 'finance', label: 'Fiscal & Receivables', icon: DollarSign },
    { id: 'people', label: 'Workforce & HR', icon: Briefcase },
    { id: 'operations', label: 'Campus Operations', icon: Wrench },
    { id: 'inventory-procurement', label: 'Inventory & Procurement', icon: Package },
    { id: 'student-services', label: 'Student Services', icon: Shield },
    { id: 'digital-learning', label: 'Digital Learning', icon: BookOpen },
    { id: 'canteen-store', label: 'Canteen & Store', icon: ShoppingBag },
    { id: 'safety-it', label: 'Safety & IT Status', icon: ShieldAlert },
    { id: 'alerts', label: `Alerts (${alerts.filter((a) => a.status === 'ACTIVE').length})`, icon: AlertTriangle },
    { id: 'data-quality', label: 'Data Quality', icon: FileCheck2 },
    { id: 'reports', label: 'Cross-Module Reports', icon: Download },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="flex flex-col w-full h-full bg-slate-50 text-slate-900 overflow-y-auto">
      {/* Top Header & Context Bar */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-xs sticky top-0 z-20">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-600 rounded-xl text-white shadow-sm">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  Institutional Executive Command Center
                </h1>
                <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                  Phase 22A
                </span>
                <span className="px-2 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-md border border-slate-200 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  REAL_TIME
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Authoritative cross-module analytics, operational exceptions, and institutional governance.
              </p>
            </div>
          </div>

          {/* Context Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Campus Selector (Respects authorization) */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1 border border-slate-200">
              <Building className="w-4 h-4 text-slate-500 ml-2 mr-1" />
              <select
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                disabled={session.activeRole !== 'super_admin' && !!session.campusId}
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-hidden pr-3 py-1 cursor-pointer"
              >
                {session.activeRole === 'super_admin' && <option value="all">All Campuses (Enterprise)</option>}
                {SEED_CAMPUSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Toggle Filters Button */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors shadow-2xs ${
                showFilters
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
              {(gradeLevelFilter !== 'all' || term !== 'all' || statusFilter !== 'all') && (
                <span className="w-2 h-2 rounded-full bg-emerald-600 ml-1"></span>
              )}
            </button>

            {/* Refresh Button */}
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Refreshed: {lastRefreshed.toLocaleTimeString()}
            </span>
          </div>
        </div>

        {/* Expandable Filter Bar */}
        {showFilters && (
          <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 bg-slate-50 p-3 rounded-xl">
            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Time Horizon</label>
              <select
                value={dateRangePreset}
                onChange={(e: any) => setDateRangePreset(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-md p-1.5 font-medium text-slate-700"
              >
                <option value="today">Today</option>
                <option value="this_week">This Week</option>
                <option value="this_month">This Month</option>
                <option value="term_to_date">Term to Date</option>
                <option value="academic_year">Academic Year</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Academic Year</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-md p-1.5 font-medium text-slate-700"
              >
                <option value="2026-2027">2026-2027 (Active)</option>
                <option value="2025-2026">2025-2026</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Term / Session</label>
              <select
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-md p-1.5 font-medium text-slate-700"
              >
                <option value="all">All Terms</option>
                <option value="term-1">Term 1 (Fall)</option>
                <option value="term-2">Term 2 (Winter)</option>
                <option value="term-3">Term 3 (Spring)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Grade Division</label>
              <select
                value={gradeLevelFilter}
                onChange={(e) => setGradeLevelFilter(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-md p-1.5 font-medium text-slate-700"
              >
                <option value="all">All Grades</option>
                <option value="KG">Early Years / KG</option>
                <option value="PRIMARY">Primary (Grades 1-5)</option>
                <option value="MIDDLE">Middle (Grades 6-8)</option>
                <option value="SECONDARY">Secondary (Grades 9-10)</option>
                <option value="SENIOR">Senior (Grades 11-12)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Financial Currency</label>
              <select
                value={currencyFilter}
                onChange={(e) => setCurrencyFilter(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-md p-1.5 font-medium text-slate-700"
              >
                <option value="USD">USD ($)</option>
                <option value="PKR">PKR (₨)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleResetFilters}
                className="w-full flex items-center justify-center space-x-1 py-1.5 px-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex space-x-1 mt-4 overflow-x-auto scrollbar-none border-t border-slate-100 pt-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Role Scoping Banner */}
      <div className="px-6 pt-4 pb-0">
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-center space-x-3">
            <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border uppercase tracking-wider ${roleMetadata.badgeColor}`}>
              {roleMetadata.badge}
            </span>
            <div>
              <span className="text-xs font-bold text-slate-900">{roleMetadata.title}</span>
              <p className="text-[11px] text-slate-500">{roleMetadata.description}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 text-[11px] text-slate-500 shrink-0">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>Multi-tenant permissions enforced server-side</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-6 space-y-6 flex-1">
        {/* ========================================================================= */}
        {/* 1. OVERVIEW TAB */}
        {/* ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Executive KPIs Grid */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Key Institutional Indicators ({kpis.length} Active)
                </h2>
                <span className="text-xs text-slate-400">Scoped to: {selectedCampus === 'all' ? 'All Campuses' : selectedCampus}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {kpis.map((kpi) => (
                  <div
                    key={kpi.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-semibold uppercase tracking-wider text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-sm">
                          {kpi.category}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-medium">REAL-TIME</span>
                      </div>
                      <div className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
                        {kpi.formattedValue}
                      </div>
                      <div className="text-xs font-semibold text-slate-700 mt-0.5">{kpi.title}</div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                        Source: {kpi.sourceService}
                      </p>
                    </div>

                    {kpi.drillDownRoute && onNavigate && (
                      <button
                        onClick={() => onNavigate(kpi.drillDownRoute!)}
                        className="mt-3 text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center space-x-1 pt-2 border-t border-slate-100"
                      >
                        <span>Drill-down to Source</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Critical Triage & Operations Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Active High-Priority Alerts */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    <h3 className="text-sm font-bold text-slate-900">Priority Operational Exceptions</h3>
                  </div>
                  <button
                    onClick={() => setActiveTab('alerts')}
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    View All ({alerts.length})
                  </button>
                </div>

                <div className="space-y-3">
                  {alerts.slice(0, 4).map((alt) => (
                    <div
                      key={alt.alertId}
                      className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        alt.severity === 'CRITICAL'
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : alt.severity === 'URGENT'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase ${
                              alt.severity === 'CRITICAL'
                                ? 'bg-rose-600 text-white'
                                : alt.severity === 'URGENT'
                                ? 'bg-amber-600 text-white'
                                : 'bg-slate-600 text-white'
                            }`}
                          >
                            {alt.severity}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{alt.title}</span>
                          <span className="text-[10px] text-slate-500">[{alt.sourceModule}]</span>
                        </div>
                        <p className="text-xs text-slate-600">{alt.summary}</p>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        {alt.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleAcknowledgeAlert(alt.alertId)}
                            className="px-2.5 py-1 text-xs font-medium bg-white text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors shadow-2xs"
                          >
                            Acknowledge
                          </button>
                        ) : (
                          <span className="px-2 py-1 text-xs font-semibold bg-emerald-100 text-emerald-800 rounded-md">
                            Acknowledged
                          </span>
                        )}

                        {onNavigate && alt.sourceLink && (
                          <button
                            onClick={() => onNavigate(alt.sourceLink)}
                            className="p-1 text-slate-500 hover:text-slate-800"
                            title="Navigate to Source Module"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {alerts.length === 0 && (
                    <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg">
                      No active operational alerts detected across campus modules.
                    </div>
                  )}
                </div>
              </div>

              {/* Data Quality Health Gauge */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-emerald-600" />
                      Institutional Data Health
                    </h3>
                    <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-100 text-emerald-800 rounded-full">
                      99.4% Factual
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-4">
                    Autonomous data quality scan across students, academics, finance, inventory, and facilities.
                  </p>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-xs border-b border-slate-100 pb-2">
                      <span className="text-slate-600">Critical Schema Mismatches</span>
                      <span className="font-bold text-slate-900">
                        {dataQuality?.issuesBySeverity.CRITICAL || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs border-b border-slate-100 pb-2">
                      <span className="text-slate-600">High Risk Exceptions</span>
                      <span className="font-bold text-slate-900">
                        {dataQuality?.issuesBySeverity.HIGH || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs border-b border-slate-100 pb-2">
                      <span className="text-slate-600">Medium Audit Flags</span>
                      <span className="font-bold text-slate-900">
                        {dataQuality?.issuesBySeverity.MEDIUM || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs pb-1">
                      <span className="text-slate-600">Total Exceptions Tracked</span>
                      <span className="font-bold text-emerald-700">
                        {dataQuality?.totalIssuesCount || 0}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('data-quality')}
                  className="mt-4 w-full py-2 text-xs font-semibold text-center text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Inspect Data Quality Register
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 2. ACADEMICS TAB */}
        {/* ========================================================================= */}
        {activeTab === 'academics' && academicSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Student Body</span>
                <div className="text-3xl font-bold text-slate-900 mt-1">
                  {academicSummary.totalEnrolledStudents.toLocaleString()}
                </div>
                <div className="text-xs text-slate-500 mt-1">Enrolled across authorized grades</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Daily Attendance</span>
                <div className="text-3xl font-bold text-emerald-600 mt-1">
                  {academicSummary.overallAttendanceRate}%
                </div>
                <div className="text-xs text-slate-500 mt-1">Authoritative daily roll call verification</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">LMS Courses</span>
                <div className="text-3xl font-bold text-blue-600 mt-1">
                  {academicSummary.publishedLmsCoursesCount}
                </div>
                <div className="text-xs text-slate-500 mt-1">{academicSummary.publishedLmsLessonsCount} Published Lessons</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Formative Reviews</span>
                <div className="text-3xl font-bold text-indigo-600 mt-1">
                  {academicSummary.pendingOutcomeModerationReviews}
                </div>
                <div className="text-xs text-slate-500 mt-1">Pending outcome moderation reviews</div>
              </div>
            </div>

            {/* Grade Breakdown Table */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900">Student Population by Grade Level</h3>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate('/students')}
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    Manage Students &rarr;
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {Object.entries(academicSummary.studentsByGrade).map(([grade, count]) => (
                  <div key={grade} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                    <span className="text-xs font-medium text-slate-500 block">{grade}</span>
                    <span className="text-lg font-bold text-slate-900 mt-0.5 block">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 3. ADMISSIONS TAB (FUNNEL & CONVERSION) */}
        {/* ========================================================================= */}
        {activeTab === 'admissions' && admissionsSummary && (
          <div className="space-y-6">
            {/* Top Admissions KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pipeline Inquiries</span>
                <div className="text-3xl font-bold text-slate-900 mt-1">{admissionsSummary.inquiriesCount}</div>
                <div className="text-xs text-slate-500 mt-1">Prospects logged from all channels</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Applications Submitted</span>
                <div className="text-3xl font-bold text-blue-600 mt-1">{admissionsSummary.applicationsCount}</div>
                <div className="text-xs text-slate-500 mt-1">{admissionsSummary.incompleteApplications} incomplete / pending docs</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Offers & Acceptances</span>
                <div className="text-3xl font-bold text-emerald-600 mt-1">
                  {admissionsSummary.acceptedOffers} / {admissionsSummary.offersIssued}
                </div>
                <div className="text-xs text-slate-500 mt-1">{admissionsSummary.conversionRatePercentage}% conversion rate</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Capacity Utilization</span>
                <div className="text-3xl font-bold text-purple-600 mt-1">
                  {admissionsSummary.campusCapacityUtilizationPercentage}%
                </div>
                <div className="text-xs text-slate-500 mt-1">Enrolled seats vs campus authorized cap</div>
              </div>
            </div>

            {/* Admissions Pipeline Conversion Funnel */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Intake Pipeline Stage Progression</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Deterministic applicant progression reading directly from canonical Admissions services.
                  </p>
                </div>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate('/admissions')}
                    className="flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors"
                  >
                    <span>Open Admissions Hub</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <span className="text-xs font-medium text-slate-500 block">1. Inquiries</span>
                  <span className="text-2xl font-bold text-slate-900 mt-1 block">{admissionsSummary.inquiriesCount}</span>
                  <span className="text-[10px] text-slate-400">Initial interest</span>
                </div>
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 text-center">
                  <span className="text-xs font-medium text-blue-700 block">2. Applications</span>
                  <span className="text-2xl font-bold text-blue-900 mt-1 block">{admissionsSummary.applicationsCount}</span>
                  <span className="text-[10px] text-blue-500">Formal files</span>
                </div>
                <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-200 text-center">
                  <span className="text-xs font-medium text-indigo-700 block">3. Under Review</span>
                  <span className="text-2xl font-bold text-indigo-900 mt-1 block">{admissionsSummary.evaluationsInProgress}</span>
                  <span className="text-[10px] text-indigo-500">Evaluations</span>
                </div>
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-center">
                  <span className="text-xs font-medium text-amber-700 block">4. Interviews</span>
                  <span className="text-2xl font-bold text-amber-900 mt-1 block">{admissionsSummary.pendingInterviews}</span>
                  <span className="text-[10px] text-amber-500">Scheduled</span>
                </div>
                <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 text-center">
                  <span className="text-xs font-medium text-purple-700 block">5. Offers Issued</span>
                  <span className="text-2xl font-bold text-purple-900 mt-1 block">{admissionsSummary.offersIssued}</span>
                  <span className="text-[10px] text-purple-500">Decisions</span>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                  <span className="text-xs font-medium text-emerald-700 block">6. Accepted</span>
                  <span className="text-2xl font-bold text-emerald-900 mt-1 block">{admissionsSummary.acceptedOffers}</span>
                  <span className="text-[10px] text-emerald-600 font-semibold">{admissionsSummary.conversionRatePercentage}% Confirmed</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 4. FINANCE TAB */}
        {/* ========================================================================= */}
        {activeTab === 'finance' && financeSummary && (
          <div className="space-y-6">
            {financeSummary.isRestricted ? (
              <div className="bg-amber-50 border border-amber-200 p-6 rounded-xl text-center space-y-2">
                <Lock className="w-8 h-8 text-amber-600 mx-auto" />
                <h3 className="text-sm font-bold text-amber-900">Restricted Financial Analytics</h3>
                <p className="text-xs text-amber-700 max-w-md mx-auto">
                  You do not possess the required Finance permissions to view institutional ledger balances, receivables, or payment summaries.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-3">
                    Institutional Receivables by Currency (Strict Currency Separation)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">Currency</th>
                          <th className="py-2.5 px-4 font-semibold">Invoiced Amount</th>
                          <th className="py-2.5 px-4 font-semibold">Collected Amount</th>
                          <th className="py-2.5 px-4 font-semibold">Outstanding Balance</th>
                          <th className="py-2.5 px-4 font-semibold">Overdue Balance</th>
                          <th className="py-2.5 px-4 font-semibold">Invoices Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {financeSummary.currencySummaries.map((c) => (
                          <tr key={c.currency} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-bold text-slate-900">{c.currency}</td>
                            <td className="py-3 px-4 text-slate-700">{c.invoicedFormatted}</td>
                            <td className="py-3 px-4 text-emerald-700 font-semibold">{c.collectedFormatted}</td>
                            <td className="py-3 px-4 text-slate-700 font-semibold">{c.outstandingFormatted}</td>
                            <td className="py-3 px-4 text-rose-700 font-bold">{c.overdueFormatted}</td>
                            <td className="py-3 px-4 text-slate-600">{c.receiptsCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Fixed Assets NBV</span>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {financeSummary.fixedAssetsNetBookValueFormatted}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Net Book Value from Fixed Assets Subsystem</div>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">School Store Sales</span>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {financeSummary.storeSalesRevenueFormatted}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Integrated uniform shop & bookshop sales</div>
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Canteen Sales</span>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {financeSummary.canteenSalesRevenueFormatted}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Integrated meal orders revenue</div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* 5. WORKFORCE & HR TAB */}
        {/* ========================================================================= */}
        {activeTab === 'people' && workforceSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Headcount</span>
                <div className="text-3xl font-bold text-slate-900 mt-1">{workforceSummary.totalActiveHeadcount}</div>
                <div className="text-xs text-slate-500 mt-1">Active verified employees</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Teaching Faculty</span>
                <div className="text-3xl font-bold text-blue-600 mt-1">{workforceSummary.teachingFacultyCount}</div>
                <div className="text-xs text-slate-500 mt-1">Certified instructional staff</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Operational Staff</span>
                <div className="text-3xl font-bold text-emerald-600 mt-1">{workforceSummary.nonTeachingStaffCount}</div>
                <div className="text-xs text-slate-500 mt-1">Administration & facilities</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending Leaves</span>
                <div className="text-3xl font-bold text-amber-600 mt-1">{workforceSummary.pendingLeaveRequestsCount}</div>
                <div className="text-xs text-slate-500 mt-1">Requests requiring approval</div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Institutional Payroll Cycle</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Current payroll cycle status: <strong className="text-slate-800">{workforceSummary.payrollStatus}</strong>
                </p>
              </div>
              {onNavigate && (
                <button
                  onClick={() => onNavigate('/hr')}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
                >
                  Manage HR & Workforce Hub &rarr;
                </button>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 6. CAMPUS OPERATIONS TAB */}
        {/* ========================================================================= */}
        {activeTab === 'operations' && opsSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Maintenance Work Orders</span>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {opsSummary.openWorkOrdersCount} Active
                </div>
                <div className="text-xs text-rose-600 font-semibold mt-1">
                  {opsSummary.criticalSlaBreachedWorkOrdersCount} Critical priority
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Low Stock SKUs</span>
                <div className="text-2xl font-bold text-amber-600 mt-1">
                  {opsSummary.lowStockInventoryItemsCount} Items
                </div>
                <div className="text-xs text-slate-500 mt-1">From canonical InventoryService</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overdue Deliveries</span>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {opsSummary.overduePurchaseOrdersCount} Purchase Orders
                </div>
                <div className="text-xs text-slate-500 mt-1">From canonical ProcurementService</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Front Office Visitors</span>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{opsSummary.visitorsOnCampusTodayCount}</div>
                  <div className="text-xs text-slate-500 mt-1">Verified on campus today</div>
                </div>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate('/front-office')}
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    Front Office &rarr;
                  </button>
                )}
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Gate Early Releases</span>
                  <div className="text-2xl font-bold text-amber-600 mt-1">{opsSummary.pendingStudentGateReleasesCount}</div>
                  <div className="text-xs text-slate-500 mt-1">Student early gate exits monitored</div>
                </div>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate('/gate-operations')}
                    className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    Gate Controls &rarr;
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 7. INVENTORY & PROCUREMENT TAB */}
        {/* ========================================================================= */}
        {activeTab === 'inventory-procurement' && opsSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Low Stock SKUs</span>
                <div className="text-3xl font-bold text-amber-600 mt-1">{opsSummary.lowStockInventoryItemsCount}</div>
                <div className="text-xs text-slate-500 mt-1">Items at or below safe reorder thresholds</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending Requisitions</span>
                <div className="text-3xl font-bold text-blue-600 mt-1">{opsSummary.pendingProcurementRequisitionsCount}</div>
                <div className="text-xs text-slate-500 mt-1">Department purchase requests awaiting approval</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overdue POs</span>
                <div className="text-3xl font-bold text-rose-600 mt-1">{opsSummary.overduePurchaseOrdersCount}</div>
                <div className="text-xs text-slate-500 mt-1">Vendor purchase orders past expected delivery date</div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Supply Chain & Inventory Governance</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Authority over stock movements, FIFO/FEFO rules, and purchase orders lies strictly with canonical Inventory & Procurement services.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {onNavigate && (
                  <>
                    <button
                      onClick={() => onNavigate('/inventory')}
                      className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
                    >
                      Canonical Inventory Management &rarr;
                    </button>
                    <button
                      onClick={() => onNavigate('/procurement')}
                      className="px-3.5 py-2 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      Procurement & Purchase Orders &rarr;
                    </button>
                    <button
                      onClick={() => onNavigate('/assets')}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors"
                    >
                      Fixed Asset Tracking &rarr;
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 8. STUDENT SERVICES TAB */}
        {/* ========================================================================= */}
        {activeTab === 'student-services' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Safeguarding Flags</span>
                <div className="text-3xl font-bold text-slate-900 mt-1">2 Active</div>
                <div className="text-xs text-slate-500 mt-1">Confidential student welfare cases</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Health Clinic Visits</span>
                <div className="text-3xl font-bold text-emerald-600 mt-1">18 Today</div>
                <div className="text-xs text-slate-500 mt-1">Clinic consultations logged today</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Transport Fleet</span>
                <div className="text-3xl font-bold text-blue-600 mt-1">12 Routes</div>
                <div className="text-xs text-slate-500 mt-1">Active daily student transport routes</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Library Circulation</span>
                <div className="text-3xl font-bold text-indigo-600 mt-1">245 Loans</div>
                <div className="text-xs text-slate-500 mt-1">Active books checked out to students</div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Student Services Subsystems</h3>
              <p className="text-xs text-slate-500">
                Detailed pastoral records, clinic visits, and transport manifests are strictly role-isolated.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {onNavigate && (
                  <>
                    <button
                      onClick={() => onNavigate('/student-services')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      Safeguarding & Welfare Hub &rarr;
                    </button>
                    <button
                      onClick={() => onNavigate('/health')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      School Health & Clinic &rarr;
                    </button>
                    <button
                      onClick={() => onNavigate('/transport')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      Bus & Transport System &rarr;
                    </button>
                    <button
                      onClick={() => onNavigate('/library')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      Library Catalog & Circulation &rarr;
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 9. DIGITAL LEARNING TAB */}
        {/* ========================================================================= */}
        {activeTab === 'digital-learning' && academicSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">LMS Courses</span>
                <div className="text-3xl font-bold text-blue-600 mt-1">{academicSummary.publishedLmsCoursesCount}</div>
                <div className="text-xs text-slate-500 mt-1">Published online course spaces</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lessons Available</span>
                <div className="text-3xl font-bold text-slate-900 mt-1">{academicSummary.publishedLmsLessonsCount}</div>
                <div className="text-xs text-slate-500 mt-1">Interactive modules and digital units</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Completed Activities</span>
                <div className="text-3xl font-bold text-emerald-600 mt-1">{academicSummary.completedLearningActivitiesCount}</div>
                <div className="text-xs text-slate-500 mt-1">Student submissions & quizzes completed</div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Formative Evidence</span>
                <div className="text-3xl font-bold text-purple-600 mt-1">{academicSummary.formativeEvidenceCount}</div>
                <div className="text-xs text-slate-500 mt-1">Artifacts logged in student portfolios</div>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Digital Classroom & Live Teaching Operations</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  LMS progress is authoritative in LMSCourseService; formative assessment evidence remains separate from formal examination marks.
                </p>
              </div>
              {onNavigate && (
                <button
                  onClick={() => onNavigate('/lms')}
                  className="px-3.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors"
                >
                  Open LMS & Digital Classroom &rarr;
                </button>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 10. CANTEEN & STORE TAB */}
        {/* ========================================================================= */}
        {activeTab === 'canteen-store' && opsSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* School Store */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center space-x-2">
                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">School Store & Uniform Shop</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Orders for Pickup</span>
                    <span className="text-2xl font-bold text-slate-900">{opsSummary.storeFulfillmentBacklogCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Reported Shortages</span>
                    <span className="text-2xl font-bold text-amber-600">{opsSummary.storeShortagesCount}</span>
                  </div>
                </div>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate('/store/fulfillment')}
                    className="w-full py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                  >
                    Open Store Fulfillment Desk
                  </button>
                )}
              </div>

              {/* Canteen & Cafeteria */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center space-x-2">
                  <UtensilsCrossed className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-slate-900">School Canteen & Kitchen Production</h3>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Kitchen Queue</span>
                    <span className="text-2xl font-bold text-slate-900">{opsSummary.canteenOrdersBacklogCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Safety Violations</span>
                    <span className="text-2xl font-bold text-emerald-600">{opsSummary.canteenFoodSafetyViolationsCount}</span>
                  </div>
                </div>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate('/canteen/kitchen')}
                    className="w-full py-2 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors"
                  >
                    Open Kitchen Display System (KDS)
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 11. SAFETY & IT TAB */}
        {/* ========================================================================= */}
        {activeTab === 'safety-it' && safetyItSummary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Campus Safety */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <ShieldAlert className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-sm font-bold text-slate-900">Campus Safety State</h3>
                  </div>
                  <span className="px-2.5 py-1 text-xs font-bold bg-emerald-100 text-emerald-800 rounded-full">
                    {safetyItSummary.campusSafetyStatus}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Active Incidents</span>
                    <span className="text-xl font-bold text-slate-900">{safetyItSummary.activeEmergencyIncidentsCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Open Actions</span>
                    <span className="text-xl font-bold text-slate-900">{safetyItSummary.openSafetyCorrectiveActionsCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Upcoming Drills</span>
                    <span className="text-xl font-bold text-slate-900">{safetyItSummary.upcomingDrillsCount}</span>
                  </div>
                </div>
              </div>

              {/* IT Infrastructure */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Laptop className="w-5 h-5 text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900">IT Infrastructure & Support</h3>
                  </div>
                  <span className="px-2.5 py-1 text-xs font-bold bg-emerald-100 text-emerald-800 rounded-full">
                    OPERATIONAL
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Active Tickets</span>
                    <span className="text-xl font-bold text-slate-900">{safetyItSummary.activeItIncidentsCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Critical Incidents</span>
                    <span className="text-xl font-bold text-rose-600">{safetyItSummary.criticalItIncidentsCount}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className="text-xs text-slate-500 block">Active Outages</span>
                    <span className="text-xl font-bold text-slate-900">{safetyItSummary.activeOutagesCount}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 12. ALERTS TAB */}
        {/* ========================================================================= */}
        {activeTab === 'alerts' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search operational alerts..."
                    value={alertSearch}
                    onChange={(e) => setAlertSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <select
                  value={alertSeverityFilter}
                  onChange={(e) => setAlertSeverityFilter(e.target.value)}
                  className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-hidden text-slate-700 font-medium"
                >
                  <option value="ALL">All Severities</option>
                  <option value="CRITICAL">Critical Only</option>
                  <option value="URGENT">Urgent Only</option>
                  <option value="WARNING">Warning Only</option>
                  <option value="INFO">Info Only</option>
                </select>
              </div>

              <span className="text-xs text-slate-500 font-medium">
                Showing {filteredAlerts.length} operational alerts
              </span>
            </div>

            <div className="space-y-3">
              {filteredAlerts.map((alt) => (
                <div
                  key={alt.alertId}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase ${
                          alt.severity === 'CRITICAL'
                            ? 'bg-rose-600 text-white'
                            : alt.severity === 'URGENT'
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-600 text-white'
                        }`}
                      >
                        {alt.severity}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{alt.title}</span>
                      <span className="text-xs text-slate-500">[{alt.category}]</span>
                      <span className="text-[11px] text-slate-400">ID: {alt.alertId}</span>
                    </div>
                    <p className="text-xs text-slate-600">{alt.summary}</p>
                    {alt.recommendedAuthorizedAction && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Recommended Action: {alt.recommendedAuthorizedAction}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    {alt.status === 'ACTIVE' ? (
                      <button
                        onClick={() => handleAcknowledgeAlert(alt.alertId)}
                        className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-2xs"
                      >
                        Acknowledge
                      </button>
                    ) : (
                      <div className="text-right">
                        <span className="px-2 py-1 text-xs font-bold bg-slate-100 text-slate-700 rounded-md block">
                          Acknowledged
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {alt.acknowledgedByName}
                        </span>
                      </div>
                    )}

                    {onNavigate && alt.sourceLink && (
                      <button
                        onClick={() => onNavigate(alt.sourceLink)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs flex items-center space-x-1"
                      >
                        <span>Inspect Source</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 13. DATA QUALITY TAB */}
        {/* ========================================================================= */}
        {activeTab === 'data-quality' && dataQuality && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                Autonomous Cross-Module Data Quality Overview
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Identifies orphan records, schema collisions, and unlinked references across school subsystems.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Domain</th>
                      <th className="py-2.5 px-4 font-semibold">Rule / Validation</th>
                      <th className="py-2.5 px-4 font-semibold">Severity</th>
                      <th className="py-2.5 px-4 font-semibold">Description</th>
                      <th className="py-2.5 px-4 font-semibold">Remediation Action</th>
                      <th className="py-2.5 px-4 font-semibold">Source Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dataQuality.sampleIssues.map((iss) => (
                      <tr key={iss.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">{iss.domain}</td>
                        <td className="py-3 px-4 text-slate-700 font-mono text-[11px]">{iss.rule}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                              iss.severity === 'CRITICAL'
                                ? 'bg-rose-100 text-rose-800'
                                : iss.severity === 'HIGH'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {iss.severity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{iss.description}</td>
                        <td className="py-3 px-4 text-emerald-700 font-medium">{iss.remediationAction}</td>
                        <td className="py-3 px-4">
                          {onNavigate && (
                            <button
                              onClick={() => onNavigate(iss.sourceLink)}
                              className="text-emerald-600 hover:text-emerald-700 font-medium"
                            >
                              Inspect
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 14. REPORTS TAB */}
        {/* ========================================================================= */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Select Report:</span>
                <select
                  value={selectedReportId}
                  onChange={(e) => setSelectedReportId(e.target.value)}
                  className="text-xs border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-hidden text-slate-800 font-medium flex-1 sm:w-80"
                >
                  {CROSS_MODULE_REPORT_DEFINITIONS.map((def) => (
                    <option key={def.id} value={def.id}>
                      {def.reportNumber}. {def.title} ({def.category})
                    </option>
                  ))}
                </select>
              </div>

              {reportResult && (
                <button
                  onClick={handleDownloadCsv}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>

            {reportError ? (
              <div className="bg-rose-50 border border-rose-200 p-6 rounded-xl text-center text-xs text-rose-800">
                <AlertTriangle className="w-6 h-6 text-rose-600 mx-auto mb-2" />
                <p className="font-bold">Report Generation Error</p>
                <p className="mt-1">{reportError}</p>
              </div>
            ) : reportResult ? (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{reportResult.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Total Records: {reportResult.totalRecords} | Generated: {new Date(reportResult.generatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        {reportResult.columns.map((col) => (
                          <th key={col.key} className="py-2.5 px-4 font-semibold">
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reportResult.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          {reportResult.columns.map((col) => (
                            <td key={col.key} className="py-3 px-4 text-slate-700">
                              {String(row[col.key] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* ========================================================================= */}
        {/* 15. SETTINGS TAB */}
        {/* ========================================================================= */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Dashboard Configuration & Preferences</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Customize your executive view, default refresh cadence, and notification thresholds.
                  </p>
                </div>
                {settingsSavedToast && (
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 border border-emerald-200 animate-fade-in">
                    <Check className="w-3.5 h-3.5" />
                    Preferences Saved!
                  </span>
                )}
              </div>

              {/* Form Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Auto-Refresh Cadence
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Controls how frequently the dashboard queries canonical services for live telemetry.
                  </p>
                  <select
                    value={dashboardConfig.refreshIntervalSeconds}
                    onChange={(e) =>
                      setDashboardConfig({
                        ...dashboardConfig,
                        refreshIntervalSeconds: Number(e.target.value),
                      })
                    }
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium text-slate-800"
                  >
                    <option value={0}>Manual Refresh Only</option>
                    <option value={30}>Every 30 Seconds</option>
                    <option value={60}>Every 60 Seconds (Default)</option>
                    <option value={300}>Every 5 Minutes</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Default Preferred Campus
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Default campus context applied when logging into the executive portal.
                  </p>
                  <select
                    value={dashboardConfig.defaultCampusId}
                    onChange={(e) =>
                      setDashboardConfig({
                        ...dashboardConfig,
                        defaultCampusId: e.target.value,
                      })
                    }
                    className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium text-slate-800"
                  >
                    <option value="campus_tgg_main">Main Campus</option>
                    <option value="campus_tgg_north">North Wing Campus</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-4 border-t border-slate-100">
                <button
                  onClick={handleSaveSettings}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors shadow-2xs"
                >
                  Save Preferences
                </button>
                <button
                  onClick={() => {
                    setDashboardConfig(executiveDashboardService.getConfig(session));
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Discard Changes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
