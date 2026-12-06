/**
 * The Great Garden School OS - Refunds & Approvals Management Tab
 * Phase 12C - Dual-Approval Workflow, Segregation of Duties & Controlled Payouts
 */

import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  User,
  Building,
  DollarSign,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import { PaymentRefund } from '../../types/finance';
import { paymentService } from '../../services/finance/paymentService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface RefundsTabProps {
  session: UserSession | null;
}

export const RefundsTab: React.FC<RefundsTabProps> = ({ session }) => {
  const [refunds, setRefunds] = useState<PaymentRefund[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Reject Modal state
  const [rejectingRefund, setRejectingRefund] = useState<PaymentRefund | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshRefunds = () => {
    setRefunds(paymentService.getRefunds());
  };

  useEffect(() => {
    refreshRefunds();
  }, []);

  const filteredRefunds = refunds.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        r.refundNumber.toLowerCase().includes(q) ||
        r.paymentNumber.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.admissionNumber.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalCompletedMinor = refunds
    .filter((r) => r.status === 'completed')
    .reduce((sum, r) => sum + r.amountMinor, 0);

  const pendingApprovalCount = refunds.filter(
    (r) => r.status === 'requested' || r.status === 'under_review'
  ).length;

  const dualApprovalNeededCount = refunds.filter(
    (r) => r.requiresDualApproval && (r.status === 'requested' || r.status === 'under_review')
  ).length;

  const handleApprove = (refund: PaymentRefund, action: 'primary_approve' | 'dual_approve') => {
    setError(null);
    try {
      paymentService.approveRefund(refund.id, action, undefined, session);
      refreshRefunds();
    } catch (err: any) {
      setError(err.message || 'Approval action failed');
    }
  };

  const handleConfirmReject = () => {
    if (!rejectingRefund) return;
    if (!rejectReason.trim()) {
      setError('Please provide a reason for rejecting this refund request.');
      return;
    }

    setIsRejecting(true);
    try {
      paymentService.approveRefund(rejectingRefund.id, 'reject', rejectReason, session);
      refreshRefunds();
      setRejectingRefund(null);
      setRejectReason('');
    } catch (err: any) {
      setError(err.message || 'Rejection failed');
    } finally {
      setIsRejecting(false);
    }
  };

  const getStatusBadge = (status: PaymentRefund['status']) => {
    switch (status) {
      case 'completed':
        return <Badge variant="emerald" size="sm">Completed Payout</Badge>;
      case 'approved':
        return <Badge variant="indigo" size="sm">Approved (Ready)</Badge>;
      case 'under_review':
        return <Badge variant="amber" size="sm">Dual Approval Needed</Badge>;
      case 'requested':
        return <Badge variant="amber" size="sm">Pending Approval</Badge>;
      case 'rejected':
        return <Badge variant="rose" size="sm">Rejected</Badge>;
      default:
        return <Badge variant="slate" size="sm">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-800 text-xs font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Disbursed</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-2">
            {MoneyUtil.format(totalCompletedMinor, 'PKR')}
          </div>
          <p className="text-xs text-slate-500 mt-1">Total completed refund payouts</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending Approvals</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-amber-700 mt-2">
            {pendingApprovalCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">Awaiting principal or finance authorization</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dual Approval Pipeline</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-indigo-700 mt-2">
            {dualApprovalNeededCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">Requests &ge; ₨ 25,000 requiring 2 sign-offs</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Refund #, Payment #, Student, Reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="requested">Pending Initial Approval</option>
            <option value="under_review">Under Review (Dual Approval)</option>
            <option value="completed">Completed Payouts</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Refunds Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Refund Number</th>
                <th className="py-3 px-4">Student & Origin Payment</th>
                <th className="py-3 px-4">Category & Justification</th>
                <th className="py-3 px-4">Disbursement Method</th>
                <th className="py-3 px-4 text-right">Refund Amount</th>
                <th className="py-3 px-4 text-center">Status & Dual Flow</th>
                <th className="py-3 px-4 text-right">Approval Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRefunds.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No refund requests found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRefunds.map((refund) => {
                  const canPrimaryApprove =
                    refund.status === 'requested' || (!refund.approvedById && refund.status !== 'rejected');
                  const canDualApprove =
                    refund.requiresDualApproval &&
                    refund.status === 'under_review' &&
                    !refund.dualApprovedById;

                  return (
                    <tr key={refund.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-900 flex items-center gap-1.5">
                          <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                          {refund.refundNumber}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(refund.requestedAt).toLocaleDateString('en-GB')}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          By: {refund.requestedByName}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{refund.studentName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{refund.admissionNumber}</div>
                        <div className="font-mono text-[10px] text-indigo-600 mt-0.5 font-semibold">
                          Orig: {refund.paymentNumber}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900 capitalize">
                          {refund.category.replace(/_/g, ' ')}
                        </div>
                        <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5" title={refund.reason}>
                          {refund.reason}
                        </div>
                        {refund.rejectionReason && (
                          <div className="text-[10px] text-rose-600 font-medium mt-1">
                            Rejection: {refund.rejectionReason}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 uppercase text-[11px]">
                          {refund.method.replace('_', ' ')}
                        </div>
                        {refund.destinationDetails && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            <div>{refund.destinationDetails.bankName}</div>
                            <div className="font-mono">{refund.destinationDetails.accountNumber}</div>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="font-mono font-bold text-slate-900 text-sm">
                          {MoneyUtil.format(refund.amountMinor, refund.currency)}
                        </div>
                        {refund.requiresDualApproval && (
                          <div className="text-[10px] font-semibold text-amber-700 mt-0.5">
                            Requires 2 Sign-Offs
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex flex-col items-center gap-1">
                          {getStatusBadge(refund.status)}
                          {refund.approvedByName && (
                            <span className="text-[10px] text-slate-500">
                              Appr 1: {refund.approvedByName}
                            </span>
                          )}
                          {refund.dualApprovedByName && (
                            <span className="text-[10px] text-indigo-700 font-semibold">
                              Appr 2: {refund.dualApprovedByName}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {canPrimaryApprove && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleApprove(refund, 'primary_approve')}
                              className="text-[11px] py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              <span>Authorize</span>
                            </Button>
                          )}

                          {canDualApprove && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleApprove(refund, 'dual_approve')}
                              className="text-[11px] py-1 px-2.5 bg-indigo-600 hover:bg-indigo-700"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                              <span>Dual Authorize</span>
                            </Button>
                          )}

                          {(refund.status === 'requested' || refund.status === 'under_review') && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setRejectingRefund(refund)}
                              className="text-[11px] py-1 px-2 text-rose-600 hover:bg-rose-50 border-rose-200"
                            >
                              <XCircle className="w-3.5 h-3.5 mr-1" />
                              <span>Reject</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectingRefund)}
        onClose={() => {
          setRejectingRefund(null);
          setRejectReason('');
        }}
        title={`Reject Refund Request (${rejectingRefund?.refundNumber})`}
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Please document the administrative reason for rejecting this refund request. This will be recorded in the audit trail.
          </p>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Rejection Justification <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="e.g. Terms of admission specify security deposit is non-refundable prior to formal clearance..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRejectingRefund(null);
                setRejectReason('');
              }}
              disabled={isRejecting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmReject}
              disabled={isRejecting}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {isRejecting ? 'Rejecting...' : 'Confirm Rejection'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
