import React, { useState, useEffect } from 'react';
import {
  Activity,
  HeartPulse,
  AlertTriangle,
  Pill,
  Clock,
  Calendar,
  CheckCircle2,
  Users,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  FileCheck2,
  Syringe,
  Plus,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { studentHealthService } from '../../services/health/studentHealthService';
import { SchoolClinicVisit, StudentHealthAlert } from '../../types/health';

interface HealthOfficeDashboardProps {
  session: UserSession | null;
  campusId?: string;
  onNavigateTab: (tabId: string) => void;
  onOpenClinicModal: () => void;
}

export const HealthOfficeDashboard: React.FC<HealthOfficeDashboardProps> = ({
  session,
  campusId,
  onNavigateTab,
  onOpenClinicModal,
}) => {
  const [visits, setVisits] = useState<SchoolClinicVisit[]>([]);
  const [alerts, setAlerts] = useState<StudentHealthAlert[]>([]);

  const loadData = () => {
    const v = studentHealthService.getClinicVisits({ campusId });
    const a = studentHealthService.getHealthAlerts({ campusId, resolved: false });
    setVisits(v);
    setAlerts(a);
  };

  useEffect(() => {
    loadData();
    const unsub = studentHealthService.subscribe(loadData);
    return unsub;
  }, [campusId]);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayVisits = visits.filter((v) => v.visitDate === todayStr);
  const openVisits = visits.filter((v) => v.status === 'OPEN' || v.status === 'IN_PROGRESS');
  const followUps = visits.filter((v) => v.followUpRequired && v.status !== 'COMPLETED');
  const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL' || a.severity === 'HIGH');
  const medLogs = studentHealthService.getMedicationAdminLogs();
  const todayMedAdmin = medLogs.filter((m) => m.administeredAt.startsWith(todayStr));

  return (
    <div className="space-y-4">
      {/* Top Banner & Quick Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-pink-600 flex items-center justify-center text-white shadow-xs">
              <HeartPulse className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                School Health Office & Clinic Command
              </h3>
              <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">
                Active Medical Safety & Triage Operations
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 max-w-2xl">
            Real-time clinic triage, authorized medication administration, vital safety alerts, and return-to-class tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenClinicModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Log Clinic Presentation
          </button>
        </div>
      </div>

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Today's Clinic Visits
            </span>
            <Activity className="w-4 h-4 text-rose-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 font-mono">{todayVisits.length}</span>
            <span className="text-[11px] text-slate-400">Recorded</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            {openVisits.length} Currently in Clinic Cot / Triage
          </p>
        </div>

        <div className="bg-amber-50/50 rounded-2xl border border-amber-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
              Critical Safety Alerts
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-900 font-mono">{criticalAlerts.length}</span>
            <span className="text-[11px] text-amber-700 font-semibold">Active Flags</span>
          </div>
          <p className="text-[10px] text-amber-700 mt-1">
            Severe anaphylaxis, diabetes, or medication warnings
          </p>
        </div>

        <div className="bg-blue-50/50 rounded-2xl border border-blue-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">
              Medication Admin Today
            </span>
            <Pill className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-900 font-mono">{todayMedAdmin.length}</span>
            <span className="text-[11px] text-blue-700 font-semibold">Doses Logged</span>
          </div>
          <p className="text-[10px] text-blue-600 mt-1">Authorized nurse administration with signoff</p>
        </div>

        <div className="bg-purple-50/50 rounded-2xl border border-purple-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-purple-800 uppercase tracking-wider">
              Follow-ups & Dressings
            </span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-purple-900 font-mono">{followUps.length}</span>
            <span className="text-[11px] text-purple-700 font-semibold">Scheduled</span>
          </div>
          <p className="text-[10px] text-purple-600 mt-1">Pending re-check or wound condition inspection</p>
        </div>
      </div>

      {/* Main Grid: Active Clinic Queue & Critical Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2 Cols: Today's Clinic Visits & Open Queue */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-rose-600" />
                Clinic Presentations & Triage Queue
              </h4>
              <p className="text-xs text-slate-500">Live student attendance in the school health clinic</p>
            </div>
            <button
              onClick={() => onNavigateTab('clinic')}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
            >
              Full Register <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {visits.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No clinic visits recorded for current campus.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {visits.slice(0, 5).map((visit) => (
                <div key={visit.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{visit.studentName}</span>
                      <span className="font-mono text-slate-400 text-[10px]">({visit.admissionNumber})</span>
                      <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                        {visit.classSection}
                      </span>
                      <span className="font-mono text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-bold">
                        #{visit.visitNumber}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                          visit.status === 'COMPLETED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : visit.status === 'FOLLOW_UP_REQUIRED'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {visit.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <p className="text-slate-600 line-clamp-1">
                      <strong>Reason:</strong> {visit.visitReason}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                      <span>Arrived: {visit.arrivalTime}</span>
                      {visit.departureTime && <span>Departed: {visit.departureTime}</span>}
                      <span>Outcome: {visit.returnToClassStatus.replace(/_/g, ' ')}</span>
                      <span>Attending: {visit.attendingStaffUserName}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onNavigateTab('clinic')}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-[11px] shrink-0 border border-slate-200 cursor-pointer"
                  >
                    View Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Active Critical Health Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Active Health Alerts
              </h4>
              <p className="text-xs text-slate-500">Urgent medical alerts across school</p>
            </div>
            <button
              onClick={() => onNavigateTab('alerts')}
              className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
            >
              Alert Center <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {alerts.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1 opacity-70" />
              All student health profiles are up to date. No unresolved safety flags.
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {alerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-xl border ${
                    alert.severity === 'CRITICAL'
                      ? 'bg-rose-50/50 border-rose-200'
                      : alert.severity === 'HIGH'
                      ? 'bg-amber-50/50 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-bold text-slate-900">{alert.studentName}</span>
                    <span
                      className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {alert.severity}
                    </span>
                  </div>
                  <h5 className="font-semibold text-slate-800 text-[11px] mb-0.5">{alert.title}</h5>
                  <p className="text-slate-600 text-[11px] line-clamp-2">{alert.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
