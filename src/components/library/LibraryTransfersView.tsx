/**
 * The Great Garden School OS - Inter-Branch Transfers Pipeline (Phase 14A)
 * Cross-campus logistical movements of physical copies between school branches,
 * dispatch tracking, shelf reallocation upon delivery, and audit records.
 */

import React, { useState, useEffect } from 'react';
import {
  Send,
  CheckCircle,
  Clock,
  ArrowRight,
  Plus,
  AlertCircle,
  Truck,
  Building2,
  Barcode,
  Search,
  Check,
  X,
  MapPin,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  LibraryTransfer,
  LibraryBranch,
  LibraryCopy,
  LibraryLocation,
} from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { UserSession } from '../../types/auth';

interface LibraryTransfersViewProps {
  session?: UserSession | null;
  selectedBranchId?: string;
}

export const LibraryTransfersView: React.FC<LibraryTransfersViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [transfers, setTransfers] = useState<LibraryTransfer[]>(libraryService.getAllTransfers());
  const [branches, setBranches] = useState<LibraryBranch[]>(libraryService.getAllBranches());
  const [copies, setCopies] = useState<LibraryCopy[]>(libraryService.getAllCopies());
  const [locations, setLocations] = useState<LibraryLocation[]>(libraryService.getAllLocations());

  // Search and status filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Receive Intake Modal
  const [receiveTransferItem, setReceiveTransferItem] = useState<LibraryTransfer | null>(null);
  const [receiveLocationId, setReceiveLocationId] = useState<string>('');

  // New Transfer Request Modal
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [selectedCopyId, setSelectedCopyId] = useState<string>('');
  const [targetBranchId, setTargetBranchId] = useState<string>('');
  const [transferReason, setTransferReason] = useState('');

  useEffect(() => {
    const refresh = () => {
      setTransfers(libraryService.getAllTransfers());
      setBranches(libraryService.getAllBranches());
      setCopies(libraryService.getAllCopies());
      setLocations(libraryService.getAllLocations());
    };
    const unsub = libraryService.subscribe(refresh);
    return () => unsub();
  }, []);

  const filteredTransfers = transfers.filter((t) => {
    if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
    if (selectedBranchId && selectedBranchId !== 'ALL') {
      if (t.fromBranchId !== selectedBranchId && t.toBranchId !== selectedBranchId) return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        t.bookTitle.toLowerCase().includes(q) ||
        t.copyAccessionNumber.toLowerCase().includes(q) ||
        t.fromBranchName.toLowerCase().includes(q) ||
        t.toBranchName.toLowerCase().includes(q) ||
        t.requestedByName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDispatch = (transferId: string) => {
    libraryService.dispatchTransfer(transferId, session);
  };

  const handleReceive = () => {
    if (!receiveTransferItem || !receiveLocationId) {
      alert('Please assign an arrival shelf location.');
      return;
    }

    libraryService.receiveTransfer(receiveTransferItem.id, receiveLocationId, session);
    setReceiveTransferItem(null);
    setReceiveLocationId('');
  };

  const handleCancel = (transferId: string) => {
    const reason = prompt('Please enter cancellation reason:');
    if (reason) {
      libraryService.cancelTransfer(transferId, reason, session);
    }
  };

  const handleCreateTransfer = () => {
    if (!selectedCopyId || !targetBranchId || !transferReason.trim()) {
      alert('Please select item, target branch, and state the reason.');
      return;
    }

    libraryService.requestTransfer(
      {
        copyId: selectedCopyId,
        toBranchId: targetBranchId,
        reason: transferReason.trim(),
      },
      session
    );

    setIsRequestModalOpen(false);
    setSelectedCopyId('');
    setTransferReason('');
  };

  const availableCopiesForTransfer = copies.filter((c) => c.status === 'AVAILABLE');

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search transfer log by Book Title, Accession #, Branch, or Requester..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Transfer Statuses</option>
            <option value="REQUESTED">Requested (Pending Dispatch)</option>
            <option value="IN_TRANSIT">In Transit (Dispatched)</option>
            <option value="RECEIVED">Received & Shelved</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsRequestModalOpen(true)}
            className="gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Request Transfer</span>
          </Button>
        </div>
      </div>

      {/* Transfers Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Item & Accession</th>
                <th className="py-3 px-4">Origin & Destination</th>
                <th className="py-3 px-4">Requester & Justification</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timeline</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransfers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No inter-branch transfers found.
                  </td>
                </tr>
              ) : (
                filteredTransfers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{t.bookTitle}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        Accession: {t.copyAccessionNumber}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-medium text-slate-800">
                        <span>{t.fromBranchName}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span className="text-emerald-700 font-semibold">{t.toBranchName}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium text-slate-700">{t.requestedByName}</div>
                      <div className="text-[11px] text-slate-500 italic line-clamp-1">{t.reason}</div>
                    </td>

                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          t.status === 'RECEIVED'
                            ? 'emerald'
                            : t.status === 'IN_TRANSIT'
                            ? 'blue'
                            : t.status === 'REQUESTED'
                            ? 'amber'
                            : 'slate'
                        }
                        size="xs"
                      >
                        {t.status === 'IN_TRANSIT' ? 'IN TRANSIT' : t.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-[11px] text-slate-500">
                      <div>Req: {new Date(t.requestedAt).toLocaleDateString()}</div>
                      {t.receivedAt && (
                        <div className="text-emerald-700 font-medium">
                          Rcv: {new Date(t.receivedAt).toLocaleDateString()}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {t.status === 'REQUESTED' && (
                          <>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleDispatch(t.id)}
                              className="gap-1 text-blue-700 hover:text-blue-900 h-7"
                            >
                              <Truck className="w-3 h-3" />
                              <span>Dispatch</span>
                            </Button>

                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleCancel(t.id)}
                              className="text-rose-600 hover:text-rose-800 h-7 px-2"
                              title="Cancel Request"
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </>
                        )}

                        {t.status === 'IN_TRANSIT' && (
                          <Button
                            variant="primary"
                            size="xs"
                            onClick={() => {
                              setReceiveTransferItem(t);
                              const targetLocs = locations.filter((l) => l.branchId === t.toBranchId);
                              setReceiveLocationId(targetLocs[0]?.id || '');
                            }}
                            className="gap-1 h-7"
                          >
                            <Check className="w-3 h-3" />
                            <span>Receive & Shelf</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receive Intake Modal */}
      <Modal
        isOpen={!!receiveTransferItem}
        onClose={() => setReceiveTransferItem(null)}
        title="Receive & Shelf Inter-Campus Transfer"
        description={`Arriving at ${receiveTransferItem?.toBranchName}: ${receiveTransferItem?.bookTitle}`}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setReceiveTransferItem(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleReceive}>
              Complete Intake & Re-shelf
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Accession Number</span>
            <p className="font-mono font-bold text-slate-800 mt-0.5">
              {receiveTransferItem?.copyAccessionNumber}
            </p>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Assign Target Shelf Rack in {receiveTransferItem?.toBranchName} *
            </label>
            <select
              value={receiveLocationId}
              onChange={(e) => setReceiveLocationId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select shelf location</option>
              {locations
                .filter((l) => l.branchId === receiveTransferItem?.toBranchId)
                .map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.section} &gt; {loc.rack} &gt; {loc.shelf} ({loc.code})
                  </option>
                ))}
            </select>
          </div>
        </div>
      </Modal>

      {/* New Transfer Request Modal */}
      <Modal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        title="Initiate Inter-Campus Book Transfer"
        description="Request transport of an available physical copy to another campus library."
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setIsRequestModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateTransfer}>
              Submit Transfer Request
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Select Available Item *</label>
            <select
              value={selectedCopyId}
              onChange={(e) => {
                setSelectedCopyId(e.target.value);
                const selected = copies.find((c) => c.id === e.target.value);
                const other = branches.find((b) => b.id !== selected?.branchId);
                setTargetBranchId(other?.id || '');
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Choose an available physical copy</option>
              {availableCopiesForTransfer.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.accessionNumber}] {c.bookTitle} — (Currently at {c.branchName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Destination Campus Branch *</label>
            <select
              value={targetBranchId}
              onChange={(e) => setTargetBranchId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select destination branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Transfer Justification *</label>
            <textarea
              rows={3}
              placeholder="e.g. Needed for faculty cross-teaching research project in junior campus..."
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
