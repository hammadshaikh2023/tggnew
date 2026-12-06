/**
 * The Great Garden School OS - Admissions Report Center & Scheduled Jobs View
 * Phase 16D: 20 Official Operational Registers, CSV Exporters, Executive Printouts & Scheduled Delivery.
 */

import React, { useState } from 'react';
import {
  Download,
  Calendar,
  Clock,
  Printer,
  FileSpreadsheet,
  FileText,
  Search,
  Filter,
  CheckCircle2,
  Play,
  Plus,
  ShieldCheck,
  Building2,
  Layers,
  X,
  Send,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import { admissionsReportService, AdmissionsReportMetadata } from '../../../services/admissions/admissionsReportService';
import { admissionsScheduledReportService } from '../../../services/admissions/admissionsScheduledReportService';
import { ScheduledAdmissionsReport, ReportFrequency } from '../../../types/admissionsIntelligence';

interface AdmissionsReportCenterViewProps {
  session: UserSession | null;
  initialReportId?: string;
}

export const AdmissionsReportCenterView: React.FC<AdmissionsReportCenterViewProps> = ({
  session,
  initialReportId,
}) => {
  const orgId = session?.organizationId || 'org_the_great_garden';
  const [selectedCampusId, setSelectedCampusId] = useState<string>(session?.campusId || 'all');
  const [viewMode, setViewMode] = useState<'catalog' | 'scheduled'>('catalog');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [lastDownloadNotice, setLastDownloadNotice] = useState<string | null>(null);

  const effectiveCampusId = selectedCampusId === 'all' ? undefined : selectedCampusId;

  const reports = admissionsReportService.getAvailableReports(orgId, effectiveCampusId);
  const scheduledReports = admissionsScheduledReportService.getSchedules({
    organizationId: orgId,
    campusId: effectiveCampusId,
  });

  // Schedule modal form state
  const [scheduleForm, setScheduleForm] = useState({
    reportId: 'rep_exec_summary',
    frequency: 'WEEKLY' as ReportFrequency,
    format: 'EXCEL' as const,
    recipientEmail: 'admissions.director@thegreatgarden.edu',
    recipientName: 'Dr. Evelyn Vance',
  });

  const filteredReports = reports.filter((r) => {
    if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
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

  const handleDownloadCsv = (report: AdmissionsReportMetadata) => {
    const csvData = admissionsReportService.generateCsv(report.id, orgId, effectiveCampusId);
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${report.code}_${report.id}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setLastDownloadNotice(`Downloaded: ${report.title} (${report.code})`);
    setTimeout(() => setLastDownloadNotice(null), 4000);
  };

  const handleTriggerRunNow = (scheduleId: string) => {
    const res = admissionsScheduledReportService.triggerRunNow(scheduleId, session);
    setLastDownloadNotice(`Report job executed! Dispatched to ${res.dispatchedTo} verified recipients.`);
    setTimeout(() => setLastDownloadNotice(null), 4000);
  };

  const handleToggleSchedule = (scheduleId: string) => {
    admissionsScheduledReportService.toggleSchedule(scheduleId, session);
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const rep = reports.find((r) => r.id === scheduleForm.reportId) || reports[0];

    admissionsScheduledReportService.createSchedule(
      {
        organizationId: orgId,
        campusId: effectiveCampusId,
        reportId: rep.id,
        reportTitle: rep.title,
        reportCode: rep.code,
        frequency: scheduleForm.frequency,
        format: scheduleForm.format,
        recipients: [
          {
            userId: 'usr_custom_rec',
            userName: scheduleForm.recipientName,
            email: scheduleForm.recipientEmail,
            role: 'Admissions Officer',
          },
        ],
        filters: {},
        nextRunAt: new Date(Date.now() + 86400000).toISOString(),
        isActive: true,
      },
      session
    );

    setIsScheduleModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Phase 16D Report Center
              </span>
              <span className="text-xs text-slate-400">20 Official Registers & Automated Schedules</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight mt-1 text-white">
              Admissions Report Center & Scheduled Jobs
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Production-grade CSV export registers, compliance audit trails, and automated email/inbox distributions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('catalog')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                viewMode === 'catalog'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              20 Report Registers
            </button>
            <button
              onClick={() => setViewMode('scheduled')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                viewMode === 'scheduled'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Scheduled Jobs ({scheduledReports.length})
            </button>
          </div>
        </div>

        {/* Notice toast */}
        {lastDownloadNotice && (
          <div className="mt-4 p-2.5 bg-emerald-950/80 border border-emerald-700 text-emerald-200 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{lastDownloadNotice}</span>
          </div>
        )}
      </div>

      {/* VIEW 1: REPORT CATALOG (20 REPORTS) */}
      {viewMode === 'catalog' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 grow max-w-xl">
              <div className="relative grow">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search 20 admissions reports by title, code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-medium text-slate-700"
              >
                <option value="ALL">All Categories</option>
                <option value="EXECUTIVE">Executive & Cycle</option>
                <option value="FUNNEL_CAMPAIGN">Funnels & Marketing</option>
                <option value="REGISTERS">Core Registers</option>
                <option value="OPERATIONS">Operations & SLAs</option>
                <option value="AUDIT">Data Integrity & Audit</option>
                <option value="FINANCE_CAPACITY">Finance & Capacity</option>
              </select>
            </div>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Page</span>
            </button>
          </div>

          {/* Grid of Reports */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReports.map((rep) => (
              <div
                key={rep.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-100">
                      {rep.code}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {rep.category}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mb-1">{rep.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4">{rep.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-mono">
                    {rep.recordCount} records
                  </span>

                  <button
                    onClick={() => handleDownloadCsv(rep)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: SCHEDULED REPORTS */}
      {viewMode === 'scheduled' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-slate-900">
                Automated Scheduled Admissions Delivery Jobs
              </h2>
              <p className="text-xs text-slate-500">
                Reports automatically prepared and distributed via secure recipient email and director portal.
              </p>
            </div>

            <button
              onClick={() => setIsScheduleModalOpen(true)}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule New Report</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {scheduledReports.map((sch) => (
              <div
                key={sch.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50">
                      {sch.reportCode}
                    </span>
                    <button
                      onClick={() => handleToggleSchedule(sch.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                        sch.isActive
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-slate-100 text-slate-500 border-slate-300'
                      }`}
                    >
                      {sch.isActive ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mb-1">{sch.reportTitle}</h3>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1 my-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Frequency:</span>
                      <strong className="text-slate-800">{sch.frequency}</strong>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Format:</span>
                      <strong className="text-slate-800 uppercase font-mono">{sch.format}</strong>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Next Run:</span>
                      <span className="font-mono text-slate-700">
                        {new Date(sch.nextRunAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    <strong>Recipients ({sch.recipients.length}):</strong>
                    <ul className="list-disc list-inside mt-0.5 space-y-0.5 text-[10px] text-slate-600">
                      {sch.recipients.map((r) => (
                        <li key={r.email} className="truncate">
                          {r.userName} ({r.role})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-mono">
                    Last: {sch.lastRunAt ? new Date(sch.lastRunAt).toLocaleDateString() : 'Never'}
                  </span>

                  <button
                    onClick={() => handleTriggerRunNow(sch.id)}
                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <Play className="w-3 h-3 text-indigo-600" />
                    <span>Run Job Now</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                Schedule Admissions Report Job
              </h2>
              <button
                onClick={() => setIsScheduleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSchedule} className="p-5 space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Report *</label>
                <select
                  value={scheduleForm.reportId}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, reportId: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} - {r.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Frequency</label>
                  <select
                    value={scheduleForm.frequency}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, frequency: e.target.value as ReportFrequency })
                    }
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Format</label>
                  <select
                    value={scheduleForm.format}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, format: e.target.value as any })
                    }
                    className="w-full p-2 border border-slate-200 rounded-xl"
                  >
                    <option value="EXCEL">Excel (.xlsx)</option>
                    <option value="CSV">CSV Format</option>
                    <option value="PDF_SUMMARY">Executive PDF Summary</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Recipient Name *</label>
                <input
                  type="text"
                  required
                  value={scheduleForm.recipientName}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, recipientName: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Recipient Email *</label>
                <input
                  type="email"
                  required
                  value={scheduleForm.recipientEmail}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, recipientEmail: e.target.value })}
                  className="w-full p-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-white shadow-sm"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
