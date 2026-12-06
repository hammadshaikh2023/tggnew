import React, { useState } from 'react';
import {
  X,
  Truck,
  Package,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { deliveryReceptionService } from '../../../services/frontOffice/deliveryReceptionService';
import { UserSession } from '../../../types/auth';

interface DeliveryArrivalModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onSuccess: () => void;
}

export const DeliveryArrivalModal: React.FC<DeliveryArrivalModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [supplierOrVendor, setSupplierOrVendor] = useState('');
  const [courierCompany, setCourierCompany] = useState('FedEx Express Freight');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [poReferenceNumber, setPoReferenceNumber] = useState('PO-2026-0041');
  const [goodsCategory, setGoodsCategory] = useState('Science Laboratory Consumables');
  const [receivingBay, setReceivingBay] = useState('Loading Bay 1 (Main Facilities Dock)');
  const [packageCount, setPackageCount] = useState(4);
  const [notes, setNotes] = useState('Handle with care - fragile glassware contents.');

  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supplierOrVendor.trim()) {
      setError('Please provide supplier or vendor name.');
      return;
    }

    try {
      deliveryReceptionService.recordArrival(
        {
          organizationId: session.organizationId,
          campusId: session.campusId || 'campus_tgg_main',
          campusName: 'Main Campus',
          supplierOrVendor: supplierOrVendor.trim(),
          courierCompany: courierCompany.trim() || undefined,
          trackingNumber: trackingNumber.trim() || undefined,
          poReferenceNumber: poReferenceNumber.trim() || undefined,
          goodsCategory: goodsCategory.trim(),
          receivingBay: receivingBay.trim(),
          packageCount,
          notes: notes.trim() || undefined,
        },
        session
      );

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to record delivery.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-blue-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-blue-200" />
            <div>
              <h2 className="text-base font-bold">Log Vendor Delivery Arrival</h2>
              <p className="text-xs text-blue-100">
                Log logistics vehicle at receiving dock and cross-reference purchase orders
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-blue-200 hover:text-white hover:bg-blue-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2.5 text-rose-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supplier / Vendor *
              </label>
              <input
                type="text"
                required
                value={supplierOrVendor}
                onChange={(e) => setSupplierOrVendor(e.target.value)}
                placeholder="e.g. Apex Scientific Supplies"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Courier / Carrier
              </label>
              <input
                type="text"
                value={courierCompany}
                onChange={(e) => setCourierCompany(e.target.value)}
                placeholder="e.g. DHL Express, Supplier Van"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tracking / Waybill #
              </label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. 7948-2819-0129"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Procurement PO Ref #
              </label>
              <input
                type="text"
                value={poReferenceNumber}
                onChange={(e) => setPoReferenceNumber(e.target.value)}
                placeholder="e.g. PO-2026-0041"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Goods Category
              </label>
              <input
                type="text"
                value={goodsCategory}
                onChange={(e) => setGoodsCategory(e.target.value)}
                placeholder="e.g. Lab Supplies, IT Equipment"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Receiving Bay *
              </label>
              <select
                value={receivingBay}
                onChange={(e) => setReceivingBay(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Loading Bay 1 (Main Facilities Dock)">Loading Bay 1 (Main Facilities Dock)</option>
                <option value="Loading Bay 2 (Kitchen & Dining)">Loading Bay 2 (Kitchen & Dining)</option>
                <option value="IT Services Receiving Room">IT Services Receiving Room</option>
                <option value="Front Reception Parcel Counter">Front Reception Parcel Counter</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Package / Carton Count
            </label>
            <input
              type="number"
              min={1}
              value={packageCount}
              onChange={(e) => setPackageCount(parseInt(e.target.value) || 1)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Inspection Notes / Waybill Remarks
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Log Delivery Arrival
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
