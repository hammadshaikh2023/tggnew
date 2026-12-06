/**
 * The Great Garden School OS - HR Analytics & Executive Intelligence Dashboard
 * Executive workforce metrics, headcount distribution, tenure analysis, and movement telemetry.
 */

import React, { useState, useEffect } from 'react';
import { HRManagementDashboardData } from '../../../types/hrIntelligence';
import { hrAnalyticsService } from '../../../services/hr/hrAnalyticsService';
import {
  Users,
  ShieldCheck,
  Award,
  TrendingUp,
  UserPlus,
  ArrowUpRight,
  Clock,
  Briefcase,
  AlertTriangle,
  Building,
} from 'lucide-react';

export const HrAnalyticsDashboardTab: React.FC = () => {
  const [data, setData] = useState<HRManagementDashboardData | null>(null);

  const loadData = () => {
    setData(hrAnalyticsService.getDashboardSummary());
  };

  useEffect(() => {
    loadData();
    const unsub = hrAnalyticsService.subscribe(loadData);
    return unsub;
  }, []);

  if (!data) return null;

  const { headcount, movements, tenure, compliance, performance } = data;

  return (
    <div id="hr_analytics_dashboard_tab" className="space-y-6">
      {/* Top Level Metric KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Total Headcount</p>
            <p className="text-3xl font-extrabold text-stone-900 mt-1">{headcount.total}</p>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-emerald-700 font-medium">
              <span>{headcount.active} Active</span>
              <span>•</span>
              <span>{headcount.probation} Probation</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Compliance Health</p>
            <p className="text-3xl font-extrabold text-emerald-700 mt-1">{compliance.complianceRatePercent}%</p>
            <p className="text-xs text-stone-400 mt-1">
              {compliance.fullyCompliantCount} of {headcount.total} fully clear
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Appraisal Mean</p>
            <p className="text-3xl font-extrabold text-purple-700 mt-1">{performance.averageOverallScore || 4.2} / 5.0</p>
            <p className="text-xs text-stone-400 mt-1">
              {performance.finalizedCount} calibrated appraisals
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Workforce Movement</p>
            <p className="text-3xl font-extrabold text-blue-700 mt-1">+{movements.newHiresCount}</p>
            <div className="text-xs text-stone-500 mt-1">
              {movements.promotionsCount} Promotions • {movements.resignationsCount} Exits
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Bento Grid: Departmental & Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Departmental Staffing */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Building className="w-4 h-4 text-emerald-700" />
              <span>Departmental Headcount</span>
            </h3>
            <span className="text-xs text-stone-400 font-mono">{Object.keys(headcount.byDepartment).length} Departments</span>
          </div>

          <div className="space-y-2.5">
            {Object.entries(headcount.byDepartment).map(([dept, count]) => {
              const pct = Math.round((Number(count) / (headcount.total || 1)) * 100);
              return (
                <div key={dept} className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-stone-700 font-medium">
                    <span>{dept}</span>
                    <span className="font-bold text-stone-900">{count} staff ({pct}%)</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-emerald-600 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Staff Category & Employment Type */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-700" />
            <span>Staff Classification</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-2">
                Staff Category
              </p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(headcount.byStaffCategory).map(([cat, count]) => (
                  <div key={cat} className="p-2.5 bg-stone-50 rounded-lg border border-stone-200">
                    <div className="font-bold text-stone-900 text-sm">{count}</div>
                    <div className="text-[11px] text-stone-600 uppercase font-semibold mt-0.5">{cat}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-stone-100">
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-2">
                Employment Terms
              </p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(headcount.byEmploymentType).map(([type, count]) => (
                  <div key={type} className="p-2 bg-stone-50 rounded-lg text-stone-700 font-medium">
                    <span className="font-bold text-stone-900">{count}</span> {type}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Staff Tenure Distribution */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-700" />
            <span>Workforce Seniority & Tenure</span>
          </h3>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-2 rounded-lg bg-stone-50">
              <span className="font-medium text-stone-700">&lt; 1 Year (New & Probationary)</span>
              <span className="font-bold text-stone-900">{tenure.lessThanOneYear} staff</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-stone-50">
              <span className="font-medium text-stone-700">1 to 3 Years (Established)</span>
              <span className="font-bold text-stone-900">{tenure.oneToThreeYears} staff</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-stone-50">
              <span className="font-medium text-stone-700">3 to 5 Years (Core Faculty)</span>
              <span className="font-bold text-stone-900">{tenure.threeToFiveYears} staff</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-stone-50">
              <span className="font-medium text-stone-700">5 to 10 Years (Senior Leadership)</span>
              <span className="font-bold text-stone-900">{tenure.fiveToTenYears} staff</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50 text-emerald-950">
              <span className="font-semibold">10+ Years (Long Service Master)</span>
              <span className="font-bold">{tenure.tenYearsPlus} staff</span>
            </div>
          </div>
        </div>
      </div>

      {/* Movement Telemetry & Performance Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-700" />
            <span>Workforce Movement & Succession Telemetry</span>
          </h3>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
              <div className="text-xs font-semibold text-stone-500 uppercase">New Hires</div>
              <div className="text-2xl font-bold text-stone-900 mt-1">+{movements.newHiresCount}</div>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <div className="text-xs font-semibold text-emerald-800 uppercase">Promotions</div>
              <div className="text-2xl font-bold text-emerald-900 mt-1">{movements.promotionsCount}</div>
            </div>
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
              <div className="text-xs font-semibold text-stone-500 uppercase">Departures</div>
              <div className="text-2xl font-bold text-stone-900 mt-1">
                {movements.resignationsCount + movements.retirementsCount}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-purple-700" />
            <span>Performance Rating Distribution</span>
          </h3>
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
              <div className="font-bold text-emerald-900">{performance.ratingDistribution?.level5 ?? 0}</div>
              <div className="text-[10px] text-emerald-700 mt-0.5">5 - Role Model</div>
            </div>
            <div className="p-2 bg-blue-50 rounded-lg border border-blue-200">
              <div className="font-bold text-blue-900">{performance.ratingDistribution?.level4 ?? 0}</div>
              <div className="text-[10px] text-blue-700 mt-0.5">4 - Exceeded</div>
            </div>
            <div className="p-2 bg-stone-50 rounded-lg border border-stone-200">
              <div className="font-bold text-stone-900">{performance.ratingDistribution?.level3 ?? 0}</div>
              <div className="text-[10px] text-stone-600 mt-0.5">3 - Proficient</div>
            </div>
            <div className="p-2 bg-amber-50 rounded-lg border border-amber-200">
              <div className="font-bold text-amber-900">{performance.ratingDistribution?.level2 ?? 0}</div>
              <div className="text-[10px] text-amber-700 mt-0.5">2 - Developing</div>
            </div>
            <div className="p-2 bg-rose-50 rounded-lg border border-rose-200">
              <div className="font-bold text-rose-900">{performance.ratingDistribution?.level1 ?? 0}</div>
              <div className="text-[10px] text-rose-700 mt-0.5">1 - Low</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
