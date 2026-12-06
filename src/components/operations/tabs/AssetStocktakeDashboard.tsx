import React, { useState } from 'react';
import {
  ClipboardCheck,
  Layers,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { assetService } from '../../../services/operations/assetService';
import { inventoryService } from '../../../services/operations/inventoryService';
import { AssetStocktakeSession, InventoryStocktakeSession } from '../../../types/assetInventory';
import { UserSession } from '../../../types/auth';

interface AssetStocktakeDashboardProps {
  session?: UserSession | null;
  onOpenAssetStocktakeModal: () => void;
  onOpenInventoryStocktakeModal: () => void;
}

export const AssetStocktakeDashboard: React.FC<AssetStocktakeDashboardProps> = ({
  session,
  onOpenAssetStocktakeModal,
  onOpenInventoryStocktakeModal,
}) => {
  const [activeTab, setActiveTab] = useState<'ASSETS' | 'INVENTORY'>('ASSETS');

  const assetSessions = assetService.getStocktakes(session?.campusId);
  const invSessions = inventoryService.getStocktakes(session?.campusId);

  const handleFinalizeAssetStocktake = (sessionId: string) => {
    if (confirm('Finalize this asset stocktake session? This action will freeze counts and record audit logs.')) {
      assetService.finalizeStocktakeSession(sessionId, session);
    }
  };

  const handleFinalizeInventoryStocktake = (sessionId: string) => {
    if (confirm('Finalize this inventory stocktake session?')) {
      inventoryService.finalizeStocktakeSession(sessionId, session);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('ASSETS')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'ASSETS'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            School Asset Stocktakes ({assetSessions.length})
          </button>
          <button
            onClick={() => setActiveTab('INVENTORY')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'INVENTORY'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inventory Warehouse Counts ({invSessions.length})
          </button>
        </div>

        <div>
          {activeTab === 'ASSETS' ? (
            <button
              onClick={onOpenAssetStocktakeModal}
              className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-400" />
              New Asset Audit Cycle
            </button>
          ) : (
            <button
              onClick={onOpenInventoryStocktakeModal}
              className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-teal-400" />
              New Inventory Count
            </button>
          )}
        </div>
      </div>

      {/* Asset Stocktakes List */}
      {activeTab === 'ASSETS' && (
        <div className="space-y-4">
          {assetSessions.map((st) => (
            <div
              key={st.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md">
                      {st.sessionCode}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{st.title}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Location: {st.targetLocationName || 'Campus-wide'} · Campus: {st.campusName}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                      st.status === 'OPEN'
                        ? 'bg-emerald-100 text-emerald-800'
                        : st.status === 'FINALIZED'
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {st.status}
                  </span>

                  {st.status !== 'FINALIZED' && (
                    <button
                      onClick={() => handleFinalizeAssetStocktake(st.id)}
                      className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      Finalize Audit
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[11px]">Expected Assets:</span>
                  <span className="font-bold text-slate-900 text-sm">{st.expectedAssetsCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[11px]">Verified Found:</span>
                  <span className="font-bold text-emerald-700 text-sm">{st.verifiedAssetsCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[11px]">Missing Assets:</span>
                  <span className="font-bold text-rose-600 text-sm">{st.missingAssetsCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[11px]">Audit Discrepancies:</span>
                  <span className="font-bold text-amber-600 text-sm">{st.discrepanciesCount}</span>
                </div>
              </div>

              {st.notes && (
                <p className="text-xs text-slate-600 italic bg-slate-50/50 p-2 rounded-lg">
                  "{st.notes}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Inventory Stocktakes List */}
      {activeTab === 'INVENTORY' && (
        <div className="space-y-4">
          {invSessions.map((st) => (
            <div
              key={st.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md">
                      {st.sessionCode}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{st.title}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Warehouse: {st.locationName} · {st.isBlindCount ? 'Blind Count Mode' : 'Standard Count Mode'}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${
                      st.status === 'OPEN'
                        ? 'bg-emerald-100 text-emerald-800'
                        : st.status === 'FINALIZED'
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {st.status}
                  </span>

                  {st.status !== 'FINALIZED' && (
                    <button
                      onClick={() => handleFinalizeInventoryStocktake(st.id)}
                      className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      Finalize Count
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[11px]">Items in Scope:</span>
                  <span className="font-bold text-slate-900 text-sm">{st.itemsExpectedCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[11px]">Items Counted:</span>
                  <span className="font-bold text-teal-700 text-sm">{st.itemsCountedCount}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[11px]">Net Variance:</span>
                  <span
                    className={`font-bold text-sm ${
                      st.totalVarianceQuantity < 0 ? 'text-rose-600' : 'text-slate-800'
                    }`}
                  >
                    {st.totalVarianceQuantity}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
