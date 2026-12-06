import React, { useState } from 'react';
import {
  LayoutDashboard,
  Laptop,
  Package,
  QrCode,
  ClipboardCheck,
  AlertTriangle,
  FileSpreadsheet,
  ShieldAlert,
  Settings,
  Wrench,
  ShoppingBag,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { SchoolAsset, InventoryItem, AssetAssignment } from '../../types/assetInventory';
import { operationsAnalyticsService } from '../../services/operations/operationsAnalyticsService';
import { assetService } from '../../services/operations/assetService';
import { inventoryService } from '../../services/operations/inventoryService';

// Tabs
import { SchoolOperationsDashboard } from './tabs/SchoolOperationsDashboard';
import { AssetDirectoryView } from './tabs/AssetDirectoryView';
import { AssetProfileView } from './tabs/AssetProfileView';
import { InventoryDirectoryView } from './tabs/InventoryDirectoryView';
import { InventoryItemProfileView } from './tabs/InventoryItemProfileView';
import { AssetStocktakeDashboard } from './tabs/AssetStocktakeDashboard';
import { OperationsAlertCenter } from './tabs/OperationsAlertCenter';
import { SchoolOperationsReportCenter } from './tabs/SchoolOperationsReportCenter';
import { AssetSettingsView } from './tabs/AssetSettingsView';

// Modals
import { AssetCreateModal } from './modals/AssetCreateModal';
import { AssetAssignmentModal } from './modals/AssetAssignmentModal';
import { AssetReturnModal } from './modals/AssetReturnModal';
import { AssetTransferModal } from './modals/AssetTransferModal';
import { AssetVerificationModal } from './modals/AssetVerificationModal';
import { InventoryMovementModal } from './modals/InventoryMovementModal';
import { InventoryAdjustmentModal } from './modals/InventoryAdjustmentModal';
import { AssetStocktakeModal } from './modals/AssetStocktakeModal';
import { InventoryStocktakeModal } from './modals/InventoryStocktakeModal';
import { AssetInventoryDataQualityModal } from './modals/AssetInventoryDataQualityModal';
import { AssetInventoryCorrectionModal } from './modals/AssetInventoryCorrectionModal';

export type OperationsTabKey =
  | 'dashboard'
  | 'assets'
  | 'inventory'
  | 'verification'
  | 'stocktakes'
  | 'alerts'
  | 'reports'
  | 'settings';

interface SchoolOperationsHubProps {
  session?: UserSession | null;
  initialTab?: OperationsTabKey;
  onNavigate?: (path: string) => void;
}

export const SchoolOperationsHub: React.FC<SchoolOperationsHubProps> = ({
  session,
  initialTab = 'dashboard',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<OperationsTabKey>(initialTab);

  // Deep dive states
  const [selectedAsset, setSelectedAsset] = useState<SchoolAsset | null>(null);
  const [selectedInventoryItem, setSelectedInventoryItem] = useState<InventoryItem | null>(null);

  // Modals state
  const [isAssetCreateOpen, setIsAssetCreateOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [targetAssetForAssignment, setTargetAssetForAssignment] = useState<SchoolAsset | null>(null);
  const [targetAssignmentForReturn, setTargetAssignmentForReturn] = useState<AssetAssignment | null>(null);

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [targetAssetForTransfer, setTargetAssetForTransfer] = useState<SchoolAsset | null>(null);

  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [targetAssetForVerify, setTargetAssetForVerify] = useState<SchoolAsset | null>(null);

  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [targetItemForMovement, setTargetItemForMovement] = useState<InventoryItem | null>(null);
  const [movementInitialType, setMovementInitialType] = useState<'ISSUE' | 'RECEIPT'>('ISSUE');

  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [targetItemForAdjustment, setTargetItemForAdjustment] = useState<InventoryItem | null>(null);

  const [isAssetStocktakeModalOpen, setIsAssetStocktakeModalOpen] = useState(false);
  const [isInventoryStocktakeModalOpen, setIsInventoryStocktakeModalOpen] = useState(false);
  const [isDataQualityModalOpen, setIsDataQualityModalOpen] = useState(false);
  const [isCorrectionModalOpen, setIsCorrectionModalOpen] = useState(false);

  // Live badge counts
  const kpis = operationsAnalyticsService.getKPIs(session?.campusId);

  const TABS: {
    key: OperationsTabKey;
    label: string;
    icon: React.ElementType;
    badge?: number;
    badgeVariant?: 'red' | 'amber' | 'slate';
  }[] = [
    { key: 'dashboard', label: 'Operations Overview', icon: LayoutDashboard },
    { key: 'assets', label: 'Asset Register', icon: Laptop, badge: kpis.totalAssetsCount },
    {
      key: 'inventory',
      label: 'Inventory & Consumables',
      icon: Package,
      badge: kpis.criticalStockItemsCount > 0 ? kpis.criticalStockItemsCount : undefined,
      badgeVariant: 'red',
    },
    { key: 'verification', label: 'Physical Verification', icon: QrCode },
    {
      key: 'stocktakes',
      label: 'Stocktaking Audits',
      icon: ClipboardCheck,
      badge: kpis.openStocktakesCount > 0 ? kpis.openStocktakesCount : undefined,
      badgeVariant: 'amber',
    },
    {
      key: 'alerts',
      label: 'Operations Alerts',
      icon: AlertTriangle,
      badge: kpis.openAlertsCount > 0 ? kpis.openAlertsCount : undefined,
      badgeVariant: 'amber',
    },
    { key: 'reports', label: 'Registers & Reports', icon: FileSpreadsheet },
    { key: 'settings', label: 'Operations Settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="border-b border-slate-200 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              School Operations, Asset Management & Inventory
            </h1>
            <p className="text-xs text-slate-500">
              Phase 18A: Physical equipment tracking, movement-ledger inventory balances, verifications, and compliance registers
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onNavigate && (
              <>
                <button
                  onClick={() => onNavigate('/maintenance')}
                  className="px-3 py-1.5 border border-purple-300 bg-purple-50 text-purple-800 hover:bg-purple-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <Wrench className="w-3.5 h-3.5 text-purple-700" />
                  Facilities Maintenance
                </button>
                <button
                  onClick={() => onNavigate('/procurement')}
                  className="px-3 py-1.5 border border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-indigo-700" />
                  Procurement & Purchasing
                </button>
              </>
            )}
            <button
              onClick={() => setIsCorrectionModalOpen(true)}
              className="px-3 py-1.5 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5 text-amber-600" />
              Request Correction
            </button>
            <button
              onClick={() => setIsDataQualityModalOpen(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border ${
                kpis.dataQualityIssuesCount > 0
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
              Data Quality ({kpis.dataQualityIssuesCount})
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setSelectedAsset(null);
                  setSelectedInventoryItem(null);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.badge !== undefined && (
                  <span
                    className={`ml-1 text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                      isActive
                        ? 'bg-slate-700 text-slate-100'
                        : tab.badgeVariant === 'red'
                        ? 'bg-rose-100 text-rose-800'
                        : tab.badgeVariant === 'amber'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tab Render Container */}
      <div className="min-h-[500px]">
        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <SchoolOperationsDashboard
            session={session}
            onNavigateToTab={(tab) => {
              setActiveTab(tab as OperationsTabKey);
              setSelectedAsset(null);
              setSelectedInventoryItem(null);
            }}
            onSelectAsset={(asset) => {
              setSelectedAsset(asset);
              setActiveTab('assets');
            }}
            onSelectInventoryItem={(item) => {
              setSelectedInventoryItem(item);
              setActiveTab('inventory');
            }}
            onOpenAssetCreate={() => setIsAssetCreateOpen(true)}
            onOpenInventoryMovement={() => {
              const items = inventoryService.getAllItems();
              setTargetItemForMovement(items[0] || null);
              setMovementInitialType('ISSUE');
              setIsMovementModalOpen(true);
            }}
            onOpenVerification={() => {
              setTargetAssetForVerify(null);
              setIsVerifyModalOpen(true);
            }}
          />
        )}

        {/* ASSET REGISTER */}
        {activeTab === 'assets' && (
          <>
            {selectedAsset ? (
              <AssetProfileView
                asset={selectedAsset}
                session={session}
                onBack={() => setSelectedAsset(null)}
                onOpenAssignModal={(a) => {
                  setTargetAssetForAssignment(a);
                  setIsAssignModalOpen(true);
                }}
                onOpenReturnModal={(a) => {
                  const asgns = assetService.getAssignments(a.id);
                  const activeAsgn = asgns.find((asgn) => asgn.status === 'ACTIVE');
                  setTargetAssetForAssignment(a);
                  setTargetAssignmentForReturn(activeAsgn || null);
                  setIsReturnModalOpen(true);
                }}
                onOpenTransferModal={(a) => {
                  setTargetAssetForTransfer(a);
                  setIsTransferModalOpen(true);
                }}
                onOpenVerifyModal={(a) => {
                  setTargetAssetForVerify(a);
                  setIsVerifyModalOpen(true);
                }}
              />
            ) : (
              <AssetDirectoryView
                session={session}
                onSelectAsset={(a) => setSelectedAsset(a)}
                onOpenCreateModal={() => setIsAssetCreateOpen(true)}
                onOpenAssignModal={(a) => {
                  setTargetAssetForAssignment(a);
                  setIsAssignModalOpen(true);
                }}
                onOpenReturnModal={(a) => {
                  const asgns = assetService.getAssignments(a.id);
                  const activeAsgn = asgns.find((asgn) => asgn.status === 'ACTIVE');
                  setTargetAssetForAssignment(a);
                  setTargetAssignmentForReturn(activeAsgn || null);
                  setIsReturnModalOpen(true);
                }}
                onOpenTransferModal={(a) => {
                  setTargetAssetForTransfer(a);
                  setIsTransferModalOpen(true);
                }}
                onOpenVerifyModal={(a) => {
                  setTargetAssetForVerify(a);
                  setIsVerifyModalOpen(true);
                }}
              />
            )}
          </>
        )}

        {/* INVENTORY */}
        {activeTab === 'inventory' && (
          <>
            {selectedInventoryItem ? (
              <InventoryItemProfileView
                item={selectedInventoryItem}
                session={session}
                onBack={() => setSelectedInventoryItem(null)}
                onOpenMovementModal={(item, initialType) => {
                  setTargetItemForMovement(item);
                  setMovementInitialType(initialType || 'ISSUE');
                  setIsMovementModalOpen(true);
                }}
                onOpenAdjustmentModal={(item) => {
                  setTargetItemForAdjustment(item);
                  setIsAdjustmentModalOpen(true);
                }}
              />
            ) : (
              <InventoryDirectoryView
                session={session}
                onSelectItem={(item) => setSelectedInventoryItem(item)}
                onOpenMovementModal={(item, initialType) => {
                  setTargetItemForMovement(item);
                  setMovementInitialType(initialType || 'ISSUE');
                  setIsMovementModalOpen(true);
                }}
                onOpenAdjustmentModal={(item) => {
                  setTargetItemForAdjustment(item);
                  setIsAdjustmentModalOpen(true);
                }}
              />
            )}
          </>
        )}

        {/* PHYSICAL VERIFICATION */}
        {activeTab === 'verification' && (
          <div className="space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Physical Asset Verification Center</h3>
                <p className="text-xs text-slate-500">
                  Scan 2D QR / Code 128 barcodes or lookup tags to confirm location and hardware condition
                </p>
              </div>
              <button
                onClick={() => {
                  setTargetAssetForVerify(null);
                  setIsVerifyModalOpen(true);
                }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5 text-teal-400" />
                Launch Scanner Lookup
              </button>
            </div>

            {/* Recent Verifications Register */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-800">
                  Audit Inspection History
                </span>
                <span className="text-xs text-slate-400">
                  {assetService.getVerifications().length} inspections logged
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-4">Asset Tag / Number</th>
                      <th className="py-2.5 px-4">Asset Name</th>
                      <th className="py-2.5 px-4">Observed Condition</th>
                      <th className="py-2.5 px-4">Serial Match</th>
                      <th className="py-2.5 px-4">Audit Result</th>
                      <th className="py-2.5 px-4">Verified By & Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {assetService.getVerifications().length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No physical inspections recorded yet. Launch scanner lookup to verify assets.
                        </td>
                      </tr>
                    ) : (
                      assetService.getVerifications().map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-800">{v.assetNumber}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{v.assetName}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold text-[10px]">
                              {v.observedCondition}
                            </span>
                          </td>
                          <td className="py-3 px-4">{v.serialNumberVerified ? 'Verified Match' : 'Mismatch'}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                                v.result === 'VERIFIED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {v.result}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">
                            {v.verifiedByUserName} · {v.verifiedAt.replace('T', ' ').substring(0, 16)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* STOCKTAKES */}
        {activeTab === 'stocktakes' && (
          <AssetStocktakeDashboard
            session={session}
            onOpenAssetStocktakeModal={() => setIsAssetStocktakeModalOpen(true)}
            onOpenInventoryStocktakeModal={() => setIsInventoryStocktakeModalOpen(true)}
          />
        )}

        {/* OPERATIONS ALERTS */}
        {activeTab === 'alerts' && <OperationsAlertCenter session={session} />}

        {/* REGISTERS & REPORTS */}
        {activeTab === 'reports' && <SchoolOperationsReportCenter session={session} />}

        {/* SETTINGS */}
        {activeTab === 'settings' && <AssetSettingsView />}
      </div>

      {/* Modals Mounting */}
      <AssetCreateModal
        isOpen={isAssetCreateOpen}
        onClose={() => setIsAssetCreateOpen(false)}
        session={session}
      />

      <AssetAssignmentModal
        isOpen={isAssignModalOpen}
        onClose={() => {
          setIsAssignModalOpen(false);
          setTargetAssetForAssignment(null);
        }}
        asset={targetAssetForAssignment}
        session={session}
      />

      <AssetReturnModal
        isOpen={isReturnModalOpen}
        onClose={() => {
          setIsReturnModalOpen(false);
          setTargetAssetForAssignment(null);
          setTargetAssignmentForReturn(null);
        }}
        asset={targetAssetForAssignment}
        assignment={targetAssignmentForReturn}
        session={session}
      />

      <AssetTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => {
          setIsTransferModalOpen(false);
          setTargetAssetForTransfer(null);
        }}
        asset={targetAssetForTransfer}
        session={session}
      />

      <AssetVerificationModal
        isOpen={isVerifyModalOpen}
        onClose={() => {
          setIsVerifyModalOpen(false);
          setTargetAssetForVerify(null);
        }}
        assetToVerify={targetAssetForVerify}
        session={session}
      />

      <InventoryMovementModal
        isOpen={isMovementModalOpen}
        onClose={() => {
          setIsMovementModalOpen(false);
          setTargetItemForMovement(null);
        }}
        item={targetItemForMovement}
        initialType={movementInitialType}
        session={session}
      />

      <InventoryAdjustmentModal
        isOpen={isAdjustmentModalOpen}
        onClose={() => {
          setIsAdjustmentModalOpen(false);
          setTargetItemForAdjustment(null);
        }}
        item={targetItemForAdjustment}
        session={session}
      />

      <AssetStocktakeModal
        isOpen={isAssetStocktakeModalOpen}
        onClose={() => setIsAssetStocktakeModalOpen(false)}
        session={session}
      />

      <InventoryStocktakeModal
        isOpen={isInventoryStocktakeModalOpen}
        onClose={() => setIsInventoryStocktakeModalOpen(false)}
        session={session}
      />

      <AssetInventoryDataQualityModal
        isOpen={isDataQualityModalOpen}
        onClose={() => setIsDataQualityModalOpen(false)}
      />

      <AssetInventoryCorrectionModal
        isOpen={isCorrectionModalOpen}
        onClose={() => setIsCorrectionModalOpen(false)}
        session={session}
      />
    </div>
  );
};
