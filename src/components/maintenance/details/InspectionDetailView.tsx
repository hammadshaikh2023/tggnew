import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckSquare,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Building,
  User,
  ShieldCheck,
  Briefcase,
  Layers,
} from 'lucide-react';
import { MaintenanceInspection } from '../../../types/maintenance';
import { inspectionService } from '../../../services/maintenance/inspectionService';
import { UserSession } from '../../../types/auth';

interface InspectionDetailViewProps {
  inspection: MaintenanceInspection;
  onBack: () => void;
  onRefresh: () => void;
  onViewWorkOrder?: (woId: string) => void;
  session?: UserSession | null;
}

export const InspectionDetailView: React.FC<InspectionDetailViewProps> = ({
  inspection: initialInsp,
  onBack,
  onRefresh,
  onViewWorkOrder,
  session,
}) => {
  const [insp, setInsp] = useState<MaintenanceInspection>(initialInsp);
  const [reviewNotes, setReviewNotes] = useState('');
  const [isReviewing, setIsReviewing] = useState(false);

  const handleReview = () => {
    try {
      const updated = inspectionService.reviewInspection(
        insp.id,
        reviewNotes || 'Supervisor reviewed and confirmed safety standards.',
        session
      );
      setInsp(updated);
      setIsReviewing(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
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
              <span className="font-mono text-xs font-bold text-slate-500">{insp.inspectionNumber}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                insp.overallStatus === 'PASS' ? 'bg-emerald-100 text-emerald-800' :
                insp.overallStatus === 'PASS_WITH_REMARKS' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {insp.overallStatus.replace(/_/g, ' ')}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                {insp.status}
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{insp.checklistName}</h1>
            <p className="text-xs text-slate-500 mt-1">
              {insp.inspectionType.replace(/_/g, ' ')} • {insp.locationDetails} • Date: {insp.inspectionDate}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {insp.followUpWorkOrderNumber && (
              <button
                onClick={() => onViewWorkOrder && insp.followUpWorkOrderId && onViewWorkOrder(insp.followUpWorkOrderId)}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <Briefcase className="w-3.5 h-3.5" />
                Corrective WO ({insp.followUpWorkOrderNumber})
              </button>
            )}

            {insp.status === 'SUBMITTED' && (
              <button
                onClick={() => setIsReviewing(true)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Supervisor Sign-off
              </button>
            )}
          </div>
        </div>
      </div>

      {isReviewing && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold text-emerald-950">Review Inspection & Acknowledge Findings</h3>
          <textarea
            rows={2}
            value={reviewNotes}
            onChange={(e) => setReviewNotes(e.target.value)}
            placeholder="Supervisor review remarks and confirmation..."
            className="w-full text-xs px-3 py-2 bg-white border border-emerald-300 rounded-xl"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setIsReviewing(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:bg-emerald-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={handleReview}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold"
            >
              Confirm Review
            </button>
          </div>
        </div>
      )}

      {/* Checklist Responses */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Inspected Items & Findings ({insp.responses.length} Items)
        </h3>

        <div className="space-y-2">
          {insp.responses.map((item, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                item.result === 'FAIL' || item.isDeficiency
                  ? 'border-rose-200 bg-rose-50/50'
                  : 'border-slate-200 bg-slate-50/30'
              }`}
            >
              <div>
                <span className="text-xs font-bold text-slate-900 block">{item.label}</span>
                <span className="text-xs text-slate-600 mt-0.5 block">{item.comments || 'No remarks'}</span>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  item.result === 'PASS' ? 'bg-emerald-100 text-emerald-800' :
                  item.result === 'FAIL' ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                }`}>
                  {item.result}
                </span>
              </div>
            </div>
          ))}
        </div>

        {insp.summaryObservations && (
          <div className="mt-4 p-4 bg-slate-50 border border-slate-100 rounded-xl text-xs">
            <span className="font-bold text-slate-800 block mb-1">Inspector Summary Observations:</span>
            <span className="text-slate-700">{insp.summaryObservations}</span>
          </div>
        )}
      </div>
    </div>
  );
};
