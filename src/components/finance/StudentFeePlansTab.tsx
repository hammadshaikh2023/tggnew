/**
 * The Great Garden School OS - Phase 12A
 * Student Fee Plans Management Tab
 * Supports Individual and Bulk Assignment, Live Preview, Sibling/Scholarship Deductions,
 * and Status Lifecycle Transitions.
 */

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Users,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  ChevronRight,
  Calculator,
  Eye,
  ShieldCheck,
  UserCheck,
  Ban,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  StudentFeePlan,
  StudentFeePlanStatus,
  FeePlanPreviewResult,
} from '../../types/finance';
import { studentFeePlanService } from '../../services/finance/studentFeePlanService';
import { feeStructureService } from '../../services/finance/feeStructureService';
import { feeCalculationService } from '../../services/finance/feeCalculationService';
import { studentService } from '../../services/students/studentService';
import { classSectionService } from '../../services/academic/classSectionService';
import { academicYearService } from '../../services/academic/academicYearService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';

interface StudentFeePlansTabProps {
  session?: UserSession | null;
}

export const StudentFeePlansTab: React.FC<StudentFeePlansTabProps> = ({ session }) => {
  const [plans, setPlans] = useState<StudentFeePlan[]>(studentFeePlanService.getFeePlans());
  const [students] = useState(studentService.getAllStudents().filter((s) => s.status === 'active'));
  const [structures] = useState(feeStructureService.getStructures());
  const [academicYears] = useState(academicYearService.getAllAcademicYears());

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  // Selected Plan for Detail Modal
  const [selectedPlan, setSelectedPlan] = useState<StudentFeePlan | null>(null);

  // Single Assignment Modal
  const [isSingleAssignOpen, setIsSingleAssignOpen] = useState(false);
  const [assignStudentId, setAssignStudentId] = useState(students[0]?.id || '');
  const [assignStructureId, setAssignStructureId] = useState(
    structures.find((s) => s.status === 'ACTIVE')?.id || structures[0]?.id || ''
  );
  const [assignAcademicYearId, setAssignAcademicYearId] = useState(
    academicYears[0]?.id || 'ay_2025_2026'
  );
  const [optedInFeeTypeIds, setOptedInFeeTypeIds] = useState<string[]>([]);
  const [assignNotes, setAssignNotes] = useState('');
  const [previewResult, setPreviewResult] = useState<FeePlanPreviewResult | null>(null);
  const [singleError, setSingleError] = useState<string | null>(null);

  // Bulk Assignment Modal
  const [isBulkAssignOpen, setIsBulkAssignOpen] = useState(false);
  const [bulkGradeLevel, setBulkGradeLevel] = useState('Grade 1 - 5 (Primary)');
  const [bulkStructureId, setBulkStructureId] = useState(structures[0]?.id || '');
  const [bulkAcademicYearId, setBulkAcademicYearId] = useState(
    academicYears[0]?.id || 'ay_2025_2026'
  );
  const [bulkOverwrite, setBulkOverwrite] = useState(false);
  const [bulkResult, setBulkResult] = useState<{
    assignedCount: number;
    skippedCount: number;
    errors: string[];
  } | null>(null);

  const reloadPlans = () => {
    setPlans(
      studentFeePlanService.getFeePlans({
        status: statusFilter !== 'all' ? (statusFilter as StudentFeePlanStatus) : undefined,
        search: searchQuery || undefined,
      })
    );
  };

  useEffect(() => {
    const unsub = studentFeePlanService.subscribe(() => {
      reloadPlans();
      if (selectedPlan) {
        const fresh = studentFeePlanService.getFeePlanById(selectedPlan.id);
        if (fresh) setSelectedPlan(fresh);
      }
    });
    return unsub;
  }, [selectedPlan]);

  useEffect(() => {
    reloadPlans();
  }, [searchQuery, statusFilter]);

  // Recalculate preview whenever student, structure, or opt-ins change
  useEffect(() => {
    if (!assignStudentId || !assignStructureId) {
      setPreviewResult(null);
      return;
    }
    const struct = feeStructureService.getStructureById(assignStructureId);
    if (!struct) {
      setPreviewResult(null);
      return;
    }

    try {
      const prev = feeCalculationService.previewFeePlan(
        assignStudentId,
        struct,
        optedInFeeTypeIds
      );
      setPreviewResult(prev);
    } catch {
      setPreviewResult(null);
    }
  }, [assignStudentId, assignStructureId, optedInFeeTypeIds]);

  const handleToggleOptIn = (feeTypeId: string) => {
    if (optedInFeeTypeIds.includes(feeTypeId)) {
      setOptedInFeeTypeIds(optedInFeeTypeIds.filter((id) => id !== feeTypeId));
    } else {
      setOptedInFeeTypeIds([...optedInFeeTypeIds, feeTypeId]);
    }
  };

  const handleAssignSinglePlan = (e: React.FormEvent) => {
    e.preventDefault();
    setSingleError(null);

    try {
      const newPlan = studentFeePlanService.assignFeePlan(
        {
          studentId: assignStudentId,
          feeStructureId: assignStructureId,
          academicYearId: assignAcademicYearId,
          optedInOptionalFeeTypeIds: optedInFeeTypeIds,
          notes: assignNotes.trim() || undefined,
          status: 'ACTIVE',
        },
        session
      );

      setIsSingleAssignOpen(false);
      setAssignNotes('');
      setOptedInFeeTypeIds([]);
      setSelectedPlan(newPlan);
      reloadPlans();
    } catch (err: any) {
      setSingleError(err.message || 'Failed to assign fee plan.');
    }
  };

  const handleBulkAssign = (e: React.FormEvent) => {
    e.preventDefault();
    setBulkResult(null);

    try {
      const res = studentFeePlanService.bulkAssignFeePlan(
        {
          gradeLevel: bulkGradeLevel,
          feeStructureId: bulkStructureId,
          academicYearId: bulkAcademicYearId,
          optedInOptionalFeeTypeIds: [],
          overwriteExisting: bulkOverwrite,
        },
        session
      );

      setBulkResult(res);
      reloadPlans();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleUpdateStatus = (planId: string, status: StudentFeePlanStatus) => {
    try {
      studentFeePlanService.updatePlanStatus(planId, status, `Manual update by admin`, session);
      reloadPlans();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleToggleOptInOnExisting = (feeTypeId: string) => {
    if (!selectedPlan) return;
    const currentOpted = selectedPlan.lineItems
      .filter((l) => !l.isMandatory && l.isOptedIn)
      .map((l) => l.feeTypeId);

    const nextOpted = currentOpted.includes(feeTypeId)
      ? currentOpted.filter((id) => id !== feeTypeId)
      : [...currentOpted, feeTypeId];

    try {
      const updated = studentFeePlanService.updateOptionalFeeOptIns(
        selectedPlan.id,
        nextOpted,
        session
      );
      setSelectedPlan(updated);
      reloadPlans();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const activeStructure = structures.find((s) => s.id === assignStructureId);
  const optionalItemsInActiveStructure =
    activeStructure?.lineItems.filter((i) => !i.isMandatory) || [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Student Fee Plans & Rosters</h3>
            <Badge variant="blue" size="sm">
              {plans.length} Active Accounts
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Individualized billing contracts, sibling discount evaluations, scholarships, optional add-ons, and payment plans.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setBulkResult(null);
              setIsBulkAssignOpen(true);
            }}
            leftIcon={<Users className="w-4 h-4" />}
          >
            Bulk Class Assignment
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSingleError(null);
              setOptedInFeeTypeIds([]);
              setIsSingleAssignOpen(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Assign Individual Plan
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search student, admission #, structure..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="all">All Plan Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="DRAFT">Draft</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Student Plans Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4">Assigned Structure</th>
                <th className="py-3 px-4">Base Mandatory</th>
                <th className="py-3 px-4">Optional Add-ons</th>
                <th className="py-3 px-4">Deductions</th>
                <th className="py-3 px-4">Net Planned Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plans.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No student fee plans found matching your criteria.
                  </td>
                </tr>
              ) : (
                plans.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPlan(p)}
                    className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{p.studentName}</div>
                      <div className="font-mono text-[11px] text-slate-400">{p.admissionNumber}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-700">{p.className}</span>
                      <div className="text-[10px] text-slate-400">{p.sectionName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{p.feeStructureName}</div>
                      <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                        v{p.feeStructureVersion}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {MoneyUtil.formatMajor(p.baseMandatoryTotalMinor, p.currency)}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {p.optionalAddonsTotalMinor > 0 ? (
                        <span className="text-amber-700 font-semibold">
                          +{MoneyUtil.formatMajor(p.optionalAddonsTotalMinor, p.currency)}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {p.totalAdjustmentsDeductionMinor > 0 ? (
                        <span className="text-emerald-700 font-semibold">
                          -{MoneyUtil.formatMajor(p.totalAdjustmentsDeductionMinor, p.currency)}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        {MoneyUtil.formatMajor(p.netPlannedTotalMinor, p.currency)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Term: {MoneyUtil.formatMajor(Math.round(p.netPlannedTotalMinor / 3), p.currency)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          p.status === 'ACTIVE'
                            ? 'emerald'
                            : p.status === 'DRAFT'
                            ? 'blue'
                            : p.status === 'SUSPENDED'
                            ? 'amber'
                            : 'gray'
                        }
                        size="sm"
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <ChevronRight className="w-4 h-4 text-slate-400 inline" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Single Plan Assignment Modal */}
      <Modal
        isOpen={isSingleAssignOpen}
        onClose={() => setIsSingleAssignOpen(false)}
        title="Assign Individual Student Fee Plan"
        description="Select a student and fee structure to generate an individualized billing contract."
        size="lg"
      >
        <form onSubmit={handleAssignSinglePlan} className="space-y-4 text-xs">
          {singleError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{singleError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-medium mb-1">Select Enrolled Student *</label>
              <select
                required
                value={assignStudentId}
                onChange={(e) => setAssignStudentId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.admissionNumber}) — {s.gradeLevel || 'Class'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-medium mb-1">Target Fee Structure *</label>
              <select
                required
                value={assignStructureId}
                onChange={(e) => setAssignStructureId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {structures.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.code} v{st.version}) [{st.status}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Add-on Selector */}
          {optionalItemsInActiveStructure.length > 0 && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="font-semibold text-slate-800 mb-2">Optional Services & Add-ons</div>
              <div className="grid grid-cols-2 gap-2">
                {optionalItemsInActiveStructure.map((item) => (
                  <label
                    key={item.feeTypeId}
                    className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer hover:border-emerald-400 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={optedInFeeTypeIds.includes(item.feeTypeId)}
                      onChange={() => handleToggleOptIn(item.feeTypeId)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="text-[11px]">
                      <div className="font-semibold text-slate-800">{item.feeTypeName}</div>
                      <div className="text-slate-500">
                        {MoneyUtil.formatMajor(item.amountMinor, activeStructure?.currency || 'AED')}{' '}
                        • {item.frequency}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Live Calculation Preview Engine */}
          {previewResult && (
            <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-emerald-700" />
                  Live Fee Calculation Breakdown
                </span>
                <span className="font-mono text-xs font-bold text-emerald-800">
                  Currency: {previewResult.currency}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-[11px]">
                <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                  <div className="text-slate-500">Base Mandatory</div>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                    {MoneyUtil.formatMajor(
                      previewResult.breakdown.baseMandatoryMinor,
                      previewResult.currency
                    )}
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                  <div className="text-slate-500">Optional Add-ons</div>
                  <div className="font-mono font-bold text-amber-700 text-sm mt-0.5">
                    +{MoneyUtil.formatMajor(
                      previewResult.breakdown.optionalSelectedMinor,
                      previewResult.currency
                    )}
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-emerald-100">
                  <div className="text-slate-500">Total Deductions</div>
                  <div className="font-mono font-bold text-emerald-700 text-sm mt-0.5">
                    -{MoneyUtil.formatMajor(
                      previewResult.breakdown.totalDeductionsMinor,
                      previewResult.currency
                    )}
                  </div>
                </div>
              </div>

              {/* Sibling & Scholarship Callouts */}
              {previewResult.breakdown.siblingDetails && (
                <div className="flex items-center gap-2 text-[11px] p-2 bg-emerald-100/70 text-emerald-900 rounded-lg">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    <strong>Verified Sibling Policy:</strong> Child #{previewResult.breakdown.siblingDetails.birthOrder} of {previewResult.breakdown.siblingDetails.siblingCount} enrolled siblings eligible for {previewResult.breakdown.siblingDetails.discountPercentage}% discount (-{MoneyUtil.formatMajor(previewResult.breakdown.siblingDiscountMinor, previewResult.currency)})
                  </span>
                </div>
              )}

              {previewResult.breakdown.scholarshipDetails && (
                <div className="flex items-center gap-2 text-[11px] p-2 bg-purple-100/70 text-purple-900 rounded-lg">
                  <UserCheck className="w-4 h-4 text-purple-700 shrink-0" />
                  <span>
                    <strong>Scholarship Applied:</strong> {previewResult.breakdown.scholarshipDetails.name} (-{MoneyUtil.formatMajor(previewResult.breakdown.scholarshipDiscountMinor, previewResult.currency)})
                  </span>
                </div>
              )}

              {/* Final Net Totals */}
              <div className="pt-2 border-t border-emerald-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-800">
                    Net Planned Annual
                  </span>
                  <div className="text-lg font-black text-slate-900 font-mono">
                    {MoneyUtil.formatMajor(
                      previewResult.breakdown.finalPlannedAnnualMinor,
                      previewResult.currency
                    )}
                  </div>
                </div>

                <div className="text-right text-[11px] text-slate-600">
                  <div>
                    Termly (3x):{' '}
                    <strong className="text-slate-900">
                      {MoneyUtil.formatMajor(
                        previewResult.breakdown.finalPlannedTermlyMinor,
                        previewResult.currency
                      )}
                    </strong>
                  </div>
                  <div>
                    Monthly (12x):{' '}
                    <strong className="text-slate-900">
                      {MoneyUtil.formatMajor(
                        previewResult.breakdown.finalPlannedMonthlyMinor,
                        previewResult.currency
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-700 font-medium mb-1">Administrative Notes</label>
            <input
              type="text"
              placeholder="e.g. Approved special installment plan by Finance Director"
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsSingleAssignOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Confirm & Assign Fee Plan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Bulk Assignment Modal */}
      <Modal
        isOpen={isBulkAssignOpen}
        onClose={() => setIsBulkAssignOpen(false)}
        title="Bulk Assign Fee Plan to Grade or Class"
        description="Assign a standardized fee structure to all enrolled active students."
        size="md"
      >
        <form onSubmit={handleBulkAssign} className="space-y-4 text-xs">
          {bulkResult && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800">
              <div className="font-bold">Bulk Assignment Complete</div>
              <div className="mt-1">
                Successfully assigned: <strong>{bulkResult.assignedCount}</strong> students.
              </div>
              <div>
                Skipped (already have active plan): <strong>{bulkResult.skippedCount}</strong>
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-700 font-medium mb-1">Target Grade Level *</label>
            <input
              type="text"
              required
              value={bulkGradeLevel}
              onChange={(e) => setBulkGradeLevel(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Target Fee Structure *</label>
            <select
              required
              value={bulkStructureId}
              onChange={(e) => setBulkStructureId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {structures.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.code}) [{st.status}]
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={bulkOverwrite}
              onChange={(e) => setBulkOverwrite(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-slate-800 font-medium">
              Overwrite / supersede existing active plans for this academic year
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsBulkAssignOpen(false)}
            >
              Close
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Execute Bulk Assignment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Plan Details & Line Item Manager Modal */}
      {selectedPlan && (
        <Modal
          isOpen={!!selectedPlan}
          onClose={() => setSelectedPlan(null)}
          title={`Fee Plan: ${selectedPlan.studentName}`}
          description={`${selectedPlan.admissionNumber} • ${selectedPlan.className} • ${selectedPlan.feeStructureName} (v${selectedPlan.feeStructureVersion})`}
          size="lg"
        >
          <div className="space-y-4 text-xs">
            {/* Action & Status Row */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    selectedPlan.status === 'ACTIVE'
                      ? 'emerald'
                      : selectedPlan.status === 'DRAFT'
                      ? 'blue'
                      : selectedPlan.status === 'SUSPENDED'
                      ? 'amber'
                      : 'gray'
                  }
                  size="md"
                >
                  Status: {selectedPlan.status}
                </Badge>
                <span className="font-mono text-slate-500 text-[11px]">
                  Assigned on: {new Date(selectedPlan.assignedAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {selectedPlan.status === 'ACTIVE' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUpdateStatus(selectedPlan.id, 'SUSPENDED')}
                  >
                    Suspend Plan
                  </Button>
                )}
                {selectedPlan.status === 'SUSPENDED' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleUpdateStatus(selectedPlan.id, 'ACTIVE')}
                  >
                    Reactivate
                  </Button>
                )}
                {selectedPlan.status !== 'CANCELLED' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUpdateStatus(selectedPlan.id, 'CANCELLED')}
                  >
                    Cancel Plan
                  </Button>
                )}
              </div>
            </div>

            {/* Line Items & Optional Addons Toggles */}
            <div>
              <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">
                Line Items & Opt-In Configuration
              </h5>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-700 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Fee Head</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Frequency</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Opted In</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {selectedPlan.lineItems.map((item) => (
                      <tr key={item.lineItemId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {item.feeTypeName}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{item.categoryName}</td>
                        <td className="py-2.5 px-3 capitalize text-slate-700">
                          {item.frequency.replace('_', ' ')}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          {MoneyUtil.formatMajor(item.amountMinor, selectedPlan.currency)}
                        </td>
                        <td className="py-2.5 px-3">
                          {item.isMandatory ? (
                            <span className="text-blue-700 font-bold">Mandatory</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleOptInOnExisting(item.feeTypeId)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                                item.isOptedIn
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-red-100 hover:text-red-800'
                                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-800'
                              }`}
                            >
                              {item.isOptedIn ? 'Opted In (Click to Opt Out)' : 'Opted Out (Click to Opt In)'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Adjustments & Deductions */}
            {selectedPlan.adjustments.length > 0 && (
              <div>
                <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">
                  Applied Adjustments & Discounts
                </h5>
                <div className="space-y-1.5">
                  {selectedPlan.adjustments.map((adj) => (
                    <div
                      key={adj.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200 text-emerald-950"
                    >
                      <div>
                        <div className="font-semibold">{adj.name}</div>
                        <div className="text-[10px] text-emerald-700">{adj.reason}</div>
                      </div>
                      <div className="font-mono font-bold text-emerald-800">
                        -{MoneyUtil.formatMajor(adj.amountMinor, selectedPlan.currency)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Total Financial Summary */}
            <div className="p-4 bg-slate-900 text-white rounded-xl flex items-center justify-between">
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">
                  Net Annual Contract Amount
                </div>
                <div className="text-xl font-bold font-mono text-emerald-400">
                  {MoneyUtil.formatMajor(selectedPlan.netPlannedTotalMinor, selectedPlan.currency)}
                </div>
              </div>
              <div className="text-right text-xs text-slate-300">
                <div>
                  Per Term (3x):{' '}
                  <strong className="text-white">
                    {MoneyUtil.formatMajor(
                      Math.round(selectedPlan.netPlannedTotalMinor / 3),
                      selectedPlan.currency
                    )}
                  </strong>
                </div>
                <div>
                  Per Month (12x):{' '}
                  <strong className="text-white">
                    {MoneyUtil.formatMajor(
                      Math.round(selectedPlan.netPlannedTotalMinor / 12),
                      selectedPlan.currency
                    )}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
