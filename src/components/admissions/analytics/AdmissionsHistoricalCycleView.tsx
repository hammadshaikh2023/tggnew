/**
 * The Great Garden School OS - Cross-Cycle Historical Comparison View
 * Phase 16D: Side-by-side descriptive admissions cycle trends, capacity utilization & intake volume.
 * Strictly descriptive: does not infer or predict future performance.
 */

import React from 'react';
import {
  Layers,
  Calendar,
  TrendingUp,
  Award,
  Users,
  FileText,
  DollarSign,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { admissionsIntelligenceService } from '../../../services/admissions/admissionsIntelligenceService';

interface AdmissionsHistoricalCycleViewProps {
  session: UserSession | null;
}

export const AdmissionsHistoricalCycleView: React.FC<AdmissionsHistoricalCycleViewProps> = ({ session }) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const comparisons = admissionsIntelligenceService.getCycleHistoricalComparisons(orgId);

  const formatCurrency = (minor: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(minor / 100);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-purple-900/60">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
            Phase 16D Historical Analysis
          </span>
          <span className="text-xs text-purple-200">Descriptive Multi-Cycle Comparison</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight mt-1 text-white">
          Cross-Cycle Admissions Performance Comparison
        </h1>
        <p className="text-sm text-slate-300 mt-0.5">
          Side-by-side factual evaluation of applicant volume, offer acceptance rates, capacity utilization, and billing across academic cycles.
        </p>
      </div>

      {/* Side-by-side comparison cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {comparisons.map((c, idx) => {
          const isLatest = idx === 0;
          return (
            <div
              key={c.cycleId}
              className={`bg-white rounded-2xl border ${
                isLatest ? 'border-purple-400 ring-2 ring-purple-400/20' : 'border-slate-200'
              } p-6 shadow-xs flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-purple-50 text-purple-700 border border-purple-200">
                    {c.academicYearName}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      c.status === 'OPEN'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mb-1">{c.cycleName}</h3>
                <span className="text-xs text-slate-500 block mb-4">
                  {isLatest ? 'Current Active Intake Window' : 'Archived Historic Intake'}
                </span>

                {/* KPI Metrics */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-blue-500" />
                      Inquiries / Prospects:
                    </span>
                    <strong className="text-slate-900 font-mono">{c.totalInquiries}</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-cyan-500" />
                      Applications Submitted:
                    </span>
                    <strong className="text-slate-900 font-mono">{c.totalApplications}</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-500" />
                      Complete Applications:
                    </span>
                    <strong className="text-slate-900 font-mono">{c.completeApplications}</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      Offers Issued & Accepted:
                    </span>
                    <strong className="text-emerald-700 font-mono">
                      {c.offersAccepted} / {c.offersIssued} ({c.offersIssued > 0 ? Math.round((c.offersAccepted / c.offersIssued) * 100) : 0}%)
                    </strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      Enrolled Students:
                    </span>
                    <strong className="text-emerald-800 font-mono">{c.enrolledStudents}</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-purple-50/60 rounded-xl border border-purple-100">
                    <span className="text-purple-700 flex items-center gap-1.5 font-medium">
                      <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
                      Capacity Utilization:
                    </span>
                    <strong className="text-purple-800 font-mono">{c.capacityUtilizationPct}%</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                      Fee Billed:
                    </span>
                    <strong className="text-slate-900 font-mono">{formatCurrency(c.totalBilledMinor)}</strong>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
