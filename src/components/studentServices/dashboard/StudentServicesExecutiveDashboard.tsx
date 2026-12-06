import React from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  UserCheck,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MessageSquare,
  Sparkles,
  TrendingUp,
  ArrowUpRight,
  Shield,
  LifeBuoy,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { studentServicesAnalyticsService } from '../../../services/studentServices/studentServicesAnalyticsService';
import { studentServiceAlertService } from '../../../services/studentServices/studentServiceAlertService';
import { studentSafeguardingService } from '../../../services/studentServices/studentSafeguardingService';

interface StudentServicesExecutiveDashboardProps {
  session: UserSession | null;
  campusId?: string;
  onNavigateTab: (tabId: string) => void;
}

export const StudentServicesExecutiveDashboard: React.FC<StudentServicesExecutiveDashboardProps> = ({
  session,
  campusId,
  onNavigateTab,
}) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const kpis = studentServicesAnalyticsService.getExecutiveKpis(orgId, effectiveCampusId, session);
  const categories = studentServicesAnalyticsService.getCategoryBreakdown(orgId, effectiveCampusId);
  const severityDist = studentServicesAnalyticsService.getSeverityDistribution(orgId, effectiveCampusId);
  const alerts = studentServiceAlertService.getAlerts({ organizationId: orgId, campusId: effectiveCampusId });
  const hasSafeguarding = studentSafeguardingService.hasSafeguardingAccess(session);

  return (
    <div className="space-y-6">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => onNavigateTab('cases')}
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-slate-300 transition cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Caseload</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">{kpis.totalActiveCases}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {kpis.openCases} Open · {kpis.monitoringCases} Monitoring
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('discipline')}
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-slate-300 transition cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Discipline Incidents</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-600 font-mono">{kpis.disciplineIncidentsMonth}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Current Academic Month
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('referrals')}
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-slate-300 transition cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Staff Referrals</span>
            <UserCheck className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-600 font-mono">{kpis.openReferralsCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Awaiting Coordinator Review
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('support')}
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-slate-300 transition cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Support Plans</span>
            <HeartHandshake className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 font-mono">{kpis.activeSupportPlansCount}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            Educational / Behavioral
          </div>
        </div>

        {hasSafeguarding && (
          <div
            onClick={() => onNavigateTab('safeguarding')}
            className="bg-rose-50/50 rounded-2xl border border-rose-200 p-4 hover:border-rose-300 transition cursor-pointer shadow-xs"
          >
            <div className="flex items-center justify-between text-rose-700 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider">Safeguarding</span>
              <ShieldAlert className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-black text-rose-700 font-mono">{kpis.safeguardingConcernsCount}</div>
            <div className="text-[11px] text-rose-600 mt-1 font-semibold">
              {kpis.immediateSafetyCount > 0 ? `⚠️ ${kpis.immediateSafetyCount} Immediate Flags` : 'Confidential Lead Scope'}
            </div>
          </div>
        )}

        <div
          onClick={() => onNavigateTab('alerts')}
          className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-slate-300 transition cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Operational SLAs</span>
            <Clock className="w-4 h-4 text-slate-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {kpis.averageResolutionDays}d
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Avg Resolution · {kpis.overdueTasksCount} Overdue
          </div>
        </div>
      </div>

      {/* Main Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Breakdown */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Student Services Caseload by Category</h3>
              <p className="text-xs text-slate-500">Distribution of active cases across behavioral, restorative, and welfare streams</p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
              {categories.length} Categories Active
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {categories.map((cat, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{cat.category}</span>
                  <span className="font-mono text-slate-600">
                    {cat.caseCount} Cases ({cat.percentage}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-slate-900 rounded-full transition-all"
                    style={{ width: `${Math.min(100, Math.max(5, cat.percentage))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Severity Tiers & Quick Action Panel */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Case Severity Distribution</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-500 block">Low Severity</span>
                <span className="text-lg font-black text-slate-800 font-mono mt-0.5 block">{severityDist.LOW || 0}</span>
                <span className="text-[10px] text-slate-400">Classroom Level</span>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <span className="text-[10px] uppercase font-bold text-blue-700 block">Moderate</span>
                <span className="text-lg font-black text-blue-800 font-mono mt-0.5 block">{severityDist.MODERATE || 0}</span>
                <span className="text-[10px] text-blue-600">Action Plan Active</span>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-[10px] uppercase font-bold text-amber-700 block">High</span>
                <span className="text-lg font-black text-amber-800 font-mono mt-0.5 block">{severityDist.HIGH || 0}</span>
                <span className="text-[10px] text-amber-600">Leadership Review</span>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <span className="text-[10px] uppercase font-bold text-rose-700 block">Critical</span>
                <span className="text-lg font-black text-rose-800 font-mono mt-0.5 block">{severityDist.CRITICAL || 0}</span>
                <span className="text-[10px] text-rose-600">Immediate Protocol</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md space-y-3">
            <div className="flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-emerald-400" />
              <h4 className="text-sm font-bold text-white">Student Welfare Protocols</h4>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Every action in Student Services is restorative, factual, and strictly auditable. Student character is never derived from academic marks.
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5"
              >
                View 16 Formal Reports <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
