import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Eye,
  Search,
  Filter,
  ShieldAlert,
  CheckCircle2,
  Calendar,
  Layers,
  FileText,
  Table,
  X,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  studentServicesReportService,
  StudentServiceReportMetadata,
} from '../../../services/studentServices/studentServicesReportService';

interface StudentServicesReportsViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const StudentServicesReportsView: React.FC<StudentServicesReportsViewProps> = ({
  session,
  campusId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Preview Modal state
  const [previewReport, setPreviewReport] = useState<StudentServiceReportMetadata | null>(null);
  const [previewData, setPreviewData] = useState<{ headers: string[]; rows: string[][] } | null>(null);

  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const availableReports = studentServicesReportService.getAvailableReports(session);

  const handleDownloadCsv = (report: StudentServiceReportMetadata) => {
    const csvContent = studentServicesReportService.exportReportCsv(
      report.id,
      orgId,
      effectiveCampusId,
      session
    );

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${report.code}_${report.id}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePreviewReport = (report: StudentServiceReportMetadata) => {
    const csvContent = studentServicesReportService.exportReportCsv(
      report.id,
      orgId,
      effectiveCampusId,
      session
    );

    const lines = csvContent.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length > 0) {
      const parseLine = (line: string) => {
        const matches = line.match(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g);
        if (!matches) return line.split(',');
        return matches.map((m) => {
          let str = m.startsWith(',') ? m.slice(1) : m;
          if (str.startsWith('"') && str.endsWith('"')) {
            str = str.slice(1, -1).replace(/""/g, '"');
          }
          return str;
        });
      };

      const headers = parseLine(lines[0]);
      const rows = lines.slice(1).map(parseLine);
      setPreviewData({ headers, rows });
      setPreviewReport(report);
    }
  };

  const filteredReports = availableReports.filter((r) => {
    if (selectedCategory !== 'ALL' && r.category !== selectedCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'CASELOAD':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'DISCIPLINE':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'REFERRALS':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'SUPPORT':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'SAFEGUARDING':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'EXECUTIVE':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Authoritative Student Services Registers & Compliance Reports
          </h3>
          <p className="text-xs text-slate-500">
            16 institutional registers and analytical reports with strict scope-isolated CSV export and live table inspection
          </p>
        </div>
        <div className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-xl">
          {availableReports.length} Reports Authorized for Your Role
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search report title, code (e.g. SSR-01), or description..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', 'CASELOAD', 'DISCIPLINE', 'REFERRALS', 'SUPPORT', 'SAFEGUARDING', 'EXECUTIVE'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredReports.map((report) => (
          <div
            key={report.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-slate-300 transition shadow-xs flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                  {report.code}
                </span>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getCategoryBadgeClass(
                    report.category
                  )}`}
                >
                  {report.category}
                </span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">{report.title}</h4>
              <p className="text-xs text-slate-500 leading-relaxed">{report.description}</p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 mt-3 border-t border-slate-100">
              <button
                onClick={() => handlePreviewReport(report)}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview Table
              </button>
              <button
                onClick={() => handleDownloadCsv(report)}
                className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Report Preview Modal */}
      {previewReport && previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-5xl w-full p-6 space-y-4 my-8 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                    {previewReport.code}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">{previewReport.title}</h3>
                </div>
                <p className="text-xs text-slate-500">{previewReport.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadCsv(previewReport)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download CSV
                </button>
                <button
                  onClick={() => {
                    setPreviewReport(null);
                    setPreviewData(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto flex-1 border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs divide-y divide-slate-200">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    {previewData.headers.map((h, i) => (
                      <th
                        key={i}
                        className="px-3.5 py-2.5 font-bold text-slate-700 tracking-wider text-[11px] whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {previewData.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={previewData.headers.length}
                        className="p-8 text-center text-slate-400 text-xs"
                      >
                        No data records found in this register for current scope.
                      </td>
                    </tr>
                  ) : (
                    previewData.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70 transition">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3.5 py-2 text-slate-600 whitespace-nowrap">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100 shrink-0">
              <span>Showing {previewData.rows.length} rows</span>
              <span>Scope: {session?.organizationId || 'The Great Garden School'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
