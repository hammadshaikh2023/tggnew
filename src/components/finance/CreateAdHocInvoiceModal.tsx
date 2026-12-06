/**
 * The Great Garden School OS - Phase 12B
 * Create Ad-Hoc / Single Invoice Modal
 */

import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  DollarSign,
  User,
  Calendar,
  AlertCircle,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { studentService } from '../../services/students/studentService';
import { billingPeriodService } from '../../services/finance/billingPeriodService';
import { feeTypeService } from '../../services/finance/feeTypeService';
import { invoiceService } from '../../services/finance/invoiceService';
import { MoneyUtil } from '../../utils/money';
import { Button } from '../ui/Button';
import { UserSession } from '../../types/auth';

interface CreateAdHocInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onSuccess?: () => void;
}

interface LineDraft {
  feeTypeId: string;
  feeTypeName: string;
  feeTypeCode: string;
  categoryName: string;
  description: string;
  unitAmountMinor: number;
  quantity: number;
  discountDeductionMinor: number;
  isTaxable: boolean;
  taxPercentage: number;
}

export const CreateAdHocInvoiceModal: React.FC<CreateAdHocInvoiceModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  if (!isOpen) return null;

  const students = studentService.getAllStudents().filter((s) => s.status === 'active');
  const periods = billingPeriodService.getAll();
  const feeTypes = feeTypeService.getAll().filter((f) => f.isActive);

  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [billingPeriodId, setBillingPeriodId] = useState(periods[0]?.id || '');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [autoIssue, setAutoIssue] = useState(true);
  const [notes, setNotes] = useState('');

  const [lines, setLines] = useState<LineDraft[]>([
    {
      feeTypeId: feeTypes[0]?.id || 'ft_adhoc_01',
      feeTypeName: feeTypes[0]?.name || 'Special Ad-Hoc Fee',
      feeTypeCode: feeTypes[0]?.code || 'FT-ADHOC',
      categoryName: 'Administrative & General',
      description: 'Special administrative fee / levy',
      unitAmountMinor: 150000, // ₨ 1,500
      quantity: 1,
      discountDeductionMinor: 0,
      isTaxable: false,
      taxPercentage: 0,
    },
  ]);

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        feeTypeId: feeTypes[0]?.id || 'ft_misc',
        feeTypeName: feeTypes[0]?.name || 'Miscellaneous Fee',
        feeTypeCode: feeTypes[0]?.code || 'FT-MISC',
        categoryName: 'General',
        description: '',
        unitAmountMinor: 100000,
        quantity: 1,
        discountDeductionMinor: 0,
        isTaxable: false,
        taxPercentage: 0,
      },
    ]);
  };

  const handleRemoveLine = (idx: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateLine = (idx: number, updates: Partial<LineDraft>) => {
    setLines((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, ...updates };
        if (updates.feeTypeId) {
          const matched = feeTypes.find((f) => f.id === updates.feeTypeId);
          if (matched) {
            updated.feeTypeName = matched.name;
            updated.feeTypeCode = matched.code;
            updated.categoryName = matched.categoryName;
            updated.isTaxable = matched.isTaxable;
            updated.taxPercentage = matched.taxRatePercentage || 0;
          }
        }
        return updated;
      })
    );
  };

  const totalGrossMinor = lines.reduce(
    (acc, l) => acc + Math.round(l.unitAmountMinor * (l.quantity || 1)),
    0
  );
  const totalDiscountsMinor = lines.reduce(
    (acc, l) => acc + Math.round(l.discountDeductionMinor || 0),
    0
  );
  const totalNetMinor = Math.max(0, totalGrossMinor - totalDiscountsMinor);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedPeriod = periods.find((p) => p.id === billingPeriodId);
    if (!selectedPeriod) {
      alert('Please select a valid billing period.');
      return;
    }

    try {
      invoiceService.createAdHocInvoice(
        {
          studentId,
          billingPeriodId: selectedPeriod.id,
          billingPeriodName: selectedPeriod.name,
          academicYearId: selectedPeriod.academicYearId,
          academicYearName: selectedPeriod.academicYearName,
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          currency: 'PKR',
          issueDate,
          dueDate,
          autoIssue,
          notes,
          lineItems: lines.map((l, i) => ({
            feeTypeId: l.feeTypeId,
            feeTypeName: l.feeTypeName,
            feeTypeCode: l.feeTypeCode,
            categoryName: l.categoryName,
            description: l.description,
            unitAmountMinor: l.unitAmountMinor,
            quantity: l.quantity,
            discountDeductionMinor: l.discountDeductionMinor,
            taxPercentage: l.taxPercentage,
            isTaxable: l.isTaxable,
            frequency: 'one_time',
            displayOrder: i + 1,
          })),
        },
        session
      );

      onSuccess?.();
      onClose();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Create Ad-Hoc Student Invoice</h3>
              <p className="text-xs text-slate-500">
                Generate single custom invoices for ID replacement, laboratory breakage, or extracurricular events.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs">
          {/* Top Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Select Student</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                required
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.admissionNumber}) — {s.gradeLevel || 'Class'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Billing Period</label>
              <select
                value={billingPeriodId}
                onChange={(e) => setBillingPeriodId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                required
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                required
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                required
              />
            </div>
          </div>

          {/* Line Items Builder */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 text-sm">Invoice Line Items</h4>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddLine}
                className="flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Fee Line</span>
              </Button>
            </div>

            <div className="space-y-3">
              {lines.map((line, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                >
                  <div className="sm:col-span-4">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Fee Head
                    </label>
                    <select
                      value={line.feeTypeId}
                      onChange={(e) => handleUpdateLine(idx, { feeTypeId: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    >
                      {feeTypes.map((ft) => (
                        <option key={ft.id} value={ft.id}>
                          {ft.name} ({ft.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Description / Memo
                    </label>
                    <input
                      type="text"
                      value={line.description}
                      onChange={(e) => handleUpdateLine(idx, { description: e.target.value })}
                      placeholder="e.g. Science Olympiad Kit"
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Unit Amount (₨)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={line.unitAmountMinor / 100}
                      onChange={(e) =>
                        handleUpdateLine(idx, {
                          unitAmountMinor: Math.round(parseFloat(e.target.value || '0') * 100),
                        })
                      }
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={line.quantity}
                      onChange={(e) =>
                        handleUpdateLine(idx, {
                          quantity: parseInt(e.target.value || '1', 10),
                        })
                      }
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-center"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center justify-between gap-1">
                    <div className="text-right flex-1">
                      <span className="text-[10px] text-slate-400 block">Total</span>
                      <span className="font-mono font-bold text-slate-900 text-xs">
                        {MoneyUtil.formatMinor(
                          Math.round(line.unitAmountMinor * line.quantity),
                          'PKR'
                        )}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveLine(idx)}
                      disabled={lines.length <= 1}
                      className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Notes & Auto-Issue Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Invoice Notes / Remarks</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Internal or student-visible memo regarding this charge..."
                rows={2}
                className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoIssue}
                  onChange={(e) => setAutoIssue(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-bold text-slate-800">
                  Officially Issue Immediately (Active Status)
                </span>
              </label>
              <p className="text-[11px] text-slate-500">
                If checked, invoice will be marked as ISSUED and immediate email/inbox alerts will be sent.
                Otherwise, it will be saved as DRAFT.
              </p>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="flex justify-between items-center p-4 bg-slate-900 text-white rounded-xl">
            <div>
              <span className="text-xs text-slate-400">Total Net Amount Payable:</span>
              <p className="text-xl font-bold font-mono text-emerald-400">
                {MoneyUtil.formatMinor(totalNetMinor, 'PKR')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose} className="bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-white">
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                Create & {autoIssue ? 'Issue' : 'Save Draft'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
