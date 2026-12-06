import React, { useState } from 'react';
import {
  Scale,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { ThreeWayMatchRecord } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { threeWayMatchService } from '../../../services/procurement/threeWayMatchService';
import { MoneyUtil } from '../../../utils/money';

interface ThreeWayMatchDashboardProps {
  session?: UserSession | null;
}

export const ThreeWayMatchDashboard: React.FC<ThreeWayMatchDashboardProps> = ({ session }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedMatch, setSelectedMatch] = useState<ThreeWayMatchRecord | null>(null);
  const [isResolveOpen, setIsResolveOpen] = useState(false);
  const [resolveNotes, setResolveNotes] = useState('');

  const matches = threeWayMatchService.getAllMatches({
    search,
    status: statusFilter || undefined,
  });

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatch || !resolveNotes.trim()) return;

    try {
      const updated = threeWayMatchService.resolveMatch(selectedMatch.id, resolveNotes, session);
      setSelectedMatch(updated);
      setIsResolveOpen(false);
      setResolveNotes('');
    } catch (err: any) {
      alert(err.message || 'Error resolving match');
    }
  };

  return (
    <div className="space-y-4">
      {/* Notice Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
          <Scale className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Authoritative Three-Way Reconciliation Foundation
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Factual matching layer comparing <strong>Purchase Order Commitment</strong> vs{' '}
            <strong>Verified Goods Receipt</strong> vs <strong>Finance Supplier Invoice</strong>.
            This module highlights discrepancies for authorized accountants; it does NOT automatically execute supplier disbursements.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search PO #, vendor, invoice ref, GR #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Match States</option>
            <option value="MATCHED">Matched</option>
            <option value="PARTIAL_MATCH">Partial Match</option>
            <option value="VARIANCE">Discrepancy / Variance</option>
            <option value="MISSING_RECEIPT">Missing Receipt</option>
            <option value="MISSING_INVOICE">Missing Invoice</option>
          </select>
        </div>
      </div>

      {/* Grid: Matches list & Detail pane */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Matches list */}
        <div className="lg:col-span-1 space-y-3">
          {matches.map((m) => {
            const isSelected = selectedMatch?.id === m.id;
            return (
              <div
                key={m.id}
                onClick={() => setSelectedMatch(m)}
                className={`bg-white rounded-xl border p-4 shadow-xs cursor-pointer transition-all ${
                  isSelected
                    ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">{m.purchaseOrderNumber}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      m.status === 'MATCHED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : m.status === 'VARIANCE'
                        ? 'bg-rose-100 text-rose-800'
                        : m.status === 'PARTIAL_MATCH'
                        ? 'bg-teal-100 text-teal-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {m.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="font-semibold text-slate-800 text-xs mt-1 truncate">{m.vendorName}</div>

                <div className="grid grid-cols-3 gap-1 my-2.5 p-2 bg-slate-50 rounded-lg text-[10px] text-center">
                  <div>
                    <span className="text-slate-400 block">PO Value</span>
                    <strong className="text-slate-800">{MoneyUtil.format(m.poTotal, m.currency)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Received</span>
                    <strong className="text-emerald-700">{MoneyUtil.format(m.receivedTotal, m.currency)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Invoiced</span>
                    <strong className="text-indigo-700">
                      {m.invoicedTotal !== undefined ? MoneyUtil.format(m.invoicedTotal, m.currency) : '—'}
                    </strong>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 line-clamp-1">{m.varianceSummary}</div>
              </div>
            );
          })}
        </div>

        {/* Right: Detailed Comparison */}
        <div className="lg:col-span-2">
          {selectedMatch ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {selectedMatch.purchaseOrderNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        selectedMatch.status === 'MATCHED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedMatch.status === 'VARIANCE'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {selectedMatch.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedMatch.vendorName}</div>
                </div>

                {selectedMatch.status === 'VARIANCE' && !selectedMatch.resolved && (
                  <button
                    onClick={() => setIsResolveOpen(true)}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                  >
                    Resolve Discrepancy
                  </button>
                )}
              </div>

              {/* 3 Pillars Comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    1. Purchase Order
                  </div>
                  <div className="font-mono font-bold text-slate-800 text-xs mt-1">
                    {selectedMatch.purchaseOrderNumber}
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {MoneyUtil.format(selectedMatch.poTotal, selectedMatch.currency)}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    2. Goods Receipt
                  </div>
                  <div className="font-mono font-bold text-slate-800 text-xs mt-1">
                    {selectedMatch.goodsReceiptNumber || 'Not Yet Received'}
                  </div>
                  <div className="text-sm font-bold text-emerald-700 mt-1">
                    {MoneyUtil.format(selectedMatch.receivedTotal, selectedMatch.currency)}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    3. Supplier Invoice
                  </div>
                  <div className="font-mono font-bold text-slate-800 text-xs mt-1">
                    {selectedMatch.financeInvoiceReference || 'Awaiting Invoice Entry'}
                  </div>
                  <div className="text-sm font-bold text-indigo-700 mt-1">
                    {selectedMatch.invoicedTotal !== undefined
                      ? MoneyUtil.format(selectedMatch.invoicedTotal, selectedMatch.currency)
                      : 'Pending Entry'}
                  </div>
                </div>
              </div>

              {/* Variance Analysis Box */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-800 text-xs">Factual Variance Summary</div>
                <div className="text-slate-600 mt-0.5 leading-relaxed">{selectedMatch.varianceSummary}</div>
                {selectedMatch.reconciliationNotes && (
                  <div className="mt-2 pt-2 border-t border-slate-200 text-emerald-800">
                    <strong>Reconciliation Note:</strong> {selectedMatch.reconciliationNotes}
                  </div>
                )}
              </div>

              {/* Line by line comparison */}
              <div>
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
                  Line-by-Line Reconciliation Breakdown
                </h4>
                <div className="space-y-2">
                  {selectedMatch.lines.map((line, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border ${
                        line.status === 'QUANTITY_VARIANCE' || line.status === 'PRICE_VARIANCE'
                          ? 'border-rose-200 bg-rose-50/20'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-slate-900">{line.itemDescription}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            line.status === 'MATCHED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {line.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-100">
                        <div>
                          Ordered: <strong>{line.poQuantity}</strong> @ {MoneyUtil.format(line.poUnitPrice, selectedMatch.currency)}
                        </div>
                        <div>
                          Accepted GR: <strong>{line.grQuantity}</strong>
                        </div>
                        <div>
                          Invoiced: <strong>{line.invoiceQuantity ?? '—'}</strong>
                        </div>
                        <div className="text-right">
                          Variance: <strong className={line.quantityVariance !== 0 ? 'text-rose-600' : 'text-slate-800'}>
                            {line.quantityVariance} units
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))}
                  {selectedMatch.lines.length === 0 && (
                    <div className="text-slate-400 py-6 text-center">
                      Line items pending physical goods receipt delivery.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-xs text-slate-400">
              Select a purchase order reconciliation record to view line-by-line three-way matching.
            </div>
          )}
        </div>
      </div>

      {/* Modal: Resolve Discrepancy */}
      {isResolveOpen && selectedMatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleResolve} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Resolve Three-Way Match Variance</h3>
            <p className="text-xs text-slate-500 mb-4">
              Document credit note details, supplier price concession, or backorder fulfillment justification for PO {selectedMatch.purchaseOrderNumber}.
            </p>
            <div className="text-xs">
              <label className="font-semibold text-slate-700 block mb-1">Reconciliation Notes *</label>
              <textarea
                required
                value={resolveNotes}
                onChange={(e) => setResolveNotes(e.target.value)}
                placeholder="e.g. Credit Note CN-2026-901 received from supplier for 5 damaged units. Invoiced amount adjusted."
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-slate-50 h-24"
              />
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsResolveOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs"
              >
                Save Resolution
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
