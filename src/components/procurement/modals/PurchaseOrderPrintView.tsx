import React from 'react';
import { X, Printer, School, Download, CheckCircle2 } from 'lucide-react';
import { PurchaseOrder } from '../../../types/procurement';
import { MoneyUtil } from '../../../utils/money';

interface PurchaseOrderPrintViewProps {
  purchaseOrder: PurchaseOrder;
  onClose: () => void;
}

export const PurchaseOrderPrintView: React.FC<PurchaseOrderPrintViewProps> = ({
  purchaseOrder: po,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:fixed">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-8 shadow-2xl border border-slate-200 my-6 print:shadow-none print:border-none print:m-0 print:w-full">
        {/* Actions bar (hidden in print) */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6 print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded">
              {po.purchaseOrderNumber}
            </span>
            <span className="text-xs font-semibold text-slate-500">Document Print Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <Printer className="w-4 h-4" /> Print Document
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable PO Sheet */}
        <div className="space-y-6 text-slate-900 text-xs">
          {/* Header */}
          <div className="flex justify-between items-start border-b border-slate-300 pb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                <School className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">The Great Garden School</h1>
                <p className="text-xs text-slate-500">Campus Operations & Procurement Authority</p>
                <p className="text-[11px] text-slate-400 mt-0.5">PO Box 99120, Academic City, Main Campus</p>
              </div>
            </div>

            <div className="text-right">
              <h2 className="text-lg font-black tracking-wide text-slate-800 uppercase">PURCHASE ORDER</h2>
              <div className="font-mono text-xs font-bold text-indigo-700 mt-0.5">
                {po.purchaseOrderNumber} (v{po.version})
              </div>
              <div className="text-slate-500 text-[11px] mt-1">Date: {po.issueDate}</div>
              <div className="text-slate-500 text-[11px]">Due: {po.expectedDeliveryDate}</div>
            </div>
          </div>

          {/* Vendor & Shipping Columns */}
          <div className="grid grid-cols-2 gap-6 bg-slate-50/60 p-4 rounded-xl border border-slate-200">
            <div>
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block mb-1">
                VENDOR / SUPPLIER
              </span>
              <div className="font-bold text-slate-900 text-sm">{po.vendorName}</div>
              <div className="text-slate-500 font-mono text-[11px] mt-0.5">{po.vendorCode}</div>
              <div className="text-slate-600 mt-1">Payment Terms: {po.paymentTermsReference}</div>
            </div>

            <div>
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block mb-1">
                SHIP TO / DELIVERY DESTINATION
              </span>
              <div className="font-bold text-slate-900">{po.campusName}</div>
              <div className="text-slate-600 mt-0.5">{po.shippingLocationName}</div>
              <div className="text-slate-500 text-[11px] mt-1">
                Buyer: {po.buyerUserName}
              </div>
            </div>
          </div>

          {/* Itemized Lines */}
          <div>
            <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Description & Specifications</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-center">Unit</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {po.lines.map((l, idx) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-3 text-slate-400 font-mono">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{l.description}</td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-900">{l.orderedQuantity}</td>
                    <td className="py-2.5 px-3 text-center text-slate-600">{l.unit}</td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-700">
                      {MoneyUtil.format(l.unitPrice, po.currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {MoneyUtil.format(l.lineTotal, po.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Totals */}
          <div className="flex justify-end pt-2">
            <div className="w-64 space-y-1.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Subtotal:</span>
                <span className="font-semibold text-slate-900">{MoneyUtil.format(po.subtotal, po.currency)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Tax / VAT:</span>
                <span className="font-semibold text-slate-900">{MoneyUtil.format(po.tax, po.currency)}</span>
              </div>
              {po.discounts > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-200 text-emerald-700">
                  <span>Discounts:</span>
                  <span>-{MoneyUtil.format(po.discounts, po.currency)}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-t-2 border-slate-900 text-sm font-bold">
                <span>Grand Total ({po.currency}):</span>
                <span>{MoneyUtil.format(po.total, po.currency)}</span>
              </div>
            </div>
          </div>

          {/* Signatures & Terms */}
          <div className="pt-8 border-t border-slate-200 grid grid-cols-2 gap-8">
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                TERMS & CONDITIONS
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                1. Delivery note must reference this PO number and itemize serial numbers for equipment.<br />
                2. Goods subject to physical inspection and quality verification upon receipt.<br />
                3. Invoice payment subject to three-way match against posted goods receipt.
              </p>
            </div>

            <div className="text-center border-t border-dashed border-slate-300 pt-4 mt-6">
              <div className="font-bold text-slate-900">
                {po.approvedByUserName || 'Dr. Tariq Al-Hashimi'}
              </div>
              <div className="text-[10px] text-slate-500">Authorized Educational Institution Signatory</div>
              <div className="text-[10px] text-slate-400 mt-1">Date: {po.approvedAt ? po.approvedAt.split('T')[0] : po.issueDate}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
