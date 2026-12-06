/**
 * The Great Garden School OS - Phase 21B
 * School Store, Uniform Shop, Bookshop, Stationery & Student Supplies Hub
 * Unified full-width retail, fulfillment, inventory linkage, and reporting center.
 */

import React, { useState } from 'react';
import {
  ShoppingBag,
  LayoutDashboard,
  Shirt,
  BookOpen,
  Scissors,
  Sparkles,
  Package,
  CreditCard,
  Truck,
  RotateCcw,
  DollarSign,
  Boxes,
  ClipboardList,
  BarChart3,
  ShieldAlert,
  Settings,
  Plus,
  Download,
  Search,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Ruler,
  FileText,
  User,
  Users,
  Eye,
  Edit,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  SchoolStoreProduct,
  SchoolStoreProductVariant,
  SchoolStoreOrder,
  SchoolStoreBundle,
  StoreFulfillmentTask,
  SchoolStoreReturnRequest,
  SchoolStoreExchangeRequest,
  UniformSizeChart,
  DEFAULT_ORG_ID,
  DEFAULT_CAMPUS_ID,
} from '../../types/store';
import { storeOutletService } from '../../services/store/storeOutletService';
import { storeCatalogService } from '../../services/store/storeCatalogService';
import { storeVariantService } from '../../services/store/storeVariantService';
import { storeSizeChartService } from '../../services/store/storeSizeChartService';
import { storeBundleService } from '../../services/store/storeBundleService';
import { storePriceService } from '../../services/store/storePriceService';
import { storeOrderService } from '../../services/store/storeOrderService';
import { storeFulfillmentService } from '../../services/store/storeFulfillmentService';
import { storeReturnService } from '../../services/store/storeReturnService';
import { storeProcurementBridge } from '../../services/store/storeProcurementBridge';
import { storeReportService } from '../../services/store/storeReportService';
import { storeDataQualityService } from '../../services/store/storeDataQualityService';
import { SchoolStorePOSTerminal } from './SchoolStorePOSTerminal';
import { ParentStorePortal } from './ParentStorePortal';
import { StudentStorePortal } from './StudentStorePortal';
import { MoneyUtil } from '../../utils/money';

interface SchoolStoreHubProps {
  session?: UserSession | null;
  initialTab?: string;
  onNavigate?: (path: string) => void;
}

export type StoreTab =
  | 'overview'
  | 'catalog'
  | 'uniforms'
  | 'textbooks'
  | 'stationery'
  | 'bundles'
  | 'orders'
  | 'pos'
  | 'parent-portal'
  | 'student-portal'
  | 'fulfillment'
  | 'returns'
  | 'pricing'
  | 'inventory'
  | 'procurement'
  | 'reports'
  | 'data-quality'
  | 'settings';

