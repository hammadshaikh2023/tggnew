import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Play,
  Pause,
  CheckCircle,
  Building,
  User,
  Wrench,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { PreventiveMaintenanceSchedule } from '../../../types/maintenance';
import { preventiveMaintenanceService } from '../../../services/maintenance/preventiveMaintenanceService';
import { UserSession } from '../../../types/auth';

interface PreventiveScheduleDetailViewProps {
  schedule: PreventiveMaintenanceSchedule;
  onBack: () => void;
  onRefresh: () => void;
  onViewWorkOrder?: (woId: string) => void;
  session?: UserSession | null;
}

export const PreventiveScheduleDetailView: React.FC<PreventiveScheduleDetailViewProps> = ({
  schedule: initialSched,
  onBack,
  onRefresh,
  onViewWorkOrder,
  session,
}) => {
  const [sched, setSched] = useState<PreventiveMaintenanceSchedule>(initialSched);

  const handleGenerateWO = (occId: string) => {
    try {
      const res = preventiveMaintenanceService.generateWorkOrderForOccurrence(sched.id, occId, session);
      setSched(res.schedule);
      alert(`Work Order ${res.workOrderNumber} successfully dispatched for this scheduled occurrence.`);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleStatus = (newStatus: any) => {
    try {
      const updated = preventiveMaintenanceService.toggleScheduleStatus(sched.id, newStatus, session);
      setSched(updated);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <button
                onClick={onBack}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs font-bold text-slate-500">{sched.scheduleNumber}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                {sched.frequencyType} ({sched.intervalValue}x)
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                sched.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {sched.status}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{sched.name}</h1>
            <p className="text-xs text-slate-500 mt-1">
              Next Due: <span className="font-semibold text-purple-700">{sched.nextDueDate}</span> • Lead time: {sched.leadTimeDays} days
            </p>
          </div>

          <div className="flex items-center gap-2">
            {sched.status === 'ACTIVE' ? (
              <button
                onClick={() => handleToggleStatus('PAUSED')}
                className="px-3.5 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Pause className="w-3.5 h-3.5" />
                Pause Routine
              </button>
            ) : (
              <button
                onClick={() => handleToggleStatus('ACTIVE')}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                Activate Routine
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Occurrences & Procedures */}
        <div className="lg:col-span-2 space-y-6">
          {/* Occurrences List */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-600" />
              Scheduled Occurrences & Dispatched Work Orders
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Due Date</th>
                    <th className="py-2.5 px-3">Occurrence Key</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Generated WO</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sched.occurrences.map((occ) => (
                    <tr key={occ.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{occ.dueDate}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {occ.occurrenceDeterministicKey}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          occ.status === 'GENERATED' || occ.status === 'COMPLETED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {occ.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-indigo-700 font-semibold">
                        {occ.generatedWorkOrderNumber ? (
                          <button
                            onClick={() => onViewWorkOrder && occ.generatedWorkOrderId && onViewWorkOrder(occ.generatedWorkOrderId)}
                            className="hover:underline"
                          >
                            {occ.generatedWorkOrderNumber}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {occ.status === 'SCHEDULED' ? (
                          <button
                            onClick={() => handleGenerateWO(occ.id)}
                            className="px-2.5 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-lg text-[11px] font-semibold"
                          >
                            Dispatch WO Now
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Dispatched</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Operating Instructions */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Standard Operating Procedures & Instructions
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-3.5 rounded-xl border border-slate-100">
              {sched.instructions || 'No specific instructions logged for this schedule.'}
            </p>
          </div>
        </div>

        {/* Right Info Column */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Target Asset & Location
            </h3>
            <div className="text-xs space-y-2">
              <div>
                <span className="text-slate-500 block text-[11px]">Target Type:</span>
                <span className="font-semibold text-slate-800">{sched.targetType.replace(/_/g, ' ')}</span>
              </div>
              {sched.targetAssetName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Asset Name:</span>
                  <span className="font-semibold text-emerald-800">{sched.targetAssetName}</span>
                </div>
              )}
              {sched.facilityBuildingName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Building:</span>
                  <span className="text-slate-800">{sched.facilityBuildingName}</span>
                </div>
              )}
              <div>
                <span className="text-slate-500 block text-[11px]">Estimated Duration:</span>
                <span className="text-slate-800 font-semibold">{sched.estimatedDurationMinutes} minutes</span>
              </div>
              {sched.assignedTeamName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Designated Team:</span>
                  <span className="text-slate-800">{sched.assignedTeamName}</span>
                </div>
              )}
              {sched.checklistName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Attached Checklist:</span>
                  <span className="text-slate-800 font-semibold">{sched.checklistName}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
