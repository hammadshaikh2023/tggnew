import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Download,
  Calendar,
  Users,
  Clock,
  ShieldCheck,
  TrendingUp,
  Package,
} from 'lucide-react';
import { checkInService } from '../../../services/frontOffice/checkInService';
import { visitorService } from '../../../services/frontOffice/visitorService';
import { appointmentService } from '../../../services/frontOffice/appointmentService';
import { deliveryReceptionService } from '../../../services/frontOffice/deliveryReceptionService';
import { studentPickupService } from '../../../services/frontOffice/studentPickupService';
import { UserSession } from '../../../types/auth';

interface FrontOfficeReportsTabProps {
  session: UserSession;
}

export const FrontOfficeReportsTab: React.FC<FrontOfficeReportsTabProps> = ({ session }) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;

  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);

  const checkIns = checkInService.getCheckIns(organizationId, {
    campusId,
    date: reportDate,
  });
  const allVisitors = visitorService.getVisitors(organizationId);
  const appointments = appointmentService.getAppointments(organizationId, {
    campusId,
    date: reportDate,
  });
  const deliveries = deliveryReceptionService.getDeliveries(organizationId, {
    campusId,
    date: reportDate,
  });
  const releases = studentPickupService.getReleaseRequests(organizationId, {
    campusId,
    date: reportDate,
  });

  // Calculate Breakdown by Category
  const categoryCounts: Record<string, number> = {};
  checkIns.forEach((c) => {
    categoryCounts[c.visitorType] = (categoryCounts[c.visitorType] || 0) + 1;
  });

  // Average Duration
  const departed = checkIns.filter((c) => c.status === 'CHECKED_OUT' && c.durationMinutes);
  const totalDuration = departed.reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0);
  const avgDuration = departed.length > 0 ? Math.round(totalDuration / departed.length) : 0;

  // Hourly Arrival Distribution (07:00 - 18:00)
  const hourlyArrivals: Record<string, number> = {
    '07:00': 0,
    '08:00': 0,
    '09:00': 0,
    '10:00': 0,
    '11:00': 0,
    '12:00': 0,
    '13:00': 0,
    '14:00': 0,
    '15:00': 0,
    '16:00': 0,
    '17:00': 0,
  };

  checkIns.forEach((c) => {
    const hour = new Date(c.checkInTime).getHours();
    const formattedHour = `${String(hour).padStart(2, '0')}:00`;
    if (hourlyArrivals[formattedHour] !== undefined) {
      hourlyArrivals[formattedHour] += 1;
    }
  });

  const maxHourlyCount = Math.max(...Object.values(hourlyArrivals), 1);

  const handleExportCsv = () => {
    const headers = [
      'Check-In Number',
      'Visitor Name',
      'Type',
      'Company',
      'Gate',
      'Check-In Time',
      'Check-Out Time',
      'Duration (min)',
      'Badge Number',
      'Status',
    ];

    const rows = checkIns.map((c) => [
      c.checkInNumber,
      `"${c.visitorName}"`,
      c.visitorType,
      `"${c.organizationOrCompany || ''}"`,
      `"${c.entryGateName}"`,
      c.checkInTime,
      c.checkOutTime || '',
      c.durationMinutes || '',
      c.badgeNumber || '',
      c.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FrontOffice_Report_${reportDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Front Office Operational Reports</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Perimeter throughput analytics, visitor traffic flow, on-campus dwell times, and compliance journals
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono"
          />

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            onClick={() => window.print()}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold border border-slate-300 transition-colors flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Summary
          </button>
        </div>
      </div>

      {/* Daily Metrics Highlights */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Check-Ins
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1">{checkIns.length}</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {checkIns.filter((c) => c.status === 'ON_CAMPUS').length} active presence
          </span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Average Dwell Time
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-1">{avgDuration} min</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Across {departed.length} completed visits
          </span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Gate Releases
          </span>
          <div className="text-2xl font-black text-amber-700 mt-1">{releases.length}</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Early student departures
          </span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Bay Consignments
          </span>
          <div className="text-2xl font-black text-blue-700 mt-1">{deliveries.length}</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            Supplier deliveries logged
          </span>
        </div>
      </div>

      {/* Two Column Visual Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Hourly Arrival Curve */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              Hourly Arrival Traffic Flow ({reportDate})
            </h3>
          </div>

          <div className="space-y-2 pt-2">
            {Object.entries(hourlyArrivals).map(([hour, count]) => {
              const pct = (count / maxHourlyCount) * 100;

              return (
                <div key={hour} className="flex items-center gap-3 text-xs">
                  <span className="w-12 text-slate-500 font-mono text-[11px]">{hour}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-6 font-bold text-slate-800 text-right font-mono">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Visitor Category Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-4 h-4 text-indigo-600" />
            Visitor Category Distribution
          </h3>

          <div className="space-y-3 pt-2">
            {Object.keys(categoryCounts).length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No visitor data recorded for selected date.
              </p>
            ) : (
              Object.entries(categoryCounts).map(([cat, count]) => {
                const pct = Math.round((count / checkIns.length) * 100);

                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-800">{cat}</span>
                      <span className="font-mono text-slate-500">
                        {count} visits ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
