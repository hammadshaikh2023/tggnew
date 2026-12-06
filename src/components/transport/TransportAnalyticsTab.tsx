import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  PieChart,
  BarChart3,
  Bus,
  AlertOctagon,
  FileSpreadsheet,
  CheckCircle2,
  Calendar,
  Layers,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  ShieldAlert,
  Fuel,
} from 'lucide-react';
import {
  RouteCostAnalytics,
  FleetUtilizationItem,
  VehicleContract,
  TransportOperationalCost,
  TransportDataQualityIssue,
} from '../../types/transportPhase13D';
import { transportFinanceMaintenanceService } from '../../services/transport/transportFinanceMaintenanceService';
import { transportService } from '../../services/transport/transportService';
import { authService } from '../../services/auth/authService';
import { MoneyUtil } from '../../utils/money';

export const TransportAnalyticsTab: React.FC = () => {
  const currentSession = authService.getSession();

  const [activeSection, setActiveSection] = useState<'routes' | 'fleet' | 'contracts_costs' | 'data_quality'>('routes');

  const [routeAnalytics, setRouteAnalytics] = useState<RouteCostAnalytics[]>([]);
  const [fleetUtilization, setFleetUtilization] = useState<FleetUtilizationItem[]>([]);
  const [contracts, setContracts] = useState<VehicleContract[]>([]);
  const [operationalCosts, setOperationalCosts] = useState<TransportOperationalCost[]>([]);
  const [qualityIssues, setQualityIssues] = useState<TransportDataQualityIssue[]>([]);
  const [financialSummary, setFinancialSummary] = useState<any>(null);

  // Modals
  const [showLogCostModal, setShowLogCostModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);

  // Form states
  const [costForm, setCostForm] = useState({
    vehicleId: '',
    routeId: '',
    category: 'FUEL_ALLOWANCE' as TransportOperationalCost['category'],
    amount: 320,
    date: new Date().toISOString().split('T')[0],
    description: '',
    currency: 'AED',
    invoiceReference: '',
  });

  const [contractForm, setContractForm] = useState({
    fleetNumber: 'BUS-108-EXT',
    contractorName: 'Al-Ain Luxury Transport LLC',
    contractNumber: 'CONT-2026-TRN-09',
    monthlyRate: 8500,
    perTripRate: 150,
    startDate: '2026-09-01',
    endDate: '2027-06-30',
  });

  const vehicles = transportService.getAllVehicles();
  const routes = transportService.getAllRoutes();

  const loadData = () => {
    setRouteAnalytics(transportFinanceMaintenanceService.getRouteCostAnalytics());
    setFleetUtilization(transportFinanceMaintenanceService.getFleetUtilizationAnalytics());
    setContracts(transportFinanceMaintenanceService.getAllContracts());
    setOperationalCosts(transportFinanceMaintenanceService.getAllOperationalCosts());
    setQualityIssues(transportFinanceMaintenanceService.runDataQualityAudit());
    setFinancialSummary(transportFinanceMaintenanceService.getTransportFinancialSummary());
  };

  useEffect(() => {
    loadData();
    const unsub = transportFinanceMaintenanceService.subscribe(loadData);
    return unsub;
  }, []);

  const handleLogCost = (e: React.FormEvent) => {
    e.preventDefault();
    transportFinanceMaintenanceService.recordOperationalCost(
      {
        organizationId: currentSession?.organizationId || 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        vehicleId: costForm.vehicleId || undefined,
        routeId: costForm.routeId || undefined,
        category: costForm.category,
        amountMinor: costForm.amount * 100,
        currency: costForm.currency,
        date: costForm.date,
        description: costForm.description,
        invoiceRef: costForm.invoiceReference || undefined,
      },
      currentSession
    );

    setShowLogCostModal(false);
    setCostForm({
      vehicleId: '',
      routeId: '',
      category: 'FUEL_ALLOWANCE',
      amount: 320,
      date: new Date().toISOString().split('T')[0],
      description: '',
      currency: 'AED',
      invoiceReference: '',
    });
  };

  const handleCreateContract = (e: React.FormEvent) => {
    e.preventDefault();
    transportFinanceMaintenanceService.createContract(
      {
        organizationId: currentSession?.organizationId || 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        contractorName: contractForm.contractorName,
        contactPerson: 'Fleet Operations Lead',
        phone: '+971 4 333 4455',
        email: 'contracts@transport-provider.ae',
        vehicleId: 'veh_leased_temp',
        vehicleRegistration: 'DXB-L-88219',
        fleetNumber: contractForm.fleetNumber,
        startDate: contractForm.startDate,
        endDate: contractForm.endDate,
        rateType: 'MONTHLY',
        rateAmountMinor: contractForm.monthlyRate * 100,
        currency: 'AED',
        serviceScope: 'Dedicated student commuter bus lease with RTA certified driver.',
        status: 'ACTIVE',
        documents: [],
        notes: `Agreement Ref: ${contractForm.contractNumber}. Overtime rate: AED ${contractForm.perTripRate}/trip.`,
      },
      currentSession
    );

    setShowContractModal(false);
  };

  const netTransportVariance =
    (financialSummary?.totalBilledMinor || 0) - (financialSummary?.totalOperationalCostsMinor || 0);

  return (
    <div className="space-y-6" id="transport-analytics-tab-root">
      {/* Top Banner & KPI Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-blue-50 text-blue-700">
                <BarChart3 className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Route Cost Intelligence, Fleet Economics & Compliance Audits
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Cross-reconciliation between Phase 12 fee billing and actual fleet expenditure (maintenance, contractors,
              fuel), per-student route economics, and vehicle replacement triggers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowContractModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              New Contractor Agreement
            </button>
            <button
              onClick={() => setShowLogCostModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Log Operational Cost
            </button>
          </div>
        </div>

        {/* Financial KPI Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Transport Revenue Billed</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {MoneyUtil.format(financialSummary?.totalBilledMinor || 0, 'AED')}
            </div>
            <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">
              {MoneyUtil.format(financialSummary?.totalCollectedMinor || 0, 'AED')} Collected
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Fleet Operating Cost</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {MoneyUtil.format(financialSummary?.totalOperationalCostsMinor || 0, 'AED')}
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">
              Maintenance, Contractor & Fuel
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Net Transport Margin</span>
            <div className={`text-2xl font-bold mt-0.5 ${netTransportVariance >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              {MoneyUtil.format(netTransportVariance, 'AED')}
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">
              {netTransportVariance >= 0 ? 'Cost-positive operations' : 'Subsidy required'}
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Commuters</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {financialSummary?.activeStudentsWithTransport || 0} Students
            </div>
            <span className="text-[11px] text-blue-700 font-medium mt-1 inline-block">
              Across {routeAnalytics.length} Bus Routes
            </span>
          </div>
        </div>
      </div>

      {/* Section Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          onClick={() => setActiveSection('routes')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSection === 'routes'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Route Costing & Profitability ({routeAnalytics.length})
        </button>
        <button
          onClick={() => setActiveSection('fleet')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSection === 'fleet'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Fleet Age & Replacement Triggers ({fleetUtilization.length})
        </button>
        <button
          onClick={() => setActiveSection('contracts_costs')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            activeSection === 'contracts_costs'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Contractors & Expenses ({operationalCosts.length})
        </button>
        <button
          onClick={() => setActiveSection('data_quality')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeSection === 'data_quality'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          Compliance & Data Audit
          {qualityIssues.length > 0 && (
            <span className="w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px]">
              {qualityIssues.length}
            </span>
          )}
        </button>
      </div>

      {/* SECTION 1: ROUTE COSTING TABLE */}
      {activeSection === 'routes' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
              Per-Route Profitability & Cost Breakdown
            </span>
            <span className="text-xs text-slate-500">Calculated in integer minor units from actual invoices & work orders</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Route</th>
                  <th className="py-3 px-3.5">Students</th>
                  <th className="py-3 px-3.5">Operational Cost</th>
                  <th className="py-3 px-3.5">Fee Revenue Billed</th>
                  <th className="py-3 px-3.5">Fee Revenue Collected</th>
                  <th className="py-3 px-3.5">Cost / Student</th>
                  <th className="py-3 px-3.5">Cost / Trip</th>
                  <th className="py-3 px-3.5 text-right">Net Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routeAnalytics.map((route) => {
                  const net = route.feeRevenueBilledMinor - route.totalOperationalCostMinor;
                  return (
                    <tr key={route.routeId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-slate-900">{route.routeName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{route.routeCode}</div>
                      </td>
                      <td className="py-3 px-3.5 font-semibold text-slate-800">
                        {route.activeStudents} Active
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-bold text-slate-900">
                          {MoneyUtil.format(route.totalOperationalCostMinor, route.currency)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Maint: {MoneyUtil.format(route.maintenanceCostMinor, route.currency)} | Cont:{' '}
                          {MoneyUtil.format(route.contractorCostMinor, route.currency)}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 font-bold text-slate-900">
                        {MoneyUtil.format(route.feeRevenueBilledMinor, route.currency)}
                      </td>
                      <td className="py-3 px-3.5 font-semibold text-emerald-700">
                        {MoneyUtil.format(route.feeRevenueCollectedMinor, route.currency)}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-700">
                        {MoneyUtil.format(route.operationalCostPerStudentMinor, route.currency)} / mo
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-700">
                        {MoneyUtil.format(route.costPerTripMinor, route.currency)}
                      </td>
                      <td className="py-3 px-3.5 text-right">
                        <span
                          className={`font-bold inline-flex items-center gap-1 ${
                            net >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {net >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                          {MoneyUtil.format(net, route.currency)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 2: FLEET UTILIZATION & REPLACEMENT TRIGGERS */}
      {activeSection === 'fleet' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                Fleet Economics & Lifecycle Replacement Intelligence
              </span>
              <span className="text-xs text-slate-500">Auto-evaluates cumulative maintenance vs baseline replacement thresholds</span>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Vehicle</th>
                  <th className="py-3 px-3.5">Ownership</th>
                  <th className="py-3 px-3.5">Trips / Hours</th>
                  <th className="py-3 px-3.5">Total Maintenance Spend</th>
                  <th className="py-3 px-3.5">Status</th>
                  <th className="py-3 px-3.5">Replacement Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fleetUtilization.map((veh) => (
                  <tr key={veh.vehicleId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3.5">
                      <div className="font-bold text-slate-900">{veh.fleetNumber}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{veh.registrationNumber}</div>
                    </td>
                    <td className="py-3 px-3.5 font-semibold text-slate-700">{veh.ownershipType}</td>
                    <td className="py-3 px-3.5 text-slate-800">
                      <div>{veh.totalTripsRun} Trips Completed</div>
                      <div className="text-[10px] text-slate-400">{veh.estimatedOperatingHours} Operating Hours</div>
                    </td>
                    <td className="py-3 px-3.5">
                      <div className="font-bold text-slate-900">
                        {MoneyUtil.format(veh.totalMaintenanceCostMinor, 'AED')}
                      </div>
                      <div className="text-[10px] text-slate-400">Last Service: {veh.lastServiceDate || 'N/A'}</div>
                    </td>
                    <td className="py-3 px-3.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          veh.isSafetyHeld
                            ? 'bg-rose-100 text-rose-800'
                            : veh.status === 'AVAILABLE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {veh.status}
                      </span>
                    </td>
                    <td className="py-3 px-3.5">
                      {veh.replacementReviewSuggested ? (
                        <div className="p-2 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] space-y-0.5">
                          <span className="font-bold block flex items-center gap-1 text-amber-700">
                            <AlertOctagon className="w-3.5 h-3.5" /> Replacement Review Triggered
                          </span>
                          {veh.replacementReviewReasons.map((r, i) => (
                            <div key={i} className="text-[10px] text-slate-600">• {r}</div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Healthy Asset Lifecycle
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: CONTRACTORS & EXPENSES */}
      {activeSection === 'contracts_costs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contracts */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Contractor Leases & Outsourced Fleet</h3>
              <span className="text-slate-400 text-[11px]">{contracts.length} Registered Agreements</span>
            </div>

            {contracts.map((con) => (
              <div key={con.id} className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-sm">{con.fleetNumber}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    {con.status}
                  </span>
                </div>
                <div className="text-slate-700 font-medium">{con.contractorName}</div>
                <div className="text-slate-500 font-mono text-[11px]">Agreement: {con.contractNumber}</div>

                <div className="pt-2 border-t border-slate-200 flex justify-between text-slate-700">
                  <span>Rate: <strong>{MoneyUtil.format(con.rateAmountMinor, 'AED')} / {con.rateType}</strong></span>
                  <span className="text-slate-500">Fleet: <strong>{con.fleetNumber}</strong></span>
                </div>
                <div className="text-[10px] text-slate-500">
                  Scope: {con.serviceScope}
                </div>
                <div className="text-[10px] text-slate-400">
                  Validity: {con.startDate} to {con.endDate}
                </div>
              </div>
            ))}
          </div>

          {/* Operational Expense Register */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Operational Expense Register</h3>
              <span className="text-slate-400 text-[11px]">{operationalCosts.length} Entries</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold uppercase">
                  <tr>
                    <th className="py-2 px-2.5">Category</th>
                    <th className="py-2 px-2.5">Date</th>
                    <th className="py-2 px-2.5">Details</th>
                    <th className="py-2 px-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {operationalCosts.map((cost) => (
                    <tr key={cost.id}>
                      <td className="py-2 px-2.5">
                        <span className="font-bold text-slate-800">{cost.category}</span>
                      </td>
                      <td className="py-2 px-2.5 text-slate-500">{cost.date}</td>
                      <td className="py-2 px-2.5 text-slate-700 max-w-xs truncate">{cost.description}</td>
                      <td className="py-2 px-2.5 text-right font-bold text-slate-900">
                        {MoneyUtil.format(cost.amountMinor, cost.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: DATA QUALITY & COMPLIANCE ISSUES */}
      {activeSection === 'data_quality' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Transport Data Quality & Cross-Module Compliance Engine
              </h3>
              <p className="text-slate-500 text-xs mt-0.5">
                Continuously audits integrity across vehicle safety holds, missing billing policies, and expired permits.
              </p>
            </div>
            <button
              onClick={() => setQualityIssues(transportFinanceMaintenanceService.runDataQualityAudit())}
              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold hover:bg-black cursor-pointer"
            >
              Re-scan Database
            </button>
          </div>

          {qualityIssues.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-lg">
              No data quality or compliance anomalies detected. Full data integrity verified across all transport entities.
            </div>
          ) : (
            <div className="space-y-3">
              {qualityIssues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    issue.severity === 'CRITICAL'
                      ? 'bg-rose-50/70 border-rose-200'
                      : issue.severity === 'HIGH'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          issue.severity === 'CRITICAL'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-600 text-white'
                        }`}
                      >
                        {issue.severity}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">{issue.title}</span>
                      <span className="text-slate-400 font-mono text-[11px]">({issue.category})</span>
                    </div>
                    <p className="text-slate-700">{issue.description}</p>
                    <div className="text-slate-500 font-semibold text-[11px]">
                      Recommended Remediation: <span className="text-slate-900">{issue.suggestedAction}</span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <span className="text-[10px] text-slate-400 block mb-1">Entity: {issue.entityIdentifier}</span>
                    <button className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded font-semibold text-xs shadow-xs cursor-pointer">
                      Fix Issue
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LOG OPERATIONAL COST MODAL */}
      {showLogCostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Record Operational Transport Expense</h3>
              <button onClick={() => setShowLogCostModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleLogCost} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expense Category</label>
                  <select
                    value={costForm.category}
                    onChange={(e) => setCostForm({ ...costForm, category: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="FUEL">Diesel / Fuel Refill</option>
                    <option value="TOLL_SALIK">Salik & Highway Tolls</option>
                    <option value="CONTRACTOR">Third-Party Contractor Fee</option>
                    <option value="CLEANING_DISINFECTION">Cabin Disinfection & Cleaning</option>
                    <option value="RTA_PERMITS">RTA Commercial Permits</option>
                    <option value="OTHER">Other Expense</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (AED)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={costForm.amount}
                    onChange={(e) => setCostForm({ ...costForm, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Link to Vehicle (Optional)</label>
                  <select
                    value={costForm.vehicleId}
                    onChange={(e) => setCostForm({ ...costForm, vehicleId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="">None / Campus Wide</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.fleetNumber} ({v.registrationNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Link to Route (Optional)</label>
                  <select
                    value={costForm.routeId}
                    onChange={(e) => setCostForm({ ...costForm, routeId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="">None / Fleet Wide</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.routeName} ({r.routeCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description / Bill Memo</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekly diesel top-up at ADNOC Service Station #402"
                  value={costForm.description}
                  onChange={(e) => setCostForm({ ...costForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLogCostModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW CONTRACTOR AGREEMENT MODAL */}
      {showContractModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Register Third-Party Contractor Agreement</h3>
              <button onClick={() => setShowContractModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateContract} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contractor Transport Operator</label>
                <input
                  type="text"
                  required
                  value={contractForm.contractorName}
                  onChange={(e) => setContractForm({ ...contractForm, contractorName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fleet Identifier</label>
                  <input
                    type="text"
                    required
                    value={contractForm.fleetNumber}
                    onChange={(e) => setContractForm({ ...contractForm, fleetNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contract Reference #</label>
                  <input
                    type="text"
                    required
                    value={contractForm.contractNumber}
                    onChange={(e) => setContractForm({ ...contractForm, contractNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Monthly Lease Rate (AED)</label>
                  <input
                    type="number"
                    required
                    value={contractForm.monthlyRate}
                    onChange={(e) => setContractForm({ ...contractForm, monthlyRate: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Per-Trip Rate (AED)</label>
                  <input
                    type="number"
                    required
                    value={contractForm.perTripRate}
                    onChange={(e) => setContractForm({ ...contractForm, perTripRate: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowContractModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Register Contract
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
