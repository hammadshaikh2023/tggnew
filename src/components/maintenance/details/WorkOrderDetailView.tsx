import React, { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Clock,
  Play,
  Pause,
  CheckCircle,
  ShieldCheck,
  RotateCcw,
  UserCheck,
  AlertTriangle,
  Package,
  Wrench,
  DollarSign,
  Calendar,
  Building,
  MapPin,
  FileText,
  AlertCircle,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { MaintenanceWorkOrder, WorkOrderPartRequirement } from '../../../types/maintenance';
import { workOrderService } from '../../../services/maintenance/workOrderService';
import { UserSession } from '../../../types/auth';
import { LaborLogModal } from '../modals/LaborLogModal';
import { SparePartModal } from '../modals/SparePartModal';

interface WorkOrderDetailViewProps {
  workOrder: MaintenanceWorkOrder;
  onBack: () => void;
  onRefresh: () => void;
  session?: UserSession | null;
}

export const WorkOrderDetailView: React.FC<WorkOrderDetailViewProps> = ({
  workOrder: initialWO,
  onBack,
  onRefresh,
  session,
}) => {
  const [wo, setWo] = useState<MaintenanceWorkOrder>(initialWO);
  const [isLaborModalOpen, setIsLaborModalOpen] = useState(false);
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);
  const [selectedPartForConsume, setSelectedPartForConsume] = useState<WorkOrderPartRequirement | null>(null);

  // Completion Form State
  const [isCompleting, setIsCompleting] = useState(false);
  const [completionSummary, setCompletionSummary] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  // Pause Form State
  const [isPausing, setIsPausing] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [materialShortage, setMaterialShortage] = useState(false);

  // Verification Form State
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyNotes, setVerifyNotes] = useState('');

  // Reopen Form State
  const [isReopening, setIsReopening] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const refreshCurrentWO = () => {
    const updated = workOrderService.getWorkOrderById(wo.id);
    if (updated) {
      setWo(updated);
    }
    onRefresh();
  };

  const handleStart = () => {
    try {
      const updated = workOrderService.startWorkOrder(wo.id, false, session);
      setWo(updated);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handlePauseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = workOrderService.pauseWorkOrder(wo.id, pauseReason, materialShortage, session);
      setWo(updated);
      setIsPausing(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCompleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completionSummary.trim()) {
      alert('Please provide a completion summary.');
      return;
    }
    try {
      const updated = workOrderService.completeWorkOrder(
        wo.id,
        {
          completionSummary,
          rootFactualCause: rootCause,
          resolutionNotes,
          endDowntime: true,
        },
        session
      );
      setWo(updated);
      setIsCompleting(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleVerifySubmit = (action: 'VERIFY' | 'REJECT') => {
    try {
      const updated = workOrderService.verifyWorkOrder(
        wo.id,
        action,
        verifyNotes.trim() || (action === 'VERIFY' ? 'Supervisor verified satisfactory repair.' : 'Deficiencies identified.'),
        session
      );
      setWo(updated);
      setIsVerifying(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleClose = () => {
    try {
      const updated = workOrderService.closeWorkOrder(wo.id, session);
      setWo(updated);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReopenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenReason.trim()) {
      alert('Please specify why this work order is being reopened.');
      return;
    }
    try {
      const updated = workOrderService.reopenWorkOrder(wo.id, reopenReason, session);
      setWo(updated);
      setIsReopening(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'URGENT':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'NORMAL':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'COMPLETED':
      case 'VERIFIED':
      case 'CLOSED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'ON_HOLD':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'ASSIGNED':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const formatMoney = (cents: number = 0) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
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
              <span className="font-mono text-xs font-bold text-slate-500">{wo.workOrderNumber}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadge(wo.priority)}`}>
                {wo.priority}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(wo.status)}`}>
                {wo.status.replace(/_/g, ' ')}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                {wo.categoryName}
              </span>
              {wo.slaStatus && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  wo.slaStatus === 'MET' ? 'bg-emerald-100 text-emerald-800' :
                  wo.slaStatus === 'OVERDUE' || wo.slaStatus === 'BREACHED' ? 'bg-rose-100 text-rose-800' :
                  wo.slaStatus === 'DUE_SOON' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                }`}>
                  SLA: {wo.slaStatus}
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{wo.title}</h1>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {wo.campusName} • {wo.locationDetails}
              {wo.assetName && (
                <span className="text-emerald-700 font-semibold">• Asset: {wo.assetName}</span>
              )}
            </p>
          </div>

          {/* Workflow Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {(wo.status === 'ASSIGNED' || wo.status === 'OPEN' || wo.status === 'ON_HOLD') && (
              <button
                onClick={handleStart}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                {wo.status === 'ON_HOLD' ? 'Resume Work' : 'Start Execution'}
              </button>
            )}

            {wo.status === 'IN_PROGRESS' && (
              <>
                <button
                  onClick={() => setIsPausing(true)}
                  className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <Pause className="w-3.5 h-3.5 text-amber-600" />
                  Put On Hold
                </button>

                <button
                  onClick={() => setIsCompleting(true)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Complete Repair
                </button>
              </>
            )}

            {wo.status === 'COMPLETED' && (
              <button
                onClick={() => setIsVerifying(true)}
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Supervisor Sign-Off
              </button>
            )}

            {wo.status === 'VERIFIED' && (
              <button
                onClick={handleClose}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Close Work Order
              </button>
            )}

            {(wo.status === 'COMPLETED' || wo.status === 'VERIFIED' || wo.status === 'CLOSED') && (
              <button
                onClick={() => setIsReopening(true)}
                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                Reopen
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Completion Modal / Dialog */}
      {isCompleting && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              Complete Work Order & Record Factual Resolution
            </h3>
            <button
              onClick={() => setIsCompleting(false)}
              className="text-emerald-700 hover:text-emerald-900 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleCompleteSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-emerald-950 mb-1">
                Completion Summary <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={completionSummary}
                onChange={(e) => setCompletionSummary(e.target.value)}
                placeholder="e.g. Cleared drainage clog, replaced motor run capacitor and verified refrigerant pressure."
                className="w-full text-xs px-3 py-2 bg-white border border-emerald-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-emerald-950 mb-1">
                  Root Factual Cause
                </label>
                <input
                  type="text"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  placeholder="e.g. Electrical power surge caused capacitor failure"
                  className="w-full text-xs px-3 py-2 bg-white border border-emerald-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-emerald-950 mb-1">
                  Resolution Notes
                </label>
                <input
                  type="text"
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="e.g. Tested system for 30 minutes, room cooled to 22C."
                  className="w-full text-xs px-3 py-2 bg-white border border-emerald-300 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
              >
                Confirm Completion
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Put On Hold Form */}
      {isPausing && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-amber-950 flex items-center gap-2">
              <Pause className="w-4 h-4 text-amber-600" />
              Put Work Order On Hold
            </h3>
            <button
              onClick={() => setIsPausing(false)}
              className="text-amber-700 hover:text-amber-900 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handlePauseSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-amber-950 mb-1">
                Reason for Pause <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
                placeholder="e.g. Awaiting specialized HVAC contactor from central stores"
                className="w-full text-xs px-3 py-2 bg-white border border-amber-300 rounded-xl"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="shortage"
                checked={materialShortage}
                onChange={(e) => setMaterialShortage(e.target.checked)}
                className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
              />
              <label htmlFor="shortage" className="text-xs text-amber-950">
                Flag as Material / Parts Shortage (triggers procurement notification)
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
              >
                Apply On Hold Status
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Verification Dialog */}
      {isVerifying && (
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-purple-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              Supervisor Verification & Quality Sign-Off
            </h3>
            <button
              onClick={() => setIsVerifying(false)}
              className="text-purple-700 hover:text-purple-900 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-purple-950 mb-1">
                Verification Review Remarks
              </label>
              <textarea
                rows={2}
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                placeholder="Confirm repair quality, cleanliness of site, or defects requiring rework..."
                className="w-full text-xs px-3 py-2 bg-white border border-purple-300 rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => handleVerifySubmit('REJECT')}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Reject & Require Rework
              </button>
              <button
                onClick={() => handleVerifySubmit('VERIFY')}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
              >
                Verify & Approve Repair
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Details, Labor & Parts */}
        <div className="lg:col-span-2 space-y-6">
          {/* Work Order Description */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Scope & Problem Description
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-3.5 rounded-xl border border-slate-100">
              {wo.description || 'No detailed technical description provided.'}
            </p>

            {wo.safetyInstructions && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-bold text-rose-900 block">Safety Protocol</span>
                  <span className="text-xs text-rose-800">{wo.safetyInstructions}</span>
                </div>
              </div>
            )}
          </div>

          {/* Spare Parts & Materials Management */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-600" />
                <h3 className="text-sm font-bold text-slate-800">Spare Parts & Materials</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                  {wo.requiredParts.length}
                </span>
              </div>
              <button
                onClick={() => {
                  setSelectedPartForConsume(null);
                  setIsPartModalOpen(true);
                }}
                className="px-3 py-1.5 bg-cyan-50 border border-cyan-200 text-cyan-800 hover:bg-cyan-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Part Requirement
              </button>
            </div>

            {wo.requiredParts.length === 0 ? (
              <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                No spare parts registered. Click above to allocate items from school inventory.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Item / Part</th>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3 text-right">Required</th>
                      <th className="py-2.5 px-3 text-right">Consumed</th>
                      <th className="py-2.5 px-3 text-right">Unit Ref</th>
                      <th className="py-2.5 px-3 text-right">Total Ref</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {wo.requiredParts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{p.itemName}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{p.itemCode}</td>
                        <td className="py-2.5 px-3 text-right font-medium text-slate-700">
                          {p.quantityRequired} {p.unitOfMeasure}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                          {p.quantityConsumed} {p.unitOfMeasure}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600">
                          {formatMoney(p.unitCostReference)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                          {formatMoney(p.quantityConsumed > 0 ? p.quantityConsumed * p.unitCostReference : p.totalCostReference)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'CONSUMED' ? 'bg-emerald-100 text-emerald-800' :
                            p.status === 'RESERVED' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedPartForConsume(p);
                              setIsPartModalOpen(true);
                            }}
                            className="text-[11px] font-semibold text-cyan-700 hover:text-cyan-900"
                          >
                            Update
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Technician Labor Logs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-800">Technician Labor Logs</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                  {wo.laborLogs.length} logs ({Math.round(wo.actualDurationMinutes / 60 * 10) / 10} hrs)
                </span>
              </div>
              <button
                onClick={() => setIsLaborModalOpen(true)}
                className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Labor Hours
              </button>
            </div>

            {wo.laborLogs.length === 0 ? (
              <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                No labor logged yet. Technicians can record wrench time and task steps above.
              </div>
            ) : (
              <div className="space-y-2.5">
                {wo.laborLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">{log.technicianName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {log.isInternalStaff ? 'Staff' : 'Contractor'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(log.loggedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{log.activityDescription}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-slate-900 block">
                        {Math.floor(log.durationMinutes / 60)}h {log.durationMinutes % 60}m
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatMoney(log.laborCostReference)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Operational Costs, Assignment, Timing */}
        <div className="space-y-6">
          {/* Operational Cost References Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Operational Cost Summary (Ref)
            </h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Operational reference figures only. General Ledger and accounting integration belong to Finance module.
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Labor Cost:</span>
                <span className="font-semibold text-slate-800">
                  {formatMoney(wo.costReferences?.actualLaborCost)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Parts & Consumables:</span>
                <span className="font-semibold text-slate-800">
                  {formatMoney(wo.costReferences?.actualPartsCost)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Vendor / External:</span>
                <span className="font-semibold text-slate-800">
                  {formatMoney(wo.costReferences?.actualVendorCost)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold">
                <span className="text-slate-900">Total Operational Cost:</span>
                <span className="text-emerald-700">
                  {formatMoney(wo.costReferences?.actualTotal)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                <span>Estimated Budget:</span>
                <span>{formatMoney(wo.costReferences?.estimatedTotal)}</span>
              </div>
              <div className="flex justify-between text-[11px] pt-0.5">
                <span>Variance:</span>
                <span className={wo.costReferences?.variance > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                  {wo.costReferences?.variance > 0 ? '+' : ''}
                  {formatMoney(wo.costReferences?.variance)}
                </span>
              </div>
            </div>
          </div>

          {/* Assignee & Team Information */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Assignment & Contractor
            </h3>

            <div className="space-y-2 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Primary Assignee:</span>
                <span className="font-semibold text-slate-800">
                  {wo.assignedTechnicianName || 'Unassigned'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Maintenance Team:</span>
                <span className="font-semibold text-slate-800">
                  {wo.assignedTeamName || 'None'}
                </span>
              </div>
              {wo.vendorName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">External Service Vendor:</span>
                  <span className="font-semibold text-indigo-700">{wo.vendorName}</span>
                </div>
              )}
              {wo.serviceContractNumber && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Service Contract AMC:</span>
                  <span className="font-mono text-slate-700">{wo.serviceContractNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Timing, SLA & Downtime */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Schedule & Downtime
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Requested:</span>
                <span className="text-slate-700">{new Date(wo.requestedDate).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Scheduled:</span>
                <span className="text-slate-700">{wo.scheduledDate || 'Immediate'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Due Date (SLA):</span>
                <span className="font-semibold text-slate-800">{new Date(wo.dueDate).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Recorded Downtime:</span>
                <span className="font-bold text-amber-700">{wo.downtimeMinutes} mins</span>
              </div>
              {wo.completedAt && (
                <div className="flex justify-between text-emerald-800 font-semibold pt-1 border-t border-slate-100">
                  <span>Completed At:</span>
                  <span>{new Date(wo.completedAt).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Labor Log Modal */}
      <LaborLogModal
        isOpen={isLaborModalOpen}
        workOrder={wo}
        onClose={() => setIsLaborModalOpen(false)}
        onSuccess={refreshCurrentWO}
        session={session}
      />

      {/* Spare Part Modal */}
      <SparePartModal
        isOpen={isPartModalOpen}
        workOrder={wo}
        partToConsume={selectedPartForConsume}
        onClose={() => setIsPartModalOpen(false)}
        onSuccess={refreshCurrentWO}
      />
    </div>
  );
};
