/**
 * The Great Garden School OS - Library Reports & Official Registers (Phase 14D)
 * Comprehensive reporting engine:
 * - Accession Register, Missing/Lost Ledger, Damaged/Maintenance Register
 * - Circulation Journal, Fine Recovery Ledger, Digital Engagement Report
 * - Certified Stocktake & Inventory Audit Certificates
 * - Direct CSV & TSV Export
 * - Printable PDF layout with institutional header, summary chips, and signature blocks
 * - Scheduled recurring reports automation manager
 */

import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  Building2,
  Clock,
  CheckCircle2,
  Filter,
  Plus,
  RefreshCw,
  Search,
  BookOpen,
  AlertTriangle,
  Layers,
  DollarSign,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { libraryReportingService, ReportExportResult } from '../../../services/library/libraryReportingService';
import { libraryService } from '../../../services/library/libraryService';
import { LibraryReportDefinition, LibraryScheduledReport, ReportType } from '../../../types/library';
import { UserSession } from '../../../types/auth';

interface LibraryReportsViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const LibraryReportsView: React.FC<LibraryReportsViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [activeMainTab, setActiveMainTab] = useState<'REPORTS' | 'SCHEDULED'>('REPORTS');
  const [selectedReportType, setSelectedReportType] = useState<ReportType>('ACCESSION_REGISTER');
  const [reportResult, setReportResult] = useState<ReportExportResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Filters
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');

  // Scheduled reports
  const [scheduledReports, setScheduledReports] = useState<LibraryScheduledReport[]>([]);
  const [isNewScheduleModalOpen, setIsNewScheduleModalOpen] = useState(false);
  const [scheduleName, setScheduleName] = useState('');
  const [scheduleReportType, setScheduleReportType] = useState<ReportType>('CIRCULATION_MASTER_JOURNAL');
  const [scheduleFrequency, setScheduleFrequency] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY' | 'TERMLY'>('WEEKLY');
  const [scheduleFormat, setScheduleFormat] = useState<'PDF' | 'CSV'>('PDF');
  const [scheduleRecipients, setScheduleRecipients] = useState('library-head@school.internal');

  const reportDefinitions = useMemo(() => libraryReportingService.getReportDefinitions(), []);
  const branches = useMemo(() => libraryService.getAllBranches(), []);

  // Generate the selected report
  const handleGenerateReport = () => {
    setIsGenerating(true);
    setTimeout(() => {
      try {
        const res = libraryReportingService.generateReport(selectedReportType, {
          branchId: selectedBranchId !== 'ALL' ? selectedBranchId : undefined,
          dateRangeStart: dateRangeStart || undefined,
          dateRangeEnd: dateRangeEnd || undefined,
        });
        setReportResult(res);
      } catch (err: any) {
        alert(err?.message || 'Failed to generate report');
      } finally {
        setIsGenerating(false);
      }
    }, 150);
  };

  // Initial load of report on first view or change of report type
  React.useEffect(() => {
    handleGenerateReport();
  }, [selectedReportType, selectedBranchId]);

  // Load scheduled reports
  const loadSchedules = () => {
    setScheduledReports(libraryReportingService.getScheduledReports());
  };

  React.useEffect(() => {
    loadSchedules();
  }, []);

  // Download CSV
  const handleDownloadCsv = () => {
    if (!reportResult) return;
    const blob = new Blob([reportResult.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${reportResult.title.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download TSV (Excel)
  const handleDownloadTsv = () => {
    if (!reportResult) return;
    const blob = new Blob([reportResult.tsv], { type: 'text/tab-separated-values;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${reportResult.title.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.tsv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print PDF View
  const handlePrint = () => {
    window.print();
  };

  // Toggle schedule status
  const handleToggleSchedule = (id: string, current: boolean) => {
    libraryReportingService.toggleScheduledReport(id, !current);
    loadSchedules();
  };

  // Create scheduled report
  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleName.trim()) return;

    libraryReportingService.addScheduledReport(
      {
        name: scheduleName.trim(),
        reportType: scheduleReportType,
        frequency: scheduleFrequency,
        format: scheduleFormat,
        recipients: scheduleRecipients.split(',').map((r) => r.trim()),
        active: true,
      },
      session
    );

    setIsNewScheduleModalOpen(false);
    setScheduleName('');
    loadSchedules();
  };

  const activeDefinition = useMemo(
    () => reportDefinitions.find((d) => d.id === selectedReportType),
    [reportDefinitions, selectedReportType]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Official Library Registers & Reporting</h2>
            <Badge variant="emerald" size="xs">
              Phase 14D Intelligence
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Accession registers, circulation journals, fee ledgers, audit certificates, and automated scheduled distribution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveMainTab('REPORTS')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                activeMainTab === 'REPORTS'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Report Catalog & Export
            </button>
            <button
              onClick={() => setActiveMainTab('SCHEDULED')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition-all ${
                activeMainTab === 'SCHEDULED'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Automated Schedules ({scheduledReports.length})
            </button>
          </div>
        </div>
      </div>

      {activeMainTab === 'REPORTS' && (
        <div className="space-y-6">
          {/* Report Catalog Selection Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {reportDefinitions.map((def) => {
              const isSelected = def.id === selectedReportType;
              return (
                <div
                  key={def.id}
                  onClick={() => setSelectedReportType(def.id)}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-emerald-50/50 border-emerald-600 shadow-xs ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                      {def.category}
                    </span>
                    <Badge variant={isSelected ? 'emerald' : 'slate'} size="xs">
                      {def.scope}
                    </Badge>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">{def.name}</h4>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{def.description}</p>
                </div>
              );
            })}
          </div>

          {/* Action & Filter Toolbar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-wrap text-xs">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-500 font-medium">Start:</span>
                <input
                  type="date"
                  value={dateRangeStart}
                  onChange={(e) => setDateRangeStart(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">End:</span>
                <input
                  type="date"
                  value={dateRangeEnd}
                  onChange={(e) => setDateRangeEnd(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700"
                />
              </div>

              <Button
                variant="outline"
                onClick={handleGenerateReport}
                disabled={isGenerating}
                className="text-xs py-1 px-3"
              >
                <RefreshCw className={`w-3 h-3 mr-1 ${isGenerating ? 'animate-spin' : ''}`} />
                Apply Filter
              </Button>
            </div>

            {/* Export buttons */}
            <div className="flex items-center gap-2">
              <Button
                onClick={handleDownloadCsv}
                disabled={!reportResult}
                className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </Button>

              <Button
                onClick={handleDownloadTsv}
                disabled={!reportResult}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export Excel (TSV)</span>
              </Button>

              <Button
                onClick={handlePrint}
                disabled={!reportResult}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official PDF</span>
              </Button>
            </div>
          </div>

          {/* Interactive Report View */}
          {reportResult && (
            <Card className="print:border-none print:shadow-none">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                      The Great Garden School OS — Official Library Register
                    </span>
                    <CardTitle className="text-base font-bold text-slate-900 mt-0.5">
                      {reportResult.title}
                    </CardTitle>
                    <p className="text-xs text-slate-500 mt-1">
                      Facility: <strong>{reportResult.branchName}</strong> | Generated:{' '}
                      {reportResult.generatedAt.replace('T', ' ').substring(0, 19)} | Total Rows:{' '}
                      <strong className="text-slate-800">{reportResult.rows.length}</strong>
                    </p>
                  </div>

                  {/* Summary Metric Chips */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {Object.entries(reportResult.summary).map(([key, val]) => (
                      <div
                        key={key}
                        className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs shadow-2xs"
                      >
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                          {key}
                        </span>
                        <span className="font-bold text-slate-900">{String(val)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-700 font-bold text-[11px]">
                      {reportResult.headers.map((h) => (
                        <th key={h} className="py-2.5 px-3 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {reportResult.rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={reportResult.headers.length}
                          className="py-8 text-center text-slate-400"
                        >
                          No records matched the selected reporting criteria.
                        </td>
                      </tr>
                    ) : (
                      reportResult.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/60">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="py-2.5 px-3 whitespace-nowrap text-slate-800">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {/* Institutional Certification Footer (for Print/PDF) */}
                <div className="mt-8 p-6 border-t border-slate-200 bg-slate-50/50 hidden print:block space-y-6">
                  <div className="flex justify-between text-xs text-slate-600">
                    <div>
                      <p className="font-bold text-slate-800">Prepared By:</p>
                      <p className="mt-6 border-t border-slate-400 pt-1">
                        Chief Librarian Signature & Stamp
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">Verified & Approved By:</p>
                      <p className="mt-6 border-t border-slate-400 pt-1">
                        Principal / Academic Director Signature
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] text-center text-slate-400 pt-2 border-t border-slate-200">
                    Official School Register produced by The Great Garden School OS. Immutable audit
                    trail ID: {Date.now().toString(36).toUpperCase()}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* SCHEDULED REPORTS TAB */}
      {activeMainTab === 'SCHEDULED' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    Automated Recurring Report Dispatches
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Automated generation and scheduled email dispatches of circulation digests, overdue warnings, and inventory summaries.
                  </CardDescription>
                </div>

                <Button
                  onClick={() => setIsNewScheduleModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Automated Schedule</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                    <th className="py-2.5 px-3">Schedule Name</th>
                    <th className="py-2.5 px-3">Report Category</th>
                    <th className="py-2.5 px-3">Frequency</th>
                    <th className="py-2.5 px-3">Format</th>
                    <th className="py-2.5 px-3">Recipients</th>
                    <th className="py-2.5 px-3">Next Scheduled Run</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {scheduledReports.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3 font-bold text-slate-900">{s.name}</td>
                      <td className="py-3 px-3 text-slate-700">
                        {s.reportType.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3 px-3 font-semibold text-indigo-700">{s.frequency}</td>
                      <td className="py-3 px-3">
                        <Badge variant={s.format === 'PDF' ? 'blue' : 'emerald'} size="xs">
                          {s.format}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px]">
                        {s.recipients.join(', ')}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600">{s.nextRunDate}</td>
                      <td className="py-3 px-3 text-center">
                        <Badge variant={s.active ? 'emerald' : 'slate'} size="xs">
                          {s.active ? 'ACTIVE' : 'PAUSED'}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleSchedule(s.id, s.active)}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                        >
                          {s.active ? 'Pause' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* CREATE SCHEDULE MODAL */}
      {isNewScheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-600" />
              Configure Automated Scheduled Report
            </h3>

            <form onSubmit={handleCreateSchedule} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Schedule Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={scheduleName}
                  onChange={(e) => setScheduleName(e.target.value)}
                  placeholder="e.g. Daily Executive Overdue Digest"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Report</label>
                <select
                  value={scheduleReportType}
                  onChange={(e) => setScheduleReportType(e.target.value as ReportType)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                >
                  {reportDefinitions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Frequency</label>
                  <select
                    value={scheduleFrequency}
                    onChange={(e) =>
                      setScheduleFrequency(e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'TERMLY')
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="DAILY">Daily Morning (07:00)</option>
                    <option value="WEEKLY">Weekly Monday</option>
                    <option value="MONTHLY">Monthly 1st</option>
                    <option value="TERMLY">End of Academic Term</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Export Format</label>
                  <select
                    value={scheduleFormat}
                    onChange={(e) => setScheduleFormat(e.target.value as 'PDF' | 'CSV')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="PDF">Printable PDF Report</option>
                    <option value="CSV">Raw CSV Spreadsheet</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Recipient Email Addresses (comma-separated)
                </label>
                <input
                  type="text"
                  value={scheduleRecipients}
                  onChange={(e) => setScheduleRecipients(e.target.value)}
                  placeholder="principal@school.internal, librarian@school.internal"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsNewScheduleModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl"
                >
                  Save Schedule
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
