import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Tag,
  Receipt,
  Percent,
  Calendar,
  Layers,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { TransportFeePolicy, StudentTransportFeeSummary } from '../../types/transportPhase13D';
import { transportFinanceMaintenanceService } from '../../services/transport/transportFinanceMaintenanceService';
import { studentTransportService } from '../../services/transport/studentTransportService';
import { transportService } from '../../services/transport/transportService';
import { authService } from '../../services/auth/authService';
import { MoneyUtil } from '../../utils/money';

export const TransportFeesTab: React.FC = () => {
  const currentSession = authService.getSession();
  const [policies, setPolicies] = useState<TransportFeePolicy[]>([]);
  const [selectedPolicy, setSelectedPolicy] = useState<TransportFeePolicy | null>(null);
  const [filterCampus, setFilterCampus] = useState<string>('all');
  const [filterPlanType, setFilterPlanType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Fee Calculator State
  const [calculatorStudentId, setCalculatorStudentId] = useState<string>('stu_001');
  const [feeSummary, setFeeSummary] = useState<StudentTransportFeeSummary | null>(null);

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [modalForm, setModalForm] = useState({
    name: '',
    code: '',
    campusId: 'campus_tgg_main',
    routeId: '',
    transportPlanType: 'ROUND_TRIP' as 'ROUND_TRIP' | 'PICKUP_ONLY' | 'DROPOFF_ONLY' | 'ALL',
    billingFrequency: 'monthly' as 'monthly' | 'termly' | 'annual' | 'one_time',
    baseAmount: 450,
    currency: 'AED',
    discountEligible: true,
    concessionPercentage: 10,
    prorataRule: 'exact_days' as 'exact_days' | 'half_month' | 'full_month',
    refundableDeposit: 0,
    description: '',
  });

  const routes = transportService.getAllRoutes();
  const studentsWithPlans = studentTransportService.getAllPlans();

  const loadData = () => {
    const campusId = filterCampus === 'all' ? undefined : filterCampus;
    const list = transportFinanceMaintenanceService.getAllFeePolicies(campusId);
    setPolicies(list);

    if (calculatorStudentId) {
      const summary = transportFinanceMaintenanceService.calculateStudentTransportFee(calculatorStudentId);
      setFeeSummary(summary);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = transportFinanceMaintenanceService.subscribe(loadData);
    return unsub;
  }, [filterCampus, calculatorStudentId]);

  const filteredPolicies = policies.filter((p) => {
    if (filterCampus !== 'all' && p.campusId && p.campusId !== filterCampus) return false;
    if (filterPlanType !== 'all' && p.transportPlanType !== filterPlanType) return false;
    if (
      searchQuery &&
      !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !p.code.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleCreatePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalForm.name || !modalForm.code) return;

    transportFinanceMaintenanceService.createFeePolicy(
      {
        organizationId: currentSession?.organizationId || 'org_the_great_garden',
        campusId: modalForm.campusId,
        campusName: modalForm.campusId === 'campus_tgg_main' ? 'Main Campus (Abu Dhabi)' : 'Dubai North Campus',
        academicYearId: 'ay_2026_2027',
        feeTypeId: 'ft_transport_monthly',
        feeTypeName: 'School Commuter Transport Fee',
        name: modalForm.name,
        code: modalForm.code.toUpperCase(),
        description: modalForm.description,
        routeId: modalForm.routeId || undefined,
        routeName: modalForm.routeId ? 'Assigned Route' : undefined,
        transportPlanType: modalForm.transportPlanType as any,
        billingFrequency: modalForm.billingFrequency as any,
        baseAmountMinor: modalForm.baseAmount * 100,
        currency: modalForm.currency,
        isMandatory: false,
        prorationPolicy: (modalForm.prorataRule === 'calendar_day' || modalForm.prorataRule === 'working_day' ? modalForm.prorataRule : 'calendar_day') as any,
        discountEligible: modalForm.discountEligible,
        status: 'ACTIVE',
        effectiveFrom: new Date().toISOString().split('T')[0],
        createdById: currentSession?.userId || 'usr_mgr',
        createdByName: currentSession?.fullName || 'Transport Director',
      },
      currentSession
    );

    setShowCreateModal(false);
    setModalForm({
      name: '',
      code: '',
      campusId: 'campus_tgg_main',
      routeId: '',
      transportPlanType: 'ROUND_TRIP',
      billingFrequency: 'monthly',
      baseAmount: 450,
      currency: 'AED',
      discountEligible: true,
      concessionPercentage: 10,
      prorataRule: 'exact_days',
      refundableDeposit: 0,
      description: '',
    });
  };

  const handleTogglePolicyStatus = (policy: TransportFeePolicy) => {
    const nextStatus = policy.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    transportFinanceMaintenanceService.updateFeePolicy(policy.id, { status: nextStatus }, currentSession);
  };

  return (
    <div className="space-y-6" id="transport-fees-tab-root">
      {/* Top Banner & KPI Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <Receipt className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Transport Fee Policies & Billing Integration
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Canonical transport fee schedules, zone pricing policies, sibling concessions, and direct bridge
              to Phase 12 School Invoicing with integer minor precision.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
              id="btn-create-fee-policy"
            >
              <Plus className="w-4 h-4" />
              New Fee Policy
            </button>
          </div>
        </div>

        {/* Metric Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Policies</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {policies.filter((p) => p.status === 'ACTIVE').length}
            </div>
            <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">Across all campuses</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Default Monthly Base</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">450 AED</div>
            <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">Standard Round Trip</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sibling Concession</span>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">10% Off</div>
            <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">Applied automatically</span>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/60">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Finance Bridge Status</span>
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-base mt-1">
              <CheckCircle2 className="w-4 h-4" />
              Phase 12 Unified
            </div>
            <span className="text-[11px] text-slate-500 font-medium mt-0.5 inline-block">Single Invoice Stream</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Policy Catalog + Live Fee Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Policies List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search fee policies by name or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={filterCampus}
                  onChange={(e) => setFilterCampus(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-hidden"
                >
                  <option value="all">All Campuses</option>
                  <option value="campus_tgg_main">Main Campus</option>
                  <option value="campus_tgg_junior">Junior Campus</option>
                </select>

                <select
                  value={filterPlanType}
                  onChange={(e) => setFilterPlanType(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-hidden"
                >
                  <option value="all">All Plan Types</option>
                  <option value="ROUND_TRIP">Round Trip</option>
                  <option value="PICKUP_ONLY">Pickup Only</option>
                  <option value="DROPOFF_ONLY">Dropoff Only</option>
                </select>
              </div>
            </div>

            {/* Policies Table */}
            <div className="overflow-x-auto border border-slate-100 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="py-3 px-3.5">Policy Details</th>
                    <th className="py-3 px-3.5">Scope</th>
                    <th className="py-3 px-3.5">Frequency</th>
                    <th className="py-3 px-3.5">Rate</th>
                    <th className="py-3 px-3.5">Concessions</th>
                    <th className="py-3 px-3.5">Status</th>
                    <th className="py-3 px-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPolicies.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No transport fee policies found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredPolicies.map((policy) => {
                      const isSelected = selectedPolicy?.id === policy.id;
                      return (
                        <tr
                          key={policy.id}
                          onClick={() => setSelectedPolicy(policy)}
                          className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                            isSelected ? 'bg-emerald-50/40' : ''
                          }`}
                        >
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-slate-900">{policy.name}</div>
                            <div className="text-xs text-slate-500 font-mono">{policy.code}</div>
                          </td>
                          <td className="py-3 px-3.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                              {policy.routeId ? 'Route Specific' : 'Campus Default'}
                            </span>
                            <div className="text-[11px] text-slate-500 mt-0.5">{policy.transportPlanType}</div>
                          </td>
                          <td className="py-3 px-3.5 capitalize text-slate-700 text-xs font-medium">
                            {policy.billingFrequency}
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-bold text-slate-900">
                              {MoneyUtil.format(policy.baseAmountMinor, policy.currency)}
                            </div>
                            <div className="text-[10px] text-slate-400">Prorata: {policy.prorataRule}</div>
                          </td>
                          <td className="py-3 px-3.5">
                            {policy.discountEligible ? (
                              <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium">
                                <Percent className="w-3 h-3" />
                                {policy.concessionPercentage || 10}% Sibling
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">None</span>
                            )}
                          </td>
                          <td className="py-3 px-3.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTogglePolicyStatus(policy);
                              }}
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold cursor-pointer ${
                                policy.status === 'ACTIVE'
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                              }`}
                            >
                              {policy.status}
                            </button>
                          </td>
                          <td className="py-3 px-3.5 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPolicy(policy);
                              }}
                              className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Policy Detail Inspection Drawer if selected */}
          {selectedPolicy && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedPolicy.name}</h3>
                  <p className="text-xs text-slate-500 font-mono">{selectedPolicy.id} • Version {selectedPolicy.version}</p>
                </div>
                <button
                  onClick={() => setSelectedPolicy(null)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4 text-xs">
                <div>
                  <span className="text-slate-500 block font-medium">Base Amount</span>
                  <span className="text-sm font-bold text-slate-900">
                    {MoneyUtil.format(selectedPolicy.baseAmountMinor, selectedPolicy.currency)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block font-medium">Plan Coverage</span>
                  <span className="font-semibold text-slate-800">{selectedPolicy.transportPlanType}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-medium">Billing Frequency</span>
                  <span className="font-semibold text-slate-800 capitalize">{selectedPolicy.billingFrequency}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-medium">Finance Fee Type Code</span>
                  <span className="font-mono text-slate-800 font-semibold">{selectedPolicy.feeTypeId}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-medium">Prorata Adjustment</span>
                  <span className="font-semibold text-slate-800">{selectedPolicy.prorataRule}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-medium">Refundable Deposit</span>
                  <span className="font-semibold text-slate-800">
                    {MoneyUtil.format(selectedPolicy.refundableDepositMinor || 0, selectedPolicy.currency)}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Effective From: {selectedPolicy.effectiveFrom}</span>
                <span>Configured by: {selectedPolicy.createdByName || 'System'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Live Student Fee Calculator & Line Item Inspector */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <span className="p-1.5 rounded-md bg-emerald-100 text-emerald-800">
                <DollarSign className="w-4 h-4" />
              </span>
              <h3 className="font-bold text-slate-900 text-sm">Student Fee Simulation</h3>
            </div>

            <p className="text-xs text-slate-500 mt-2">
              Select an actively enrolled transport student to preview how fee policies resolve and compile into Phase 12 invoice line items.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Transport Student</label>
              <select
                value={calculatorStudentId}
                onChange={(e) => setCalculatorStudentId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
              >
                {studentsWithPlans.map((plan) => (
                  <option key={plan.id} value={plan.studentId}>
                    {plan.studentName} ({plan.studentAdmissionNumber}) — {plan.transportType}
                  </option>
                ))}
              </select>
            </div>

            {feeSummary ? (
              <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200/80 space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Matching Policy:</span>
                  <span className="font-semibold text-slate-900 text-right">{feeSummary.policyName}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Route Assignment:</span>
                  <span className="font-medium text-slate-800">{feeSummary.routeName}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Service Plan Type:</span>
                  <span className="font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded text-[11px]">
                    {feeSummary.transportPlanType}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200/60 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">Base Fare ({feeSummary.billingFrequency}):</span>
                    <span className="font-semibold text-slate-900">
                      {MoneyUtil.format(feeSummary.baseAmountMinor, feeSummary.currency)}
                    </span>
                  </div>

                  {feeSummary.discountDeductionMinor > 0 && (
                    <div className="flex justify-between items-center text-emerald-700">
                      <span>Sibling Discount (10%):</span>
                      <span className="font-semibold">
                        -{MoneyUtil.format(feeSummary.discountDeductionMinor, feeSummary.currency)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-2 border-t border-slate-200 font-bold text-sm text-slate-900">
                    <span>Net Charge:</span>
                    <span className="text-emerald-700">
                      {MoneyUtil.format(feeSummary.netPlannedAmountMinor, feeSummary.currency)}
                    </span>
                  </div>
                </div>

                {/* Phase 12 Link Status */}
                <div className="mt-3 pt-3 border-t border-slate-200 text-[11px]">
                  <span className="text-slate-500 block mb-1 font-semibold uppercase tracking-wider">Phase 12 Invoicing Sync</span>
                  {feeSummary.latestInvoiceNumber ? (
                    <div className="p-2 rounded bg-emerald-50 border border-emerald-200/60 flex items-center justify-between text-emerald-800 font-medium">
                      <span>Invoice #{feeSummary.latestInvoiceNumber}</span>
                      <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 bg-emerald-200 rounded">
                        {feeSummary.latestInvoiceStatus}
                      </span>
                    </div>
                  ) : (
                    <div className="p-2 rounded bg-amber-50 border border-amber-200/60 text-amber-800">
                      Ready for next billing cycle run.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 p-4 text-center text-slate-400 bg-slate-50 rounded-lg text-xs">
                No active transport allocation found for this student.
              </div>
            )}
          </div>

          {/* Policy Rules & Compliance Callout */}
          <div className="bg-slate-900 text-white rounded-xl p-5 shadow-xs space-y-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              Direct Finance Bridge Architecture
            </div>
            <p className="text-slate-300 leading-relaxed">
              Transport fees are emitted directly into the canonical School Invoicing engine as{' '}
              <code className="bg-slate-800 px-1.5 py-0.5 rounded text-emerald-300 font-mono">InvoiceLineItem</code> entries.
              There is no duplicate billing ledger or out-of-sync payment gateway.
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-400">
              <li>Guaranteed integer minor unit calculations (MoneyUtil).</li>
              <li>Strict multi-tenant organization & campus isolation.</li>
              <li>Automated sibling & concession policy detection.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Create Policy Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Create Transport Fee Policy</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePolicy} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Policy Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Zone A - Standard Commute"
                  value={modalForm.name}
                  onChange={(e) => setModalForm({ ...modalForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Policy Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TFP-ZONE-A"
                    value={modalForm.code}
                    onChange={(e) => setModalForm({ ...modalForm, code: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Campus</label>
                  <select
                    value={modalForm.campusId}
                    onChange={(e) => setModalForm({ ...modalForm, campusId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="campus_tgg_main">Main Campus</option>
                    <option value="campus_tgg_junior">Junior Campus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Plan Type</label>
                  <select
                    value={modalForm.transportPlanType}
                    onChange={(e) => setModalForm({ ...modalForm, transportPlanType: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="ROUND_TRIP">Full Round Trip</option>
                    <option value="PICKUP_ONLY">Pickup Only</option>
                    <option value="DROPOFF_ONLY">Dropoff Only</option>
                    <option value="ALL">All Trip Types</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Frequency</label>
                  <select
                    value={modalForm.billingFrequency}
                    onChange={(e) => setModalForm({ ...modalForm, billingFrequency: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="termly">Termly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Base Amount (AED)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={modalForm.baseAmount}
                    onChange={(e) => setModalForm({ ...modalForm, baseAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Route Assignment</label>
                  <select
                    value={modalForm.routeId}
                    onChange={(e) => setModalForm({ ...modalForm, routeId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  >
                    <option value="">Campus Wide (All Routes)</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.routeName} ({r.routeCode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="chk-discount"
                  checked={modalForm.discountEligible}
                  onChange={(e) => setModalForm({ ...modalForm, discountEligible: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="chk-discount" className="font-semibold text-slate-700 cursor-pointer">
                  Eligible for Sibling / Concession Discount (10%)
                </label>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Policy Description</label>
                <textarea
                  rows={2}
                  value={modalForm.description}
                  onChange={(e) => setModalForm({ ...modalForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden"
                  placeholder="Notes on geographic limits, zone tiers, etc."
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold shadow-xs cursor-pointer"
                >
                  Save Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
