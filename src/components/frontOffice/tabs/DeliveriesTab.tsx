import React, { useState } from 'react';
import {
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  Plus,
  FileCheck2,
  Building,
  User,
  LogOut,
} from 'lucide-react';
import { DeliveryVisit, DeliveryStatus } from '../../../types/frontOffice';
import { deliveryReceptionService } from '../../../services/frontOffice/deliveryReceptionService';
import { UserSession } from '../../../types/auth';

interface DeliveriesTabProps {
  session: UserSession;
  onOpenDeliveryArrival: () => void;
}

export const DeliveriesTab: React.FC<DeliveriesTabProps> = ({
  session,
  onOpenDeliveryArrival,
}) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  const deliveries = deliveryReceptionService.getDeliveries(organizationId, {
    campusId,
    status: selectedStatus !== 'ALL' ? (selectedStatus as DeliveryStatus) : undefined,
    searchQuery,
  });

  const totalDeliveries = deliveries.length;
  const arrivedCount = deliveries.filter((d) => d.status === 'ARRIVED').length;
  const inspectionCount = deliveries.filter((d) => d.status === 'INSPECTION').length;
  const acceptedCount = deliveries.filter((d) => d.status === 'ACCEPTED').length;

  const handleStartInspection = (id: string) => {
    deliveryReceptionService.startInspection(id, session);
  };

  const handleAccept = (id: string) => {
    const notes = window.prompt(
      'Enter delivery acceptance remarks (optional):',
      'All packages verified intact against waybill'
    );
    deliveryReceptionService.acceptDelivery(id, notes || undefined, session);
  };

  const handleReject = (id: string) => {
    const reason = window.prompt(
      'Enter delivery rejection reason:',
      'Damaged parcels or incorrect PO consignment'
    );
    if (reason) {
      deliveryReceptionService.rejectDelivery(id, reason, session);
    }
  };

  const handleDepart = (id: string) => {
    deliveryReceptionService.markDeparted(id, session);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Deliveries & Logistics Reception Bay</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Loading docks, supplier consignment receiving, package inspection, and cross-referencing with Procurement Purchase Orders
          </p>
        </div>

        <button
          onClick={onOpenDeliveryArrival}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Log Incoming Delivery
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Deliveries
          </span>
          <div className="text-xl font-black text-slate-900 mt-0.5">{totalDeliveries}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            At Receiving Bay
          </span>
          <div className="text-xl font-black text-blue-700 mt-0.5">{arrivedCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Under Inspection
          </span>
          <div className="text-xl font-black text-amber-700 mt-0.5">{inspectionCount}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Accepted Consignments
          </span>
          <div className="text-xl font-black text-emerald-700 mt-0.5">{acceptedCount}</div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by supplier, tracking #, PO reference, or delivery #..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="ALL">All Delivery Statuses</option>
          <option value="ARRIVED">Arrived at Loading Dock</option>
          <option value="INSPECTION">Under Package Inspection</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="REJECTED">Rejected</option>
          <option value="DEPARTED">Vehicle Departed</option>
        </select>
      </div>

      {/* Deliveries List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden divide-y divide-slate-200">
        {deliveries.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <Package className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-medium">No deliveries found.</p>
          </div>
        ) : (
          deliveries.map((del) => {
            const isArrived = del.status === 'ARRIVED';
            const isInspection = del.status === 'INSPECTION';
            const isAccepted = del.status === 'ACCEPTED';
            const isRejected = del.status === 'REJECTED';
            const isDeparted = del.status === 'DEPARTED';

            return (
              <div key={del.id} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900 truncate">
                        {del.supplierOrVendor}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {del.deliveryNumber}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isArrived
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : isInspection
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : isAccepted
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : isRejected
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {del.status}
                      </span>

                      {del.poReferenceNumber && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-50 text-purple-800 border border-purple-200">
                          PO: {del.poReferenceNumber}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-600">
                      Category:{' '}
                      <span className="font-semibold text-slate-800">{del.goodsCategory}</span> •{' '}
                      Packages: <span className="font-bold text-slate-900">{del.packageCount}</span> • Bay:{' '}
                      <span className="font-medium text-slate-700">{del.receivingBay}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>
                        Arrived: {new Date(del.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {del.courierCompany && <span>Carrier: {del.courierCompany}</span>}
                      {del.trackingNumber && <span>Tracking: {del.trackingNumber}</span>}
                      <span>Receiver: {del.receiverEmployeeName}</span>
                    </div>

                    {del.notes && (
                      <div className="text-[11px] text-slate-500 italic mt-0.5">
                        Remarks: {del.notes}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                    {isArrived && (
                      <button
                        onClick={() => handleStartInspection(del.id)}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-sm"
                      >
                        Start Inspection
                      </button>
                    )}

                    {isInspection && (
                      <>
                        <button
                          onClick={() => handleAccept(del.id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm"
                        >
                          Accept Consignment
                        </button>
                        <button
                          onClick={() => handleReject(del.id)}
                          className="px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold border border-rose-200"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {(isAccepted || isRejected) && !isDeparted && (
                      <button
                        onClick={() => handleDepart(del.id)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold shadow-sm flex items-center gap-1.5"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Vehicle Departed
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
