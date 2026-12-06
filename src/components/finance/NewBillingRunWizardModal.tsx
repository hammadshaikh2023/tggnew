/**
 * The Great Garden School OS - Phase 12B
 * Bulk Billing Run 3-Step Wizard Modal
 */

import React, { useState } from 'react';
import {
  X,
  Play,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  FileSpreadsheet,
  Users,
  Calendar,
  Layers,
  Clock,
  Sparkles,
  Search,
} from 'lucide-react';
import { billingPeriodService } from '../../services/finance/billingPeriodService';
import { classSectionService } from '../../services/academic/classSectionService';
import {
  billingRunService,
  BillingRunPreviewResult,
} from '../../services/finance/billingRunService';
import { BillingFrequency } from '../../types/finance';
import { MoneyUtil } from '../../utils/money';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { UserSession } from '../../types/auth';

interface NewBillingRunWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession | null;
  onRunCompleted?: () => void;
}

export const NewBillingRunWizardModal: React.FC<NewBillingRunWizardModalProps> = ({
  isOpen,
  onClose,
  session,
  onRunCompleted,
}) => {
  if (!isOpen) return null;

  const periods = billingPeriodService.getAll();
  const classes = classSectionService.getAllClasses();

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 Form
  const [selectedPeriodId, setSelectedPeriodId] = useState(periods[0]?.id || '');
  const [targetScope, setTargetScope] = useState<'all_campus' | 'grade' | 'class'>('grade');
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || '');
  const [selectedGradeName, setSelectedGradeName] = useState('Grade 10');
  const [frequencies, setFrequencies] = useState<BillingFrequency[]>(['termly', 'monthly', 'annual']);
  const [autoIssue, setAutoIssue] = useState(true);
  const [sendNotifications, setSendNotifications] = useState(true);
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  // Step 2 Preview
  const [previewResult, setPreviewResult] = useState<BillingRunPreviewResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewFilter, setPreviewFilter] = useState<'all' | 'ready' | 'warnings'>('all');
  const [previewSearch, setPreviewSearch] = useState('');

  // Step 3 Execution Result
  const [executionResult, setExecutionResult] = useState<any | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const toggleFrequency = (f: BillingFrequency) => {
    if (frequencies.includes(f)) {
      if (frequencies.length > 1) {
        setFrequencies(frequencies.filter((item) => item !== f));
      }
    } else {
      setFrequencies([...frequencies, f]);
    }
  };

  const handleProceedToPreview = () => {
    const period = periods.find((p) => p.id === selectedPeriodId);
    if (!period) return;

    setPreviewLoading(true);
    setTimeout(() => {
      try {
        const result = billingRunService.previewBillingRun({
          campusId: 'campus_tgg_main',
          campusName: 'Main Campus',
          academicYearId: period.academicYearId,
          academicYearName: period.academicYearName,
          billingPeriodId: period.id,
          targetScope,
          targetClassId: targetScope === 'class' ? selectedClassId : undefined,
          targetClassName: targetScope === 'grade' ? selectedGradeName : undefined,
          frequencyFilter: frequencies,
          autoIssue,
          sendNotifications,
        });
        setPreviewResult(result);
        setStep(2);
      } catch (err: any) {
        alert(err.message);
      } finally {
        setPreviewLoading(false);
      }
    }, 400);
  };

  const handleExecute = () => {
    const period = periods.find((p) => p.id === selectedPeriodId);
    if (!period) return;

    setIsExecuting(true);
    setTimeout(() => {
      try {
        const run = billingRunService.executeBillingRun(
          {
            campusId: 'campus_tgg_main',
            campusName: 'Main Campus',
            academicYearId: period.academicYearId,
            academicYearName: period.academicYearName,
            billingPeriodId: period.id,
            targetScope,
            targetClassId: targetScope === 'class' ? selectedClassId : undefined,
            targetClassName: targetScope === 'grade' ? selectedGradeName : undefined,
            frequencyFilter: frequencies,
            autoIssue,
            sendNotifications,
            skipDuplicates,
          },
          session
        );
        setExecutionResult(run);
        setStep(3);
        onRunCompleted?.();
      } catch (e: any) {
        alert(e.message);
      } finally {
        setIsExecuting(false);
      }
    }, 800);
  };

  const filteredStudents = previewResult?.students.filter((s) => {
    if (previewFilter === 'ready' && s.validationStatus !== 'ready') return false;
    if (previewFilter === 'warnings' && s.validationStatus === 'ready') return false;
    if (previewSearch) {
      const q = previewSearch.toLowerCase();
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
        {/* Wizard Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
                <FileSpreadsheet className="w-4 h-4" />
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Institutional Bulk Billing Run Engine
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated multi-student invoice generation, discount stacking reconciliation, and batch emission.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Indicator */}
        <div className="flex border-b border-slate-200 bg-white text-xs font-semibold">
          <div
            className={`flex-1 py-3 px-6 border-b-2 flex items-center gap-2 ${
              step === 1 ? 'border-emerald-600 text-emerald-700 bg-emerald-50/20' : 'border-transparent text-slate-500'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[11px]">
              1
            </span>
            <span>Targeting & Scope</span>
          </div>

          <div
            className={`flex-1 py-3 px-6 border-b-2 flex items-center gap-2 ${
              step === 2 ? 'border-emerald-600 text-emerald-700 bg-emerald-50/20' : 'border-transparent text-slate-500'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[11px]">
              2
            </span>
            <span>Pre-Validation & Calculation Preview</span>
          </div>

          <div
            className={`flex-1 py-3 px-6 border-b-2 flex items-center gap-2 ${
              step === 3 ? 'border-emerald-600 text-emerald-700 bg-emerald-50/20' : 'border-transparent text-slate-500'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[11px]">
              3
            </span>
            <span>Execution & Batch Summary</span>
          </div>
        </div>

        {/* Wizard Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Select Billing Period
                  </label>
                  <select
                    value={selectedPeriodId}
                    onChange={(e) => setSelectedPeriodId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                  >
                    {periods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.frequency.toUpperCase()} • Due: {p.dueDate})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Target Student Scope
                  </label>
                  <select
                    value={targetScope}
                    onChange={(e: any) => setTargetScope(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                  >
                    <option value="grade">Specific Grade Level (e.g. Grade 10)</option>
                    <option value="class">Specific Class Roster</option>
                    <option value="all_campus">All Active Students in Campus</option>
                  </select>
                </div>

                {targetScope === 'grade' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Grade Level</label>
                    <select
                      value={selectedGradeName}
                      onChange={(e) => setSelectedGradeName(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                    >
                      <option value="Grade 10">Grade 10 (Senior Secondary)</option>
                      <option value="Grade 9">Grade 9 (Secondary)</option>
                      <option value="Grade 11">Grade 11 (Higher Secondary)</option>
                      <option value="Grade 8">Grade 8 (Middle School)</option>
                    </select>
                  </div>
                )}

                {targetScope === 'class' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Class Section</label>
                    <select
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Frequencies included */}
              <div>
                <label className="font-bold text-slate-700 block mb-1.5">
                  Included Billing Frequencies
                </label>
                <div className="flex flex-wrap gap-2">
                  {(['monthly', 'termly', 'annual', 'one_time'] as BillingFrequency[]).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => toggleFrequency(freq)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                        frequencies.includes(freq)
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      {freq === 'termly' && 'Termly Dues'}
                      {freq === 'monthly' && 'Monthly Tuition'}
                      {freq === 'annual' && 'Annual Levies'}
                      {freq === 'one_time' && 'One-Time Fees'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Automation Rules */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="font-bold text-slate-800 text-xs">Run Automation Policies</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoIssue}
                      onChange={(e) => setAutoIssue(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-slate-800 font-medium">Auto-Issue Invoices</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendNotifications}
                      onChange={(e) => setSendNotifications(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-slate-800 font-medium">Send Parent/Student Alerts</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-slate-800 font-medium">Skip Existing Invoices</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && previewResult && (
            <div className="space-y-6 text-xs">
              {/* Metric Highlights */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Total Scanned</span>
                  <p className="text-lg font-bold text-slate-900">{previewResult.totalStudentsScanned}</p>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <span className="text-emerald-700 text-[10px] uppercase font-bold">Ready to Bill</span>
                  <p className="text-lg font-bold text-emerald-800">{previewResult.readyCount}</p>
                </div>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <span className="text-amber-700 text-[10px] uppercase font-bold">Warnings / Blocked</span>
                  <p className="text-lg font-bold text-amber-800">
                    {previewResult.missingPlanCount + previewResult.duplicateWarningCount}
                  </p>
                </div>
                <div className="p-3 bg-slate-900 text-white rounded-xl">
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Estimated Net Total</span>
                  <p className="text-lg font-bold font-mono text-emerald-400">
                    {MoneyUtil.formatMinor(previewResult.totalEstimatedNetMinor, 'PKR')}
                  </p>
                </div>
              </div>

              {/* Filter and Search */}
              <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => setPreviewFilter('all')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      previewFilter === 'all'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    All ({previewResult.students.length})
                  </button>
                  <button
                    onClick={() => setPreviewFilter('ready')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      previewFilter === 'ready'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-emerald-700 border-emerald-200'
                    }`}
                  >
                    Ready ({previewResult.readyCount})
                  </button>
                  <button
                    onClick={() => setPreviewFilter('warnings')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      previewFilter === 'warnings'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-amber-700 border-amber-200'
                    }`}
                  >
                    Warnings ({previewResult.missingPlanCount + previewResult.duplicateWarningCount})
                  </button>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search student or admission #..."
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Students Pre-flight Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="py-2 px-3">Student Name</th>
                      <th className="py-2 px-3">Admission #</th>
                      <th className="py-2 px-3">Validation Status</th>
                      <th className="py-2 px-3 text-right">Gross</th>
                      <th className="py-2 px-3 text-right">Deductions</th>
                      <th className="py-2 px-3 text-right">Net Payable</th>
                      <th className="py-2 px-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents?.map((item) => (
                      <tr key={item.studentId} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-bold text-slate-900">{item.studentName}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">{item.admissionNumber}</td>
                        <td className="py-2 px-3">
                          {item.validationStatus === 'ready' && (
                            <Badge variant="emerald" size="sm">Ready</Badge>
                          )}
                          {item.validationStatus === 'missing_plan' && (
                            <Badge variant="rose" size="sm">Missing Plan</Badge>
                          )}
                          {item.validationStatus === 'duplicate_warning' && (
                            <Badge variant="amber" size="sm">Duplicate Warning</Badge>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-700">
                          {MoneyUtil.formatMinor(item.grossMinor, 'PKR')}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-emerald-700">
                          {item.discountsMinor > 0 ? `-${MoneyUtil.formatMinor(item.discountsMinor, 'PKR')}` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                          {MoneyUtil.formatMinor(item.netPayableMinor, 'PKR')}
                        </td>
                        <td className="py-2 px-3 text-slate-500 text-[11px]">{item.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && executionResult && (
            <div className="space-y-6 text-xs text-center py-6">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900">
                  Billing Run {executionResult.runNumber} Completed Successfully!
                </h4>
                <p className="text-slate-500 max-w-md mx-auto mt-1">
                  Generated <span className="font-bold text-slate-800">{executionResult.invoicesGeneratedCount} invoices</span> ({executionResult.autoIssue ? 'ISSUED' : 'DRAFT'}) for total billing of{' '}
                  <span className="font-bold font-mono text-emerald-700">
                    {MoneyUtil.formatMinor(executionResult.totalNetBilledMinor, executionResult.currency)}
                  </span>.
                </p>
              </div>

              {/* Generation Logs */}
              <div className="text-left bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-[11px] max-h-48 overflow-y-auto space-y-1">
                {executionResult.generationLogs.map((log: any, i: number) => (
                  <p key={i}>
                    <span className="text-slate-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
                    <span className={log.level === 'warn' ? 'text-amber-400' : 'text-emerald-400'}>
                      {log.level.toUpperCase()}
                    </span>:{' '}
                    {log.message}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            {step === 2 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(1)}
                className="flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Scope</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step === 1 && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleProceedToPreview}
                disabled={previewLoading}
                className="bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <span>{previewLoading ? 'Scanning Roster...' : 'Pre-Validate & Preview'}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}

            {step === 2 && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecute}
                disabled={isExecuting || !previewResult || previewResult.readyCount === 0}
                className="bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5"
              >
                <Play className="w-4 h-4" />
                <span>
                  {isExecuting
                    ? 'Executing Billing Run...'
                    : `Confirm & Generate (${previewResult?.readyCount} Invoices)`}
                </span>
              </Button>
            )}

            {step === 3 && (
              <Button variant="primary" size="sm" onClick={onClose} className="bg-slate-900 hover:bg-slate-800">
                Done & View Invoices
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
