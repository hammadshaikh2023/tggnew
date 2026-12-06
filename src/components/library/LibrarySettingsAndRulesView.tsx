/**
 * The Great Garden School OS - Circulation Rules & Library Policy Settings (Phase 14A)
 * Configures role-based loan quotas, grace periods, overdue fine schedules,
 * accession numbering sequence prefixes, and label printing defaults.
 */

import React, { useState, useEffect } from 'react';
import {
  Settings,
  ShieldCheck,
  Edit2,
  Check,
  Save,
  Sliders,
  DollarSign,
  Calendar,
  Layers,
  BookMarked,
  Printer,
  Hash,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  LibraryMembershipRule,
  LibrarySettings,
  MemberType,
} from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { UserSession } from '../../types/auth';

interface LibrarySettingsAndRulesViewProps {
  session?: UserSession | null;
}

export const LibrarySettingsAndRulesView: React.FC<LibrarySettingsAndRulesViewProps> = ({
  session,
}) => {
  const [rules, setRules] = useState<LibraryMembershipRule[]>(libraryService.getAllRules());
  const [settings, setSettings] = useState<LibrarySettings>(libraryService.getSettings());

  // Edit Rule Modal
  const [editingRule, setEditingRule] = useState<LibraryMembershipRule | null>(null);
  const [maxBooks, setMaxBooks] = useState<number>(3);
  const [loanDays, setLoanDays] = useState<number>(14);
  const [graceDays, setGraceDays] = useState<number>(2);
  const [dailyFine, setDailyFine] = useState<number>(0.5);
  const [renewalLimit, setRenewalLimit] = useState<number>(2);
  const [canBorrowReference, setCanBorrowReference] = useState<boolean>(false);

  // General Settings Form
  const [accessionPrefix, setAccessionPrefix] = useState(settings.accessionNumberPrefix || 'ACC-');
  const [memberCardPrefix, setMemberCardPrefix] = useState(settings.barcodePrefix || 'TGG-');
  const [barcodeFormat, setBarcodeFormat] = useState(settings.barcodeFormat || 'CODE128');
  const [enableInterBranch, setEnableInterBranch] = useState(settings.allowCrossCampusReservations ?? true);
  const [isSavedNotice, setIsSavedNotice] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setRules(libraryService.getAllRules());
      const s = libraryService.getSettings();
      setSettings(s);
      setAccessionPrefix(s.accessionNumberPrefix);
      setMemberCardPrefix(s.barcodePrefix);
      setBarcodeFormat(s.barcodeFormat || 'CODE128');
      setEnableInterBranch(s.allowCrossCampusReservations ?? true);
    };
    const unsub = libraryService.subscribe(refresh);
    return () => unsub();
  }, []);

  const openEditRule = (r: LibraryMembershipRule) => {
    setEditingRule(r);
    setMaxBooks(r.maxActiveLoans);
    setLoanDays(r.loanPeriodDays);
    setGraceDays(r.gracePeriodDays);
    setDailyFine(r.fineRateMinor / 100);
    setRenewalLimit(r.maxRenewalsAllowed);
    setCanBorrowReference(!!r.canBorrowReference);
  };

  const handleSaveRule = () => {
    if (!editingRule) return;

    libraryService.updateRule(
      editingRule.id,
      {
        maxActiveLoans: maxBooks,
        loanPeriodDays: loanDays,
        gracePeriodDays: graceDays,
        fineRateMinor: Math.round(dailyFine * 100),
        maxRenewalsAllowed: renewalLimit,
        canBorrowReference,
      },
      session
    );

    setEditingRule(null);
  };

  const handleSaveGeneralSettings = () => {
    libraryService.updateSettings(
      {
        accessionNumberPrefix: accessionPrefix,
        barcodePrefix: memberCardPrefix,
        barcodeFormat: barcodeFormat as 'CODE128' | 'CODE39' | 'EAN13',
        allowCrossCampusReservations: enableInterBranch,
      },
      session
    );

    setIsSavedNotice(true);
    setTimeout(() => setIsSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Role-Based Borrowing & Circulation Policies */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Role-Based Borrowing Allowances & Loan Limits
            </h3>
            <p className="text-xs text-slate-500">
              Circulation parameters applied automatically to students, faculty, and administrative staff.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Member Role</th>
                <th className="py-3 px-4">Max Books</th>
                <th className="py-3 px-4">Loan Duration</th>
                <th className="py-3 px-4">Grace Period</th>
                <th className="py-3 px-4">Daily Overdue Fine</th>
                <th className="py-3 px-4">Max Renewals</th>
                <th className="py-3 px-4">Reference Items</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-800 flex items-center gap-2">
                    <Badge variant={r.memberType === 'TEACHER' ? 'emerald' : r.memberType === 'STUDENT' ? 'blue' : 'slate'} size="xs">
                      {r.memberType}
                    </Badge>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-slate-700">
                    {r.maxActiveLoans} books
                  </td>

                  <td className="py-3.5 px-4 text-slate-700">
                    {r.loanPeriodDays} days
                  </td>

                  <td className="py-3.5 px-4 text-slate-600">
                    {r.gracePeriodDays} days
                  </td>

                  <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                    ${(r.fineRateMinor / 100).toFixed(2)} / day
                  </td>

                  <td className="py-3.5 px-4 text-slate-700">
                    {r.maxRenewalsAllowed} times
                  </td>

                  <td className="py-3.5 px-4">
                    {r.canBorrowReference ? (
                      <span className="text-emerald-700 font-semibold text-[11px] flex items-center gap-1">
                        <Check className="w-3 h-3" /> Allowed
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Restricted</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => openEditRule(r)}
                      className="gap-1 text-xs"
                    >
                      <Edit2 className="w-3 h-3 text-slate-500" />
                      <span>Configure</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* General Configuration & Identifiers */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              System Identifiers & Barcoding Specifications
            </h3>
            <p className="text-xs text-slate-500">
              Hardware printer formats, accession number prefixes, and logistics flags.
            </p>
          </div>

          {isSavedNotice && (
            <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 animate-in fade-in">
              <Check className="w-4 h-4" />
              Settings saved successfully!
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <Input
            label="Accession Prefix"
            value={accessionPrefix}
            onChange={(e) => setAccessionPrefix(e.target.value)}
          />

          <Input
            label="Member Card Prefix"
            value={memberCardPrefix}
            onChange={(e) => setMemberCardPrefix(e.target.value)}
          />

          <div>
            <label className="block font-medium text-slate-700 mb-1">Barcode Symbology</label>
            <select
              value={barcodeFormat}
              onChange={(e) => setBarcodeFormat(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="CODE128">Code 128 (Universal High Density)</option>
              <option value="CODE39">Code 39 (Alphanumeric)</option>
              <option value="EAN13">EAN-13 (Standard Retail Barcode)</option>
            </select>
          </div>

          <div className="flex items-center pt-6">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={enableInterBranch}
                onChange={(e) => setEnableInterBranch(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span>Enable Inter-Campus Transfers</span>
            </label>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <Button variant="primary" size="sm" onClick={handleSaveGeneralSettings} className="gap-1.5">
            <Save className="w-4 h-4" />
            <span>Save Settings Changes</span>
          </Button>
        </div>
      </div>

      {/* Edit Rule Modal */}
      <Modal
        isOpen={!!editingRule}
        onClose={() => setEditingRule(null)}
        title={`Configure Circulation Rule: ${editingRule?.memberType}`}
        description="Modify maximum concurrent checkouts, loan duration, and grace periods."
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setEditingRule(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveRule}>
              Save Rule Updates
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Max Books Allowed *</label>
              <input
                type="number"
                min={1}
                max={50}
                value={maxBooks}
                onChange={(e) => setMaxBooks(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Loan Period (Days) *</label>
              <input
                type="number"
                min={1}
                max={120}
                value={loanDays}
                onChange={(e) => setLoanDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Grace Period (Days)</label>
              <input
                type="number"
                min={0}
                max={14}
                value={graceDays}
                onChange={(e) => setGraceDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Daily Overdue Fine ($)</label>
              <input
                type="number"
                step="0.05"
                min={0}
                max={20}
                value={dailyFine}
                onChange={(e) => setDailyFine(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Renewal Limit</label>
              <input
                type="number"
                min={0}
                max={10}
                value={renewalLimit}
                onChange={(e) => setRenewalLimit(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={canBorrowReference}
                  onChange={(e) => setCanBorrowReference(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Can Borrow Reference Material</span>
              </label>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
