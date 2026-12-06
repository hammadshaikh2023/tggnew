import React, { useState } from 'react';
import {
  UtensilsCrossed,
  LayoutDashboard,
  ShoppingCart,
  ChefHat,
  BookOpen,
  Sparkles,
  CalendarCheck,
  Package,
  ShieldCheck,
  Trash2,
  BarChart3,
  Search,
  Plus,
  Download,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Thermometer,
  Clock,
  Wallet,
  Users,
  CreditCard,
  QrCode,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import {
  FoodItem,
  CanteenOrder,
  FoodInventoryItem,
  FoodInventoryBatch,
  FoodTemperatureLog,
  FoodWastageRecord,
} from '../../types/canteen';
import { canteenService } from '../../services/canteen/canteenService';
import { CanteenPOSTerminal } from './pos/CanteenPOSTerminal';
import { KitchenDisplaySystem } from './kitchen/KitchenDisplaySystem';
import { MealOrderingPortal } from './portal/MealOrderingPortal';
import { FoodItemModal } from './modals/FoodItemModal';
import { SafetyLogModal } from './modals/SafetyLogModal';
import { WastageModal } from './modals/WastageModal';
import { WalletTopUpModal } from './modals/WalletTopUpModal';

interface CanteenHubProps {
  session?: UserSession | null;
  initialTab?: string;
  onNavigate?: (path: string) => void;
}

export type CanteenTab =
  | 'overview'
  | 'pos'
  | 'portal'
  | 'kitchen'
  | 'menu'
  | 'meal-plans'
  | 'preorders'
  | 'inventory'
  | 'safety'
  | 'wastage'
  | 'reports';

export const CanteenHub: React.FC<CanteenHubProps> = ({ session, initialTab = 'overview' }) => {
  const [activeTab, setActiveTab] = useState<CanteenTab>(
    (initialTab as CanteenTab) || 'overview'
  );

  // Modals state
  const [isFoodItemModalOpen, setIsFoodItemModalOpen] = useState(false);
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState(false);
  const [isWastageModalOpen, setIsWastageModalOpen] = useState(false);
  const [topUpTarget, setTopUpTarget] = useState<{ id: string; name: string } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Search & Filter state for catalog and tables
  const [menuSearch, setMenuSearch] = useState('');
  const [inventorySearch, setInventorySearch] = useState('');

  // Data queries
  const summary = canteenService.analytics.getOperationalSummary();
  const dailyMetrics = canteenService.analytics.getDailyMetrics();
  const outlets = canteenService.outlets.getOutlets();
  const foodItems = canteenService.menus.getFoodItems();
  const orders = canteenService.orders.getOrders();
  const batches = canteenService.kitchen.getBatches();
  const inventoryItems = canteenService.inventory.getItems();
  const inventoryBatches = canteenService.inventory.getBatches();
  const lowStockAlerts = canteenService.inventory.getLowStockAlerts();
  const expiringBatches = canteenService.inventory.getExpiringBatches(3);
  const subscriptions = canteenService.mealPlans.getSubscriptions();
  const wallets = canteenService.wallets.getWallets();
  const tempLogs = canteenService.safety.getTemperatureLogs();
  const wastageRecords = canteenService.wastage.getRecords();
  const safetyThresholds = canteenService.safety.getThresholds();

  const handleExportCSV = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportOrdersCSV = () => {
    const headers = 'Order Number,Customer Name,Type,Meal,Amount,Status,Payment,Created At\n';
    const rows = orders
      .map(
        (o) =>
          `"${o.orderNumber}","${o.customerName}","${o.customerType}","${o.mealType}","${o.totalAmount}","${o.status}","${o.paymentMethod}","${o.createdAt}"`
      )
      .join('\n');
    handleExportCSV('canteen-orders-report', headers + rows);
  };

  const exportWastageCSV = () => {
    const headers = 'Record Number,Item Name,Quantity,Unit,Cost Loss,Reason,Date\n';
    const rows = wastageRecords
      .map(
        (w) =>
          `"${w.recordNumber}","${w.itemName}","${w.quantityWasted}","${w.unitOfMeasure}","${w.estimatedCostLoss}","${w.reason}","${w.recordedDate}"`
      )
      .join('\n');
    handleExportCSV('canteen-wastage-report', headers + rows);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6 space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950 border border-emerald-700 text-emerald-200 px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 text-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-xs text-slate-400 hover:text-white ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-orange-500 flex items-center justify-center text-white shadow-md shadow-orange-950/40">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                  Canteen & Cafeteria Operations
                </h1>
                <span className="text-[11px] font-mono text-amber-400 bg-amber-950/60 border border-amber-800 px-2 py-0.5 rounded">
                  PHASE 21A
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                The Great Garden School OS · Nutrition, Menus, POS Counter, Kitchen KDS, Dietary Safety & Wallets
              </p>
            </div>
          </div>
        </div>

        {/* Quick Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsFoodItemModalOpen(true)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-200 text-xs font-semibold rounded-lg transition flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Add Menu Item</span>
          </button>

          <button
            onClick={() => setIsSafetyModalOpen(true)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-200 text-xs font-semibold rounded-lg transition flex items-center gap-1.5"
          >
            <Thermometer className="w-3.5 h-3.5 text-red-400" />
            <span>Log Temperature</span>
          </button>

          <button
            onClick={() => setIsWastageModalOpen(true)}
            className="px-3 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-200 text-xs font-semibold rounded-lg transition flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Record Waste</span>
          </button>

          <button
            onClick={() => setActiveTab('pos')}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition shadow-md shadow-emerald-950 flex items-center gap-1.5"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Open POS Counter</span>
          </button>
        </div>
      </div>

      {/* Main Navigation Segmented Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-slate-800/80">
        {[
          { id: 'overview', label: 'Operations Dashboard', icon: LayoutDashboard },
          { id: 'pos', label: 'POS & Counter Checkout', icon: ShoppingCart },
          { id: 'portal', label: 'Parent & Student Portal', icon: Sparkles },
          { id: 'kitchen', label: 'Kitchen KDS Prep Board', icon: ChefHat },
          { id: 'menu', label: 'Menus & Recipes Master', icon: BookOpen },
          { id: 'meal-plans', label: 'Meal Plans & Wallets', icon: Wallet },
          { id: 'preorders', label: 'Preorders & Collections', icon: CalendarCheck },
          { id: 'inventory', label: 'Food Stock & FEFO Batches', icon: Package },
          { id: 'safety', label: 'HACCP Food Safety & Temps', icon: ShieldCheck },
          { id: 'wastage', label: 'Wastage & Spoilage Log', icon: Trash2 },
          { id: 'reports', label: 'Operational Analytics', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as CanteenTab)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition flex items-center gap-1.5 shrink-0 ${
                isActive
                  ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metric Counters Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-[11px] text-slate-400 font-medium block">Orders Today</span>
              <div className="text-xl font-bold font-mono text-white mt-1">
                {dailyMetrics.totalOrdersPlaced}
              </div>
              <span className="text-[10px] text-emerald-400 mt-1 block">
                {dailyMetrics.totalOrdersCollected} collected
              </span>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-[11px] text-slate-400 font-medium block">Meals Served</span>
              <div className="text-xl font-bold font-mono text-white mt-1">
                {dailyMetrics.totalMealsServed}
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Across 3 Outlets</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-[11px] text-slate-400 font-medium block">Daily Revenue</span>
              <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                ${dailyMetrics.totalRevenue.toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">POS + Preorders</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-[11px] text-slate-400 font-medium block">Subscribed Plans</span>
              <div className="text-xl font-bold font-mono text-white mt-1">
                {dailyMetrics.activeMealPlanSubscribers}
              </div>
              <span className="text-[10px] text-emerald-400 mt-1 block">Active Student Passes</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-[11px] text-slate-400 font-medium block">Thermal Compliance</span>
              <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                {summary.temperatureComplianceRate}%
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">HACCP Cold & Hot Bar</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-[11px] text-slate-400 font-medium block">Waste Loss (Est.)</span>
              <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                ${summary.totalWastageLoss.toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-500 mt-1 block">Prep trim & overage</span>
            </div>
          </div>

          {/* Critical Alerts Banner (Low Stock + Expiring Batches + Allergens) */}
          {(lowStockAlerts.length > 0 || expiringBatches.length > 0) && (
            <div className="bg-amber-950/30 border border-amber-800/80 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <h4 className="font-bold text-amber-200">Operational Inventory Alerts Detected</h4>
                  <p className="text-amber-300/80 text-[11px] mt-0.5">
                    {lowStockAlerts.length} ingredients below minimum safety reorder point · {expiringBatches.length} batches expiring within 3 days.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('inventory')}
                className="px-3 py-1.5 bg-amber-800/60 hover:bg-amber-750 text-amber-100 rounded-lg font-semibold transition"
              >
                Review FEFO Batches
              </button>
            </div>
          )}

          {/* Two-Column Layout: Outlets & Kitchen Queue + Popular Items */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Outlets Status (6 cols) */}
            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Cafeteria Outlets Master</h3>
              <div className="space-y-3">
                {outlets.map((outlet) => (
                  <div key={outlet.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white text-sm">{outlet.name}</h4>
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                            {outlet.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{outlet.location}</p>
                      </div>
                      <span className="text-xs font-mono text-slate-400">{outlet.code}</span>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <span>Hours: {outlet.operatingHours}</span>
                      <span>·</span>
                      <span>Seating: {outlet.seatingCapacity}</span>
                      <span>·</span>
                      <span>Manager: {outlet.managerName}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Popular Items & Dietary Breakdown (6 cols) */}
            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Top Items Sold & Dietary Distribution</h3>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-400 block">Top Consumed Entrées</span>
                  {summary.popularItems.slice(0, 3).map((item) => (
                    <div key={item.foodItemId} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-800/80">
                      <span className="text-white font-medium">{item.itemName}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400">{item.portionsSold} portions</span>
                        <span className="font-mono text-emerald-400 font-bold">${item.totalRevenue.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <span className="text-xs font-semibold text-slate-400 block mb-2">Dietary Demands</span>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(summary.dietaryPreferencesBreakdown)
                      .filter(([, count]) => count > 0)
                      .map(([diet, count]) => (
                        <div key={diet} className="px-2.5 py-1 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-300">
                          <span className="text-slate-400">{diet.replace('_', ' ')}:</span>{' '}
                          <strong className="text-white font-mono">{count}</strong>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: POS COUNTER */}
      {activeTab === 'pos' && <CanteenPOSTerminal />}

      {/* Tab 3: PARENT & STUDENT PORTAL */}
      {activeTab === 'portal' && <MealOrderingPortal />}

      {/* Tab 4: KITCHEN KDS PREP BOARD */}
      {activeTab === 'kitchen' && <KitchenDisplaySystem />}

      {/* Tab 5: MENUS & RECIPES MASTER */}
      {activeTab === 'menu' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search catalog by name..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={() => setIsFoodItemModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Food Item</span>
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Item #</th>
                    <th className="py-3 px-4">Food Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Cost</th>
                    <th className="py-3 px-4">Calories</th>
                    <th className="py-3 px-4">Allergens</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {foodItems
                    .filter((item) =>
                      item.name.toLowerCase().includes(menuSearch.toLowerCase())
                    )
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-slate-850/50">
                        <td className="py-3 px-4 font-mono text-slate-400">{item.itemNumber}</td>
                        <td className="py-3 px-4 font-medium text-white">{item.name}</td>
                        <td className="py-3 px-4 text-slate-400">{item.categoryName}</td>
                        <td className="py-3 px-4 font-mono text-emerald-400 font-semibold">
                          ${item.basePrice.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-400">${item.costPrice.toFixed(2)}</td>
                        <td className="py-3 px-4 font-mono text-slate-300">{item.nutritionalInfo.calories} kcal</td>
                        <td className="py-3 px-4">
                          {item.allergens.length > 0 ? (
                            <span className="text-red-400 font-medium">{item.allergens.join(', ')}</span>
                          ) : (
                            <span className="text-emerald-500">None</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: MEAL PLANS & PREPAID WALLETS */}
      {activeTab === 'meal-plans' && (
        <div className="space-y-6">
          <div className="p-4 bg-amber-950/30 border border-amber-800/80 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-bold text-amber-200">Financial Integrity Architecture Audit Notice (Case B)</div>
              <p className="text-amber-300/80 leading-relaxed">
                Prepaid stored-value student wallet ledger is deferred pending an authoritative school-wide financial wallet service in FinanceService.
                Active Meal Plan subscriptions (non-monetary entitlement credits) and official invoicing through Finance remain authoritative.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Student & Staff Digital Wallets */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Digital Canteen Accounts</h3>
                <span className="text-xs text-amber-400 font-mono">Stored-value ledger: Deferred</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4">Beneficiary</th>
                        <th className="py-3 px-4">Stored Value</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {wallets.map((w) => (
                        <tr key={w.id} className="hover:bg-slate-850/50">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{w.beneficiaryName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{w.walletNumber}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-amber-400 text-xs">
                            Deferred
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-amber-950/60 border border-amber-800 text-amber-300">
                              DEFERRED
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => setTopUpTarget({ id: w.beneficiaryId, name: w.beneficiaryName })}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-medium transition"
                            >
                              Status Notice
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Active Meal Plan Subscriptions */}
            <div className="lg:col-span-5 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Active Meal Plan Passes</h3>
              <div className="space-y-3">
                {subscriptions.map((sub) => (
                  <div key={sub.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-white text-xs">{sub.mealPlanName}</h4>
                        <span className="text-[11px] text-slate-400">{sub.beneficiaryName} ({sub.beneficiaryIdentifier})</span>
                      </div>
                      <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                        {sub.remainingCredits} CREDITS
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex justify-between text-[11px] text-slate-400">
                      <span>Consumed: {sub.mealsConsumed} meals</span>
                      <span>Valid: {sub.startDate} to {sub.endDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: PREORDERS & COLLECTIONS QUEUE */}
      {activeTab === 'preorders' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Preorders & Collection Desk</h3>
            <button
              onClick={exportOrdersCSV}
              className="px-3 py-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-medium flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Orders CSV</span>
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Token</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Meal Period</th>
                    <th className="py-3 px-4">Pickup Window</th>
                    <th className="py-3 px-4">Items</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono text-slate-400">{ord.orderNumber}</td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400">{ord.verificationToken}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{ord.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{ord.customerIdentifier}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{ord.mealType}</td>
                      <td className="py-3 px-4 text-slate-400">{ord.pickupTimeWindow || 'Immediate'}</td>
                      <td className="py-3 px-4">
                        {ord.items.map((i) => `${i.quantity}x ${i.itemName}`).join(', ')}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-emerald-400">
                        ${ord.totalAmount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold border ${
                            ord.status === 'COLLECTED'
                              ? 'bg-slate-800 border-slate-700 text-slate-400'
                              : ord.status === 'READY_FOR_PICKUP'
                              ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                              : 'bg-amber-950 border-amber-800 text-amber-300'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 8: FOOD INVENTORY & FEFO BATCHES */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Food Inventory & First-Expired-First-Out Batches</h3>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                Authoritative Inventory Authority: InventoryService
              </span>
            </div>
            <div className="text-xs text-slate-400">
              Low Stock Alerts: <strong className="text-amber-400">{lowStockAlerts.length}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Master Inventory Levels */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">Ingredients & Dry Goods Stock</h4>
              <div className="divide-y divide-slate-800">
                {inventoryItems.map((item) => {
                  const isLow = item.currentStock <= item.reorderPoint;
                  return (
                    <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-white">{item.name}</div>
                        <div className="text-[11px] text-slate-500">
                          Min: {item.minimumSafetyStock} · Reorder at: {item.reorderPoint} {item.unitOfMeasure}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`font-mono font-bold ${isLow ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {item.currentStock} {item.unitOfMeasure}
                        </div>
                        {isLow && (
                          <span className="text-[10px] text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800">
                            REORDER REQUIRED
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* FEFO Batches with Expiry Dates */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-white text-xs uppercase tracking-wider">Active Received Batches (FEFO Expiry Queue)</h4>
              <div className="divide-y divide-slate-800">
                {inventoryBatches.map((batch) => (
                  <div key={batch.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{batch.itemName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        Batch: {batch.batchNumber} · Loc: {batch.storageLocation}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-slate-300">
                        {batch.quantityRemaining} / {batch.quantityReceived} {batch.unitOfMeasure}
                      </div>
                      <div
                        className={`text-[10px] font-mono mt-0.5 ${
                          batch.isNearingExpiry ? 'text-red-400 font-bold' : 'text-slate-400'
                        }`}
                      >
                        Expires: {batch.expiryDate} {batch.isNearingExpiry && '(!)'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 9: HACCP SAFETY & TEMPERATURE LOGS */}
      {activeTab === 'safety' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">HACCP Temperature & Food Safety Logs</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Regulated thermal checks across walk-in chillers, deep freezers, and steam service wells.
              </p>
            </div>
            <button
              onClick={() => setIsSafetyModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log New Temperature</span>
            </button>
          </div>

          {/* Institutional Food Safety Policy Thresholds (Boundary C) */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Institution-Configured Food Safety Thresholds
                </h4>
              </div>
              <span className="text-[11px] text-slate-400">
                Authorized by: {safetyThresholds.updatedBy}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs">
              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="text-[11px] text-slate-400">Passing Score Min</div>
                <div className="font-mono font-bold text-emerald-400 mt-0.5">
                  {safetyThresholds.passingScoreMinPercent}%
                </div>
              </div>
              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="text-[11px] text-slate-400">Chiller Zone</div>
                <div className="font-mono font-bold text-cyan-400 mt-0.5">
                  {safetyThresholds.chillerMinTempC}°C to {safetyThresholds.chillerMaxTempC}°C
                </div>
              </div>
              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="text-[11px] text-slate-400">Freezer Zone</div>
                <div className="font-mono font-bold text-blue-400 mt-0.5">
                  {safetyThresholds.freezerMinTempC}°C to {safetyThresholds.freezerMaxTempC}°C
                </div>
              </div>
              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                <div className="text-[11px] text-slate-400">Hot Holding Min</div>
                <div className="font-mono font-bold text-amber-400 mt-0.5">
                  ≥ {safetyThresholds.hotHoldingMinTempC}°C
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Log #</th>
                    <th className="py-3 px-4">Equipment Unit</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Measured Temp</th>
                    <th className="py-3 px-4">Target Range</th>
                    <th className="py-3 px-4">Compliance</th>
                    <th className="py-3 px-4">Inspector</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {tempLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono text-slate-400">{log.logNumber}</td>
                      <td className="py-3 px-4 font-semibold text-white">{log.equipmentName}</td>
                      <td className="py-3 px-4 text-slate-400">{log.location}</td>
                      <td className="py-3 px-4 font-mono font-bold text-white">{log.measuredTemperatureC}°C</td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {log.targetTempMinC}°C to {log.targetTempMaxC}°C
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                            log.isCompliant
                              ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                              : 'bg-red-950 border-red-800 text-red-300'
                          }`}
                        >
                          {log.isCompliant ? 'COMPLIANT' : 'OUT OF RANGE'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{log.recordedByStaffName}</td>
                      <td className="py-3 px-4 text-slate-400 font-mono">
                        {new Date(log.recordedAt).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 10: WASTAGE & SPOILAGE LOG */}
      {activeTab === 'wastage' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Food Wastage & Loss Audit Log</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Total recorded loss: <strong className="text-amber-400">${summary.totalWastageLoss.toFixed(2)}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={exportWastageCSV}
                className="px-3 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-medium flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={() => setIsWastageModalOpen(true)}
                className="px-3.5 py-2 bg-red-700 hover:bg-red-600 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Waste</span>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Record #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Food Item</th>
                    <th className="py-3 px-4">Quantity</th>
                    <th className="py-3 px-4">Est. Cost Loss</th>
                    <th className="py-3 px-4">Reason Category</th>
                    <th className="py-3 px-4">Preventative Action</th>
                    <th className="py-3 px-4">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {wastageRecords.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-850/50">
                      <td className="py-3 px-4 font-mono text-slate-400">{w.recordNumber}</td>
                      <td className="py-3 px-4 text-slate-300">{w.recordedDate}</td>
                      <td className="py-3 px-4 font-semibold text-white">{w.itemName}</td>
                      <td className="py-3 px-4 font-mono text-slate-300">
                        {w.quantityWasted} {w.unitOfMeasure}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-amber-400">
                        ${w.estimatedCostLoss.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-slate-300">{w.reason.replace(/_/g, ' ')}</td>
                      <td className="py-3 px-4 text-slate-400">{w.preventativeAction}</td>
                      <td className="py-3 px-4 text-slate-400">{w.recordedByStaffName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 11: OPERATIONAL ANALYTICS & REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Canteen Operations Summary Report</h3>
              <span className="text-xs text-slate-400">Period: {summary.periodStart} to {summary.periodEnd}</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block">Total Revenue</span>
                <span className="text-lg font-bold font-mono text-emerald-400 mt-1 block">
                  ${summary.totalRevenue.toFixed(2)}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block">Wallet Top-Ups</span>
                <span className="text-lg font-bold font-mono text-white mt-1 block">
                  ${summary.walletTopUpsTotal.toFixed(2)}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block">POS Counter Transactions</span>
                <span className="text-lg font-bold font-mono text-white mt-1 block">
                  {summary.posOrdersCount}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-slate-400 block">Preorders Fulfilled</span>
                <span className="text-lg font-bold font-mono text-white mt-1 block">
                  {summary.preordersCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <FoodItemModal
        isOpen={isFoodItemModalOpen}
        onClose={() => setIsFoodItemModalOpen(false)}
        onCreated={(newItem) => {
          setToastMessage(`Created new menu item: ${newItem.name} (#${newItem.itemNumber})`);
        }}
      />

      <SafetyLogModal
        isOpen={isSafetyModalOpen}
        onClose={() => setIsSafetyModalOpen(false)}
        onLogged={() => {
          setToastMessage('Appliance temperature logged to HACCP audit ledger.');
        }}
      />

      <WastageModal
        isOpen={isWastageModalOpen}
        onClose={() => setIsWastageModalOpen(false)}
        onRecorded={() => {
          setToastMessage('Food wastage record added to financial operations audit.');
        }}
      />

      {topUpTarget && (
        <WalletTopUpModal
          isOpen={true}
          beneficiaryId={topUpTarget.id}
          beneficiaryName={topUpTarget.name}
          onClose={() => setTopUpTarget(null)}
          onSuccess={(msg) => setToastMessage(msg)}
        />
      )}
    </div>
  );
};
