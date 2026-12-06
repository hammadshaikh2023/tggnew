/**
 * The Great Garden School OS - Admission Enrollment Finance & Billing View
 * Configurable admission fee policies, canonical AR invoice reconciliation, and audited exceptions.
 */

import React, { useState, useEffect } from 'react';
import {
  AdmissionFeeBillingPolicy,
  AdmissionEnrollmentConversion,
} from '../../../types/admissions';
import { admissionBillingIntegrationService, AdmissionFinanceException } from '../../../services/admissions/admissionBillingIntegrationService';
import { admissionEnrollmentConversionService } from '../../../services/admissions/admissionEnrollmentConversionService';
import { invoiceService } from '../../../services/finance/invoiceService';
import { useAuth } from '../../../context/AuthContext';
import {
  Receipt,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  FileText,
  Clock,
  Plus,
} from 'lucide-react';

interface AdmissionEnrollmentFinanceViewProps {
  campusId?: string;
}

export const AdmissionEnrollmentFinanceView: React.FC<AdmissionEnrollmentFinanceViewProps> = ({ campusId }) => {
  const { session } = useAuth();
  const [policies, setPolicies] = useState<AdmissionFeeBillingPolicy[]>([]);
  const [conversions, setConversions] = useState<AdmissionEnrollmentConversion[]>([]);
  const [selectedAppIdForException, setSelectedAppIdForException] = useState<string>('');
  const [exceptionType, setExceptionType] = useState<AdmissionFinanceException['exceptionType']>('FULL_WAIVER');
  const [exceptionReason, setExceptionReason] = useState('');
  const [isExceptionModalOpen, setIsExceptionModalOpen] = useState(false);

  const reloadData = () => {
    const pols = admissionBillingIntegrationService.getPolicies(campusId);
    setPolicies(pols);

    const convs = admissionEnrollmentConversionService.getConversions({ campusId });
    setConversions(convs);
  };

  useEffect(() => {
    reloadData();
    const unsub = admissionBillingIntegrationService.subscribe(reloadData);
    return () => unsub();
  }, [campusId]);

  const handleGrantException = () => {
    if (!selectedAppIdForException || !exceptionReason.trim()) {
      alert('Application and mandatory justification reason are required.');
      return;
    }

    try {
      admissionBillingIntegrationService.authorizeException(
        selectedAppIdForException,
        'ofr_manual',
        exceptionType,
        exceptionReason.trim(),
        session
      );
      setIsExceptionModalOpen(false);
      setExceptionReason('');
      reloadData();
      alert('Financial exception successfully authorized and audited.');
    } catch (err) {
      alert(`Error authorizing exception: ${(err as Error).message}`);
    }
  };

  // Metrics
  const totalInvoicedMinor = conversions.reduce((sum, c) => sum + (c.invoiceAmountMinor || 0), 0);
  const totalPaidMinor = conversions.reduce((sum, c) => sum + (c.invoicePaidMinor || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Admission Fee Billing & Financial Status</h1>
          <p className="text-xs text-gray-500 mt-1">
            Track intake fee policies, generated AR invoices, settlement velocity, and authorized fee exceptions.
          </p>
        </div>
        <button
          onClick={() => setIsExceptionModalOpen(true)}
          className="px-4 py-2 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center space-x-1.5 self-start md:self-auto"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Authorize Fee Exception / Waiver</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Total Admission Invoiced</span>
            <Receipt className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-2 font-mono">
            PKR {(totalInvoicedMinor / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[11px] text-gray-400">From {conversions.filter((c) => c.invoiceId).length} issued invoices</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Total Settled Receipts</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2 font-mono">
            PKR {(totalPaidMinor / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[11px] text-emerald-700 font-medium">Reconciled in canonical AR module</span>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500">Active Intake Policies</span>
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-700 mt-2">{policies.length}</p>
          <span className="text-[11px] text-blue-700 font-medium">Configured campus fee schedules</span>
        </div>
      </div>

      {/* Fee Policies List */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
          <Receipt className="w-5 h-5 text-indigo-700" />
          <h2 className="text-sm font-bold text-gray-900">Active Admission Fee Policies</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {policies.map((pol) => (
            <div key={pol.id} className="p-4 border border-indigo-100 bg-indigo-50/30 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-mono text-indigo-700 uppercase tracking-wider block">
                    {pol.feeType.replace('_', ' ')}
                  </span>
                  <h3 className="font-bold text-gray-900 text-sm">{pol.name}</h3>
                </div>
                <span className="font-mono font-bold text-sm text-indigo-900">
                  {pol.currency} {(pol.amountMinor / 100).toFixed(2)}
                </span>
              </div>
              <p className="text-gray-600 text-[11px]">{pol.description}</p>
              <div className="pt-2 border-t border-indigo-100 flex items-center justify-between text-[11px] text-gray-500">
                <span>Enforcement: <strong className="text-gray-800">{pol.enforcement}</strong></span>
                <span>Due: <strong className="text-gray-800">{pol.dueDaysAfterOffer} days</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Invoices List */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 font-bold text-sm text-gray-900">
          Generated Intake Invoices & Settlement
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Student & App #</th>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Net Amount</th>
                <th className="py-3 px-4">Paid Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Converted Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {conversions.filter((c) => c.invoiceId).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-400">
                    No intake invoices issued yet.
                  </td>
                </tr>
              ) : (
                conversions
                  .filter((c) => c.invoiceId)
                  .map((conv) => (
                    <tr key={conv.id} className="hover:bg-gray-50 transition">
                      <td className="py-3 px-4">
                        <div className="font-bold text-gray-900">{conv.applicantName}</div>
                        <div className="text-[11px] text-gray-500 font-mono">{conv.studentAdmissionNumber}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-indigo-700">
                        {conv.invoiceNumber}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold">
                        {conv.invoiceCurrency || 'PKR'} {((conv.invoiceAmountMinor || 0) / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-700 font-semibold">
                        {conv.invoiceCurrency || 'PKR'} {((conv.invoicePaidMinor || 0) / 100).toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            conv.billingStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : conv.billingStatus === 'PARTIALLY_PAID'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {conv.billingStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-500">
                        {conv.completedAt ? new Date(conv.completedAt).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Exception Modal */}
      {isExceptionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-200">
            <div className="bg-gradient-to-r from-indigo-800 to-indigo-950 px-6 py-4 text-white flex items-center justify-between">
              <h2 className="text-base font-bold">Authorize Financial Exception</h2>
              <button onClick={() => setIsExceptionModalOpen(false)} className="text-indigo-200 hover:text-white">✕</button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Target Application ID</label>
                <input
                  type="text"
                  value={selectedAppIdForException}
                  onChange={(e) => setSelectedAppIdForException(e.target.value)}
                  placeholder="e.g. appl_001"
                  className="w-full p-2 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Exception Type</label>
                <select
                  value={exceptionType}
                  onChange={(e) => setExceptionType(e.target.value as any)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-xs"
                >
                  <option value="FULL_WAIVER">Full Admission Fee Waiver</option>
                  <option value="PAYMENT_DEFERRAL">Payment Deferral (30 Days)</option>
                  <option value="CUSTOM_PLAN">Custom Bursary Installment Plan</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Mandatory Justification *</label>
                <textarea
                  value={exceptionReason}
                  onChange={(e) => setExceptionReason(e.target.value)}
                  placeholder="e.g. Staff child full scholarship policy approved by Board of Governors."
                  rows={3}
                  className="w-full p-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end space-x-2">
              <button
                onClick={() => setIsExceptionModalOpen(false)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleGrantException}
                className="px-4 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs rounded-lg shadow-xs"
              >
                Authorize Exception
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
