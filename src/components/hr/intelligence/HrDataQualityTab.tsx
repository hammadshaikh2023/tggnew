/**
 * The Great Garden School OS - HR Data Quality & Anomaly Audit Tab
 * Real-time integrity scanner detecting missing contracts, unverified credentials,
 * expired documents, and non-100% goal weight distributions.
 */

import React, { useState, useEffect } from 'react';
import { HRDataQualityItem } from '../../../types/hrIntelligence';
import { hrAnalyticsService } from '../../../services/hr/hrAnalyticsService';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Check,
  ChevronRight,
} from 'lucide-react';

export const HrDataQualityTab: React.FC = () => {
  const [defects, setDefects] = useState<HRDataQualityItem[]>([]);
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = () => {
    setDefects(hrAnalyticsService.runDataQualityAudit());
  };

  useEffect(() => {
    loadData();
    const unsub = hrAnalyticsService.subscribe(loadData);
    return unsub;
  }, []);

  const filteredDefects = defects.filter((d) => {
    if (selectedSeverity !== 'ALL' && d.severity !== selectedSeverity) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        d.description.toLowerCase().includes(term) ||
        d.suggestedRemediation.toLowerCase().includes(term) ||
        (d.affectedEmployeeName && d.affectedEmployeeName.toLowerCase().includes(term))
      );
    }
    return true;
  });

  const criticalCount = defects.filter((d) => d.severity === 'CRITICAL').length;
  const highCount = defects.filter((d) => d.severity === 'HIGH').length;
  const mediumCount = defects.filter((d) => d.severity === 'MEDIUM').length;

  return (
    <div id="hr_data_quality_tab" className="space-y-6">
      {/* Top Banner & KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Total Discrepancies</p>
            <p className="text-2xl font-bold text-stone-900 mt-1">{defects.length}</p>
            <p className="text-xs text-stone-400 mt-0.5">Identified across records</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-600 uppercase tracking-wider">Critical Severity</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{criticalCount}</p>
            <p className="text-xs text-rose-600/80 mt-0.5">Expired active credentials</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">High Severity</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{highCount}</p>
            <p className="text-xs text-amber-600/80 mt-0.5">Missing contracts / weights</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Medium Severity</p>
            <p className="text-2xl font-bold text-blue-700 mt-1">{mediumCount}</p>
            <p className="text-xs text-stone-400 mt-0.5">Pending verifications</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <RefreshCw className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              id="search_data_quality"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search discrepancies or employees..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            id="filter_defect_severity"
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Rerun Audit Scanner</span>
        </button>
      </div>

      {/* Discrepancy Audit Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Affected Employee</th>
                <th className="px-4 py-3">Discrepancy Description</th>
                <th className="px-4 py-3">Suggested Remediation</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filteredDefects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                    No data quality discrepancies found.
                  </td>
                </tr>
              ) : (
                filteredDefects.map((d) => {
                  let sevBadge = null;
                  if (d.severity === 'CRITICAL') {
                    sevBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                        CRITICAL
                      </span>
                    );
                  } else if (d.severity === 'HIGH') {
                    sevBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        HIGH
                      </span>
                    );
                  } else {
                    sevBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                        MEDIUM
                      </span>
                    );
                  }

                  return (
                    <tr key={d.id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3">{sevBadge}</td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-stone-800 uppercase tracking-wider text-[10px]">
                          {d.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {d.affectedEmployeeName || 'Institutional'}
                      </td>
                      <td className="px-4 py-3 text-stone-800 font-medium">{d.description}</td>
                      <td className="px-4 py-3 text-stone-600">{d.suggestedRemediation}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                          Active Defect
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
