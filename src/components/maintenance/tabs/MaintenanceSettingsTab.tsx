import React, { useState } from 'react';
import {
  Settings,
  Plus,
  Wrench,
  Users,
  Clock,
  ShieldCheck,
  Building,
  Check,
} from 'lucide-react';
import { maintenanceSettingsService } from '../../../services/maintenance/maintenanceSettingsService';
import { MaintenanceCategory, MaintenanceTeam } from '../../../types/maintenance';
import { UserSession } from '../../../types/auth';

interface MaintenanceSettingsTabProps {
  session?: UserSession | null;
}

export const MaintenanceSettingsTab: React.FC<MaintenanceSettingsTabProps> = ({ session }) => {
  const [categories, setCategories] = useState(() => maintenanceSettingsService.getAllCategories());
  const [teams, setTeams] = useState(() => maintenanceSettingsService.getAllTeams());
  const [settings, setSettings] = useState(() => maintenanceSettingsService.getSettings());

  // Category modal / quick add state
  const [newCatName, setNewCatName] = useState('');
  const [newCatCode, setNewCatCode] = useState('');
  const [newCatSla, setNewCatSla] = useState(24);
  const [isAddingCat, setIsAddingCat] = useState(false);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim() || !newCatCode.trim()) return;

    const created = maintenanceSettingsService.addCategory({
      organizationId: session?.organizationId || 'org_the_great_garden',
      name: newCatName.trim(),
      code: newCatCode.trim().toUpperCase(),
      description: `Maintenance discipline for ${newCatName.trim()}`,
      defaultPriority: 'NORMAL',
      defaultSlaHours: Number(newCatSla) || 24,
      requiresSafetyBriefing: false,
      active: true,
    });

    setCategories(maintenanceSettingsService.getAllCategories());
    setNewCatName('');
    setNewCatCode('');
    setIsAddingCat(false);
  };

  const handleTogglePolicy = (key: keyof typeof settings) => {
    const updated = maintenanceSettingsService.updateSettings({
      [key]: !settings[key as any],
    });
    setSettings(updated);
  };

  return (
    <div className="space-y-6">
      {/* Categories Master */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-emerald-600" />
              Configurable Maintenance Disciplines & Categories ({categories.length})
            </h3>
            <p className="text-xs text-slate-500">
              Multi-tenant classification with default SLAs and safety briefing requirements
            </p>
          </div>

          <button
            onClick={() => setIsAddingCat(true)}
            className="px-3 py-1.5 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Discipline
          </button>
        </div>

        {isAddingCat && (
          <form onSubmit={handleAddCategory} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <h4 className="text-xs font-bold text-slate-800">New Category Definition</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Solar Photovoltaic Systems"
                  className="w-full text-xs px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Code</label>
                <input
                  type="text"
                  required
                  value={newCatCode}
                  onChange={(e) => setNewCatCode(e.target.value)}
                  placeholder="e.g. SOLAR"
                  className="w-full text-xs px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default SLA (Hours)</label>
                <input
                  type="number"
                  min="1"
                  value={newCatSla}
                  onChange={(e) => setNewCatSla(parseInt(e.target.value) || 24)}
                  className="w-full text-xs px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddingCat(false)}
                className="px-3 py-1 text-xs text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
              >
                Save Category
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((c) => (
            <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">{c.name}</span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                  {c.code}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-1">{c.description}</p>
              <div className="flex items-center justify-between text-[11px] pt-1 text-slate-600">
                <span>Default SLA: <span className="font-semibold text-slate-800">{c.defaultSlaHours}h</span></span>
                <span className={c.requiresSafetyBriefing ? 'text-amber-700 font-semibold' : 'text-slate-400'}>
                  {c.requiresSafetyBriefing ? 'Safety Briefing Req' : 'Standard'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Internal Maintenance Teams */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            Internal Maintenance Teams & Technicians
          </h3>
          <p className="text-xs text-slate-500">
            Workforce assignment groups, lead supervisors, and active task workloads
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {teams.map((t) => (
            <div key={t.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-900">{t.name}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                  {t.currentWorkloadCount} active tasks
                </span>
              </div>
              <div className="text-xs text-slate-600">
                <div>Lead Supervisor: <span className="font-semibold text-slate-800">{t.supervisorName}</span></div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Technicians: {t.memberNames.join(', ')}
                </div>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {t.skills.map((s) => (
                  <span key={s} className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Operational Policies & Workflow Gates */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            Operational Policies & Quality Gates
          </h3>
          <p className="text-xs text-slate-500">
            Governing rules for work order verification, safety, and inventory reservation
          </p>
        </div>

        <div className="space-y-3">
          <div
            onClick={() => handleTogglePolicy('requireSupervisorVerificationToClose')}
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between cursor-pointer hover:bg-slate-100/60 transition-colors"
          >
            <div>
              <span className="text-xs font-bold text-slate-800 block">Require Supervisor Verification to Close</span>
              <span className="text-[11px] text-slate-500">
                Work orders cannot be closed without formal sign-off from a facilities supervisor or director.
              </span>
            </div>
            <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${
              settings.requireSupervisorVerificationToClose
                ? 'bg-purple-600 border-purple-600 text-white'
                : 'border-slate-300 bg-white'
            }`}>
              {settings.requireSupervisorVerificationToClose && <Check className="w-3.5 h-3.5" />}
            </div>
          </div>

          <div
            onClick={() => handleTogglePolicy('autoReserveInventoryOnApproval')}
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between cursor-pointer hover:bg-slate-100/60 transition-colors"
          >
            <div>
              <span className="text-xs font-bold text-slate-800 block">Auto-Reserve Spare Parts in School Inventory</span>
              <span className="text-[11px] text-slate-500">
                Automatically reserve required parts against central inventory ledger when work order is scheduled.
              </span>
            </div>
            <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${
              settings.autoReserveInventoryOnApproval
                ? 'bg-purple-600 border-purple-600 text-white'
                : 'border-slate-300 bg-white'
            }`}>
              {settings.autoReserveInventoryOnApproval && <Check className="w-3.5 h-3.5" />}
            </div>
          </div>

          <div
            onClick={() => handleTogglePolicy('requireInspectionForCriticalRepairs')}
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between cursor-pointer hover:bg-slate-100/60 transition-colors"
          >
            <div>
              <span className="text-xs font-bold text-slate-800 block">Mandatory Safety Inspection for High Voltage & Gas Repairs</span>
              <span className="text-[11px] text-slate-500">
                Forces a post-maintenance inspection checklist to be executed before restoring equipment to service.
              </span>
            </div>
            <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${
              settings.requireInspectionForCriticalRepairs
                ? 'bg-purple-600 border-purple-600 text-white'
                : 'border-slate-300 bg-white'
            }`}>
              {settings.requireInspectionForCriticalRepairs && <Check className="w-3.5 h-3.5" />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
