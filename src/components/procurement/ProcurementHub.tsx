import React, { useState } from 'react';
import {
  LayoutDashboard,
  Building2,
  FileText,
  Send,
  Briefcase,
  Truck,
  RotateCcw,
  Scale,
  AlertTriangle,
  FileSpreadsheet,
  Settings,
  ShieldAlert,
  Wrench,
  Sparkles,
  Package,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  ProcurementVendor,
  PurchaseRequisition,
  RequestForQuotation,
  PurchaseOrder,
  GoodsReceipt,
} from '../../types/procurement';
import { procurementAnalyticsService } from '../../services/procurement/procurementAnalyticsService';

// Tabs
import { ProcurementDashboard } from './tabs/ProcurementDashboard';
import { VendorDirectoryView } from './tabs/VendorDirectoryView';
import { VendorProfileView } from './tabs/VendorProfileView';
import { PurchaseRequisitionDashboard } from './tabs/PurchaseRequisitionDashboard';
import { PurchaseRequisitionView } from './tabs/PurchaseRequisitionView';
import { RFQDashboard } from './tabs/RFQDashboard';
import { QuotationComparisonView } from './tabs/QuotationComparisonView';
import { PurchaseOrderDashboard } from './tabs/PurchaseOrderDashboard';
import { PurchaseOrderView } from './tabs/PurchaseOrderView';
import { GoodsReceivingDashboard } from './tabs/GoodsReceivingDashboard';
import { GoodsReceiptView } from './tabs/GoodsReceiptView';
import { ReturnToVendorView } from './tabs/ReturnToVendorView';
import { ThreeWayMatchDashboard } from './tabs/ThreeWayMatchDashboard';
import { ProcurementAlertCenter } from './tabs/ProcurementAlertCenter';
import { ProcurementReportCenter } from './tabs/ProcurementReportCenter';
import { ProcurementSettingsView } from './tabs/ProcurementSettingsView';

// Modals
import { VendorCreateModal } from './modals/VendorCreateModal';
import { VendorDuplicateReviewModal } from './modals/VendorDuplicateReviewModal';
import { PurchaseRequisitionCreateModal } from './modals/PurchaseRequisitionCreateModal';
import { RFQCreateModal } from './modals/RFQCreateModal';
import { PurchaseOrderCreateModal } from './modals/PurchaseOrderCreateModal';
import { PurchaseOrderRevisionModal } from './modals/PurchaseOrderRevisionModal';
import { PurchaseOrderPrintView } from './modals/PurchaseOrderPrintView';
import { GoodsReceiptCreateModal } from './modals/GoodsReceiptCreateModal';
import { ProcurementDataQualityModal } from './modals/ProcurementDataQualityModal';
import { ProcurementCorrectionModal } from './modals/ProcurementCorrectionModal';

export type ProcurementTabKey =
  | 'dashboard'
  | 'vendors'
  | 'requisitions'
  | 'rfq'
  | 'orders'
  | 'receiving'
  | 'returns'
  | 'three-way-match'
  | 'alerts'
  | 'reports'
  | 'settings';

interface ProcurementHubProps {
  session?: UserSession | null;
  initialTab?: ProcurementTabKey;
  onNavigate?: (path: string) => void;
}

