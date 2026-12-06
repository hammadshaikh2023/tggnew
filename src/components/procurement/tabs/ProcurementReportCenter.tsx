import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Filter,
  Search,
  ChevronRight,
  Printer,
  Table,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  PROCUREMENT_REPORTS,
  procurementReportService,
  ProcurementReportDefinition,
} from '../../../services/procurement/procurementReportService';

interface ProcurementReportCenterProps {
  session?: UserSession | null;
}

export const ProcurementReportCenter: React.FC<ProcurementReportCenterProps> = ({ session }) => {
  const [selectedReportId, setSelectedReportId] = useState<string>(PROCUREMENT_REPORTS[0].id);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const filteredReports = PROCUREMENT_REPORTS.filter((r) => {
    if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
    }
    return true;
  });

  const activeReportDef = PROCUREMENT_REPORTS.find((r) => r.id === selectedReportId) || PROCUREMENT_REPORTS[0];
  const reportData = procurementReportService.generateReportData(activeReportDef.id, session?.campusId);

  const handleExportCSV = () => {
    const csvContent = procurementReportService.exportReportCSV(activeReportDef.id, session?.campusId);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${activeReportDef.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Procurement Report & Register Center</h2>
            <p className="text-xs text-slate-500">
              25 standard institutional registers, compliance reports, and reconciliation matrices.
            </p>
          </div>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
        >
          <Download className="w-4 h-4" /> Export CSV Register
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left: Report List Catalog */}
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs space-y-2 lg:col-span-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
            Standard Reports ({PROCUREMENT_REPORTS.length})
          </div>

          <div className="relative px-2 mb-2">
            <Search className="w-3.5 h-3.5 absolute left-4 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search reports..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-7 pr-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md"
            />
          </div>

          <div className="max-h-96 overflow-y-auto space-y-1">
            {filteredReports.map((rep) => {
              const isSelected = rep.id === selectedReportId;
              return (
                <button
                  key={rep.id}
                  onClick={() => setSelectedReportId(rep.id)}
                  className={`w-full text-left p-2 rounded-lg text-xs transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{rep.name}</span>
                  <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Report Viewer & Table */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs lg:col-span-3 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {activeReportDef.category}
                </span>
                <h3 className="font-bold text-slate-900 text-sm">{activeReportDef.name}</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{activeReportDef.description}</p>
            </div>
            <div className="text-xs text-slate-400">
              Total Records: <strong className="text-slate-800">{reportData.rows.length}</strong>
            </div>
          </div>

          {/* Table display */}
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  {reportData.columns.map((col, idx) => (
                    <th key={idx} className="py-2.5 px-3 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-2 px-3 whitespace-nowrap">
                        {String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
                {reportData.rows.length === 0 && (
                  <tr>
                    <td colSpan={reportData.columns.length} className="py-8 text-center text-slate-400">
                      No records found in this register for current scope.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