export const SchoolStoreHub: React.FC<SchoolStoreHubProps> = ({
  session,
  initialTab = 'overview',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<StoreTab>((initialTab as StoreTab) || 'overview');
  const [selectedReportId, setSelectedReportId] = useState('rep-01');
  const [verificationInput, setVerificationInput] = useState('');
  const [verificationFeedback, setVerificationFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Inspection modal state
  const [inspectingReturn, setInspectingReturn] = useState<SchoolStoreReturnRequest | null>(null);
  const [inspectionDisposition, setInspectionDisposition] = useState<any>('RESTOCKED');
  const [inspectionNotes, setInspectionNotes] = useState('');

  // Size chart modal
  const [viewingSizeChart, setViewingSizeChart] = useState<UniformSizeChart | null>(null);

  // Data fetching
  const orgId = session?.organizationId || DEFAULT_ORG_ID;
  const outlets = storeOutletService.getOutlets({ organizationId: orgId });
  const products = storeCatalogService.getProducts({ organizationId: orgId });
  const variants = storeVariantService.getVariants({ organizationId: orgId });
  const bundles = storeBundleService.getBundles({ organizationId: orgId });
  const orders = storeOrderService.getOrders({ organizationId: orgId });
  const fulfillmentTasks = storeFulfillmentService.getTasks({ organizationId: orgId });
  const returns = storeReturnService.getReturns({ organizationId: orgId });
  const exchanges = storeReturnService.getExchanges({ organizationId: orgId });
  const sizeCharts = storeSizeChartService.getSizeCharts(orgId);
  const shortages = storeProcurementBridge.getShortages(orgId);
  const dataQualityIssues = storeDataQualityService.getActiveIssues(orgId);
  const reportDefinitions = storeReportService.getAllReportDefinitions();

  // Metrics
  const ordersToday = orders.filter((o) => o.createdAt.startsWith('2026-10') || o.orderStatus === 'COLLECTED').length;
  const readyForCollection = orders.filter((o) => o.orderStatus === 'READY_FOR_COLLECTION').length;
  const awaitingFulfillment = orders.filter((o) => ['CONFIRMED', 'PICKING', 'PACKED'].includes(o.orderStatus)).length;
  const totalRevenueMinor = orders
    .filter((o) => o.paymentStatus === 'PAID')
    .reduce((sum, o) => sum + o.totalMinor, 0);

  // Handle Collection Verification from Fulfillment desk
  const handleVerifyCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationInput.trim()) return;

    const res = storeFulfillmentService.verifyCollection(verificationInput, session);
    setVerificationFeedback(res);
    setVerificationInput('');
    setTimeout(() => setVerificationFeedback(null), 6000);
  };

  // Handle Return Inspection submission
  const handleInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingReturn) return;

    try {
      storeReturnService.inspectReturn(
        inspectingReturn.id,
        {
          disposition: inspectionDisposition,
          notes: inspectionNotes || 'Standard return inspection completed.',
        },
        session
      );
      setInspectingReturn(null);
      setInspectionNotes('');
      setNotification(`Return ${inspectingReturn.returnNumber} inspected with disposition: ${inspectionDisposition}.`);
    } catch (e: any) {
      setNotification(`Inspection failed: ${e.message}`);
    }
  };

  // Handle Procurement Requisition generation
  const handleCreateRequisition = () => {
    const res = storeProcurementBridge.createReplenishmentRequisition(shortages, DEFAULT_CAMPUS_ID, session);
    setNotification(res.message);
  };

  // Handle Data Quality Rectification
  const handleRectify = (issueId: string) => {
    const res = storeDataQualityService.rectifyIssue(issueId, session);
    setNotification(res.message);
  };

  // Export Active Report to CSV
  const handleExportReportCSV = () => {
    const reportData = storeReportService.generateReport(selectedReportId, orgId);
    const blob = new Blob([reportData.csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${reportData.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  School Store & Uniform Shop
                </h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-emerald-950/80 border border-emerald-800 text-emerald-300">
                  PHASE 21B
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Official uniform apparel, textbooks, stationery bundles, POS counter, and canonical inventory fulfillment.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Campus: Main Wing</span>
          </div>

          <button
            onClick={() => setActiveTab('pos')}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-lg shadow-emerald-950"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Open POS Terminal</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-800 rounded-xl text-xs text-emerald-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-emerald-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800 text-xs">
        {[
          { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'catalog', label: 'Catalog', icon: ShoppingBag },
          { id: 'uniforms', label: 'Uniforms & Sizing', icon: Shirt },
          { id: 'textbooks', label: 'Textbooks', icon: BookOpen },
          { id: 'stationery', label: 'Stationery', icon: Scissors },
          { id: 'bundles', label: 'Supply Bundles', icon: Sparkles },
          { id: 'orders', label: 'Orders', icon: Package, badge: orders.length },
          { id: 'pos', label: 'Store POS', icon: CreditCard },
          { id: 'parent-portal', label: 'Parent Portal', icon: User },
          { id: 'student-portal', label: 'Student Portal', icon: Users },
          { id: 'fulfillment', label: 'Fulfillment & Desk', icon: Truck, badge: readyForCollection },
          { id: 'returns', label: 'Returns & Exchanges', icon: RotateCcw, badge: returns.length },
          { id: 'pricing', label: 'Price Management', icon: DollarSign },
          { id: 'inventory', label: 'Inventory Linkage', icon: Boxes },
          { id: 'procurement', label: 'Shortages & Requisitions', icon: ClipboardList, badge: shortages.length },
          { id: 'reports', label: '30 Reports', icon: BarChart3 },
          { id: 'data-quality', label: 'Data Quality', icon: ShieldAlert, badge: dataQualityIssues.filter((i) => !i.isRectified).length },
          { id: 'settings', label: 'Settings & Outlets', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as StoreTab)}
              className={`px-3 py-2 rounded-xl font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
                isActive
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                  isActive ? 'bg-emerald-950 text-white' : 'bg-slate-800 text-emerald-400'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          TAB 1: OVERVIEW & METRICS
         ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">Orders Today</span>
              <div className="text-xl font-bold font-mono text-white">{ordersToday}</div>
              <span className="text-[10px] text-slate-500 font-mono">Store & Online</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">Ready for Pickup</span>
              <div className="text-xl font-bold font-mono text-cyan-400">{readyForCollection}</div>
              <span className="text-[10px] text-slate-500 font-mono">Packed at Counter</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">In Fulfillment</span>
              <div className="text-xl font-bold font-mono text-amber-400">{awaitingFulfillment}</div>
              <span className="text-[10px] text-slate-500 font-mono">Picking & Packing</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">Stock Shortages</span>
              <div className="text-xl font-bold font-mono text-rose-400">{shortages.length}</div>
              <span className="text-[10px] text-slate-500 font-mono">Below Reorder Level</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">Pending Returns</span>
              <div className="text-xl font-bold font-mono text-purple-400">{returns.length}</div>
              <span className="text-[10px] text-slate-500 font-mono">Awaiting Review</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">Settled Revenue</span>
              <div className="text-xl font-bold font-mono text-emerald-400">
                ${(totalRevenueMinor / 100).toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Authoritative Finance</span>
            </div>
          </div>

          {/* Quick Collection Token Verification Desk */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Counter Pickup & Verification Desk
                  </h3>
                  <p className="text-xs text-slate-400">
                    Input customer pickup token (e.g. TK-849201) or order number to verify collection and issue canonical stock.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleVerifyCollection} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Enter Token (TK-XXXXXX) or Order Number..."
                value={verificationInput}
                onChange={(e) => setVerificationInput(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 font-mono focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Verify & Issue Goods</span>
              </button>
            </form>

            {verificationFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  verificationFeedback.success
                    ? 'bg-emerald-950/80 border-emerald-800 text-emerald-200'
                    : 'bg-red-950/80 border-red-800 text-red-200'
                }`}
              >
                {verificationFeedback.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                )}
                <span>{verificationFeedback.message}</span>
              </div>
            )}
          </div>

          {/* Recent Orders Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Recent Retail Orders</h3>
              <button
                onClick={() => setActiveTab('orders')}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
              >
                View All Orders ({orders.length}) →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Token</th>
                    <th className="py-3 px-4">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {orders.slice(0, 5).map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono font-bold text-white">{ord.orderNumber}</td>
                      <td className="py-3 px-4">{ord.customerName}</td>
                      <td className="py-3 px-4 text-slate-400">{ord.beneficiaryStudentName || 'Self'}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{ord.orderSource}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                            ord.orderStatus === 'COLLECTED'
                              ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                              : ord.orderStatus === 'READY_FOR_COLLECTION'
                              ? 'bg-cyan-950 border-cyan-800 text-cyan-300'
                              : 'bg-amber-950 border-amber-800 text-amber-300'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                            ord.paymentStatus === 'PAID' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">{ord.verificationToken}</td>
                      <td className="py-3 px-4 font-mono font-bold text-white">
                        ${(ord.totalMinor / 100).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: CATALOG
         ========================================================================= */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Product Master Catalog ({products.length} Products)
            </h3>
            <span className="text-xs text-slate-400">
              {variants.length} Stocked Variants linked to canonical Inventory
            </span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Product Code</th>
                    <th className="py-3 px-4">Item Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Variants</th>
                    <th className="py-3 px-4">Publication State</th>
                    <th className="py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {products.map((prod) => {
                    const prodVariants = variants.filter((v) => v.productId === prod.id);
                    return (
                      <tr key={prod.id} className="hover:bg-slate-850/50">
                        <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{prod.productCode}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-white">{prod.name}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{prod.description}</div>
                        </td>
                        <td className="py-3 px-4">{prod.category}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{prod.productType}</td>
                        <td className="py-3 px-4 font-mono font-bold text-white">{prodVariants.length} variants</td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                              prod.publicationState === 'PUBLISHED'
                                ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                                : 'bg-slate-800 border-slate-700 text-slate-300'
                            }`}
                          >
                            {prod.publicationState}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => {
                              const nextState = prod.publicationState === 'PUBLISHED' ? 'ARCHIVED' : 'PUBLISHED';
                              storeCatalogService.updatePublicationState(prod.id, nextState, session);
                              setNotification(`Product ${prod.name} status updated to ${nextState}.`);
                            }}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium transition"
                          >
                            Toggle State
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: UNIFORMS & SIZING
         ========================================================================= */}
      {activeTab === 'uniforms' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Uniform Apparel & Size Charts</h3>
              <p className="text-xs text-slate-400">Formal uniforms, sportswear PE kit, trousers, skirts, shoes, and measurement charts.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sizeCharts.map((chart) => (
              <div key={chart.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-xs font-bold text-white">{chart.name}</h4>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    Version {chart.version} ({chart.unit})
                  </span>
                </div>
                <p className="text-xs text-slate-400">{chart.measurementGuideNotes}</p>

                <div className="bg-slate-950 rounded-lg p-2.5 overflow-x-auto text-[11px]">
                  <table className="w-full text-left text-slate-300">
                    <thead>
                      <tr className="text-slate-500 border-b border-slate-800">
                        <th className="pb-1">Size</th>
                        <th className="pb-1">Chest</th>
                        <th className="pb-1">Waist</th>
                        <th className="pb-1">Height</th>
                        <th className="pb-1">Age Guide</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {chart.sizeRows.map((r, idx) => (
                        <tr key={idx}>
                          <td className="py-1 font-bold text-white">{r.sizeLabel}</td>
                          <td className="py-1">{r.chest || '-'}</td>
                          <td className="py-1">{r.waist || '-'}</td>
                          <td className="py-1">{r.heightMin ? `${r.heightMin}-${r.heightMax}` : '-'}</td>
                          <td className="py-1 text-slate-400">{r.ageGuide || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: TEXTBOOKS
         ========================================================================= */}
      {activeTab === 'textbooks' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <h3 className="text-sm font-bold text-white">Academic Textbooks & Coursebooks</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Strict boundary: Retail student books remain strictly separate from Library circulation copies.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products
              .filter((p) => p.productType === 'TEXTBOOK' || p.productType === 'WORKBOOK')
              .map((book) => (
                <div key={book.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                        {book.bookDetails?.gradeLevel || 'Secondary'}
                      </span>
                      <h4 className="text-sm font-bold text-white mt-1">{book.name}</h4>
                    </div>
                    <span className="text-xs font-mono text-slate-400">
                      ISBN: {book.bookDetails?.isbn13 || 'N/A'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{book.description}</p>
                  <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800">
                    Publisher: {book.bookDetails?.publisher} | Edition: {book.bookDetails?.edition}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 5: STATIONERY
         ========================================================================= */}
      {activeTab === 'stationery' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Stationery & Art Supplies</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {products
              .filter((p) => p.productType === 'STATIONERY' || p.productType === 'EDUCATIONAL_SUPPLY')
              .map((st) => (
                <div key={st.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                    {st.subcategory}
                  </span>
                  <h4 className="text-xs font-bold text-white">{st.name}</h4>
                  <p className="text-[11px] text-slate-400">{st.description}</p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 6: SUPPLY BUNDLES
         ========================================================================= */}
      {activeTab === 'bundles' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Academic Grade Bundles</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bundles.map((b) => (
              <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                      {b.bundleType} ({b.gradeLevel})
                    </span>
                    <h4 className="text-base font-bold text-white mt-1">{b.name}</h4>
                    <span className="text-xs text-slate-400">{b.term}</span>
                  </div>
                  <span className="text-base font-mono font-bold text-emerald-400">
                    ${(b.bundlePriceMinor / 100).toFixed(2)}
                  </span>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1.5 text-xs text-slate-300">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Items in Bundle:</span>
                  {b.items.map((i, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>• {i.productName} ({i.variantName})</span>
                      <span className="font-mono font-bold">x{i.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 7: ORDERS
         ========================================================================= */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">All Store Orders ({orders.length})</h3>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Token</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono font-bold text-white">{ord.orderNumber}</td>
                      <td className="py-3 px-4">{ord.customerName}</td>
                      <td className="py-3 px-4 text-slate-400">{ord.beneficiaryStudentName || 'Self'}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{ord.orderSource}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                            ord.orderStatus === 'COLLECTED'
                              ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                              : ord.orderStatus === 'READY_FOR_COLLECTION'
                              ? 'bg-cyan-950 border-cyan-800 text-cyan-300'
                              : 'bg-amber-950 border-amber-800 text-amber-300'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-400">{ord.paymentStatus}</td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">{ord.verificationToken}</td>
                      <td className="py-3 px-4 font-mono font-bold text-white">
                        ${(ord.totalMinor / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        {ord.orderStatus !== 'COLLECTED' && (
                          <button
                            onClick={() => {
                              storeFulfillmentService.verifyCollection(ord.verificationToken, session);
                              setNotification(`Order ${ord.orderNumber} marked COLLECTED and stock issued.`);
                            }}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-medium transition"
                          >
                            Mark Collected
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 8: POS TERMINAL
         ========================================================================= */}
      {activeTab === 'pos' && (
        <SchoolStorePOSTerminal session={session} />
      )}

      {/* =========================================================================
          TAB 9: PARENT PORTAL
         ========================================================================= */}
      {activeTab === 'parent-portal' && (
        <ParentStorePortal session={session} />
      )}

      {/* =========================================================================
          TAB 10: STUDENT PORTAL
         ========================================================================= */}
      {activeTab === 'student-portal' && (
        <StudentStorePortal session={session} />
      )}

      {/* =========================================================================
          TAB 11: FULFILLMENT DESK
         ========================================================================= */}
      {activeTab === 'fulfillment' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Picking, Packing & Fulfillment Tasks ({fulfillmentTasks.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fulfillmentTasks.map((t) => (
              <div key={t.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div>
                    <span className="font-mono text-xs font-bold text-white">{t.taskNumber}</span>
                    <div className="text-[11px] text-slate-400">Order Ref: {t.orderNumber}</div>
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                      t.status === 'COMPLETED'
                        ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                        : 'bg-amber-950 border-amber-800 text-amber-300'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <div className="text-xs text-slate-400">
                  Assigned Staff: {t.assignedStaffName || 'Unassigned'}
                </div>

                <div className="pt-2 flex gap-2">
                  {t.status === 'OPEN' && (
                    <button
                      onClick={() => storeFulfillmentService.advanceFulfillmentStatus(t.id, 'PICKED', session)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium"
                    >
                      Start Picking
                    </button>
                  )}
                  {t.status === 'PICKING' && (
                    <button
                      onClick={() => storeFulfillmentService.advanceFulfillmentStatus(t.id, 'PACKED', session)}
                      className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-medium"
                    >
                      Mark Packed & Notify
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 12: RETURNS & EXCHANGES
         ========================================================================= */}
      {activeTab === 'returns' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Customer Returns & Size Exchanges ({returns.length} Returns, {exchanges.length} Exchanges)
            </h3>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-3 border-b border-slate-800">
              <span className="text-xs font-bold text-white uppercase">Active Return Requests</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Return #</th>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Disposition</th>
                    <th className="py-3 px-4">Finance Refund</th>
                    <th className="py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {returns.map((ret) => (
                    <tr key={ret.id} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono font-bold text-white">{ret.returnNumber}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{ret.orderNumber}</td>
                      <td className="py-3 px-4">{ret.customerName}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{ret.reason}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-slate-800 text-slate-300">
                          {ret.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">{ret.disposition || 'PENDING'}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{ret.financeRefundId || 'N/A'}</td>
                      <td className="py-3 px-4">
                        {ret.status === 'REQUESTED' && (
                          <button
                            onClick={() => setInspectingReturn(ret)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-medium"
                          >
                            Inspect Return
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 13: PRICE MANAGEMENT
         ========================================================================= */}
      {activeTab === 'pricing' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Published Retail Price List</h3>
              <p className="text-xs text-slate-400">Standard, student, and staff prices managed purely in integer minor units.</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Variant Name</th>
                    <th className="py-3 px-4">Standard Price</th>
                    <th className="py-3 px-4">Student Price</th>
                    <th className="py-3 px-4">Staff Price</th>
                    <th className="py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {variants.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">{v.sku}</td>
                      <td className="py-3 px-4">{v.variantName}</td>
                      <td className="py-3 px-4 font-mono font-bold text-white">
                        ${(v.standardPriceMinor / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {v.studentPriceMinor ? `$${(v.studentPriceMinor / 100).toFixed(2)}` : 'Standard'}
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-400">
                        {v.staffPriceMinor ? `$${(v.staffPriceMinor / 100).toFixed(2)}` : 'Standard'}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => {
                            const newPrice = v.standardPriceMinor + 100;
                            storePriceService.updateVariantPrice(v.id, { standardPriceMinor: newPrice }, session);
                            setNotification(`Updated price for ${v.sku} to $${(newPrice / 100).toFixed(2)}.`);
                          }}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium"
                        >
                          + $1.00
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 14: INVENTORY LINKAGE
         ========================================================================= */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <h3 className="text-sm font-bold text-white">Authoritative Inventory Stock Linkage</h3>
            <p className="text-xs text-slate-400">
              School Store owns ZERO stock balances. Live stock quantities are read directly from canonical InventoryService.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Variant SKU</th>
                    <th className="py-3 px-4">Variant Name</th>
                    <th className="py-3 px-4">Canonical Item ID</th>
                    <th className="py-3 px-4">Canonical Item Name</th>
                    <th className="py-3 px-4">Live Available Stock</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {variants.map((v) => {
                    const stock = storeVariantService.getCanonicalStock(v.id, orgId);
                    return (
                      <tr key={v.id} className="hover:bg-slate-850/50">
                        <td className="py-3 px-4 font-mono font-bold text-emerald-400">{v.sku}</td>
                        <td className="py-3 px-4">{v.variantName}</td>
                        <td className="py-3 px-4 font-mono text-slate-400">{v.canonicalInventoryId}</td>
                        <td className="py-3 px-4 text-slate-300">{stock.inventoryItemName || 'Inventory Item'}</td>
                        <td className="py-3 px-4 font-mono font-bold text-white text-sm">
                          {stock.availableStock}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                              stock.availableStock > 10
                                ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                                : 'bg-red-950 border-red-800 text-red-300'
                            }`}
                          >
                            {stock.stockStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 15: SHORTAGES & REQUISITIONS
         ========================================================================= */}
      {activeTab === 'procurement' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <div>
              <h3 className="text-sm font-bold text-white">Retail Stock Shortages ({shortages.length})</h3>
              <p className="text-xs text-slate-400">
                Variants below reorder thresholds. Auto-generate canonical Purchase Requisitions for Procurement replenishment.
              </p>
            </div>
            {shortages.length > 0 && (
              <button
                onClick={handleCreateRequisition}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Create Replenishment Requisition</span>
              </button>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Variant</th>
                    <th className="py-3 px-4">Current Stock</th>
                    <th className="py-3 px-4">Reorder Point</th>
                    <th className="py-3 px-4">Replenishment Qty</th>
                    <th className="py-3 px-4">Est. Wholesale Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {shortages.map((s) => (
                    <tr key={s.variantId} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono font-bold text-rose-400">{s.sku}</td>
                      <td className="py-3 px-4 font-bold text-white">{s.productName}</td>
                      <td className="py-3 px-4 text-slate-300">{s.variantName}</td>
                      <td className="py-3 px-4 font-mono font-bold text-rose-400">{s.currentAvailableStock}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{s.reorderPoint}</td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">{s.shortageQuantity}</td>
                      <td className="py-3 px-4 font-mono text-white">${s.estimatedUnitCost.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 16: 30 OPERATIONAL REPORTS
         ========================================================================= */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <div className="w-full sm:w-auto">
              <label className="text-xs text-slate-400 block mb-1">Select Report (1 - 30)</label>
              <select
                value={selectedReportId}
                onChange={(e) => setSelectedReportId(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 w-full sm:w-80"
              >
                {reportDefinitions.map((rep) => (
                  <option key={rep.id} value={rep.id}>
                    {rep.reportNumber}. {rep.title} ({rep.category})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleExportReportCSV}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Active Report Table */}
          {(() => {
            const reportData = storeReportService.generateReport(selectedReportId, orgId);
            return (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-white">{reportData.title}</h3>
                    <span className="text-[11px] text-slate-400">Total Records: {reportData.totalRecords}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    Generated: {new Date(reportData.generatedAt).toLocaleTimeString()}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                      <tr>
                        {reportData.columns.map((col) => (
                          <th key={col.key} className="py-3 px-4">{col.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {reportData.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-850/50">
                          {reportData.columns.map((col) => (
                            <td key={col.key} className="py-3 px-4">
                              {String(row[col.key] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* =========================================================================
          TAB 17: DATA QUALITY
         ========================================================================= */}
      {activeTab === 'data-quality' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Store Data Quality & Integrity Scanners</h3>
              <p className="text-xs text-slate-400">
                16 automated checks for missing organization IDs, unpriced products, duplicate SKUs, and orphaned inventory linkages.
              </p>
            </div>
            <button
              onClick={() => {
                storeDataQualityService.runFullScan(orgId);
                setNotification('Full data quality scan completed.');
              }}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold"
            >
              Re-run All Scanners
            </button>
          </div>

          <div className="space-y-2">
            {dataQualityIssues.map((issue) => (
              <div
                key={issue.id}
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  issue.isRectified
                    ? 'bg-slate-900/60 border-slate-800 text-slate-400'
                    : issue.severity === 'CRITICAL'
                    ? 'bg-red-950/40 border-red-900 text-red-200'
                    : 'bg-amber-950/40 border-amber-900 text-amber-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800">
                      {issue.code}
                    </span>
                    <span className="text-xs font-bold text-white">{issue.entityType}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{issue.description}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Remediation: {issue.remediationAction}</p>
                </div>

                {!issue.isRectified ? (
                  <button
                    onClick={() => handleRectify(issue.id)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shrink-0"
                  >
                    Rectify Issue
                  </button>
                ) : (
                  <span className="text-[11px] text-emerald-400 font-mono font-bold">RECTIFIED</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 18: SETTINGS & OUTLETS
         ========================================================================= */}
      {activeTab === 'settings' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Store Outlets & Campus Counters</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {outlets.map((out) => (
              <div key={out.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900">
                      {out.outletType}
                    </span>
                    <h4 className="text-base font-bold text-white mt-1">{out.name}</h4>
                    <span className="text-xs text-slate-400 font-mono">{out.outletCode}</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                    {out.status}
                  </span>
                </div>

                <div className="text-xs text-slate-300 space-y-1">
                  <div><strong>Location:</strong> {out.locationReference}</div>
                  <div><strong>Operating Hours:</strong> {out.operatingHours}</div>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-1 text-xs text-slate-400">
                  <span className="font-semibold text-slate-300 block">Collection Windows ({out.collectionWindows.length}):</span>
                  {out.collectionWindows.map((w) => (
                    <div key={w.id}>• {w.label}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Return Inspection Modal */}
      {inspectingReturn && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Inspect Return #{inspectingReturn.returnNumber}</h3>
              <button onClick={() => setInspectingReturn(null)} className="text-slate-400 hover:text-white text-xs">
                Close
              </button>
            </div>

            <form onSubmit={handleInspectSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-slate-300 block mb-1">Authoritative Physical Disposition</label>
                <select
                  value={inspectionDisposition}
                  onChange={(e) => setInspectionDisposition(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                >
                  <option value="RESTOCKED">RESTOCKED (Return item to canonical inventory)</option>
                  <option value="QUARANTINED">QUARANTINED (Hold for quality audit)</option>
                  <option value="REFUND_PENDING">REFUND_PENDING (Accept for Finance refund)</option>
                  <option value="DISPOSED">DISPOSED (Defective/Damaged - Record disposal movement)</option>
                  <option value="REJECTED">REJECTED (Customer returned ineligible item)</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Inspection Notes & Condition</label>
                <textarea
                  rows={3}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="e.g. Tags verified intact. Garment clean. Approved for restocking."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold"
              >
                Confirm Disposition & Update Stock
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
