import React, { useState } from 'react';
import { X, Calendar, AlertTriangle, Layers, Clock, CheckSquare } from 'lucide-react';
import { MaintenancePriority, PreventiveFrequencyType } from '../../../types/maintenance';
import { preventiveMaintenanceService } from '../../../services/maintenance/preventiveMaintenanceService';
import { maintenanceSettingsService } from '../../../services/maintenance/maintenanceSettingsService';
import { inspectionService } from '../../../services/maintenance/inspectionService';
import { UserSession } from '../../../types/auth';

interface PreventiveScheduleCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  session?: UserSession | null;
}

export const PreventiveScheduleCreateModal: React.FC<PreventiveScheduleCreateModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  session,
}) => {
  const teams = maintenanceSettingsService.getAllTeams();
  const checklists = inspectionService.getAllChecklists();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [campusId, setCampusId] = useState(session?.campusId || 'campus_main');
  const [campusName, setCampusName] = useState('Main Senior Campus');
  const [targetType, setTargetType] = useState<'SPECIFIC_ASSET' | 'FACILITY_BUILDING' | 'EQUIPMENT_GROUP'>('SPECIFIC_ASSET');
  const [targetAssetName, setTargetAssetName] = useState('');
  const [targetAssetNumber, setTargetAssetNumber] = useState('');
  const [facilityBuildingName, setFacilityBuildingName] = useState('');
  const [frequencyType, setFrequencyType] = useState<PreventiveFrequencyType>('MONTHLY');
  const [intervalValue, setIntervalValue] = useState(1);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [leadTimeDays, setLeadTimeDays] = useState(7);
  const [priority, setPriority] = useState<MaintenancePriority>('NORMAL');
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(60);
  const [assignedTeamId, setAssignedTeamId] = useState(teams[0]?.id || '');
  const [checklistId, setChecklistId] = useState(checklists[0]?.id || '');
  const [instructions, setInstructions] = useState('');
  const [safetyInstructions, setSafetyInstructions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a name for the preventive maintenance schedule.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const team = teams.find((t) => t.id === assignedTeamId);
      const chk = checklists.find((c) => c.id === checklistId);

      preventiveMaintenanceService.createSchedule(
        {
          name,
          description,
          organizationId: session?.organizationId || 'org_the_great_garden',
          campusId,
          campusName,
          targetType,
          targetAssetName: targetAssetName.trim() || undefined,
          targetAssetNumber: targetAssetNumber.trim() || undefined,
          facilityBuildingName: facilityBuildingName.trim() || undefined,
          frequencyType,
          intervalValue: Number(intervalValue) || 1,
          startDate,
          leadTimeDays: Number(leadTimeDays) || 7,
          priority,
          estimatedDurationMinutes: Number(estimatedDurationMinutes) || 60,
          assignedTeamId: team?.id,
          assignedTeamName: team?.name,
          checklistId: chk?.id,
          checklistName: chk?.name,
          instructions: instructions.trim() || undefined,
          safetyInstructions: safetyInstructions.trim() || undefined,
        },
        session
      );

      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setIsSubmitting(false);
      setError(err?.message || 'Failed to create preventive maintenance schedule.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Create Preventive Schedule</h2>
              <p className="text-xs text-slate-400">
                Configure calendar or usage-based recurring preventive maintenance routines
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
              Schedule Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Monthly Diesel Generator Load Bank Testing"
              className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Frequency</label>
              <select
                value={frequencyType}
                onChange={(e) => setFrequencyType(e.target.value as PreventiveFrequencyType)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="BIWEEKLY">Bi-Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="SEMI_ANNUAL">Semi-Annual (6 Mos)</option>
                <option value="ANNUAL">Annual (1 Year)</option>
                <option value="USAGE_HOURS">Usage Operating Hours</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Interval Multiplier</label>
              <input
                type="number"
                min="1"
                value={intervalValue}
                onChange={(e) => setIntervalValue(parseInt(e.target.value) || 1)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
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
                <option value="URGENT">Urgent</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Type</label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as any)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="SPECIFIC_ASSET">Specific School Asset / Equipment</option>
                <option value="FACILITY_BUILDING">Building / Structure</option>
                <option value="EQUIPMENT_GROUP">Equipment Group</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Asset Name</label>
              <input
                type="text"
                value={targetAssetName}
                onChange={(e) => setTargetAssetName(e.target.value)}
                placeholder="e.g. Cummins 250kVA Standby Generator"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">First Scheduled Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Time (Days to WO)</label>
              <input
                type="number"
                min="1"
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(parseInt(e.target.value) || 7)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Duration (Mins)</label>
              <input
                type="number"
                step="15"
                min="15"
                value={estimatedDurationMinutes}
                onChange={(e) => setEstimatedDurationMinutes(parseInt(e.target.value) || 60)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Team</label>
              <select
                value={assignedTeamId}
                onChange={(e) => setAssignedTeamId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Standard Checklist</label>
              <select
                value={checklistId}
                onChange={(e) => setChecklistId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl"
              >
                <option value="">None / Custom Procedures</option>
                {checklists.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Standard Operating Instructions
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Step-by-step procedures to be followed by technician..."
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
              className="px-5 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-sm transition-colors flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              {isSubmitting ? 'Creating...' : 'Activate Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
