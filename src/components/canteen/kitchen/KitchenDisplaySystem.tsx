import React, { useState } from 'react';
import {
  Flame,
  Clock,
  Thermometer,
  CheckCircle2,
  AlertCircle,
  ChefHat,
  Plus,
  Play,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { KitchenProductionBatch, KitchenBatchStatus } from '../../../types/canteen';
import { canteenService } from '../../../services/canteen/canteenService';

export const KitchenDisplaySystem: React.FC = () => {
  const [batches, setBatches] = useState<KitchenProductionBatch[]>(
    canteenService.kitchen.getBatches()
  );
  const [tempInput, setTempInput] = useState<{ batchId: string; temp: string }>({ batchId: '', temp: '' });
  const [selectedRecipeItem, setSelectedRecipeItem] = useState<string | null>(null);

  const refreshBatches = () => {
    setBatches(canteenService.kitchen.getBatches());
  };

  const handleStatusChange = (batchId: string, nextStatus: KitchenBatchStatus) => {
    canteenService.kitchen.updateBatchStatus(batchId, nextStatus);
    refreshBatches();
  };

  const handleRecordHoldingTemp = (batchId: string) => {
    const val = parseFloat(tempInput.temp);
    if (isNaN(val)) return;

    canteenService.kitchen.updateBatchStatus(batchId, 'HOT_HOLDING', undefined, val);

    // Also record to formal HACCP temperature log
    const batch = batches.find((b) => b.id === batchId);
    canteenService.safety.recordTemperature({
      organizationId: 'org-tgg-main',
      campusId: 'campus-garden-high',
      outletId: 'out-1',
      equipmentName: `Bain-Marie Hot Counter (${batch?.foodItemName || 'Batch'})`,
      equipmentCategory: 'BAIN_MARIE',
      location: 'Kitchen Hot Holding Line',
      recordedAt: new Date().toISOString(),
      measuredTemperatureC: val,
      targetTempMinC: 65.0,
      targetTempMaxC: 85.0,
      recordedByStaffId: 'emp-canteen-mgr',
      recordedByStaffName: 'Chef Antoine Laurent',
    });

    setTempInput({ batchId: '', temp: '' });
    refreshBatches();
  };

  const selectedRecipe = selectedRecipeItem
    ? canteenService.menus.getRecipeByFoodItemId(selectedRecipeItem)
    : null;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Kitchen Operations & KDS Prep Display</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time batch cooking pipeline, core thermal probe logs, and portion yield tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300 flex items-center gap-2">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Active Batches: <strong className="text-white">{batches.filter((b) => b.status !== 'COMPLETED').length}</strong></span>
          </div>
        </div>
      </div>

      {/* Production Batches Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Column 1: PLANNED & PREPPING */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">1. Prepping / In Prep</span>
            <span className="text-xs font-mono bg-slate-800 px-2 py-0.5 rounded text-slate-400">
              {batches.filter((b) => b.status === 'PLANNED' || b.status === 'PREPPING').length}
            </span>
          </div>

          <div className="space-y-2.5">
            {batches
              .filter((b) => b.status === 'PLANNED' || b.status === 'PREPPING')
              .map((b) => (
                <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2 shadow-sm">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="font-semibold text-white text-xs">{b.foodItemName}</h4>
                    <span className="text-[10px] font-mono text-slate-400">{b.batchNumber}</span>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-0.5">
                    <div>Portions: <strong className="text-white">{b.plannedPortions}</strong></div>
                    <div>Head Chef: {b.headChefName}</div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedRecipeItem(b.foodItemId)}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Recipe</span>
                    </button>
                    <button
                      onClick={() => handleStatusChange(b.id, 'COOKING')}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold rounded transition flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" />
                      <span>Start Cooking</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Column 2: COOKING */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">2. Cooking on Range</span>
            <span className="text-xs font-mono bg-amber-950/80 text-amber-300 border border-amber-800/60 px-2 py-0.5 rounded">
              {batches.filter((b) => b.status === 'COOKING').length}
            </span>
          </div>

          <div className="space-y-2.5">
            {batches
              .filter((b) => b.status === 'COOKING')
              .map((b) => (
                <div key={b.id} className="bg-slate-900 border border-amber-800/50 rounded-lg p-3 space-y-2 shadow-sm">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="font-semibold text-white text-xs">{b.foodItemName}</h4>
                    <span className="text-[10px] font-mono text-amber-400">IN OVEN/PAN</span>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-0.5">
                    <div>Target Portions: <strong className="text-white">{b.plannedPortions}</strong></div>
                    <div>Started: {b.actualStartTime ? new Date(b.actualStartTime).toLocaleTimeString() : 'Just now'}</div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedRecipeItem(b.foodItemId)}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Steps</span>
                    </button>
                    <button
                      onClick={() => handleStatusChange(b.id, 'HOT_HOLDING')}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold rounded transition flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Ready / Holding</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Column 3: HOT HOLDING (Bain-Marie / Warmer) */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">3. Hot Holding / Serving</span>
            <span className="text-xs font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded">
              {batches.filter((b) => b.status === 'HOT_HOLDING').length}
            </span>
          </div>

          <div className="space-y-2.5">
            {batches
              .filter((b) => b.status === 'HOT_HOLDING')
              .map((b) => (
                <div key={b.id} className="bg-slate-900 border border-emerald-800/60 rounded-lg p-3 space-y-2 shadow-sm">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="font-semibold text-white text-xs">{b.foodItemName}</h4>
                    <span className="text-[11px] font-mono text-emerald-400 font-bold">
                      {b.holdingTemperatureC ? `${b.holdingTemperatureC}°C` : 'Pending Probe'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-0.5">
                    <div>Served: <strong className="text-white">{b.servedPortions}</strong> / {b.plannedPortions} portions</div>
                    <div className="text-[10px] text-slate-500">{b.notes}</div>
                  </div>

                  {/* Temp probe input */}
                  <div className="pt-2 border-t border-slate-800 flex items-center gap-1.5">
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Probe °C"
                      value={tempInput.batchId === b.id ? tempInput.temp : ''}
                      onChange={(e) => setTempInput({ batchId: b.id, temp: e.target.value })}
                      className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white w-20 focus:outline-none"
                    />
                    <button
                      onClick={() => handleRecordHoldingTemp(b.id)}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-medium rounded transition flex items-center gap-1"
                    >
                      <Thermometer className="w-3 h-3 text-red-400" />
                      <span>Log</span>
                    </button>
                    <button
                      onClick={() => handleStatusChange(b.id, 'COMPLETED')}
                      className="ml-auto px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium rounded transition"
                    >
                      Finish
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Column 4: COMPLETED / SERVICE FINISHED */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">4. Completed Batches</span>
            <span className="text-xs font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
              {batches.filter((b) => b.status === 'COMPLETED').length}
            </span>
          </div>

          <div className="space-y-2.5">
            {batches
              .filter((b) => b.status === 'COMPLETED')
              .map((b) => (
                <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5 opacity-70">
                  <h4 className="font-semibold text-white text-xs">{b.foodItemName}</h4>
                  <div className="text-[11px] text-slate-400">
                    Served: {b.servedPortions} portions · Wasted: {b.wastedPortions}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Completed at {b.completionTime ? new Date(b.completionTime).toLocaleTimeString() : 'Service End'}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Recipe View Modal if Selected */}
      {selectedRecipe && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-xs font-mono text-emerald-400">{selectedRecipe.recipeNumber}</span>
                <h3 className="text-lg font-bold text-white">{selectedRecipe.foodItemName} Recipe Master</h3>
              </div>
              <button
                onClick={() => setSelectedRecipeItem(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">Yield</span>
                <span className="font-semibold text-white">{selectedRecipe.yieldPortions} Portions</span>
              </div>
              <div>
                <span className="text-slate-500 block">Prep & Cook Time</span>
                <span className="font-semibold text-white">{selectedRecipe.prepTimeMinutes + selectedRecipe.cookTimeMinutes} mins</span>
              </div>
              <div>
                <span className="text-slate-500 block">Target Temp</span>
                <span className="font-semibold text-amber-400">{selectedRecipe.targetServingTemperatureC}°C Core</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Ingredients per Batch</h4>
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
                {selectedRecipe.ingredients.map((ing) => (
                  <div key={ing.id} className="p-2.5 bg-slate-950 flex items-center justify-between text-xs">
                    <span className="text-white font-medium">{ing.name}</span>
                    <span className="font-mono text-slate-300">
                      {(ing.quantityPerPortion * selectedRecipe.yieldPortions).toFixed(2)} {ing.unitOfMeasure}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Preparation Instructions</h4>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 bg-slate-950 p-3 rounded-lg border border-slate-800">
                {selectedRecipe.instructions.map((step, idx) => (
                  <li key={idx} className="leading-relaxed">{step}</li>
                ))}
              </ol>
            </div>

            {selectedRecipe.chefNotes && (
              <div className="p-3 bg-amber-950/40 border border-amber-900/60 rounded-lg text-xs text-amber-300">
                <strong>Executive Chef Note:</strong> {selectedRecipe.chefNotes}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
