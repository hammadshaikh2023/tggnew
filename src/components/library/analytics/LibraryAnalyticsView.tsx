/**
 * The Great Garden School OS - Advanced Library Analytics & Management Intelligence View (Phase 14D)
 * Comprehensive analytics engine covering:
 * - Executive KPIs & Multi-Campus Benchmarks
 * - Acquisition Spend, Unit Costs, and Operational Cost per Loan
 * - Circulation Velocity, Most Borrowed, and Zero-Circulation Titles
 * - Shelf Capacity & Stack Utilization
 * - Patron Reading Demographics & Engagement
 */

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  BookOpen,
  Layers,
  Users,
  Building2,
  PieChart,
  BarChart3,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  Sparkles,
  Sliders,
  Compass,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { libraryAnalyticsService } from '../../../services/library/libraryAnalyticsService';
import { libraryService } from '../../../services/library/libraryService';
import { UserSession } from '../../../types/auth';

interface LibraryAnalyticsViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const LibraryAnalyticsView: React.FC<LibraryAnalyticsViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [activeTab, setActiveTab] = useState<'EXECUTIVE' | 'ACQUISITIONS' | 'CIRCULATION' | 'SHELVES' | 'PATRONS'>('EXECUTIVE');

  const branchFilter = selectedBranchId !== 'ALL' ? selectedBranchId : undefined;

  const execMetrics = useMemo(
    () => libraryAnalyticsService.getExecutiveMetrics(branchFilter),
    [branchFilter]
  );

  const acquisitionAnalytics = useMemo(
    () => libraryAnalyticsService.getAcquisitionAnalytics(branchFilter),
    [branchFilter]
  );

  const collectionGrowth = useMemo(
    () => libraryAnalyticsService.getCollectionGrowthAnalytics(branchFilter),
    [branchFilter]
  );

  const circAnalytics = useMemo(
    () => libraryAnalyticsService.getAdvancedCirculationAnalytics(branchFilter),
    [branchFilter]
  );

  const branchComparisons = useMemo(
    () => libraryAnalyticsService.getBranchOperationalAnalytics(),
    []
  );

  const shelfUtilizations = useMemo(
    () => libraryAnalyticsService.getShelfUtilizationAnalytics(branchFilter),
    [branchFilter]
  );

  const memberAnalytics = useMemo(
    () => libraryAnalyticsService.getMemberEngagementAnalytics(branchFilter),
    [branchFilter]
  );

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Library Intelligence & Circulation Analytics</h2>
            <Badge variant="emerald" size="xs">
              Management Intelligence
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Data-driven institutional analytics: collection capital investments, circulation velocities, stack capacity utilization, and multi-campus operational metrics.
          </p>
        </div>

        {/* Tab Navigation Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('EXECUTIVE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'EXECUTIVE'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Executive KPIs
          </button>
          <button
            onClick={() => setActiveTab('ACQUISITIONS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'ACQUISITIONS'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Acquisitions & Spend
          </button>
          <button
            onClick={() => setActiveTab('CIRCULATION')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'CIRCULATION'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Circulation Velocity
          </button>
          <button
            onClick={() => setActiveTab('SHELVES')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'SHELVES'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Shelf Capacities
          </button>
          <button
            onClick={() => setActiveTab('PATRONS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'PATRONS'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Patron Demographics
          </button>
        </div>
      </div>

      {/* 1. EXECUTIVE KPIS & BENCHMARKS */}
      {activeTab === 'EXECUTIVE' && (
        <div className="space-y-6">
          {/* Top Scorecard Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Collection
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">
                {execMetrics.totalCollectionSize}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                {execMetrics.physicalCopiesCount} physical • {execMetrics.digitalResourcesCount} digital
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider block">
                Shelf Availability
              </span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">
                {execMetrics.availableCopyRate}%
              </span>
              <span className="text-[11px] text-emerald-600 mt-0.5 block">
                Instant checkout ready
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-wider block">
                Circulation Rate
              </span>
              <span className="text-2xl font-bold text-indigo-700 mt-1 block">
                {execMetrics.loanUtilizationRate}%
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Active in patron hands
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Overdue Rate
              </span>
              <span
                className={`text-2xl font-bold mt-1 block ${
                  execMetrics.overdueRate > 5 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {execMetrics.overdueRate}%
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Benchmark &lt; 5.0%
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Stocktake Accuracy
              </span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">
                {execMetrics.latestInventoryAccuracy.toFixed(1)}%
              </span>
              <span className="text-[11px] text-emerald-600 mt-0.5 block">
                Audit Certified
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Loss & Damage Rate
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">
                {(execMetrics.lossRate + execMetrics.damageRate).toFixed(1)}%
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                {execMetrics.lossRate}% lost • {execMetrics.damageRate}% dam
              </span>
            </div>
          </div>

          {/* Multi-Campus Comparative Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                Multi-Campus Library Facility Comparison
              </CardTitle>
              <CardDescription className="text-xs">
                Cross-facility operational comparison across Main Campus, Junior School, and Satellite libraries.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                    <th className="py-2.5 px-3">Campus Branch</th>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Titles</th>
                    <th className="py-2.5 px-3">Copies</th>
                    <th className="py-2.5 px-3">Available</th>
                    <th className="py-2.5 px-3">Active Loans</th>
                    <th className="py-2.5 px-3">Overdue</th>
                    <th className="py-2.5 px-3">Holds</th>
                    <th className="py-2.5 px-3">Unsettled Fines</th>
                    <th className="py-2.5 px-3">Stocktake Acc.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {branchComparisons.map((b) => (
                    <tr key={b.branchId} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3 font-bold text-slate-900">{b.branchName}</td>
                      <td className="py-3 px-3 font-mono text-slate-500">{b.code}</td>
                      <td className="py-3 px-3 text-slate-800">{b.totalTitles}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">{b.totalCopies}</td>
                      <td className="py-3 px-3 text-emerald-700">{b.availableCopies}</td>
                      <td className="py-3 px-3 text-indigo-700">{b.activeLoans}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold ${
                            b.overdueLoans > 0 ? 'text-rose-600' : 'text-slate-500'
                          }`}
                        >
                          {b.overdueLoans}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{b.reservationsWaiting}</td>
                      <td className="py-3 px-3 text-slate-800">
                        ${(b.unsettledFinesMinor / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 font-bold text-emerald-700">
                        {b.latestInventoryAccuracy.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Curricular Category Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <PieChart className="w-4 h-4 text-emerald-600" />
                Curricular Category Composition
              </CardTitle>
              <CardDescription className="text-xs">
                Physical volumes and title depth proportioned across academic disciplines.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {collectionGrowth.compositionByCategory.map((c) => (
                  <div key={c.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{c.name}</span>
                      <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                        <span>{c.titlesCount} titles</span>
                        <span>•</span>
                        <span className="font-bold text-slate-800">{c.copiesCount} copies</span>
                        <span className="font-mono text-slate-400">({c.percentOfTotal}%)</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, c.percentOfTotal * 1.5)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. ACQUISITIONS & SPEND ANALYSIS */}
      {activeTab === 'ACQUISITIONS' && (
        <div className="space-y-6">
          {/* Spend Summary Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Acquisition Spend
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">
                ${(acquisitionAnalytics.totalAcquisitionSpendMinor / 100).toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                {acquisitionAnalytics.totalCopiesAcquired} physical copies procured
              </span>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Average Cost per Copy
              </span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">
                ${(acquisitionAnalytics.averageCostPerCopyMinor / 100).toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Standard accession valuation
              </span>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Average Cost per Title
              </span>
              <span className="text-2xl font-bold text-indigo-700 mt-1 block">
                ${(acquisitionAnalytics.averageCostPerTitleMinor / 100).toFixed(2)}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Across {acquisitionAnalytics.totalTitlesAcquired} unique titles
              </span>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider block">
                Operational Cost per Loan
              </span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">
                ${(acquisitionAnalytics.operationalCostPerLoanMinor / 100).toFixed(2)}
              </span>
              <span className="text-[11px] text-emerald-600 mt-0.5 block">
                Capital amortization efficiency
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Spend by Funding Source */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold">Expenditure by Funding Source</CardTitle>
                <CardDescription className="text-xs">
                  Proportion of collection acquired via school procurement, grants, and book donations.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                      <th className="py-2.5 px-3">Source Channel</th>
                      <th className="py-2.5 px-3">Copies</th>
                      <th className="py-2.5 px-3">Total Invested</th>
                      <th className="py-2.5 px-3 text-right">Avg / Copy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {acquisitionAnalytics.bySource.map((s) => (
                      <tr key={s.source} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{s.source}</td>
                        <td className="py-2.5 px-3 text-slate-700">{s.copiesCount}</td>
                        <td className="py-2.5 px-3 text-slate-900 font-bold">
                          ${(s.spendMinor / 100).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600">
                          ${s.copiesCount > 0 ? (s.spendMinor / s.copiesCount / 100).toFixed(2) : '0.00'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {/* Spend by Discipline Category */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold">Expenditure by Curricular Category</CardTitle>
                <CardDescription className="text-xs">
                  Financial investment allocation across academic departments.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Copies</th>
                      <th className="py-2.5 px-3 text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {acquisitionAnalytics.byCategory.map((c) => (
                      <tr key={c.categoryName} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{c.categoryName}</td>
                        <td className="py-2.5 px-3 text-slate-700">{c.copiesCount}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          ${(c.spendMinor / 100).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 3. CIRCULATION VELOCITY & DEMAND */}
      {activeTab === 'CIRCULATION' && (
        <div className="space-y-6">
          {/* Circulation Velocity KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Loans Recorded
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">
                {circAnalytics.totalLoansAllTime}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                {circAnalytics.activeLoansCount} currently active
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider block">
                Return Punctuality Rate
              </span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">
                {circAnalytics.returnPunctualityRatePercent}%
              </span>
              <span className="text-[11px] text-emerald-600 mt-0.5 block">
                Returned on or before due date
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-wider block">
                Average Loan Duration
              </span>
              <span className="text-2xl font-bold text-indigo-700 mt-1 block">
                {circAnalytics.averageLoanDurationDays} days
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Target loan window: 14 days
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Zero-Circulation Titles
              </span>
              <span className="text-2xl font-bold text-slate-800 mt-1 block">
                {circAnalytics.zeroCirculationTitlesCount}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Underutilized titles with 0 loans
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Most Borrowed Leaderboard */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                  <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                  Most Borrowed Titles Leaderboard
                </CardTitle>
                <CardDescription className="text-xs">
                  Highest circulation velocity books across all patron groups.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                      <th className="py-2.5 px-3">Title</th>
                      <th className="py-2.5 px-3">Author</th>
                      <th className="py-2.5 px-3 text-center">Total Loans</th>
                      <th className="py-2.5 px-3 text-right">Active In Use</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {circAnalytics.mostBorrowedTitles.map((b) => (
                      <tr key={b.bookId} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{b.title}</td>
                        <td className="py-2.5 px-3 text-slate-500">{b.author}</td>
                        <td className="py-2.5 px-3 text-center font-bold text-emerald-700">
                          {b.borrowCount}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-700">{b.activeLoans}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {/* Most Reserved Waitlist */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-indigo-600" />
                  High-Demand Hold Reservations
                </CardTitle>
                <CardDescription className="text-xs">
                  Titles with longest waitlists and unfilled patron holds.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                      <th className="py-2.5 px-3">Title</th>
                      <th className="py-2.5 px-3 text-center">Total Requests</th>
                      <th className="py-2.5 px-3 text-right">Queue Waiting</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {circAnalytics.mostReservedTitles.map((r) => (
                      <tr key={r.bookId} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{r.title}</td>
                        <td className="py-2.5 px-3 text-center text-slate-700">
                          {r.reservationCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-indigo-700">
                          {r.currentlyWaiting} patrons
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>

          {/* Underutilized / Zero-Circulation Titles */}
          {circAnalytics.underutilizedTitles.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  Zero-Circulation Titles (Candidates for Curricular Promotion or Weeding)
                </CardTitle>
                <CardDescription className="text-xs">
                  Catalogued books that have never been borrowed since institutional acquisition.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                      <th className="py-2.5 px-3">Title</th>
                      <th className="py-2.5 px-3">Acquisition Date</th>
                      <th className="py-2.5 px-3 text-right">Shelf Copies</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {circAnalytics.underutilizedTitles.map((u) => (
                      <tr key={u.bookId} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{u.title}</td>
                        <td className="py-2.5 px-3 text-slate-500">{u.acquisitionDate}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-800">
                          {u.copiesCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* 4. SHELF CAPACITIES & STACK UTILIZATION */}
      {activeTab === 'SHELVES' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                Physical Stack & Shelf Capacity Utilization
              </CardTitle>
              <CardDescription className="text-xs">
                Real-time volume load per rack and shelf bay against designed storage capacity.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                    <th className="py-2.5 px-3">Location Code</th>
                    <th className="py-2.5 px-3">Facility Branch</th>
                    <th className="py-2.5 px-3">Section</th>
                    <th className="py-2.5 px-3">Rack & Shelf</th>
                    <th className="py-2.5 px-3">Volume Count</th>
                    <th className="py-2.5 px-3">Capacity</th>
                    <th className="py-2.5 px-3">Utilization Meter</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {shelfUtilizations.map((loc) => (
                    <tr key={loc.locationId} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">{loc.code}</td>
                      <td className="py-3 px-3 text-slate-600">{loc.branchName}</td>
                      <td className="py-3 px-3 text-slate-800">{loc.section}</td>
                      <td className="py-3 px-3 text-slate-700">
                        {loc.rack}, {loc.shelf}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">{loc.copiesCount}</td>
                      <td className="py-3 px-3 text-slate-500">{loc.capacity}</td>
                      <td className="py-3 px-3 w-44">
                        <div className="flex items-center gap-2">
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                loc.utilizationPercent > 100
                                  ? 'bg-rose-600'
                                  : loc.utilizationPercent >= 85
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-600'
                              }`}
                              style={{ width: `${Math.min(100, loc.utilizationPercent)}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] font-bold text-slate-700">
                            {loc.utilizationPercent}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Badge
                          variant={
                            loc.status === 'OPTIMAL'
                              ? 'emerald'
                              : loc.status === 'NEAR_CAPACITY'
                              ? 'amber'
                              : loc.status === 'OVER_CAPACITY'
                              ? 'rose'
                              : 'slate'
                          }
                          size="xs"
                        >
                          {loc.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 5. PATRON READING DEMOGRAPHICS */}
      {activeTab === 'PATRONS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Total Library Members
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">
                {memberAnalytics.totalRegisteredMembers}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                {memberAnalytics.activeMembersCount} active accounts
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider block">
                Active Borrowers
              </span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">
                {memberAnalytics.membersWithActiveLoans}
              </span>
              <span className="text-[11px] text-emerald-600 mt-0.5 block">
                Holding active circulation loans
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-wider block">
                Members with Reservations
              </span>
              <span className="text-2xl font-bold text-indigo-700 mt-1 block">
                {memberAnalytics.membersWithReservations}
              </span>
              <span className="text-[11px] text-indigo-600 mt-0.5 block">
                Awaiting hold shelf availability
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Accounts with Fines
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">
                {memberAnalytics.membersWithFines}
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                Overdue penalty balances
              </span>
            </div>
          </div>

          {/* Member Demographics Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                Patron Demographic Breakdown (Privacy Preserved)
              </CardTitle>
              <CardDescription className="text-xs">
                Aggregated borrowing participation across Students, Faculty Teachers, and Administrative Staff.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                    <th className="py-2.5 px-3">Patron Classification</th>
                    <th className="py-2.5 px-3">Total Registered</th>
                    <th className="py-2.5 px-3">Active Accounts</th>
                    <th className="py-2.5 px-3">Active Borrowers</th>
                    <th className="py-2.5 px-3 text-right">Borrowing Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {memberAnalytics.byMemberType.map((m) => {
                    const rate =
                      m.active > 0 ? Math.round((m.borrowers / m.active) * 1000) / 10 : 0;
                    return (
                      <tr key={m.type} className="hover:bg-slate-50/60">
                        <td className="py-3 px-3 font-bold text-slate-900">{m.type}</td>
                        <td className="py-3 px-3 text-slate-600">{m.total}</td>
                        <td className="py-3 px-3 text-emerald-700">{m.active}</td>
                        <td className="py-3 px-3 text-indigo-700 font-bold">{m.borrowers}</td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">{rate}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
