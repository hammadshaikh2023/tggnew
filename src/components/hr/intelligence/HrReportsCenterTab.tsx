/**
 * The Great Garden School OS - 20 Standard HR Reports Center
 * Authoritative regulatory, operational, compliance, appraisal, and workforce reports.
 */

import React, { useState } from 'react';
import {
  hrAnalyticsService,
  HR_STANDARD_REPORTS,
  ReportDefinition,
} from '../../../services/hr/hrAnalyticsService';
import { employeeService } from '../../../services/hr/employeeService';
import {
  FileSpreadsheet,
  Download,
  Search,
  Filter,
  Eye,
  X,
  Printer,
  ChevronRight,
  ShieldCheck,
  Building,
} from 'lucide-react';

export const HrReportsCenterTab: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Active Report Running Modal
  const [activeReport, setActiveReport] = useState<ReportDefinition | null>(null);
  const [reportFilterDept, setReportFilterDept] = useState('ALL');
  const [reportData, setReportData] = useState<{
    columns: { key: string; label: string }[];
    rows: Record<string, any>[];
  } | null>(null);

  const allEmployees = employeeService.getAllEmployees();
  const departments = Array.from(new Set(allEmployees.map((e) => e.departmentName))).sort();

  const filteredReports = HR_STANDARD_REPORTS.filter((rep) => {
    if (selectedCategory !== 'ALL' && rep.category !== selectedCategory) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        rep.name.toLowerCase().includes(term) ||
        rep.description.toLowerCase().includes(term) ||
        rep.code.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const handleRunReport = (rep: ReportDefinition) => {
    setActiveReport(rep);
    const result = hrAnalyticsService.runReport(rep.id, {
      departmentId: reportFilterDept !== 'ALL' ? reportFilterDept : undefined,
    });
    setReportData(result);
  };

  const handleExportCsv = () => {
    if (!activeReport) return;
    const csv = hrAnalyticsService.exportReportToCsv(activeReport.id, {
      departmentId: reportFilterDept !== 'ALL' ? reportFilterDept : undefined,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${activeReport.code}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="hr_reports_center_tab" className="space-y-6">
      {/* Header & Category Filters */}
      <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
            <span>20 Standard Management & Regulatory Reports</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Audit-ready reporting catalog spanning workforce, accreditation, appraisal, and compliance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              id="search_hr_reports"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reports by keyword or code..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['ALL', 'WORKFORCE', 'DOCUMENTS', 'COMPLIANCE', 'PERFORMANCE', 'DEVELOPMENT', 'OPERATIONS', 'AUDIT'].map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
              }`}
            >
              {cat}
            </button>
          )
        )}
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredReports.map((rep) => (
          <div
            key={rep.id}
            className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-600/50 transition-colors"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 uppercase tracking-wider font-mono">
                  {rep.category}
                </span>
                <span className="text-[10px] text-stone-400 font-mono">{rep.code.replace('HR_REPORT_', '')}</span>
              </div>
              <h4 className="text-sm font-bold text-stone-900 mt-2">{rep.name}</h4>
              <p className="text-xs text-stone-600 mt-1 line-clamp-2">{rep.description}</p>
            </div>

            <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
              <span className="text-[11px] text-stone-400">{rep.columns.length} Columns</span>
              <button
                type="button"
                id={`btn_run_${rep.id}`}
                onClick={() => handleRunReport(rep)}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition-colors"
              >
                <span>Generate Report</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Report Execution & Viewer Modal */}
      {activeReport && reportData && (
        <div id="report_viewer_modal_backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full border border-stone-200 flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-stone-50 border-b border-stone-200">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full font-mono">
                  {activeReport.code}
                </span>
                <h3 className="text-base font-bold text-stone-900 mt-1">{activeReport.name}</h3>
                <p className="text-xs text-stone-500">{activeReport.description}</p>
              </div>
              <button
                onClick={() => setActiveReport(null)}
                className="p-1.5 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Toolbar */}
            <div className="p-4 bg-stone-100 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-stone-700">Filter Department:</span>
                <select
                  value={reportFilterDept}
                  onChange={(e) => {
                    setReportFilterDept(e.target.value);
                    const res = hrAnalyticsService.runReport(activeReport.id, {
                      departmentId: e.target.value !== 'ALL' ? e.target.value : undefined,
                    });
                    setReportData(res);
                  }}
                  className="px-2.5 py-1 bg-white border border-stone-300 rounded-md text-xs"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <span className="text-stone-500 ml-2">Total Rows: <strong>{reportData.rows.length}</strong></span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="btn_export_csv"
                  onClick={handleExportCsv}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-lg font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto p-4">
              <table className="w-full text-left text-xs text-stone-700">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider">
                  <tr>
                    {reportData.columns.map((col) => (
                      <th key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {reportData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={reportData.columns.length} className="px-4 py-8 text-center text-stone-400">
                        No rows found matching current filters.
                      </td>
                    </tr>
                  ) : (
                    reportData.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-stone-50 transition-colors">
                        {reportData.columns.map((col) => (
                          <td key={col.key} className="px-3 py-2 whitespace-nowrap text-stone-800">
                            {row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveReport(null)}
                className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-semibold"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