export const ProcurementHub: React.FC<ProcurementHubProps> = ({
  session,
  initialTab = 'dashboard',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<ProcurementTabKey>(initialTab);

  // Selected Entities
  const [selectedVendor, setSelectedVendor] = useState<ProcurementVendor | null>(null);
  const [selectedRequisition, setSelectedRequisition] = useState<PurchaseRequisition | null>(null);
  const [selectedRFQ, setSelectedRFQ] = useState<RequestForQuotation | null>(null);
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [selectedGR, setSelectedGR] = useState<GoodsReceipt | null>(null);

  // Modals
  const [isVendorCreateOpen, setIsVendorCreateOpen] = useState(false);
  const [duplicateReviewVendor, setDuplicateReviewVendor] = useState<ProcurementVendor | null>(null);
  const [isReqCreateOpen, setIsReqCreateOpen] = useState(false);
  const [isRFQCreateOpen, setIsRFQCreateOpen] = useState(false);
  const [targetReqForRFQ, setTargetReqForRFQ] = useState<PurchaseRequisition | undefined>();
  const [isPOCreateOpen, setIsPOCreateOpen] = useState(false);
  const [targetReqForPO, setTargetReqForPO] = useState<PurchaseRequisition | undefined>();
  const [poForRevision, setPoForRevision] = useState<PurchaseOrder | null>(null);
  const [poForPrint, setPoForPrint] = useState<PurchaseOrder | null>(null);
  const [isGRCreateOpen, setIsGRCreateOpen] = useState(false);
  const [targetPOForGR, setTargetPOForGR] = useState<PurchaseOrder | undefined>();
  const [isDataQualityOpen, setIsDataQualityOpen] = useState(false);
  const [isCorrectionOpen, setIsCorrectionOpen] = useState(false);

  const kpis = procurementAnalyticsService.getKPIs(session?.campusId);

  const TABS: {
    key: ProcurementTabKey;
    label: string;
    icon: React.ElementType;
    badge?: number;
    badgeVariant?: 'red' | 'amber' | 'slate';
  }[] = [
    { key: 'dashboard', label: 'Procurement Overview', icon: LayoutDashboard },
    { key: 'vendors', label: 'Vendors', icon: Building2 },
    {
      key: 'requisitions',
      label: 'Requisitions',
      icon: FileText,
      badge: kpis.pendingApprovalsCount > 0 ? kpis.pendingApprovalsCount : undefined,
      badgeVariant: 'amber',
    },
    { key: 'rfq', label: 'RFQ & Sourcing', icon: Send, badge: kpis.activeRFQsCount > 0 ? kpis.activeRFQsCount : undefined },
    {
      key: 'orders',
      label: 'Purchase Orders',
      icon: Briefcase,
      badge: kpis.overdueDeliveriesCount > 0 ? kpis.overdueDeliveriesCount : undefined,
      badgeVariant: 'red',
    },
    {
      key: 'receiving',
      label: 'Goods Receiving',
      icon: Truck,
      badge: kpis.goodsAwaitingInspectionCount > 0 ? kpis.goodsAwaitingInspectionCount : undefined,
      badgeVariant: 'amber',
    },
    { key: 'returns', label: 'Returns', icon: RotateCcw },
    {
      key: 'three-way-match',
      label: 'Three-Way Match',
      icon: Scale,
      badge: kpis.unmatchedInvoicesCount > 0 ? kpis.unmatchedInvoicesCount : undefined,
      badgeVariant: 'red',
    },
    { key: 'alerts', label: 'Alerts', icon: AlertTriangle, badge: kpis.openAlertsCount > 0 ? kpis.openAlertsCount : undefined, badgeVariant: 'amber' },
    { key: 'reports', label: 'Reports', icon: FileSpreadsheet },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="border-b border-slate-200 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-emerald-100 text-emerald-800">
                Phase 18B
              </span>
              <span className="text-xs text-slate-500">The Great Garden School OS</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              School Procurement, Vendors & Purchasing Management
            </h1>
            <p className="text-xs text-slate-500">
              Multi-tenant vendor directory, purchase requisitions, RFQ comparisons, purchase orders, goods receiving, and 3-way matching
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onNavigate && (
              <>
                <button
                  onClick={() => onNavigate('/operations')}
                  className="px-3 py-1.5 border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <Package className="w-3.5 h-3.5 text-emerald-700" />
                  Assets & Inventory
                </button>
                <button
                  onClick={() => onNavigate('/maintenance')}
                  className="px-3 py-1.5 border border-purple-300 bg-purple-50 text-purple-800 hover:bg-purple-100 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <Wrench className="w-3.5 h-3.5 text-purple-700" />
                  Maintenance
                </button>
              </>
            )}
            <button
              onClick={() => setIsCorrectionOpen(true)}
              className="px-3 py-1.5 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5 text-amber-600" />
              Correction Request
            </button>
            <button
              onClick={() => setIsDataQualityOpen(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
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
                  setSelectedVendor(null);
                  setSelectedRequisition(null);
                  setSelectedRFQ(null);
                  setSelectedPO(null);
                  setSelectedGR(null);
                }}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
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

      {/* Main Tab Render */}
      {activeTab === 'dashboard' && (
        <ProcurementDashboard
          session={session}
          onNavigateTab={setActiveTab}
          onOpenDataQuality={() => setIsDataQualityOpen(true)}
          onOpenCorrection={() => setIsCorrectionOpen(true)}
        />
      )}

      {activeTab === 'vendors' && (
        <>
          {selectedVendor ? (
            <VendorProfileView
              vendor={selectedVendor}
              session={session}
              onBack={() => setSelectedVendor(null)}
              onRefresh={() => setSelectedVendor(null)}
            />
          ) : (
            <VendorDirectoryView
              session={session}
              onSelectVendor={(v) => setSelectedVendor(v)}
              onOpenCreate={() => setIsVendorCreateOpen(true)}
              onOpenDuplicateReview={(v) => setDuplicateReviewVendor(v)}
            />
          )}
        </>
      )}

      {activeTab === 'requisitions' && (
        <>
          {selectedRequisition ? (
            <PurchaseRequisitionView
              requisition={selectedRequisition}
              session={session}
              onBack={() => setSelectedRequisition(null)}
              onRefresh={() => setSelectedRequisition(null)}
              onCreateRFQ={(r) => {
                setTargetReqForRFQ(r);
                setIsRFQCreateOpen(true);
              }}
              onDraftPO={(r) => {
                setTargetReqForPO(r);
                setIsPOCreateOpen(true);
              }}
            />
          ) : (
            <PurchaseRequisitionDashboard
              session={session}
              onSelectRequisition={(r) => setSelectedRequisition(r)}
              onOpenCreate={() => setIsReqCreateOpen(true)}
            />
          )}
        </>
      )}

      {activeTab === 'rfq' && (
        <>
          {selectedRFQ ? (
            <QuotationComparisonView
              rfq={selectedRFQ}
              session={session}
              onBack={() => setSelectedRFQ(null)}
              onSelected={(quote) => {
                alert(`Selected quotation ${quote.quotationNumber} from ${quote.vendorName}. PO can now be drafted.`);
                setSelectedRFQ(null);
                setActiveTab('orders');
              }}
            />
          ) : (
            <RFQDashboard
              session={session}
              onOpenCreateRFQ={(r) => {
                setTargetReqForRFQ(r);
                setIsRFQCreateOpen(true);
              }}
              onViewQuotes={(rfq) => setSelectedRFQ(rfq)}
              onCompareQuotes={(rfq) => setSelectedRFQ(rfq)}
            />
          )}
        </>
      )}

      {activeTab === 'orders' && (
        <>
          {selectedPO ? (
            <PurchaseOrderView
              purchaseOrder={selectedPO}
              session={session}
              onBack={() => setSelectedPO(null)}
              onRefresh={() => setSelectedPO(null)}
              onOpenPrint={(po) => setPoForPrint(po)}
              onOpenRevision={(po) => setPoForRevision(po)}
              onReceiveGoods={(po) => {
                setTargetPOForGR(po);
                setIsGRCreateOpen(true);
              }}
            />
          ) : (
            <PurchaseOrderDashboard
              session={session}
              onSelectPO={(po) => setSelectedPO(po)}
              onOpenCreatePO={() => {
                setTargetReqForPO(undefined);
                setIsPOCreateOpen(true);
              }}
              onOpenPrintPO={(po) => setPoForPrint(po)}
            />
          )}
        </>
      )}

      {activeTab === 'receiving' && (
        <>
          {selectedGR ? (
            <GoodsReceiptView
              goodsReceipt={selectedGR}
              session={session}
              onBack={() => setSelectedGR(null)}
              onRefresh={() => setSelectedGR(null)}
              onOpenReturn={() => setActiveTab('returns')}
            />
          ) : (
            <GoodsReceivingDashboard
              session={session}
              onSelectReceipt={(gr) => setSelectedGR(gr)}
              onOpenCreateReceipt={(po) => {
                setTargetPOForGR(po);
                setIsGRCreateOpen(true);
              }}
              onNavigateTab={setActiveTab}
            />
          )}
        </>
      )}

      {activeTab === 'returns' && (
        <ReturnToVendorView session={session} />
      )}

      {activeTab === 'three-way-match' && (
        <ThreeWayMatchDashboard session={session} />
      )}

      {activeTab === 'alerts' && (
        <ProcurementAlertCenter session={session} onNavigateTab={setActiveTab} />
      )}

      {activeTab === 'reports' && (
        <ProcurementReportCenter session={session} />
      )}

      {activeTab === 'settings' && (
        <ProcurementSettingsView session={session} />
      )}

      {/* Global Modals */}
      <VendorCreateModal
        session={session}
        isOpen={isVendorCreateOpen}
        onClose={() => setIsVendorCreateOpen(false)}
        onCreated={(v) => {
          setSelectedVendor(v);
        }}
      />

      <VendorDuplicateReviewModal
        session={session}
        isOpen={!!duplicateReviewVendor}
        vendor={duplicateReviewVendor}
        onClose={() => setDuplicateReviewVendor(null)}
        onResolved={() => {
          setDuplicateReviewVendor(null);
        }}
      />

      <PurchaseRequisitionCreateModal
        session={session}
        isOpen={isReqCreateOpen}
        onClose={() => setIsReqCreateOpen(false)}
        onCreated={(r) => {
          setSelectedRequisition(r);
        }}
      />

      <RFQCreateModal
        session={session}
        isOpen={isRFQCreateOpen}
        requisition={targetReqForRFQ}
        onClose={() => {
          setIsRFQCreateOpen(false);
          setTargetReqForRFQ(undefined);
        }}
        onCreated={(rfq) => {
          setActiveTab('rfq');
        }}
      />

      <PurchaseOrderCreateModal
        session={session}
        isOpen={isPOCreateOpen}
        requisition={targetReqForPO}
        onClose={() => {
          setIsPOCreateOpen(false);
          setTargetReqForPO(undefined);
        }}
        onCreated={(po) => {
          setSelectedPO(po);
        }}
      />

      {poForRevision && (
        <PurchaseOrderRevisionModal
          session={session}
          isOpen={true}
          purchaseOrder={poForRevision}
          onClose={() => setPoForRevision(null)}
          onRevised={(revisedPO) => {
            setSelectedPO(revisedPO);
            setPoForRevision(null);
          }}
        />
      )}

      {poForPrint && (
        <PurchaseOrderPrintView
          purchaseOrder={poForPrint}
          onClose={() => setPoForPrint(null)}
        />
      )}

      <GoodsReceiptCreateModal
        session={session}
        isOpen={isGRCreateOpen}
        purchaseOrder={targetPOForGR}
        onClose={() => {
          setIsGRCreateOpen(false);
          setTargetPOForGR(undefined);
        }}
        onCreated={(gr) => {
          setSelectedGR(gr);
          setActiveTab('receiving');
        }}
      />

      <ProcurementDataQualityModal
        session={session}
        isOpen={isDataQualityOpen}
        onClose={() => setIsDataQualityOpen(false)}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          setIsDataQualityOpen(false);
        }}
      />

      <ProcurementCorrectionModal
        session={session}
        isOpen={isCorrectionOpen}
        onClose={() => setIsCorrectionOpen(false)}
      />
    </div>
  );
};
