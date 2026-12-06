/**
 * The Great Garden School OS - Phase 12C
 * Main Institutional Finance, Billing & Payment Processing Hub View
 */

import React, { useState } from 'react';
import {
  Receipt,
  FileSpreadsheet,
  BarChart3,
  ShieldCheck,
  Layers,
  Sparkles,
  CreditCard,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { InvoicesTab } from '../finance/InvoicesTab';
import { BillingRunsTab } from '../finance/BillingRunsTab';
import { AccountsReceivableTab } from '../finance/AccountsReceivableTab';
import { AdjustmentsTab } from '../finance/AdjustmentsTab';
import { FeeStructureHub } from '../finance/FeeStructureHub';
import { PaymentsTab } from '../finance/PaymentsTab';
import { ReceiptsTab } from '../finance/ReceiptsTab';
import { RefundsTab } from '../finance/RefundsTab';
import { ReconciliationTab } from '../finance/ReconciliationTab';
import { StudentLedgerTab } from '../finance/StudentLedgerTab';
import { UserSession } from '../../types/auth';

interface FeesViewProps {
  session?: UserSession | null;
}

export type FeesViewModule =
  | 'payments'
  | 'receipts'
  | 'invoices'
  | 'student_ledger'
  | 'refunds'
  | 'reconciliation'
  | 'billing_runs'
  | 'accounts_receivable'
  | 'adjustments'
  | 'structures_plans';

export const FeesView: React.FC<FeesViewProps> = ({ session = null }) => {
  const [activeModule, setActiveModule] = useState<FeesViewModule>('payments');

  return (
    <div className="space-y-6">
      {/* Top Level Navigation Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Finance, Billing & Payment Processing</h2>
            <Badge variant="emerald" size="sm">Phase 12C Active</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Payment processing, multi-invoice allocation, official receipts, refunds, reconciliation, and student financial ledgers.
          </p>
        </div>

        {/* Primary Sub-Navigation Bar */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveModule('payments')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'payments'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
            <span>Payments & Counter</span>
          </button>

          <button
            onClick={() => setActiveModule('receipts')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'receipts'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5 text-teal-600" />
            <span>Receipts</span>
          </button>

          <button
            onClick={() => setActiveModule('invoices')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'invoices'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5 text-blue-600" />
            <span>Invoices</span>
          </button>

          <button
            onClick={() => setActiveModule('student_ledger')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'student_ledger'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
            <span>Student Ledger</span>
          </button>

          <button
            onClick={() => setActiveModule('refunds')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'refunds'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
            <span>Refunds</span>
          </button>

          <button
            onClick={() => setActiveModule('reconciliation')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'reconciliation'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>Reconciliation</span>
          </button>

          <button
            onClick={() => setActiveModule('billing_runs')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'billing_runs'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-600" />
            <span>Billing Runs</span>
          </button>

          <button
            onClick={() => setActiveModule('accounts_receivable')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'accounts_receivable'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-slate-600" />
            <span>AR & Aging</span>
          </button>

          <button
            onClick={() => setActiveModule('adjustments')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'adjustments'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-slate-600" />
            <span>Adjustments</span>
          </button>

          <button
            onClick={() => setActiveModule('structures_plans')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeModule === 'structures_plans'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-slate-600" />
            <span>Fee Structures</span>
          </button>
        </div>
      </div>

      {/* Module Rendering */}
      {activeModule === 'payments' && <PaymentsTab session={session} />}
      {activeModule === 'receipts' && <ReceiptsTab session={session} />}
      {activeModule === 'invoices' && <InvoicesTab session={session} />}
      {activeModule === 'student_ledger' && <StudentLedgerTab session={session} />}
      {activeModule === 'refunds' && <RefundsTab session={session} />}
      {activeModule === 'reconciliation' && <ReconciliationTab session={session} />}
      {activeModule === 'billing_runs' && <BillingRunsTab session={session} />}
      {activeModule === 'accounts_receivable' && <AccountsReceivableTab session={session} />}
      {activeModule === 'adjustments' && <AdjustmentsTab session={session} />}
      {activeModule === 'structures_plans' && <FeeStructureHub session={session} />}
    </div>
  );
};
