/**
 * The Great Garden School OS - Admissions Executive Dashboard
 * Phase 16D: Holistic command center with 13-stage funnel, capacity utilization, finance reconciliation, queue aging, and alerts.
 */

import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Users,
  FileText,
  Award,
  CheckSquare,
  Sparkles,
  Layers,
  Clock,
  DollarSign,
  ShieldAlert,
  ChevronRight,
  Printer,
  RefreshCw,
  Filter,
  Building2,
  Calendar,
  ArrowDownRight,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { admissionsIntelligenceService } from '../../../services/admissions/admissionsIntelligenceService';
import { admissionCampaignService } from '../../../services/admissions/admissionCampaignService';
import { admissionAlertService } from '../../../services/admissions/admissionAlertService';
import { admissionCycleService } from '../../../services/admissions/admissionCycleService';

interface AdmissionsExecutiveDashboardProps {
  session: UserSession | null;
  onNavigateTab: (tabId: string, subFilter?: string) => void;
}

export const AdmissionsExecutiveDashboard: React.FC<AdmissionsExecutiveDashboardProps> = ({
  session,
  onNavigateTab,
}) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const [selectedCampusId, setSelectedCampusId] = useState<string>(session?.campusId || 'all');
  const [selectedCycleId, setSelectedCycleId] = useState<string>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  const effectiveCampusId = selectedCampusId === 'all' ? undefined : selectedCampusId;

  // Load intelligence data
  const summary = admissionsIntelligenceService.getExecutiveSummary(orgId, effectiveCampusId);
  const funnelStages = admissionsIntelligenceService.getFunnelAnalytics({
    organizationId: orgId,
    campusId: effectiveCampusId,
    admissionCycleId: selectedCycleId,
  });
  const queueAges = admissionsIntelligenceService.getQueueAgeMetrics(orgId, effectiveCampusId);
  const capacities = admissionsIntelligenceService.getOfferingCapacityMetrics(orgId, effectiveCampusId);
  const cycles = admissionCycleService.getCycles({ organizationId: orgId, campusId: effectiveCampusId });
  const activeAlerts = admissionAlertService.getAlerts({
    organizationId: orgId,
    campusId: effectiveCampusId,
    isResolved: false,
  });

  const criticalAlerts = activeAlerts.filter((a) => a.severity === 'CRITICAL');

  const handleRefresh = () => {
    admissionAlertService.runLiveScan(orgId, effectiveCampusId);
    setRefreshKey((prev) => prev + 1);
  };

  const formatCurrency = (minor: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(minor / 100);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Filter Controls */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Phase 16D Intelligence
              </span>
              <span className="text-xs text-slate-400">Live Intake Analytics</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight mt-1 text-white">
              Admissions Executive Command Center
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Authoritative overview of student intake, marketing campaigns, admission offers, and capacity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Campus Selector */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                className="bg-transparent text-white focus:outline-hidden font-medium cursor-pointer"
              >
                <option value="all" className="bg-slate-800 text-white">All Campuses</option>
                <option value="campus_tgg_main" className="bg-slate-800 text-white">Main Campus</option>
                <option value="campus_tgg_north" className="bg-slate-800 text-white">North Campus</option>
              </select>
            </div>

            {/* Cycle Selector */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedCycleId}
                onChange={(e) => setSelectedCycleId(e.target.value)}
                className="bg-transparent text-white focus:outline-hidden font-medium cursor-pointer"
              >
                <option value="all" className="bg-slate-800 text-white">All Active Cycles</option>
                {cycles.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-800 text-white">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition"
              title="Rescan system anomalies & refresh KPIs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Rescan</span>
            </button>

            {/* Print Briefing */}
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Briefing</span>
            </button>
          </div>
        </div>

        {/* Critical Anomaly Banner */}
        {criticalAlerts.length > 0 && (
          <div className="mt-5 p-3.5 bg-rose-950/70 border border-rose-800/80 rounded-xl flex items-center justify-between gap-3 text-rose-200 text-xs">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <strong className="text-white font-semibold block">
                  {criticalAlerts.length} Critical Operational Attention Flag{criticalAlerts.length > 1 ? 's' : ''}
                </strong>
                <span>{criticalAlerts[0].title}: {criticalAlerts[0].reason}</span>
              </div>
            </div>
            <button
              onClick={() => onNavigateTab('alerts')}
              className="bg-rose-800 hover:bg-rose-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition"
            >
              Review Alert Center &rarr;
            </button>
          </div>
        )}

        {/* Core KPI Matrix Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-5 border-t border-slate-800/90">
          <div
            onClick={() => onNavigateTab('prospects')}
            className="bg-slate-800/60 hover:bg-slate-800 p-3 rounded-xl border border-slate-700/60 cursor-pointer transition"
          >
            <span className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
              Prospects / Inquiries
              <Users className="w-3.5 h-3.5 text-blue-400" />
            </span>
            <span className="text-2xl font-black text-white block mt-1 font-mono">
              {summary.totalProspects}
            </span>
            <span className="text-[10px] text-blue-300">Intake Pipeline</span>
          </div>

          <div
            onClick={() => onNavigateTab('applications')}
            className="bg-slate-800/60 hover:bg-slate-800 p-3 rounded-xl border border-slate-700/60 cursor-pointer transition"
          >
            <span className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
              Submitted Apps
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
            </span>
            <span className="text-2xl font-black text-white block mt-1 font-mono">
              {summary.applicationsSubmitted}
            </span>
            <span className="text-[10px] text-cyan-300 font-medium">
              {summary.completeApplications} Verified Complete
            </span>
          </div>

          <div
            onClick={() => onNavigateTab('decisions')}
            className="bg-slate-800/60 hover:bg-slate-800 p-3 rounded-xl border border-slate-700/60 cursor-pointer transition"
          >
            <span className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
              Offers Issued
              <Award className="w-3.5 h-3.5 text-amber-400" />
            </span>
            <span className="text-2xl font-black text-white block mt-1 font-mono">
              {summary.offersIssued}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold">
              {summary.offersAccepted} Accepted ({summary.offersIssued > 0 ? Math.round((summary.offersAccepted / summary.offersIssued) * 100) : 0}%)
            </span>
          </div>

          <div
            onClick={() => onNavigateTab('conversion')}
            className="bg-slate-800/60 hover:bg-slate-800 p-3 rounded-xl border border-slate-700/60 cursor-pointer transition"
          >
            <span className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
              Enrolled Students
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            </span>
            <span className="text-2xl font-black text-emerald-300 block mt-1 font-mono">
              {summary.enrollmentsCompleted}
            </span>
            <span className="text-[10px] text-slate-300">
              {summary.onboardingIncomplete} Onboarding Pending
            </span>
          </div>

          <div
            onClick={() => onNavigateTab('cycles')}
            className="bg-slate-800/60 hover:bg-slate-800 p-3 rounded-xl border border-slate-700/60 cursor-pointer transition"
          >
            <span className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
              Capacity Utilization
              <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
            </span>
            <span className="text-2xl font-black text-purple-300 block mt-1 font-mono">
              {summary.capacityUtilizationRate}%
            </span>
            <span className="text-[10px] text-slate-300">
              {summary.totalEnrolled + summary.offersAccepted}/{summary.totalCapacity} Reserved
            </span>
          </div>

          <div
            onClick={() => onNavigateTab('sla')}
            className="bg-slate-800/60 hover:bg-slate-800 p-3 rounded-xl border border-slate-700/60 cursor-pointer transition"
          >
            <span className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
              Operational SLAs
              <Clock className="w-3.5 h-3.5 text-amber-400" />
            </span>
            <span className="text-2xl font-black text-amber-300 block mt-1 font-mono">
              {summary.overdueSlaCount}
            </span>
            <span className="text-[10px] text-slate-400">
              {summary.overdueSlaCount > 0 ? 'Action Overdue' : 'All Targets Met'}
            </span>
          </div>
        </div>
      </div>

      {/* 13-Stage Visual End-to-End Funnel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              13-Stage Admissions Funnel & Stage Drop-Off Analysis
            </h2>
            <p className="text-xs text-slate-500">
              Factual progression from initial inquiry to final onboarding. Percentage indicates conversion from the immediate previous stage.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('reports', 'rep_application_funnel')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition"
          >
            <span>View Funnel Report</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Funnel Stage Cards / Steps */}
        <div className="space-y-2">
          {funnelStages.map((stage, idx) => {
            const isFirst = idx === 0;
            const dropoff = stage.dropoffCount;

            return (
              <div
                key={stage.key}
                className="group relative bg-slate-50 hover:bg-indigo-50/40 p-3 rounded-xl border border-slate-200 transition flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                {/* Stage Info */}
                <div className="flex items-center gap-3 min-w-[280px]">
                  <div className="w-7 h-7 rounded-lg bg-slate-200 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center font-bold text-xs text-slate-700 transition">
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 group-hover:text-indigo-900">
                      {stage.name}
                    </h3>
                    <p className="text-[11px] text-slate-500">{stage.description}</p>
                  </div>
                </div>

                {/* Progress Bar Representation */}
                <div className="grow max-w-xs md:max-w-md hidden sm:block">
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(4, stage.totalPct)}%`,
                        backgroundColor: stage.color,
                      }}
                    />
                  </div>
                </div>

                {/* Metric Readouts */}
                <div className="flex items-center justify-between md:justify-end gap-5 shrink-0">
                  <div className="text-right min-w-[70px]">
                    <span className="text-sm font-black text-slate-900 font-mono block">
                      {stage.count}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">Applicants</span>
                  </div>

                  <div className="text-right min-w-[80px]">
                    <span className="text-xs font-bold text-indigo-700 font-mono block">
                      {isFirst ? '100%' : `${stage.previousStagePct}%`}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">Step Conversion</span>
                  </div>

                  {!isFirst && dropoff > 0 ? (
                    <div className="text-right min-w-[70px] bg-rose-50 px-2 py-1 rounded-md border border-rose-200">
                      <span className="text-xs font-bold text-rose-600 font-mono block">
                        -{dropoff}
                      </span>
                      <span className="text-[9px] text-rose-500 font-medium">({stage.dropoffPct}% drop)</span>
                    </div>
                  ) : (
                    <div className="text-right min-w-[70px]">
                      <span className="text-xs font-semibold text-emerald-600 block">Complete</span>
                      <span className="text-[9px] text-slate-400 font-medium">0 Drop</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Middle Grid: Operational Queue Age & Offering Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Queue Age Monitor */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Operational Queue Age & Bottlenecks
              </h2>
              <p className="text-xs text-slate-500">
                Average waiting age and oldest unreviewed item in operational queues.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('sla')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Open SLAs &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {queueAges.map((q) => (
              <div
                key={q.queueName}
                className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 hover:border-amber-300 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {q.category}
                    </span>
                    <h3 className="text-xs font-bold text-slate-900">{q.queueName}</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 font-mono">
                    {q.itemCount} Pending
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-200 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Average Age</span>
                    <span className="font-bold text-slate-800 font-mono">
                      {q.averageAgeHours} Hours
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Oldest In Queue</span>
                    <span className="font-bold text-rose-600 font-mono">
                      {q.oldestItemHours} Hours ({q.oldestItemReference})
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Capacity Utilization Matrix */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                Grade-Level Capacity & Seat Allocation
              </h2>
              <p className="text-xs text-slate-500">
                Current intake fill rate against planned grade quotas.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('cycles')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              All Offerings &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {capacities.slice(0, 4).map((cap) => {
              const isOver = cap.utilizationRate >= 90;
              return (
                <div
                  key={cap.offeringId}
                  className="p-3.5 bg-slate-50 rounded-xl border border-slate-200"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">{cap.offeringName}</h3>
                      <span className="text-[11px] text-slate-500">{cap.campusName}</span>
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-xs font-black font-mono ${
                          isOver ? 'text-rose-600' : 'text-purple-700'
                        }`}
                      >
                        {cap.utilizationRate}%
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        {cap.enrolledCount + cap.acceptedCount} / {cap.plannedCapacity} Seats
                      </span>
                    </div>
                  </div>

                  <div className="h-2 w-full bg-slate-200 rounded-full mt-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOver ? 'bg-rose-500' : 'bg-purple-600'
                      }`}
                      style={{ width: `${Math.min(100, cap.utilizationRate)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2">
                    <span>Applications: <strong>{cap.applicationCount}</strong></span>
                    <span>Accepted Offers: <strong>{cap.acceptedCount}</strong></span>
                    <span>Remaining Seats: <strong className="text-emerald-600">{cap.remainingCapacity}</strong></span>
                    <span>Waitlist: <strong>{cap.waitlistCount}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Financial Integration & Quick Nav Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Financial Reconciliation Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Admissions Finance Ledger
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Finance Synced
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Directly reconciled against authoritative Finance Module accounts.
          </p>

          <div className="space-y-3">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] font-medium text-slate-500 block">Total Admission Fees Billed</span>
              <span className="text-lg font-black text-slate-900 font-mono block mt-0.5">
                {formatCurrency(summary.admissionFeeBilledMinor)}
              </span>
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-[10px] font-medium text-emerald-700 block">Collected & Verified</span>
              <span className="text-lg font-black text-emerald-800 font-mono block mt-0.5">
                {formatCurrency(summary.admissionFeePaidMinor)}
              </span>
            </div>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
              <span className="text-[10px] font-medium text-amber-700 block">Outstanding Balance Due</span>
              <span className="text-lg font-black text-amber-800 font-mono block mt-0.5">
                {formatCurrency(summary.admissionFeeOutstandingMinor)}
              </span>
            </div>
          </div>
        </div>

        {/* Intelligence Quick Drill-down Center */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            Admissions Management Intelligence Modules
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            One-click drill-down to Phase 16D operational registers, campaign attribution, automated communications, and SLA trackers.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <button
              onClick={() => onNavigateTab('campaigns')}
              className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 text-left transition group"
            >
              <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 block">
                Campaign Attribution
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Track marketing spend, leads, and conversion ROI.
              </span>
              <span className="text-[10px] font-semibold text-indigo-600 mt-2 block">
                Manage Campaigns &rarr;
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('communication-rules')}
              className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 text-left transition group"
            >
              <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 block">
                Automated Messages
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                11 template types & trigger rules with idempotency.
              </span>
              <span className="text-[10px] font-semibold text-indigo-600 mt-2 block">
                Communication Rules &rarr;
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('sla')}
              className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 text-left transition group"
            >
              <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 block">
                Operational SLAs
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Track 24h & 48h turnarounds without punitive scoring.
              </span>
              <span className="text-[10px] font-semibold text-indigo-600 mt-2 block">
                View SLA Queues &rarr;
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('alerts')}
              className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 text-left transition group"
            >
              <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 block">
                Admissions Alert Center
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Capacity limits, anomalies, and offer expirations.
              </span>
              <span className="text-[10px] font-semibold text-indigo-600 mt-2 block">
                {activeAlerts.length} Active Alerts &rarr;
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('reports')}
              className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 text-left transition group"
            >
              <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 block">
                Report Center (20 Reports)
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Registers, CSV downloads & scheduled jobs.
              </span>
              <span className="text-[10px] font-semibold text-indigo-600 mt-2 block">
                Open Reports &rarr;
              </span>
            </button>

            <button
              onClick={() => onNavigateTab('historical')}
              className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200 hover:border-indigo-300 text-left transition group"
            >
              <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-900 block">
                Cycle Comparison
              </span>
              <span className="text-[11px] text-slate-500 block mt-1">
                Side-by-side descriptive cycle historical trends.
              </span>
              <span className="text-[10px] font-semibold text-indigo-600 mt-2 block">
                Compare Cycles &rarr;
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
