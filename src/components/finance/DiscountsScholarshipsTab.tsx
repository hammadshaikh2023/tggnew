/**
 * The Great Garden School OS - Phase 12A
 * Discounts, Scholarships, Waivers & Sibling Policy Tab
 * Features Verified Family/Guardian Sibling Relationship Inspector.
 */

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  Award,
  FileCheck,
  Clock,
  Plus,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Sliders,
  Sparkles,
  ChevronRight,
  User,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  SiblingDiscountPolicy,
  Scholarship,
  ScholarshipAssignment,
  FeeWaiver,
  LateFeeRule,
} from '../../types/finance';
import { siblingDiscountService, VerifiedSiblingInfo } from '../../services/finance/siblingDiscountService';
import { discountScholarshipService } from '../../services/finance/discountScholarshipService';
import { feeTypeService } from '../../services/finance/feeTypeService';
import { studentService } from '../../services/students/studentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';

interface DiscountsScholarshipsTabProps {
  session?: UserSession | null;
}

export const DiscountsScholarshipsTab: React.FC<DiscountsScholarshipsTabProps> = ({ session }) => {
  const [siblingPolicy, setSiblingPolicy] = useState<SiblingDiscountPolicy>(
    siblingDiscountService.getPolicy()
  );
  const [scholarships, setScholarships] = useState<Scholarship[]>(
    discountScholarshipService.getScholarships()
  );
  const [scholarshipAssignments, setScholarshipAssignments] = useState<ScholarshipAssignment[]>(
    discountScholarshipService.getScholarshipAssignments()
  );
  const [waivers, setWaivers] = useState<FeeWaiver[]>(discountScholarshipService.getWaivers());
  const [lateFeeRules, setLateFeeRules] = useState<LateFeeRule[]>(
    discountScholarshipService.getLateFeeRules()
  );

  const [students] = useState(studentService.getAllStudents().filter((s) => s.status === 'active'));
  const [feeTypes] = useState(feeTypeService.getFeeTypes({ isActive: true }));

  // Sibling Explorer Test Student
  const [explorerStudentId, setExplorerStudentId] = useState(students[0]?.id || '');
  const [exploredSiblingInfo, setExploredSiblingInfo] = useState<VerifiedSiblingInfo | null>(null);

  // Modals
  const [isAssignScholarshipOpen, setIsAssignScholarshipOpen] = useState(false);
  const [isCreateWaiverOpen, setIsCreateWaiverOpen] = useState(false);
  const [isCreateScholarshipOpen, setIsCreateScholarshipOpen] = useState(false);

  // Forms
  const [asgStudentId, setAsgStudentId] = useState(students[0]?.id || '');
  const [asgScholarshipId, setAsgScholarshipId] = useState(scholarships[0]?.id || '');
  const [asgNotes, setAsgNotes] = useState('');

  const [waiverStudentId, setWaiverStudentId] = useState(students[0]?.id || '');
  const [waiverFeeTypeId, setWaiverFeeTypeId] = useState(feeTypes[0]?.id || '');
  const [waiverType, setWaiverType] = useState<'full' | 'percentage' | 'fixed_amount'>('percentage');
  const [waiverValue, setWaiverValue] = useState('50');
  const [waiverReason, setWaiverReason] = useState('Principal discretionary hardship relief');

  const reloadData = () => {
    setSiblingPolicy(siblingDiscountService.getPolicy());
    setScholarships(discountScholarshipService.getScholarships());
    setScholarshipAssignments(discountScholarshipService.getScholarshipAssignments());
    setWaivers(discountScholarshipService.getWaivers());
    setLateFeeRules(discountScholarshipService.getLateFeeRules());
  };

  useEffect(() => {
    const unsub1 = siblingDiscountService.subscribe(reloadData);
    const unsub2 = discountScholarshipService.subscribe(reloadData);
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  useEffect(() => {
    if (explorerStudentId) {
      const info = siblingDiscountService.evaluateSiblingsForStudent(explorerStudentId);
      setExploredSiblingInfo(info);
    }
  }, [explorerStudentId, siblingPolicy]);

  const handleToggleSiblingPolicy = () => {
    siblingDiscountService.updatePolicy({ isEnabled: !siblingPolicy.isEnabled }, session);
  };

  const handleAssignScholarship = (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => s.id === asgStudentId);
    const sc = scholarships.find((s) => s.id === asgScholarshipId);
    if (!st || !sc) return;

    discountScholarshipService.assignScholarship(
      {
        studentId: st.id,
        studentName: st.fullName,
        admissionNumber: st.admissionNumber,
        scholarshipId: sc.id,
        scholarshipName: sc.name,
        scholarshipCode: sc.code,
        academicYearId: 'ay_2025_2026',
        type: sc.type,
        value: sc.value,
        status: 'pending',
        justification: asgNotes || 'Merit award nomination',
        notes: asgNotes,
      },
      session
    );

    setIsAssignScholarshipOpen(false);
    setAsgNotes('');
  };

  const handleCreateWaiver = (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => s.id === waiverStudentId);
    const ft = feeTypes.find((f) => f.id === waiverFeeTypeId);
    if (!st || !ft) return;

    const val = parseFloat(waiverValue) || 0;

    discountScholarshipService.createWaiver(
      {
        organizationId: 'org_the_great_garden',
        campusId: st.campusId || 'campus_tgg_main',
        studentId: st.id,
        studentName: st.fullName,
        admissionNumber: st.admissionNumber,
        feeTypeId: ft.id,
        feeTypeName: ft.name,
        waiverType,
        value: waiverType === 'fixed_amount' ? Math.round(val * 100) : val,
        duration: 'academic_year',
        academicYearId: 'ay_2025_2026',
        reason: waiverReason,
        requestedById: session?.userId || 'system',
        requestedByName: session?.fullName || 'Administrator',
        status: 'submitted',
      },
      session
    );

    setIsCreateWaiverOpen(false);
    setWaiverReason('');
  };

  const handleReviewScholarship = (id: string, decision: 'approved' | 'rejected') => {
    discountScholarshipService.reviewScholarshipAssignment(
      id,
      decision,
      decision === 'approved' ? 'Approved by Committee' : 'Does not meet criteria',
      session
    );
  };

  const handleReviewWaiver = (id: string, decision: 'approved' | 'rejected') => {
    discountScholarshipService.reviewWaiver(
      id,
      decision,
      decision === 'approved' ? 'Approved by Board' : 'Declined',
      session
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Discounts, Scholarships & Waivers</h3>
            <Badge variant="emerald" size="sm">
              Verified Graph Engine
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Guardian-verified sibling policy, merit scholarships, discretionary waivers, and dual-approval workflows.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCreateWaiverOpen(true)}
            leftIcon={<FileCheck className="w-4 h-4" />}
          >
            Request Waiver
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAssignScholarshipOpen(true)}
            leftIcon={<Award className="w-4 h-4" />}
          >
            Award Scholarship
          </Button>
        </div>
      </div>

      {/* Sibling Policy & Live Guardian Graph Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sibling Policy Card */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Institutional Sibling Policy</h4>
                <p className="text-[11px] text-slate-500">
                  Verified via parent/guardian record linkages.
                </p>
              </div>
            </div>

            <button
              onClick={handleToggleSiblingPolicy}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                siblingPolicy.isEnabled
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {siblingPolicy.isEnabled ? 'Policy Active' : 'Policy Disabled'}
            </button>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">Tiered Discount Schedule:</div>
            <div className="grid grid-cols-3 gap-2">
              {siblingPolicy.tiers.map((t) => (
                <div
                  key={t.childOrder}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center"
                >
                  <div className="text-[10px] uppercase font-bold text-slate-500">
                    Child #{t.childOrder} {t.childOrder === 3 && '+'}
                  </div>
                  <div className="text-lg font-black text-slate-900 font-mono mt-1">
                    {t.discountPercentage}%
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {t.childOrder === 1 ? 'Eldest (Base)' : 'Sibling Concession'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-600 space-y-1 border border-slate-200">
            <div className="font-semibold text-slate-800">Policy Rules:</div>
            <div>• Discount applied exclusively to <strong>Tuition Fee</strong> lines.</div>
            <div>• Only active enrolled students sharing a verified primary or secondary guardian count.</div>
            <div>• Oldest child by date of birth receives 0%, subsequent children receive concession.</div>
          </div>
        </div>

        {/* Live Verified Sibling Explorer */}
        <div className="lg:col-span-6 bg-emerald-50/50 p-5 rounded-2xl border border-emerald-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-lg">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Live Sibling Graph Explorer</h4>
                <p className="text-[11px] text-emerald-800">
                  Inspect real guardian links for any enrolled student.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Select Student to Inspect:
            </label>
            <select
              value={explorerStudentId}
              onChange={(e) => setExplorerStudentId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber}) — {s.gradeLevel || 'Class'}
                </option>
              ))}
            </select>
          </div>

          {exploredSiblingInfo && (
            <div className="p-3 bg-white rounded-xl border border-emerald-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Shared Guardian:</span>
                <span className="font-bold text-slate-800">
                  {exploredSiblingInfo.sharedGuardianName || 'No Shared Guardian Linked'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Enrolled Siblings Count:</span>
                <span className="font-bold text-slate-800 font-mono">
                  {exploredSiblingInfo.siblingCount} child(ren) enrolled
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Determined Birth Order:</span>
                <span className="font-bold text-emerald-800">
                  Child #{exploredSiblingInfo.birthOrder}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-700 font-semibold">Eligible Sibling Discount:</span>
                <span className="font-black text-emerald-700 font-mono text-sm">
                  {exploredSiblingInfo.discountPercentage}% OFF Tuition
                </span>
              </div>

              {/* Sibling List Preview */}
              {exploredSiblingInfo.siblings.length > 1 && (
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">
                    Detected Family Order:
                  </div>
                  {exploredSiblingInfo.siblings.map((sib) => (
                    <div
                      key={sib.id}
                      className={`p-1.5 rounded flex items-center justify-between text-[11px] ${
                        sib.isCurrentStudent
                          ? 'bg-emerald-100 text-emerald-900 font-bold'
                          : 'text-slate-600'
                      }`}
                    >
                      <span>
                        #{sib.birthOrder} {sib.name} ({sib.className})
                      </span>
                      <span className="font-mono font-semibold">{sib.discountPercentage}% discount</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scholarships Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Scholarship Awards & Approvals</h4>
            <p className="text-[11px] text-slate-500">
              Institutional merit and financial need allocations.
            </p>
          </div>
          <Badge variant="purple" size="sm">
            {scholarshipAssignments.length} Records
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Scholarship</th>
                <th className="py-2.5 px-4">Concession</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Assigned On</th>
                <th className="py-2.5 px-4 text-right">Approval Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scholarshipAssignments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{a.studentName}</div>
                    <div className="font-mono text-[10px] text-slate-400">{a.admissionNumber}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">{a.scholarshipName}</div>
                    <div className="font-mono text-[10px] text-purple-700">{a.scholarshipCode}</div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {a.type === 'percentage'
                      ? `${a.value}% Tuition`
                      : a.type === 'full_waiver'
                      ? '100% Full Waiver'
                      : MoneyUtil.formatMajor(a.value, 'AED')}
                  </td>
                  <td className="py-3 px-4">
                    <Badge
                      variant={
                        a.status === 'approved'
                          ? 'emerald'
                          : a.status === 'rejected'
                          ? 'red'
                          : 'amber'
                      }
                      size="sm"
                    >
                      {a.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(a.assignedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {a.status === 'pending' && (
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleReviewScholarship(a.id, 'approved')}
                          className="text-emerald-700 hover:bg-emerald-50"
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleReviewScholarship(a.id, 'rejected')}
                          className="text-red-700 hover:bg-red-50"
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                    {a.status === 'approved' && (
                      <span className="text-emerald-700 font-semibold text-[11px] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Discretionary Waivers Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Discretionary Fee Waivers</h4>
            <p className="text-[11px] text-slate-500">
              Targeted waivers for specific heads (e.g. Admission Fee, Activity Fee, Transport).
            </p>
          </div>
          <Badge variant="blue" size="sm">
            {waivers.length} Requests
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Waived Fee Head</th>
                <th className="py-2.5 px-4">Waiver Scope</th>
                <th className="py-2.5 px-4">Reason</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {waivers.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{w.studentName}</div>
                    <div className="font-mono text-[10px] text-slate-400">{w.admissionNumber}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{w.feeTypeName}</td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {w.waiverType === 'full'
                      ? '100% Full'
                      : w.waiverType === 'percentage'
                      ? `${w.value}%`
                      : MoneyUtil.formatMajor(w.value, 'AED')}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{w.reason}</td>
                  <td className="py-3 px-4">
                    <Badge
                      variant={
                        w.status === 'approved'
                          ? 'emerald'
                          : w.status === 'rejected'
                          ? 'red'
                          : 'amber'
                      }
                      size="sm"
                    >
                      {w.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {(w.status === 'submitted' || w.status === 'under_review') && (
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleReviewWaiver(w.id, 'approved')}
                          className="text-emerald-700 hover:bg-emerald-50"
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleReviewWaiver(w.id, 'rejected')}
                          className="text-red-700 hover:bg-red-50"
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Award Scholarship Modal */}
      <Modal
        isOpen={isAssignScholarshipOpen}
        onClose={() => setIsAssignScholarshipOpen(false)}
        title="Award Scholarship to Student"
        description="Select a student and institutional scholarship program."
        size="md"
      >
        <form onSubmit={handleAssignScholarship} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 font-medium mb-1">Student *</label>
            <select
              value={asgStudentId}
              onChange={(e) => setAsgStudentId(e.target.value)}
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
            <label className="block text-slate-700 font-medium mb-1">Scholarship Program *</label>
            <select
              value={asgScholarshipId}
              onChange={(e) => setAsgScholarshipId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {scholarships.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name} ({sc.code}) —{' '}
                  {sc.type === 'percentage'
                    ? `${sc.value}%`
                    : sc.type === 'full_waiver'
                    ? '100%'
                    : sc.value}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Committee / Award Notes</label>
            <input
              type="text"
              placeholder="e.g. Awarded for Grade 10 Board distinction and academic excellence"
              value={asgNotes}
              onChange={(e) => setAsgNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAssignScholarshipOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Submit Award Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Request Waiver Modal */}
      <Modal
        isOpen={isCreateWaiverOpen}
        onClose={() => setIsCreateWaiverOpen(false)}
        title="Request Fee Waiver"
        description="Targeted concession for a specific fee head."
        size="md"
      >
        <form onSubmit={handleCreateWaiver} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 font-medium mb-1">Student *</label>
            <select
              value={waiverStudentId}
              onChange={(e) => setWaiverStudentId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.admissionNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Target Fee Head *</label>
            <select
              value={waiverFeeTypeId}
              onChange={(e) => setWaiverFeeTypeId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {feeTypes.map((ft) => (
                <option key={ft.id} value={ft.id}>
                  {ft.name} ({ft.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-medium mb-1">Waiver Type</label>
              <select
                value={waiverType}
                onChange={(e) => setWaiverType(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                <option value="full">100% Full Waiver</option>
                <option value="percentage">Percentage Concession (%)</option>
                <option value="fixed_amount">Fixed Currency Amount</option>
              </select>
            </div>

            {waiverType !== 'full' && (
              <div>
                <label className="block text-slate-700 font-medium mb-1">Value</label>
                <input
                  type="number"
                  value={waiverValue}
                  onChange={(e) => setWaiverValue(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Justification Reason *</label>
            <input
              type="text"
              required
              value={waiverReason}
              onChange={(e) => setWaiverReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateWaiverOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Submit Waiver
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
