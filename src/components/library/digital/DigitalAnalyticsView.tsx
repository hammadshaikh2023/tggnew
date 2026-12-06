/**
 * The Great Garden School OS - Digital Library Analytics & License Compliance View (Phase 14C)
 * Institutional analytics dashboard providing KPI metrics, copyright expiration monitor,
 * data quality scanner, and access audit log trails.
 */

import React, { useState } from 'react';
import {
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  FileCheck,
  Download,
  Users,
  Clock,
  BookOpen,
  Calendar,
  Layers,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { libraryDigitalService } from '../../../services/library/libraryDigitalService';
import { UserSession } from '../../../types/auth';

interface DigitalAnalyticsViewProps {
  session?: UserSession | null;
}

export const DigitalAnalyticsView: React.FC<DigitalAnalyticsViewProps> = ({ session }) => {
  const [metrics, setMetrics] = useState(() => libraryDigitalService.getMetrics());
  const [licenseHealth, setLicenseHealth] = useState(() =>
    libraryDigitalService.getLicenseHealthSummary()
  );
  const [qualityIssues, setQualityIssues] = useState(() =>
    libraryDigitalService.runDataQualityScan()
  );

  const refreshData = () => {
    setMetrics(libraryDigitalService.getMetrics());
    setLicenseHealth(libraryDigitalService.getLicenseHealthSummary());
    setQualityIssues(libraryDigitalService.runDataQualityScan());
  };

  const handleExportCSV = () => {
    const allResources = libraryDigitalService.getAllResources();
    const headers = [
      'Resource ID',
      'Title',
      'Author',
      'Type',
      'Status',
      'Target Grades',
      'Subject',
      'Views',
      'Downloads',
      'License Type',
      'License End Date',
      'Licensor',
    ];

    const rows = allResources.map((r) => [
      r.id,
      `"${r.title.replace(/"/g, '""')}"`,
      `"${r.author.replace(/"/g, '""')}"`,
      r.resourceType,
      r.status,
      `"${r.targetGrades.join('; ')}"`,
      r.subjectId || 'N/A',
      r.viewCount,
      r.downloadCount,
      r.license?.licenseType || 'N/A',
      r.license?.endDate || 'Perpetual',
      `"${r.license?.licensor || 'N/A'}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `digital_library_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              E-Resource Analytics & Copyright Compliance
            </h2>
            <Badge variant="emerald" size="xs">
              Phase 14C Intelligence
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time telemetry on reader engagement, institutional seat usage, and copyright expiration governance.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshData}
            className="gap-1.5 text-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Scan</span>
          </Button>

          <Button
            variant="emerald"
            size="sm"
            onClick={handleExportCSV}
            className="gap-1.5 font-semibold"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Catalog CSV</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Digital Titles
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-slate-900">{metrics.totalResources}</span>
            <span className="text-[11px] text-slate-500 font-medium">assets</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">
            Published
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-emerald-700">{metrics.publishedResources}</span>
            <span className="text-[11px] text-emerald-600 font-medium">active</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
            Current Readers
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-indigo-700">{metrics.activeConcurrentSessions}</span>
            <span className="text-[11px] text-indigo-600 font-medium">seats</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Views
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-slate-900">{metrics.totalViews}</span>
            <span className="text-[11px] text-slate-500 font-medium">opens</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Downloads
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-slate-900">{metrics.totalDownloads}</span>
            <span className="text-[11px] text-slate-500 font-medium">files</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Minutes Read
          </span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold text-slate-900">{metrics.totalMinutesRead}</span>
            <span className="text-[11px] text-slate-500 font-medium">mins</span>
          </div>
        </div>
      </div>

      {/* License Health Monitor */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-base text-slate-900">
              Institutional Copyright & License Compliance Status
            </h3>
          </div>
          <Badge
            variant={licenseHealth.expiredCount > 0 ? 'rose' : 'emerald'}
            size="xs"
          >
            {licenseHealth.expiredCount > 0
              ? `${licenseHealth.expiredCount} Expired Licenses`
              : 'All Licenses In Compliance'}
          </Badge>
        </div>

        {/* Breakdown bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
              Valid & Active
            </span>
            <span className="text-xl font-bold text-emerald-900 mt-0.5 block">
              {licenseHealth.validCount}
            </span>
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
              Expiring in 30 Days
            </span>
            <span className="text-xl font-bold text-amber-900 mt-0.5 block">
              {licenseHealth.expiringIn30Days}
            </span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
              Expiring in 90 Days
            </span>
            <span className="text-xl font-bold text-slate-800 mt-0.5 block">
              {licenseHealth.expiringIn90Days}
            </span>
          </div>

          <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
            <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">
              Expired
            </span>
            <span className="text-xl font-bold text-rose-900 mt-0.5 block">
              {licenseHealth.expiredCount}
            </span>
          </div>
        </div>

        {/* License Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold bg-slate-50/50">
                <th className="py-2.5 px-3">Resource / Title</th>
                <th className="py-2.5 px-3">Licensor</th>
                <th className="py-2.5 px-3">License Type</th>
                <th className="py-2.5 px-3">Expiry Date</th>
                <th className="py-2.5 px-3 text-center">Seat Limit</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {libraryDigitalService.getAllResources().map((res) => {
                const lic = res.license;
                if (!lic) return null;
                const isExp = new Date(lic.endDate) < new Date();
                return (
                  <tr key={res.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-semibold text-slate-800 max-w-xs truncate">
                      {res.title}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{lic.licensor}</td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                      {lic.licenseType}
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-mono">
                      {lic.endDate}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-800">
                      {lic.maxConcurrentUsers}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Badge variant={isExp ? 'rose' : 'emerald'} size="xs">
                        {isExp ? 'EXPIRED' : 'ACTIVE'}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Catalog Data Quality Issues */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h3 className="font-bold text-base text-slate-900">
              E-Resource Quality & Metadata Integrity Scan
            </h3>
          </div>
          <Badge
            variant={qualityIssues.length > 0 ? 'amber' : 'emerald'}
            size="xs"
          >
            {qualityIssues.length} Potential Issues Flagged
          </Badge>
        </div>

        {qualityIssues.length === 0 ? (
          <div className="p-6 bg-emerald-50 rounded-xl border border-emerald-200 text-center text-xs text-emerald-800 font-medium">
            No metadata, licensing, or asset verification issues detected. All digital learning materials meet institutional standards.
          </div>
        ) : (
          <div className="space-y-2">
            {qualityIssues.map((issue, idx) => (
              <div
                key={idx}
                className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-4 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      issue.severity === 'HIGH'
                        ? 'bg-rose-500'
                        : issue.severity === 'MEDIUM'
                        ? 'bg-amber-500'
                        : 'bg-blue-500'
                    }`}
                  />
                  <div>
                    <span className="font-bold text-slate-800 block">{issue.issue}</span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      Resource ID: {issue.resourceId} • Severity: {issue.severity}
                    </span>
                  </div>
                </div>

                <Button variant="outline" size="xs">
                  Review & Fix
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
