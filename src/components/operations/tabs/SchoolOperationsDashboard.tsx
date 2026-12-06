import React, { useState } from 'react';
import {
  Laptop,
  Package,
  ShieldCheck,
  AlertTriangle,
  ClipboardCheck,
  ArrowRightLeft,
  Calendar,
  Layers,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  QrCode,
  SlidersHorizontal,
} from 'lucide-react';
import { operationsAnalyticsService } from '../../../services/operations/operationsAnalyticsService';
import { assetService } from '../../../services/operations/assetService';
import { inventoryService } from '../../../services/operations/inventoryService';
import { UserSession } from '../../../types/auth';
import { SchoolAsset, InventoryItem } from '../../../types/assetInventory';

interface SchoolOperationsDashboardProps {
  session?: UserSession | null;
  onNavigateToTab?: (tab: string) => void;
  onSelectAsset?: (asset: SchoolAsset) => void;
  onSelectInventoryItem?: (item: InventoryItem) => void;
  onOpenAssetCreate?: () => void;
  onOpenInventoryMovement?: () => void;
  onOpenVerification?: () => void;
}

export const SchoolOperationsDashboard: React.FC<SchoolOperationsDashboardProps> = ({
  session,
  onNavigateToTab,
  onSelectAsset,
  onSelectInventoryItem,
  onOpenAssetCreate,
  onOpenInventoryMovement,
  onOpenVerification,
}) => {
  const kpis = operationsAnalyticsService.getKPIs(session?.campusId);
  const recentAssets = assetService.getAllAssets({ campusId: session?.campusId }).slice(0, 5);
  const recentMovements = inventoryService.getMovements().slice(0, 5);
  const openAlerts = operationsAnalyticsService.getAlerts({ campusId: session?.campusId, status: 'OPEN' }).slice(0, 4);

  const [quickScanInput, setQuickScanInput] = useState('');
  const [quickScanResult, setQuickScanResult] = useState<string | null>(null);

  const handleQuickLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickScanInput.trim()) return;

    const asset =
      assetService.getAssetByNumber(quickScanInput) ||
      assetService.getAssetByTag(quickScanInput) ||
      assetService.getAssetByBarcodeToken(quickScanInput);

    if (asset) {
      onSelectAsset?.(asset);
      return;
    }

    const item =
      inventoryService.getItemByCode(quickScanInput) ||
      inventoryService.getAllItems().find((i) => i.sku.toLowerCase() === quickScanInput.toLowerCase().trim());

    if (item) {
      onSelectInventoryItem?.(item);
      return;
    }

    setQuickScanResult(`No asset or inventory item found for "${quickScanInput}".`);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar & Quick Scanner */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleQuickLookup} className="w-full md:max-w-md flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={quickScanInput}
              onChange={(e) => {
                setQuickScanInput(e.target.value);
                setQuickScanResult(null);
              }}
              placeholder="Scan Barcode / Enter Tag (AST-000101, TGG-INV-000101)..."
              className="w-full text-xs rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 font-mono focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-slate-50 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors shrink-0"
          >
            Lookup
          </button>
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={onOpenVerification}
            className="px-3.5 py-2 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5 text-teal-600" />
            Scan / Verify
          </button>
          <button
            onClick={onOpenInventoryMovement}
            className="px-3.5 py-2 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
          >
            <Package className="w-3.5 h-3.5 text-emerald-600" />
            Post Movement
          </button>
          <button
            onClick={onOpenAssetCreate}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 shadow-xs transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            Register Asset
          </button>
        </div>
      </div>

      {quickScanResult && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
          {quickScanResult}
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Assets */}
        <div
          onClick={() => onNavigateToTab?.('assets')}
          className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Assets</span>
            <Laptop className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.totalAssetsCount}</div>
          <p className="text-[11px] text-slate-500">{kpis.activeAssetsCount} active in school</p>
        </div>

        {/* Assigned */}
        <div
          onClick={() => onNavigateToTab?.('assets')}
          className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Assigned</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">{kpis.assignedAssetsCount}</div>
          <p className="text-[11px] text-slate-500">{kpis.inStorageAssetsCount} in store vaults</p>
        </div>

        {/* In Repair / Damaged */}
        <div
          onClick={() => onNavigateToTab?.('assets')}
          className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">In Repair / Flaw</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{kpis.inRepairAssetsCount}</div>
          <p className="text-[11px] text-slate-500">{kpis.damagedAssetsCount} damaged condition</p>
        </div>

        {/* Inventory Items */}
        <div
          onClick={() => onNavigateToTab?.('inventory')}
          className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Inventory SKUs</span>
            <Package className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{kpis.totalInventoryItemsCount}</div>
          <p className="text-[11px] text-slate-500">Tracked consumable lines</p>
        </div>

        {/* Critical & Low Stock */}
        <div
          onClick={() => onNavigateToTab?.('inventory')}
          className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Stock Reorder</span>
            <Layers className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-600">
            {kpis.criticalStockItemsCount + kpis.lowStockItemsCount}
          </div>
          <p className="text-[11px] text-rose-500">{kpis.criticalStockItemsCount} below critical min</p>
        </div>

        {/* Active Stocktakes */}
        <div
          onClick={() => onNavigateToTab?.('stocktakes')}
          className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Open Audits</span>
            <ClipboardCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-indigo-700">{kpis.openStocktakesCount}</div>
          <p className="text-[11px] text-slate-500">Active counting cycles</p>
        </div>
      </div>

      {/* Main Split: Recent Assets & Recent Movements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Assets Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Laptop className="w-4 h-4 text-slate-700" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Registered Equipment ({recentAssets.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigateToTab?.('assets')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
            >
              View All Assets
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentAssets.map((asset) => (
              <div
                key={asset.id}
                onClick={() => onSelectAsset?.(asset)}
                className="py-3 flex items-center justify-between hover:bg-slate-50/70 p-2 rounded-xl transition-colors cursor-pointer"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-900">{asset.name}</span>
                    <span className="font-mono text-[11px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-md">
                      {asset.assetTag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {asset.locationName} · {asset.departmentName}
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md ${
                      asset.lifecycleStatus === 'ASSIGNED'
                        ? 'bg-blue-100 text-blue-800'
                        : asset.lifecycleStatus === 'ACTIVE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : asset.lifecycleStatus === 'IN_REPAIR'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {asset.lifecycleStatus}
                  </span>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                    {asset.custodianEmployeeName || asset.assignedStudentName || 'Unassigned'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Inventory Movements */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-slate-700" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Recent Stock Movements ({recentMovements.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigateToTab?.('inventory')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
            >
              View Ledger
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentMovements.map((mov) => (
              <div key={mov.id} className="py-3 flex items-center justify-between">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      mov.movementType === 'RECEIPT' || mov.movementType === 'TRANSFER_IN'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {mov.movementType === 'RECEIPT' || mov.movementType === 'TRANSFER_IN' ? (
                      <ArrowDownRight className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-xs text-slate-900">{mov.itemName}</div>
                    <p className="text-[11px] text-slate-500">
                      {mov.reason} · {mov.actorUserName}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-bold text-xs font-mono text-slate-900">
                    {mov.movementType === 'RECEIPT' || mov.movementType === 'TRANSFER_IN' ? '+' : '-'}
                    {mov.quantity} {mov.unitOfMeasure}
                  </span>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Bal: {mov.balanceAfter}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active Operational Alerts Banner */}
      {openAlerts.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Active Operations Alerts ({openAlerts.length})
            </div>
            <button
              onClick={() => onNavigateToTab?.('alerts')}
              className="text-xs font-semibold text-amber-800 hover:text-amber-950 underline"
            >
              Open Alert Center
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {openAlerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-white p-3.5 rounded-xl border border-amber-200/80 shadow-2xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900">{alert.title}</span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase ${
                      alert.severity === 'CRITICAL'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {alert.severity}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">{alert.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
