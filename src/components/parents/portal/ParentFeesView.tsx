/**
 * The Great Garden School OS - Phase 12B
 * Parent Portal - Fees & Invoicing View
 */

import React, { useState } from 'react';
import {
  DollarSign,
  CreditCard,
  Download,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ChevronDown,
  Building,
  Printer,
  FileText,
  Info,
  Clock,
  Eye,
} from 'lucide-react';
import { StudentSummaryForParent } from '../../../types/parent';
import { parentPortalService } from '../../../services/parents/parentPortalService';
import { invoiceService } from '../../../services/finance/invoiceService';
import { Invoice } from '../../../types/finance';
import { MoneyUtil } from '../../../utils/money';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { InvoiceDetailModal } from '../../finance/InvoiceDetailModal';
import { ParentOnlinePaymentModal } from './ParentOnlinePaymentModal';

interface ParentFeesViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentFeesView: React.FC<ParentFeesViewProps> = ({
  child,
  session,
}) => {
  const feeStatement = parentPortalService.getChildFees(child.id, session);
  const canonicalInvoices = invoiceService.getInvoicesForStudent(child.id);

  const [selectedCanonicalInvoice, setSelectedCanonicalInvoice] = useState<Invoice | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isPaymentInfoModalOpen, setIsPaymentInfoModalOpen] = useState(false);
  const [selectedInvoiceForPay, setSelectedInvoiceForPay] = useState<any | null>(null);
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(null);

  if (!feeStatement) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <p className="text-xs text-slate-500">Fee statement not accessible for this child.</p>
      </div>
    );
  }

  const handleOpenInvoiceDoc = (invoiceId: string) => {
    const matched = invoiceService.getInvoiceById(invoiceId);
    if (matched) {
      setSelectedCanonicalInvoice(matched);
      setIsInvoiceModalOpen(true);
    }
  };

  const handleOpenPaymentModal = (invoice: any) => {
    const matched =
      invoiceService.getInvoiceById(invoice.id) ||
      canonicalInvoices.find((i) => i.invoiceNumber === invoice.invoiceNumber) ||
      canonicalInvoices[0];

    if (matched) {
      setSelectedInvoiceForPay(matched);
    } else {
      // Fallback structured FeeInvoice
      setSelectedInvoiceForPay({
        id: invoice.id || `inv_${Date.now()}`,
        invoiceNumber: invoice.invoiceNumber || 'INV-2026-001',
        studentId: child.id,
        studentName: child.fullName,
        academicYearId: 'ay_2025_2026',
        academicTerm: 'Term 2 (Spring 2026)',
        currency: 'PKR',
        grossSubtotalMinor: Math.round((invoice.amount || 42000) * 100),
        totalDiscountsMinor: 0,
        totalTaxMinor: 0,
        totalLateFinesMinor: 0,
        totalCreditNotesMinor: 0,
        totalDebitNotesMinor: 0,
        totalWriteOffsMinor: 0,
        netPayableMinor: Math.round((invoice.amount || 42000) * 100),
        amountPaidMinor: 0,
        remainingBalanceMinor: Math.round((invoice.amount || 42000) * 100),
        status: invoice.status === 'paid' ? 'paid' : 'unpaid',
        dueDate: invoice.dueDate || '2026-04-15',
        issueDate: '2026-04-01',
        lineItems: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    setIsPaymentInfoModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            Tuition & Fee Statements
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent billing records, verified fee itemization, and printable official invoices for {child.fullName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant={feeStatement.totalOutstanding === 0 ? 'emerald' : 'amber'}
            size="sm"
          >
            {feeStatement.totalOutstanding === 0 ? 'Fully Cleared' : 'Balance Pending'}
          </Badge>
        </div>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Annual Billed Tuition</span>
          <p className="text-2xl font-black text-slate-900 mt-1">₨ {feeStatement.totalAnnualFee.toLocaleString()}</p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Academic Year 2026–2027</span>
        </Card>

        <Card className="p-4 bg-emerald-50/60 border-emerald-200">
          <span className="text-[10px] font-bold text-emerald-800 uppercase">Total Settled / Paid</span>
          <p className="text-2xl font-black text-emerald-700 mt-1">₨ {feeStatement.totalPaid.toLocaleString()}</p>
          <span className="text-[10px] text-emerald-600 mt-0.5 block">Verified Receipts</span>
        </Card>

        <Card className="p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Outstanding Balance</span>
          <p className="text-2xl font-black text-rose-600 mt-1">₨ {feeStatement.totalOutstanding.toLocaleString()}</p>
          <span className="text-[10px] text-slate-400 mt-0.5 block">Next term due: {feeStatement.nextDueDate}</span>
        </Card>
      </div>

      {/* Invoices List */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Term Invoices & Billing Statements
        </h3>

        {feeStatement.invoices.map((inv) => {
          const isExpanded = expandedInvoiceId === inv.id;
          return (
            <Card key={inv.id} className="overflow-hidden">
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900">{inv.title}</h4>
                      <Badge
                        variant={
                          inv.status === 'paid'
                            ? 'emerald'
                            : inv.status === 'overdue'
                            ? 'rose'
                            : 'amber'
                        }
                        size="xs"
                        dot
                      >
                        {inv.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Invoice No: <span className="font-mono text-slate-700 font-bold">{inv.invoiceNumber}</span> • Due Date:{' '}
                      <span className="font-bold text-slate-700">{inv.dueDate}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block text-[10px] uppercase font-bold">
                        Invoice Amount
                      </span>
                      <span className="text-base font-black text-slate-900 font-mono">
                        ₨ {inv.amount.toLocaleString()}
                      </span>
                    </div>

                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => handleOpenInvoiceDoc(inv.id)}
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                    >
                      View Document
                    </Button>

                    {inv.status !== 'paid' && (
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={() => handleOpenPaymentModal(inv)}
                        leftIcon={<CreditCard className="w-3.5 h-3.5" />}
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        Pay Invoice
                      </Button>
                    )}
                  </div>
                </div>

                {/* Toggle Breakdown Button */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setExpandedInvoiceId(isExpanded ? null : inv.id)}
                    className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isExpanded ? 'Hide Fee Itemization' : 'View Itemized Fee Breakdown'}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {inv.paidDate && (
                    <span className="text-[11px] text-slate-400">
                      Settled on {inv.paidDate} via {inv.paymentMethod || 'Bank Wire'}
                    </span>
                  )}
                </div>

                {/* Expanded Itemization */}
                {isExpanded && (
                  <div className="p-3 bg-slate-50 rounded-xl space-y-2 border border-slate-100 animate-in fade-in text-xs">
                    <div className="divide-y divide-slate-200/60">
                      {inv.breakdown.map((item, idx) => (
                        <div key={idx} className="py-1.5 flex justify-between">
                          <span className="text-slate-600">{item.feeHead}</span>
                          <span className="font-bold text-slate-800 font-mono">₨ {item.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Interactive Parent Online Payment Checkout Modal (Multi-Gateway) */}
      {selectedInvoiceForPay && (
        <ParentOnlinePaymentModal
          isOpen={isPaymentInfoModalOpen}
          onClose={() => {
            setIsPaymentInfoModalOpen(false);
            setSelectedInvoiceForPay(null);
          }}
          invoice={selectedInvoiceForPay}
          parentName={session?.fullName || 'Parent / Guardian'}
          parentEmail={session?.email || 'parent@example.com'}
          onPaymentSuccess={() => {
            // refresh data
          }}
        />
      )}

      {/* Canonical Printable Invoice Modal */}
      <InvoiceDetailModal
        invoice={selectedCanonicalInvoice}
        isOpen={isInvoiceModalOpen}
        onClose={() => {
          setIsInvoiceModalOpen(false);
          setSelectedCanonicalInvoice(null);
        }}
        session={session}
      />
    </div>
  );
};
