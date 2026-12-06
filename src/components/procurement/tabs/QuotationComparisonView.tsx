import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Scale,
  Calendar,
  Truck,
  ShieldAlert,
  FileCheck,
  Building2,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import { RequestForQuotation, VendorQuotation } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { rfqQuotationService } from '../../../services/procurement/rfqQuotationService';
import { MoneyUtil } from '../../../utils/money';

interface QuotationComparisonViewProps {
  rfq: RequestForQuotation;
  session?: UserSession | null;
  onBack: () => void;
  onSelected: (quote: VendorQuotation) => void;
}

export const QuotationComparisonView: React.FC<QuotationComparisonViewProps> = ({
  rfq,
  session,
  onBack,
  onSelected,
}) => {
  const quotations = rfqQuotationService.getAllQuotations({ rfqId: rfq.id });
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [selectionReason, setSelectionReason] = useState('');
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);

  const handleOpenSelect = (qId: string) => {
    setSelectedQuoteId(qId);
    setIsSelectionModalOpen(true);
  };

  const handleConfirmSelection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuoteId || !selectionReason.trim()) return;

    try {
      const selected = rfqQuotationService.selectQuotation(selectedQuoteId, selectionReason, session);
      setIsSelectionModalOpen(false);
      onSelected(selected);
    } catch (err: any) {
      alert(err.message || 'Error selecting quotation');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to RFQ Sourcing
        </button>

        <span className="text-xs text-slate-500 font-mono">
          RFQ Reference: <strong>{rfq.rfqNumber}</strong>
        </span>
      </div>

      {/* Header Notice Banner (Anti-Bias Disclaimer) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Factual Multi-Vendor Quotation Comparison Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Comparison is presented strictly on verified commercial markers (price, lead-time, warranty, and commercial terms).
              System does not generate automated or opaque "vendor scores"; selection remains under authorized human procurement governance.
            </p>
          </div>
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quotations.map((quote) => {
          const isSelected = quote.status === 'SELECTED';

          return (
            <div
              key={quote.id}
              className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between transition-all ${
                isSelected
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/10'
                  : 'border-slate-200 hover:border-indigo-300'
              }`}
            >
              <div>
                {/* Vendor Header */}
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 mb-3">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      {quote.vendorCode}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm mt-1">{quote.vendorName}</h3>
                    <div className="text-[11px] text-slate-500 font-mono">Quote Ref: {quote.quotationNumber}</div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-emerald-100 text-emerald-800'
                        : quote.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {quote.status}
                  </span>
                </div>

                {/* Grand Total Value Highlight */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 mb-4">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Total Bid Amount</div>
                  <div className="text-xl font-bold text-slate-900 mt-0.5">
                    {MoneyUtil.format(quote.grandTotal, quote.currency)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
                    <span>Subtotal: {MoneyUtil.format(quote.subtotal, quote.currency)}</span>
                    <span>VAT: {MoneyUtil.format(quote.taxAmount, quote.currency)}</span>
                  </div>
                </div>

                {/* Commercial Fact Sheet */}
                <div className="space-y-2 text-xs text-slate-700 mb-4">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-slate-400" /> Delivery Lead Time:
                    </span>
                    <strong className="text-slate-900">{quote.deliveryEstimateDays} business days</strong>
                  </div>

                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" /> Quote Validity:
                    </span>
                    <span className="font-medium text-slate-800">{quote.validityDate}</span>
                  </div>

                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Payment Terms:</span>
                    <span className="font-medium text-slate-800">{quote.paymentTermsReference}</span>
                  </div>

                  {quote.lines[0]?.warrantyMonths && (
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Warranty Coverage:</span>
                      <strong className="text-emerald-700">{quote.lines[0].warrantyMonths} Months On-Site</strong>
                    </div>
                  )}
                </div>

                {/* Item Line breakdown */}
                <div className="text-xs">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Itemized Specifications
                  </div>
                  <div className="space-y-1.5">
                    {quote.lines.map((l) => (
                      <div key={l.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px]">
                        <div className="font-medium text-slate-800">{l.description}</div>
                        <div className="text-slate-500 mt-0.5 flex justify-between">
                          <span>
                            {l.quantity} {l.unit} @ {MoneyUtil.format(l.unitPrice, quote.currency)}
                          </span>
                          <span className="font-bold text-slate-900">
                            {MoneyUtil.format(l.total, quote.currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Selection Justification if already selected */}
                {quote.selectionReason && (
                  <div className="mt-4 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
                    <strong>Selection Basis:</strong> {quote.selectionReason}
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t border-slate-100 mt-5">
                {isSelected ? (
                  <div className="w-full py-2 bg-emerald-600 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-xs">
                    <CheckCircle2 className="w-4 h-4" /> Selected Quotation
                  </div>
                ) : (
                  <button
                    onClick={() => handleOpenSelect(quote.id)}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
                  >
                    Select This Quotation
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Authorized Quotation Selection with mandatory justification */}
      {isSelectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleConfirmSelection} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Formal Quotation Selection</h3>
            <p className="text-xs text-slate-500 mb-4">
              State the explicit justification criteria (pricing, delivery time, warranty terms, or accreditation) for this selection.
            </p>
            <div className="text-xs">
              <label className="font-semibold text-slate-700 block mb-1">Selection Justification *</label>
              <textarea
                required
                value={selectionReason}
                onChange={(e) => setSelectionReason(e.target.value)}
                placeholder="e.g. Factual assessment: Lowest unit cost ($1,150), includes 3-year on-site support warranty..."
                className="w-full p-2.5 border border-slate-200 rounded-lg bg-slate-50 h-24"
              />
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsSelectionModalOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs"
              >
                Confirm Sourcing Selection
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
