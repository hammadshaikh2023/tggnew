/**
 * The Great Garden School OS - Library Management Foundation Dashboard (Phase 14A)
 * Master operational dashboard unifying catalog records, physical copies inventory,
 * member credentials, branch shelving, and catalog data quality integrity.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Library,
  BookOpen,
  Barcode,
  Users,
  Building2,
  Send,
  Sliders,
  AlertTriangle,
  Download,
  Plus,
  Printer,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { libraryService } from '../../services/library/libraryService';
import { libraryCirculationService } from '../../services/library/libraryCirculationService';
import { LibraryBranch, LibraryDataQualityIssue, LibraryInventorySummary } from '../../types/library';
import { BookCatalogView } from './BookCatalogView';
import { PhysicalCopiesView } from './PhysicalCopiesView';
import { LibraryMembersView } from './LibraryMembersView';
import { BranchAndShelfView } from './BranchAndShelfView';
import { LibraryTransfersView } from './LibraryTransfersView';
import { LibrarySettingsAndRulesView } from './LibrarySettingsAndRulesView';
import { LibraryDataQualityModal } from './LibraryDataQualityModal';
import { CirculationDeskView } from './CirculationDeskView';
import { LoanRegistryView } from './LoanRegistryView';
import { ReservationsView } from './ReservationsView';
import { FinesManagementView } from './FinesManagementView';
import { LibraryClearanceView } from './LibraryClearanceView';
import { DigitalLibraryTab } from './digital/DigitalLibraryTab';
import { StocktakeAuditView } from './audit/StocktakeAuditView';
import { LibraryAnalyticsView } from './analytics/LibraryAnalyticsView';
import { LibraryReportsView } from './reports/LibraryReportsView';
import { LibraryAlertsView } from './alerts/LibraryAlertsView';
import { CatalogHealthView } from './audit/CatalogHealthView';
import { libraryAuditService } from '../../services/library/libraryAuditService';
import { libraryAlertService } from '../../services/library/libraryAlertService';
import { UserSession } from '../../types/auth';

type LibraryTab =
  | 'CIRCULATION'
  | 'LOANS'
  | 'RESERVATIONS'
  | 'FINES'
  | 'CLEARANCE'
  | 'DIGITAL'
  | 'STOCKTAKE'
  | 'ANALYTICS'
  | 'REPORTS'
  | 'ALERTS'
  | 'CATALOG_HEALTH'
  | 'CATALOG'
  | 'COPIES'
  | 'MEMBERS'
  | 'BRANCHES'
  | 'TRANSFERS'
  | 'SETTINGS';

interface LibraryDashboardProps {
  session?: UserSession | null;
  initialTab?: LibraryTab;
}

export const LibraryDashboard: React.FC<LibraryDashboardProps> = ({
  session,
  initialTab = 'CIRCULATION',
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);
  const [branches, setBranches] = useState<LibraryBranch[]>(libraryService.getAllBranches());
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');
  const [inventory, setInventory] = useState<LibraryInventorySummary>(
    libraryService.getInventorySummary(undefined)
  );
  const [qualityIssues, setQualityIssues] = useState<LibraryDataQualityIssue[]>([]);
  const [isQualityModalOpen, setIsQualityModalOpen] = useState(false);
  const [circMetrics, setCircMetrics] = useState(
    libraryCirculationService.getCirculationMetrics(undefined)
  );
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);
  const [activeAuditsCount, setActiveAuditsCount] = useState(0);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  const handleRunOverdueScan = () => {
    const res = libraryCirculationService.processOverdueLoans(session);
    setScanMessage(
      `Overdue circulation audit completed: ${res.totalScanned} loans evaluated, ${res.newlyOverdue} marked overdue, ${res.finesUpdatedOrCreated} daily overdue fines created/updated (${res.totalOverdue} total active overdues).`
    );
    setTimeout(() => setScanMessage(null), 8000);
  };

  useEffect(() => {
    const refresh = () => {
      setBranches(libraryService.getAllBranches());
      setInventory(
        libraryService.getInventorySummary(selectedBranchId !== 'ALL' ? selectedBranchId : undefined)
      );
      setQualityIssues(libraryService.runDataQualityScan());
      setCircMetrics(
        libraryCirculationService.getCirculationMetrics(
          selectedBranchId !== 'ALL' ? selectedBranchId : undefined
        )
      );
      const alerts = libraryAlertService.getAlerts(
        selectedBranchId !== 'ALL' ? selectedBranchId : undefined
      );
      setActiveAlertsCount(alerts.filter((a) => a.status !== 'RESOLVED').length);

      const audits = libraryAuditService.getAudits(
        selectedBranchId !== 'ALL' ? selectedBranchId : undefined
      );
      setActiveAuditsCount(audits.filter((a) => a.status === 'COUNTING' || a.status === 'OPEN').length);
    };

    refresh();
    const unsub1 = libraryService.subscribe(refresh);
    const unsub2 = libraryCirculationService.subscribe(refresh);
    const unsub3 = libraryAlertService.subscribe(refresh);
    const unsub4 = libraryAuditService.subscribe(refresh);
    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
    };
  }, [selectedBranchId]);

  const criticalIssuesCount = qualityIssues.filter((i) => i.severity === 'CRITICAL').length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Multi-Campus Switcher */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-xs shrink-0">
              <Library className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  Library Information & Catalog Management
                </h1>
                <Badge variant="emerald" size="xs">
                  Phase 14A Foundation
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Physical accession register, bibliographic catalog, barcode generation, and multi-campus library facilities.
              </p>
            </div>
          </div>

          {/* Branch Filter & Integrity Audit Button */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-500 font-medium">Campus Branch:</span>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Campus Facilities</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleRunOverdueScan}
              className="gap-1.5 text-slate-700 hover:bg-slate-50"
              title="Run overnight overdue fine calculation engine across all active loans"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
              <span>Process Overdues</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsQualityModalOpen(true)}
              className={`gap-1.5 ${
                criticalIssuesCount > 0
                  ? 'border-rose-300 text-rose-700 hover:bg-rose-50'
                  : 'text-slate-700'
              }`}
            >
              <AlertTriangle
                className={`w-3.5 h-3.5 ${
                  criticalIssuesCount > 0 ? 'text-rose-600 animate-pulse' : 'text-amber-500'
                }`}
              />
              <span>Catalog Audit</span>
              {qualityIssues.length > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    criticalIssuesCount > 0
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {qualityIssues.length}
                </span>
              )}
            </Button>
          </div>
        </div>

        {scanMessage && (
          <div className="p-3 bg-indigo-50/90 border border-indigo-200 rounded-xl text-xs text-indigo-900 flex items-center justify-between gap-3 animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="font-medium">{scanMessage}</span>
            </div>
            <button
              onClick={() => setScanMessage(null)}
              className="text-indigo-400 hover:text-indigo-700 font-bold px-2 py-0.5"
            >
              ×
            </button>
          </div>
        )}

        {/* Real-time Inventory & Circulation Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Catalog Titles
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-slate-800">{inventory.totalBooks}</span>
              <span className="text-[11px] text-slate-500 font-medium">titles</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Physical Copies
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-indigo-700">{inventory.totalCopies}</span>
              <span className="text-[11px] text-slate-500 font-medium">items</span>
            </div>
          </div>

          <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200">
            <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider block">
              Active Loans
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-emerald-800">{circMetrics.activeLoans}</span>
              <span className="text-[11px] text-emerald-600 font-medium">borrowed</span>
            </div>
          </div>

          <div
            className={`p-3 rounded-xl border ${
              circMetrics.overdueLoans > 0
                ? 'bg-rose-50/80 border-rose-200'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider block ${
                circMetrics.overdueLoans > 0 ? 'text-rose-700' : 'text-slate-400'
              }`}
            >
              Overdue Items
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span
                className={`text-xl font-bold ${
                  circMetrics.overdueLoans > 0 ? 'text-rose-700' : 'text-slate-800'
                }`}
              >
                {circMetrics.overdueLoans}
              </span>
              <span
                className={`text-[11px] font-medium ${
                  circMetrics.overdueLoans > 0 ? 'text-rose-600' : 'text-slate-500'
                }`}
              >
                violations
              </span>
            </div>
          </div>

          <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-200">
            <span className="text-[10px] font-semibold text-indigo-700 uppercase tracking-wider block">
              Hold Shelf Waiting
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-indigo-800">
                {circMetrics.reservationsWaiting}
              </span>
              <span className="text-[11px] text-indigo-600 font-medium">holds</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Outstanding Fines
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-xl font-bold text-slate-800">
                ${(circMetrics.outstandingFinesMinor / 100).toFixed(0)}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">unsettled</span>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto text-xs font-semibold">
        {/* Circulation Desk */}
        <button
          onClick={() => setActiveTab('CIRCULATION')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'CIRCULATION'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Barcode className="w-4 h-4 text-emerald-600" />
          <span>Circulation Desk</span>
        </button>

        {/* Loans */}
        <button
          onClick={() => setActiveTab('LOANS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'LOANS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Loans & Overdue</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
            {circMetrics.activeLoans}
          </span>
          {circMetrics.overdueLoans > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-rose-600 text-white">
              {circMetrics.overdueLoans}
            </span>
          )}
        </button>

        {/* Reservations */}
        <button
          onClick={() => setActiveTab('RESERVATIONS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'RESERVATIONS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Holds & Reservations</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
            {circMetrics.reservationsWaiting}
          </span>
        </button>

        {/* Fines */}
        <button
          onClick={() => setActiveTab('FINES')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'FINES'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Fines & Waivers</span>
          {circMetrics.outstandingFinesMinor > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-900">
              ${(circMetrics.outstandingFinesMinor / 100).toFixed(0)}
            </span>
          )}
        </button>

        {/* Clearance */}
        <button
          onClick={() => setActiveTab('CLEARANCE')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'CLEARANCE'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Library Clearance</span>
        </button>

        {/* Digital & E-Books (Phase 14C) */}
        <button
          onClick={() => setActiveTab('DIGITAL')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'DIGITAL'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-600" />
          <span>Digital Library</span>
        </button>

        <div className="h-6 w-px bg-slate-200 self-center mx-1" />

        {/* Phase 14D: Stocktake & Audits */}
        <button
          onClick={() => setActiveTab('STOCKTAKE')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'STOCKTAKE'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Barcode className="w-4 h-4 text-emerald-600" />
          <span>Stocktake Audits</span>
          {activeAuditsCount > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-600 text-white">
              {activeAuditsCount}
            </span>
          )}
        </button>

        {/* Phase 14D: Analytics & Intelligence */}
        <button
          onClick={() => setActiveTab('ANALYTICS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'ANALYTICS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-emerald-600" />
          <span>Intelligence & KPIs</span>
        </button>

        {/* Phase 14D: Official Reports */}
        <button
          onClick={() => setActiveTab('REPORTS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'REPORTS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Registers & Reports</span>
        </button>

        {/* Phase 14D: Operational Alerts */}
        <button
          onClick={() => setActiveTab('ALERTS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'ALERTS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span>Anomalies & Alerts</span>
          {activeAlertsCount > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-rose-600 text-white">
              {activeAlertsCount}
            </span>
          )}
        </button>

        {/* Phase 14D: Catalog Health */}
        <button
          onClick={() => setActiveTab('CATALOG_HEALTH')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'CATALOG_HEALTH'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span>Catalog Health</span>
        </button>

        <div className="h-6 w-px bg-slate-200 self-center mx-1" />

        {/* Catalog */}
        <button
          onClick={() => setActiveTab('CATALOG')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'CATALOG'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Catalog</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
            {inventory.totalBooks}
          </span>
        </button>

        {/* Copies */}
        <button
          onClick={() => setActiveTab('COPIES')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'COPIES'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Copies</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
            {inventory.totalCopies}
          </span>
        </button>

        {/* Members */}
        <button
          onClick={() => setActiveTab('MEMBERS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'MEMBERS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Patrons</span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
            {inventory.activeMembers}
          </span>
        </button>

        {/* Branches */}
        <button
          onClick={() => setActiveTab('BRANCHES')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'BRANCHES'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Branches</span>
        </button>

        {/* Transfers */}
        <button
          onClick={() => setActiveTab('TRANSFERS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'TRANSFERS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Transfers</span>
        </button>

        {/* Settings */}
        <button
          onClick={() => setActiveTab('SETTINGS')}
          className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'SETTINGS'
              ? 'border-emerald-600 text-emerald-700 bg-white rounded-t-lg shadow-2xs font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Policies</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === 'CIRCULATION' && (
          <CirculationDeskView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'LOANS' && (
          <LoanRegistryView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'RESERVATIONS' && (
          <ReservationsView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'FINES' && (
          <FinesManagementView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'CLEARANCE' && (
          <LibraryClearanceView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'DIGITAL' && (
          <DigitalLibraryTab session={session} />
        )}

        {activeTab === 'STOCKTAKE' && (
          <StocktakeAuditView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'ANALYTICS' && (
          <LibraryAnalyticsView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'REPORTS' && (
          <LibraryReportsView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'ALERTS' && (
          <LibraryAlertsView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'CATALOG_HEALTH' && (
          <CatalogHealthView session={session} selectedBranchId={selectedBranchId} />
        )}

        {activeTab === 'CATALOG' && (
          <BookCatalogView
            session={session}
            selectedBranchId={selectedBranchId}
            onOpenAccessionModal={() => setActiveTab('COPIES')}
          />
        )}

        {activeTab === 'COPIES' && (
          <PhysicalCopiesView
            session={session}
            selectedBranchId={selectedBranchId}
          />
        )}

        {activeTab === 'MEMBERS' && (
          <LibraryMembersView
            session={session}
            selectedBranchId={selectedBranchId}
          />
        )}

        {activeTab === 'BRANCHES' && (
          <BranchAndShelfView
            session={session}
            selectedBranchId={selectedBranchId}
          />
        )}

        {activeTab === 'TRANSFERS' && (
          <LibraryTransfersView
            session={session}
            selectedBranchId={selectedBranchId}
          />
        )}

        {activeTab === 'SETTINGS' && (
          <LibrarySettingsAndRulesView session={session} />
        )}
      </div>

      {/* Data Quality & Integrity Modal */}
      <LibraryDataQualityModal
        isOpen={isQualityModalOpen}
        onClose={() => setIsQualityModalOpen(false)}
        onNavigateToBook={() => {
          setActiveTab('CATALOG');
        }}
        onNavigateToCopy={() => {
          setActiveTab('COPIES');
        }}
        onNavigateToMember={() => {
          setActiveTab('MEMBERS');
        }}
      />
    </div>
  );
};
