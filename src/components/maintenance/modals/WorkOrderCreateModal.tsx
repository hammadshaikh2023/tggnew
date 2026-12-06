import React, { useState } from 'react';
import { X, Briefcase, AlertTriangle, UserCheck, ShieldAlert, Wrench } from 'lucide-react';
import { MaintenancePriority, WorkOrderSourceType } from '../../../types/maintenance';
import { workOrderService } from '../../../services/maintenance/workOrderService';
import { maintenanceSettingsService } from '../../../services/maintenance/maintenanceSettingsService';
import { UserSession } from '../../../types/auth';

interface WorkOrderCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session?: UserSession | null;
}

export const WorkOrderCreateModal: React.FC<WorkOrderCreateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const categories = maintenanceSettingsService.getAllCategories();
  const teams = maintenanceSettingsService.getAllTeams();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [campusId, setCampusId] = useState(session?.campusId || 'campus_main');
  const [campusName, setCampusName] = useState('Main Senior Campus');
  const [locationDetails, setLocationDetails] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'mcat_hvac');
  const [priority, setPriority] = useState<MaintenancePriority>('NORMAL');
  const [sourceType, setSourceType] = useState<WorkOrderSourceType>('DIRECT_OPERATIONAL');
  const [assignedTeamId, setAssignedTeamId] = useState(teams[0]?.id || '');
  const [assignedTechnicianName, setAssignedTechnicianName] = useState('');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split('T')[0]);
  const [estimatedLaborHours, setEstimatedLaborHours] = useState(2);
  const [safetyInstructions, setSafetyInstructions] = useState('');
  const [assetName, setAssetName] = useState('');
  const [assetNumber, setAssetNumber] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a title for the work order.');
      return;
    }
    if (!locationDetails.trim()) {
      setError('Please provide location details.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const cat = categories.find((c) => c.id === categoryId);
      const team = teams.find((t) => t.id === assignedTeamId);

      workOrderService.createWorkOrder(
        {
          sourceType,
          organizationId: session?.organizationId || 'org_the_great_garden',
          campusId,
          campusName,
          locationDetails,
          assetName: assetName.trim() || undefined,
          assetNumber: assetNumber.trim() || undefined,
          title,
          description,
          categoryId,
          categoryName: cat?.name || 'General Maintenance',
          priority,
          scheduledDate,
          assignedTeamId: team?.id,
          assignedTeamName: team?.name,
          assignedTechnicianName: assignedTechnicianName.trim() || team?.supervisorName || undefined,
          vendorName: vendorName.trim() || undefined,
          safetyInstructions: safetyInstructions.trim() || undefined,
          estimatedLaborHours: Number(estimatedLaborHours) || 2,
        },
        session
      );

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to dispatch work order.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Dispatch Work Order</h2>
              <p className="text-xs text-slate-400">
                Direct operational work order dispatch to technicians or service contractors
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1.5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Work Order Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Server Room UPS Battery Bank Replacement"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Source Type</label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as WorkOrderSourceType)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="DIRECT_OPERATIONAL">Direct Operational</option>
                <option value="PREVENTIVE_SCHEDULE">Preventive Schedule</option>
                <option value="INSPECTION_DEFICIENCY">Inspection Deficiency</option>
                <option value="MAINTENANCE_REQUEST">Maintenance Request</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as MaintenancePriority)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent (4h SLA)</option>
                <option value="CRITICAL">Critical (Immediate)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus</label>
              <select
                value={campusId}
                onChange={(e) => {
                  setCampusId(e.target.value);
                  setCampusName(e.target.value === 'campus_primary' ? 'Primary Campus' : 'Main Campus');
                }}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="campus_main">Main Senior Campus</option>
                <option value="campus_primary">Primary & Junior Campus</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Scheduled Execution Date
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Location Details <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={locationDetails}
              onChange={(e) => setLocationDetails(e.target.value)}
              placeholder="e.g. IT Data Center, Basement Server Rack Room 004"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assign Internal Team
              </label>
              <select
                value={assignedTeamId}
                onChange={(e) => setAssignedTeamId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="">None / External Vendor</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (Lead: {t.supervisorName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Technician Name
              </label>
              <input
                type="text"
                value={assignedTechnicianName}
                onChange={(e) => setAssignedTechnicianName(e.target.value)}
                placeholder="e.g. David Vance"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Asset (Optional)
              </label>
              <input
                type="text"
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="e.g. APC Smart-UPS RT 10kVA"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                External Service Contractor (Optional)
              </label>
              <input
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="e.g. Vertex Power & Cooling Inc."
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimated Labor Hours
              </label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={estimatedLaborHours}
                onChange={(e) => setEstimatedLaborHours(parseFloat(e.target.value) || 2)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Safety & Hazard Instructions
              </label>
              <input
                type="text"
                value={safetyInstructions}
                onChange={(e) => setSafetyInstructions(e.target.value)}
                placeholder="e.g. Lockout/Tagout breaker 12A, wear rubber gloves"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Scope of Work & Technical Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed instructions for the technician..."
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" />
              {isSubmitting ? 'Dispatching...' : 'Dispatch Work Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
