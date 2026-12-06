import React, { useState } from 'react';
import {
  X,
  HardHat,
  DollarSign,
  Plus,
  AlertTriangle,
  Building,
  Calendar,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { CapitalWorkInProgressProject } from '../../../types/fixedAssetAccounting';
import { cipProjectService } from '../../../services/fixedAssetAccounting/cipProjectService';
import { SEED_CAPITAL_ASSET_CLASSES } from '../../../db/fixedAssetAccountingSeeds';
import { UserSession } from '../../../types/auth';

interface CIPProjectModalProps {
  session: UserSession;
  project?: CapitalWorkInProgressProject | null;
  mode: 'create_project' | 'add_cost' | 'capitalize';
  onClose: () => void;
  onSuccess: () => void;
}

export const CIPProjectModal: React.FC<CIPProjectModalProps> = ({
  session,
  project,
  mode,
  onClose,
  onSuccess,
}) => {
  // Create Project state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAssetClassId, setTargetAssetClassId] = useState(SEED_CAPITAL_ASSET_CLASSES[5].id); // Building Improvements
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('');
  const [approvedBudgetDollars, setApprovedBudgetDollars] = useState(100000);
  const [projectManager, setProjectManager] = useState(session.fullName);

  // Add Cost state
  const [costDescription, setCostDescription] = useState('');
  const [costAmountDollars, setCostAmountDollars] = useState(5000);
  const [costDate, setCostDate] = useState(new Date().toISOString().split('T')[0]);
  const [costSourceRef, setCostSourceRef] = useState('');
  const [vendorName, setVendorName] = useState('');

  // Capitalize state
  const [capitalizedAssetName, setCapitalizedAssetName] = useState(project ? project.name : '');
  const [usefulLifeMonths, setUsefulLifeMonths] = useState(360);
  const [assetAccountId, setAssetAccountId] = useState('1500 - Buildings & Capital Improvements');

  const [error, setError] = useState<string | null>(null);

  const handleCreateProject = () => {
    setError(null);
    if (!name.trim()) {
      setError('Please provide a project name.');
      return;
    }
    const targetClass = SEED_CAPITAL_ASSET_CLASSES.find((c) => c.id === targetAssetClassId);

    cipProjectService.createProject({
      name,
      description,
      organizationId: session.organizationId,
      campusId: session.currentCampusId || 'campus_tgg_main',
      campusName: 'Main Campus',
      targetAssetClassId,
      targetAssetClassName: targetClass?.name || 'Buildings & Leasehold Improvements',
      startDate,
      expectedCompletionDate: expectedCompletionDate || startDate,
      approvedBudgetMinor: Math.round(approvedBudgetDollars * 100),
      currency: 'USD',
      status: 'ACTIVE',
      projectManager,
    });

    onSuccess();
    onClose();
  };

  const handleAddCost = () => {
    setError(null);
    if (!project) return;
    if (!costDescription.trim()) {
      setError('Please provide a description of the cost addition.');
      return;
    }
    if (costAmountDollars <= 0) {
      setError('Cost amount must be greater than zero.');
      return;
    }

    const res = cipProjectService.addCostItem(
      project.id,
      {
        description: costDescription,
        amountMinor: Math.round(costAmountDollars * 100),
        date: costDate,
        sourceType: 'INVOICE',
        sourceReference: costSourceRef || 'INV-DIRECT',
        vendorName: vendorName || undefined,
        isEligibleForCapitalization: true,
      },
      session.fullName
    );

    if (!res.success) {
      setError(res.error || 'Failed to add cost item');
      return;
    }

    onSuccess();
    onClose();
  };

  const handleCapitalize = () => {
    setError(null);
    if (!project) return;
    if (!capitalizedAssetName.trim()) {
      setError('Please provide a name for the capitalized asset.');
      return;
    }

    const res = cipProjectService.capitalizeCIPProject(
      project.id,
      capitalizedAssetName,
      assetAccountId,
      usefulLifeMonths,
      session.fullName
    );

    if (!res.success) {
      setError(res.error || 'Failed to capitalize CIP project');
      return;
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-8">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
              <HardHat className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {mode === 'create_project' && 'Create Capital Project (CIP)'}
                {mode === 'add_cost' && `Add Cost Item: ${project?.projectNumber}`}
                {mode === 'capitalize' && `Capitalize CIP Project into Fixed Asset`}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {mode === 'create_project' && 'Accumulate construction, building & major equipment assets'}
                {mode === 'add_cost' && 'Record contractor invoice or material cost to CIP Account 1590'}
                {mode === 'capitalize' && 'Transfer accumulated WIP balance to permanent Fixed Asset register'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'create_project' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Project Name</label>
                <input
                  type="text"
                  placeholder="e.g. Science Wing Extension or Solar Array Phase 2"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Target Asset Class</label>
                <select
                  value={targetAssetClassId}
                  onChange={(e) => setTargetAssetClassId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                >
                  {SEED_CAPITAL_ASSET_CLASSES.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Approved Budget ($)</label>
                  <input
                    type="number"
                    value={approvedBudgetDollars}
                    onChange={(e) => setApprovedBudgetDollars(parseFloat(e.target.value || '0'))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Project Manager</label>
                  <input
                    type="text"
                    value={projectManager}
                    onChange={(e) => setProjectManager(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Target Completion Date</label>
                  <input
                    type="date"
                    value={expectedCompletionDate}
                    onChange={(e) => setExpectedCompletionDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Description & Scope</label>
                <textarea
                  rows={2}
                  placeholder="Outline the architectural or infrastructure improvements..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white"
                />
              </div>
            </div>
          )}

          {mode === 'add_cost' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Cost Description</label>
                <input
                  type="text"
                  placeholder="e.g. Electrical feeder cable, Concrete foundation slab"
                  value={costDescription}
                  onChange={(e) => setCostDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={costAmountDollars}
                    onChange={(e) => setCostAmountDollars(parseFloat(e.target.value || '0'))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Date Incurred</label>
                  <input
                    type="date"
                    value={costDate}
                    onChange={(e) => setCostDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Vendor / Contractor</label>
                  <input
                    type="text"
                    placeholder="e.g. Midwest Earthworks Ltd"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Invoice / PO Reference</label>
                  <input
                    type="text"
                    placeholder="e.g. INV-2026-99"
                    value={costSourceRef}
                    onChange={(e) => setCostSourceRef(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300">
                Adding this cost item will automatically post a balanced journal to Account <strong>1590 (Construction in Progress)</strong> and credit <strong>2110 (AP Clearing)</strong>.
              </div>
            </div>
          )}

          {mode === 'capitalize' && project && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1 text-xs">
                <span className="text-slate-500 block">Accumulated Costs to Capitalize</span>
                <span className="text-xl font-bold text-emerald-400 font-mono">
                  ${(project.accumulatedCostsMinor / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span className="text-slate-400 block text-[11px]">
                  Project: {project.name} ({project.projectNumber})
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Capitalized Asset Name</label>
                <input
                  type="text"
                  value={capitalizedAssetName}
                  onChange={(e) => setCapitalizedAssetName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Useful Life (Months)</label>
                  <input
                    type="number"
                    value={usefulLifeMonths}
                    onChange={(e) => setUsefulLifeMonths(parseInt(e.target.value || '360', 10))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Asset GL Account</label>
                  <input
                    type="text"
                    value={assetAccountId}
                    onChange={(e) => setAssetAccountId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono text-xs"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-300">
                This will create a new in-service Fixed Asset Accounting Profile and post a balanced transfer journal: <strong>DR {assetAccountId}</strong> and <strong>CR 1590 (CIP WIP)</strong>.
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={
              mode === 'create_project'
                ? handleCreateProject
                : mode === 'add_cost'
                ? handleAddCost
                : handleCapitalize
            }
            className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold transition-colors shadow-lg shadow-amber-600/20"
          >
            {mode === 'create_project' && 'Create Project'}
            {mode === 'add_cost' && 'Post Cost to CIP'}
            {mode === 'capitalize' && 'Capitalize into Fixed Asset'}
          </button>
        </div>
      </div>
    </div>
  );
};
