import React, { useState } from 'react';
import {
  ArrowLeft,
  Wrench,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  MapPin,
  Building,
  User,
  Shield,
  Layers,
  FileText,
  Calendar,
  Briefcase,
} from 'lucide-react';
import { MaintenanceRequest } from '../../../types/maintenance';
import { maintenanceRequestService } from '../../../services/maintenance/maintenanceRequestService';
import { UserSession } from '../../../types/auth';
import { TriageRequestModal } from '../modals/TriageRequestModal';

interface MaintenanceRequestDetailViewProps {
  request: MaintenanceRequest;
  onBack: () => void;
  onRefresh: () => void;
  onViewWorkOrder?: (woId: string) => void;
  session?: UserSession | null;
}

export const MaintenanceRequestDetailView: React.FC<MaintenanceRequestDetailViewProps> = ({
  request: initialReq,
  onBack,
  onRefresh,
  onViewWorkOrder,
  session,
}) => {
  const [req, setReq] = useState<MaintenanceRequest>(initialReq);
  const [isTriageModalOpen, setIsTriageModalOpen] = useState(false);

  const refreshCurrentReq = () => {
    const updated = maintenanceRequestService.getRequestById(req.id);
    if (updated) {
      setReq(updated);
    }
    onRefresh();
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
      case 'CONVERTED_TO_WORK_ORDER':
      case 'CLOSED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'APPROVED':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'UNDER_REVIEW':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'SUBMITTED':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'REJECTED':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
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
              <span className="font-mono text-xs font-bold text-slate-500">{req.requestNumber}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadge(req.priority)}`}>
                {req.priority}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(req.status)}`}>
                {req.status.replace(/_/g, ' ')}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                {req.categoryName}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{req.title}</h1>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {req.campusName} • {req.locationDetails}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(req.status === 'SUBMITTED' || req.status === 'UNDER_REVIEW') && (
              <button
                onClick={() => setIsTriageModalOpen(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-2"
              >
                <Wrench className="w-4 h-4" />
                Triage & Dispatch
              </button>
            )}

            {req.convertedWorkOrderNumber && (
              <button
                onClick={() => onViewWorkOrder && onViewWorkOrder(req.convertedWorkOrderId!)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-2"
              >
                <Briefcase className="w-4 h-4" />
                View Work Order ({req.convertedWorkOrderNumber})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Issue Description & Symptoms
            </h3>
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 whitespace-pre-line leading-relaxed">
              {req.description || 'No detailed symptom description provided.'}
            </div>

            {req.triageNotes && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <span className="text-xs font-bold text-blue-900 block">Facilities Triage Notes:</span>
                <span className="text-xs text-blue-800">{req.triageNotes}</span>
              </div>
            )}

            {req.rejectionReason && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                <span className="text-xs font-bold text-rose-900 block">Rejection Justification:</span>
                <span className="text-xs text-rose-800">{req.rejectionReason}</span>
              </div>
            )}
          </div>

          {/* Operational & Safety Impact */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Facility Impact & Service Window
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-slate-500 block mb-1">Availability Impact</span>
                <span className="font-bold text-slate-800">{req.availabilityImpact}</span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-slate-500 block mb-1">Safety & Hazard Risk</span>
                <span className="font-bold text-slate-800">{req.safetyImpact}</span>
              </div>
            </div>

            {req.preferredServiceWindow && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                <span className="text-slate-500 block mb-0.5">Preferred Service Time Window:</span>
                <span className="font-semibold text-slate-800">{req.preferredServiceWindow}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Info Column */}
        <div className="space-y-6">
          {/* Requester Info */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Reported By
            </h3>
            <div className="text-xs space-y-2">
              <div>
                <span className="text-slate-500 block text-[11px]">Staff Member:</span>
                <span className="font-semibold text-slate-900">{req.requestedByEmployeeName}</span>
              </div>
              {req.requestedByEmail && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Email:</span>
                  <span className="text-slate-700">{req.requestedByEmail}</span>
                </div>
              )}
              <div>
                <span className="text-slate-500 block text-[11px]">Reported Timestamp:</span>
                <span className="text-slate-700">{new Date(req.reportedAt).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Asset & Location */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Asset & Location Details
            </h3>
            <div className="text-xs space-y-2">
              <div>
                <span className="text-slate-500 block text-[11px]">Campus:</span>
                <span className="font-semibold text-slate-800">{req.campusName}</span>
              </div>
              {req.buildingName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Building:</span>
                  <span className="text-slate-800">{req.buildingName}</span>
                </div>
              )}
              {req.roomName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Room / Space:</span>
                  <span className="text-slate-800">{req.roomName}</span>
                </div>
              )}
              {req.affectedAssetName && (
                <div>
                  <span className="text-slate-500 block text-[11px]">Affected Asset:</span>
                  <span className="font-semibold text-emerald-800">{req.affectedAssetName}</span>
                  {req.affectedAssetNumber && (
                    <span className="font-mono text-slate-500 block text-[10px]">
                      {req.affectedAssetNumber}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Triage Modal */}
      <TriageRequestModal
        isOpen={isTriageModalOpen}
        request={req}
        onClose={() => setIsTriageModalOpen(false)}
        onSuccess={refreshCurrentReq}
        session={session}
      />
    </div>
  );
};
