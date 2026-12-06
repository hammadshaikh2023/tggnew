import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Check,
  X,
  Sparkles,
  DollarSign,
  Layers,
  Calendar,
  Tag,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Shield,
  FileText,
  Plus,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { subscriptionService } from '../../../services/saas/subscriptionService';
import { schoolService } from '../../../services/saas/schoolService';
import { PlanEntitlements, SubscriptionTier, SubscriptionPlan } from '../../../types/saas';
import { authService } from '../../../services/auth/authService';

interface SubscriptionsViewProps {
  initialSubTab?: 'plans' | 'features' | 'active' | 'trials' | 'invoices' | 'payments' | 'coupons';
}

export const SubscriptionsView: React.FC<SubscriptionsViewProps> = ({ initialSubTab = 'plans' }) => {
  const [activeTab, setActiveTab] = useState<string>(initialSubTab);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(subscriptionService.getPlans());
  const [subscriptions, setSubscriptions] = useState(subscriptionService.getSubscriptions());
  const [invoices, setInvoices] = useState(subscriptionService.getInvoices());
  const [payments, setPayments] = useState(subscriptionService.getPayments());
  const [coupons, setCoupons] = useState(subscriptionService.getCoupons());
  const [schools, setSchools] = useState(schoolService.getAll());

  // Upgrade School Modal
  const [upgradeSchoolId, setUpgradeSchoolId] = useState<string>('');
  const [upgradeTier, setUpgradeTier] = useState<SubscriptionTier>('premium');
  const [upgradeCycle, setUpgradeCycle] = useState<'monthly' | 'annually'>('annually');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  // New Coupon Modal
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [couponData, setCouponData] = useState({
    code: '',
    description: '',
    discountPercent: 20,
    validUntil: '2026-12-31',
    maxRedemptions: 50,
  });

  useEffect(() => {
    return subscriptionService.subscribe(() => {
      setPlans([...subscriptionService.getPlans()]);
      setSubscriptions([...subscriptionService.getSubscriptions()]);
      setInvoices([...subscriptionService.getInvoices()]);
      setPayments([...subscriptionService.getPayments()]);
      setCoupons([...subscriptionService.getCoupons()]);
    });
  }, []);

  const handleToggleEntitlement = (planId: string, featureKey: keyof PlanEntitlements) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return;
    const currentSession = authService.getSession();
    const currentVal = plan.entitlements[featureKey];
    subscriptionService.updatePlanEntitlements(
      planId,
      { [featureKey]: !currentVal },
      currentSession
    );
  };

  const handleExecuteUpgrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!upgradeSchoolId) return;
    const currentSession = authService.getSession();
    subscriptionService.changeSchoolPlan(upgradeSchoolId, upgradeTier, upgradeCycle, currentSession);
    setIsUpgradeModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-emerald-600" />
            SaaS Subscription Engine & Billing
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Control 4-tier plan matrices, feature entitlements gating, invoices, and payment receipts
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCouponModalOpen(true)}
            leftIcon={<Tag className="w-4 h-4" />}
          >
            Create Coupon
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsUpgradeModalOpen(true)}
            leftIcon={<Sparkles className="w-4 h-4" />}
          >
            Assign / Upgrade School
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
        {[
          { id: 'plans', label: 'Subscription Plans' },
          { id: 'features', label: 'Feature Entitlements Matrix' },
          { id: 'active', label: 'Active Subscriptions' },
          { id: 'trials', label: 'Trials' },
          { id: 'invoices', label: 'Invoices' },
          { id: 'payments', label: 'Payments' },
          { id: 'coupons', label: 'Coupons' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Subscription Plans */}
      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className={`flex flex-col justify-between relative overflow-hidden transition-all ${
                plan.isPopular ? 'border-2 border-emerald-500 shadow-lg' : ''
              }`}
            >
              {plan.isPopular && (
                <div className="bg-emerald-500 text-white text-[10px] uppercase font-bold py-1 px-3 text-center tracking-wider">
                  Most Popular
                </div>
              )}
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      plan.tier === 'enterprise'
                        ? 'purple'
                        : plan.tier === 'premium'
                        ? 'blue'
                        : 'slate'
                    }
                    size="sm"
                  >
                    {plan.tier.toUpperCase()}
                  </Badge>
                  <span className="text-[10px] text-slate-400 font-mono">Billed Annual</span>
                </div>
                <CardTitle className="text-lg mt-2">{plan.name}</CardTitle>
                <CardDescription className="text-xs">{plan.description}</CardDescription>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">${plan.priceMonthly}</span>
                  <span className="text-xs text-slate-500 font-medium">/ month</span>
                </div>
                <p className="text-[11px] text-emerald-600 font-medium mt-0.5">
                  or ${plan.priceAnnually.toLocaleString()} / year (2 months free)
                </p>
              </CardHeader>

              <CardContent className="space-y-4 text-xs pt-0">
                <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 border border-slate-100 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Students:</span>
                    <span className="font-bold text-slate-800">{plan.limits.studentLimit.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Teachers:</span>
                    <span className="font-bold text-slate-800">{plan.limits.teacherLimit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Storage:</span>
                    <span className="font-bold text-slate-800">{plan.limits.storageLimitGb} GB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Campuses:</span>
                    <span className="font-bold text-slate-800">{plan.limits.campusLimit} max</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-semibold text-slate-700 text-[11px] uppercase tracking-wider">Entitled Modules</p>
                  <ul className="space-y-1.5 text-[11px]">
                    {[
                      { key: 'library', label: 'Library Catalog & Barcode' },
                      { key: 'transport', label: 'Transport Fleet & GPS' },
                      { key: 'hostel', label: 'Hostel & Boarding' },
                      { key: 'payroll', label: 'Staff HR & Payroll' },
                      { key: 'geminiAi', label: 'Gemini AI Assistant' },
                      { key: 'customDomain', label: 'Custom Domain SSL' },
                    ].map((f) => {
                      const isEntitled = plan.entitlements[f.key as keyof PlanEntitlements];
                      return (
                        <li key={f.key} className="flex items-center gap-2">
                          {isEntitled ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <X className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                          )}
                          <span className={isEntitled ? 'text-slate-800 font-medium' : 'text-slate-400'}>
                            {f.label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 2: Feature Entitlements Matrix */}
      {activeTab === 'features' && (
        <Card>
          <CardHeader>
            <CardTitle>Feature Entitlements Matrix</CardTitle>
            <CardDescription>
              Toggle live access to system modules per subscription tier. Changes immediately gate UI, routes, and authorization checks.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4 w-1/3">Feature / Module Entitlement</th>
                    {plans.map((p) => (
                      <th key={p.id} className="py-3 px-4 text-center">
                        <span className="font-bold">{p.name}</span>
                        <span className="block text-[10px] text-slate-400 font-normal">({p.tier.toUpperCase()})</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    { key: 'library', label: 'Library Catalog Management', desc: 'Book loans, cataloging, barcode scanning' },
                    { key: 'transport', label: 'Transport & Fleet Management', desc: 'Bus routes, vehicle manifests, driver tracking' },
                    { key: 'hostel', label: 'Hostel & Dormitory Housing', desc: 'Room allocation, warden roll-call' },
                    { key: 'payroll', label: 'HR, Staff Contracts & Payroll', desc: 'Salary slips, tax withholdings, leaves' },
                    { key: 'biometricAttendance', label: 'Biometric Turnstile Sync', desc: 'Direct IoT terminal synchronization' },
                    { key: 'gpsTracking', label: 'Live Bus GPS Geofencing', desc: 'Real-time parent tracking app notifications' },
                    { key: 'geminiAi', label: 'Gemini AI Assistant & Tutor', desc: 'Automated quiz builder, lesson plans' },
                    { key: 'pwaOffline', label: 'PWA Offline Resilience', desc: 'IndexedDB roll-call sync when disconnected' },
                    { key: 'whatsappIntegration', label: 'WhatsApp Official API Gateway', desc: 'Automated fee receipts & emergency alerts' },
                    { key: 'customDomain', label: 'White-Label Custom Domain', desc: 'Custom vanity domain with SSL certificate' },
                    { key: 'apiAccess', label: 'Developer API & Webhook Access', desc: 'Direct REST endpoints for third-party LMS' },
                    { key: 'advancedReports', label: 'Executive Analytics & CSV Export', desc: 'Multi-campus financial and academic metrics' },
                  ].map((feat) => (
                    <tr key={feat.key} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{feat.label}</p>
                        <p className="text-[11px] text-slate-500">{feat.desc}</p>
                      </td>
                      {plans.map((plan) => {
                        const isEntitled = plan.entitlements[feat.key as keyof PlanEntitlements];
                        return (
                          <td key={plan.id} className="py-3 px-4 text-center">
                            <button
                              onClick={() => handleToggleEntitlement(plan.id, feat.key as keyof PlanEntitlements)}
                              className={`p-2 rounded-xl transition-all cursor-pointer ${
                                isEntitled
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                              }`}
                            >
                              {isEntitled ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: Active Subscriptions */}
      {activeTab === 'active' && (
        <Card>
          <CardHeader>
            <CardTitle>Active School Subscriptions</CardTitle>
            <CardDescription>Schools with active billing accounts and renewal schedules</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">School</th>
                    <th className="py-3 px-4">Plan & Tier</th>
                    <th className="py-3 px-4">Billing Cycle</th>
                    <th className="py-3 px-4">Annual / Month Amount</th>
                    <th className="py-3 px-4">Next Renewal</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{sub.schoolName}</td>
                      <td className="py-3 px-4">
                        <Badge variant="purple" size="sm">{sub.planName}</Badge>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-600">{sub.billingCycle}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">
                        ${sub.amount.toLocaleString()} {sub.currency}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {new Date(sub.renewalDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={sub.status === 'active' ? 'emerald' : sub.status === 'trial' ? 'blue' : 'rose'}
                          size="sm"
                        >
                          {sub.status.toUpperCase()}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: Trials Tracker */}
      {activeTab === 'trials' && (
        <Card>
          <CardHeader>
            <CardTitle>Evaluation & Trial Accounts</CardTitle>
            <CardDescription>Institutions currently in 30-day evaluation status</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">School</th>
                    <th className="py-3 px-4">Trial Plan</th>
                    <th className="py-3 px-4">Trial Expiry Date</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptions.filter((s) => s.status === 'trial').map((trial) => (
                    <tr key={trial.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{trial.schoolName}</td>
                      <td className="py-3 px-4"><Badge variant="blue" size="sm">{trial.planName}</Badge></td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {trial.trialEndsAt ? new Date(trial.trialEndsAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{trial.paymentMethod}</td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => {
                            setUpgradeSchoolId(trial.schoolId);
                            setIsUpgradeModalOpen(true);
                          }}
                        >
                          Convert to Paid
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 5: Invoices */}
      {activeTab === 'invoices' && (
        <Card>
          <CardHeader>
            <CardTitle>SaaS Invoices Ledger</CardTitle>
            <CardDescription>All subscription invoices generated across tenant institutions</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Invoice Number</th>
                    <th className="py-3 px-4">School</th>
                    <th className="py-3 px-4">Plan Item</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Issue / Due Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoiceNumber}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{inv.schoolName}</td>
                      <td className="py-3 px-4 text-slate-600">{inv.planName}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        ${inv.amount.toLocaleString()} {inv.currency}
                      </td>
                      <td className="py-3 px-4 text-slate-500 font-mono">
                        {inv.issueDate} / {inv.dueDate}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge
                          variant={
                            inv.status === 'paid'
                              ? 'emerald'
                              : inv.status === 'pending'
                              ? 'amber'
                              : 'rose'
                          }
                          size="sm"
                        >
                          {inv.status.toUpperCase()}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: Payments */}
      {activeTab === 'payments' && (
        <Card>
          <CardHeader>
            <CardTitle>SaaS Payment Transactions</CardTitle>
            <CardDescription>Successful subscription receipts from Stripe and Wire Transfers</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Receipt #</th>
                    <th className="py-3 px-4">School</th>
                    <th className="py-3 px-4">Method & Gateway Ref</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Processed Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{p.receiptNumber}</td>
                      <td className="py-3 px-4 font-medium text-slate-800">{p.schoolName}</td>
                      <td className="py-3 px-4 text-slate-600">
                        <span className="capitalize">{p.paymentMethod.replace(/_/g, ' ')}</span>
                        <span className="block font-mono text-[10px] text-slate-400">{p.transactionReference}</span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                        +${p.amount.toLocaleString()} {p.currency}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant="emerald" size="sm">{p.status.toUpperCase()}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 7: Coupons */}
      {activeTab === 'coupons' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Promotion Coupons</CardTitle>
                <CardDescription>Onboarding promotional discount codes</CardDescription>
              </div>
              <Button size="xs" variant="primary" onClick={() => setIsCouponModalOpen(true)} leftIcon={<Plus className="w-3.5 h-3.5" />}>
                New Coupon
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Coupon Code</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Discount</th>
                    <th className="py-3 px-4">Redemptions</th>
                    <th className="py-3 px-4">Valid Until</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-emerald-700 bg-emerald-50/50">{c.code}</td>
                      <td className="py-3 px-4 text-slate-700">{c.description}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {c.discountPercent ? `${c.discountPercent}% OFF` : `$${c.discountAmount} OFF`}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {c.timesRedeemed} / {c.maxRedemptions}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">{c.validUntil}</td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant={c.isActive ? 'emerald' : 'slate'} size="sm">
                          {c.isActive ? 'ACTIVE' : 'EXPIRED'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upgrade School Plan Modal */}
      <Modal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        title="Assign / Upgrade School Subscription"
        size="md"
      >
        <form onSubmit={handleExecuteUpgrade} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select School</label>
            <Select
              value={upgradeSchoolId}
              onChange={(e) => setUpgradeSchoolId(e.target.value)}
              options={[
                { value: '', label: '-- Select a School --' },
                ...schools.map((s) => ({ value: s.id, label: `${s.name} (Current: ${s.subscriptionTier.toUpperCase()})` })),
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Target Subscription Tier</label>
            <Select
              value={upgradeTier}
              onChange={(e) => setUpgradeTier(e.target.value as SubscriptionTier)}
              options={[
                { value: 'basic', label: 'Basic Education ($299/mo)' },
                { value: 'standard', label: 'Standard Academy ($599/mo)' },
                { value: 'premium', label: 'Premium Institution ($1,199/mo)' },
                { value: 'enterprise', label: 'Enterprise Global ($2,499/mo)' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Billing Frequency</label>
            <Select
              value={upgradeCycle}
              onChange={(e) => setUpgradeCycle(e.target.value as 'monthly' | 'annually')}
              options={[
                { value: 'annually', label: 'Annual Commitment (2 Months Free)' },
                { value: 'monthly', label: 'Monthly Invoicing' },
              ]}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsUpgradeModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={!upgradeSchoolId}>
              Confirm Plan Transition
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Coupon Modal */}
      <Modal
        isOpen={isCouponModalOpen}
        onClose={() => setIsCouponModalOpen(false)}
        title="Create Promotional Coupon Code"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <Input
            label="Coupon Code"
            required
            value={couponData.code}
            onChange={(e) => setCouponData({ ...couponData, code: e.target.value.toUpperCase() })}
            placeholder="e.g. WELCOME_FALL_2026"
          />
          <Input
            label="Description"
            value={couponData.description}
            onChange={(e) => setCouponData({ ...couponData, description: e.target.value })}
            placeholder="e.g. 20% discount on first year standard tier"
          />
          <Input
            label="Discount Percentage (%)"
            type="number"
            value={couponData.discountPercent}
            onChange={(e) => setCouponData({ ...couponData, discountPercent: Number(e.target.value) })}
          />
          <Input
            label="Valid Until Date"
            type="date"
            value={couponData.validUntil}
            onChange={(e) => setCouponData({ ...couponData, validUntil: e.target.value })}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsCouponModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!couponData.code) return;
                subscriptionService.getCoupons().push({
                  id: `coup_${Date.now()}`,
                  code: couponData.code,
                  description: couponData.description,
                  discountPercent: couponData.discountPercent,
                  validUntil: couponData.validUntil,
                  maxRedemptions: couponData.maxRedemptions,
                  timesRedeemed: 0,
                  isActive: true,
                });
                setIsCouponModalOpen(false);
              }}
            >
              Issue Coupon
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
