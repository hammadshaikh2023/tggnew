/**
 * The Great Garden School OS - Physical Copies & Accession Register (Phase 14A)
 * Management of tangible items, unique accession numbers, barcodes,
 * shelf placements, condition audits, bindery repairs, and write-offs.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Filter,
  Download,
  Barcode,
  Printer,
  MapPin,
  Tag,
  Wrench,
  AlertTriangle,
  FileText,
  Layers,
  CheckCircle,
  MoveRight,
  Send,
  Trash2,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  LibraryCopy,
  LibraryBook,
  LibraryBranch,
  LibraryLocation,
  CopyStatus,
  CopyCondition,
  AcquisitionSource,
} from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { PrintLabelModal } from './PrintLabelModal';
import { UserSession } from '../../types/auth';

interface PhysicalCopiesViewProps {
  session?: UserSession | null;
  selectedBranchId?: string;
  preselectedBookId?: string | null;
}

export const PhysicalCopiesView: React.FC<PhysicalCopiesViewProps> = ({
  session,
  selectedBranchId,
  preselectedBookId,
}) => {
  const [copies, setCopies] = useState<LibraryCopy[]>(libraryService.getAllCopies());
  const [books, setBooks] = useState<LibraryBook[]>(libraryService.getAllBooks());
  const [branches, setBranches] = useState<LibraryBranch[]>(libraryService.getAllBranches());
  const [locations, setLocations] = useState<LibraryLocation[]>(libraryService.getAllLocations());

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [conditionFilter, setConditionFilter] = useState<string>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>(selectedBranchId || 'ALL');

  // Print Modal State
  const [printConfig, setPrintConfig] = useState<{
    isOpen: boolean;
    type: 'BARCODE' | 'SPINE' | 'BULK_BARCODES';
    copy?: LibraryCopy;
    copies?: LibraryCopy[];
  }>({ isOpen: false, type: 'BARCODE' });

  // Bulk Accession Modal
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkBookId, setBulkBookId] = useState<string>(preselectedBookId || (books[0]?.id || ''));
  const [bulkBranchId, setBulkBranchId] = useState<string>(branches[0]?.id || '');
  const [bulkLocationId, setBulkLocationId] = useState<string>('');
  const [bulkQuantity, setBulkQuantity] = useState<number>(5);
  const [bulkSource, setBulkSource] = useState<AcquisitionSource>('PURCHASED');
  const [bulkPrice, setBulkPrice] = useState<number>(14.99);
  const [bulkCurrency, setBulkCurrency] = useState('USD');
  const [bulkCondition, setBulkCondition] = useState<CopyCondition>('NEW');
  const [bulkStatus, setBulkStatus] = useState<CopyStatus>('AVAILABLE');
  const [bulkSupplierRef, setBulkSupplierRef] = useState('');
  const [bulkNotes, setBulkNotes] = useState('');

  // Relocate Modal
  const [relocateCopy, setRelocateCopy] = useState<LibraryCopy | null>(null);
  const [relocateLocationId, setRelocateLocationId] = useState<string>('');

  // Status Change Modal (Damaged, Lost, Repair, Withdraw)
  const [statusActionCopy, setStatusActionCopy] = useState<LibraryCopy | null>(null);
  const [statusActionType, setStatusActionType] = useState<CopyStatus>('DAMAGED');
  const [statusActionReason, setStatusActionReason] = useState('');

  // Transfer Request Modal
  const [transferCopy, setTransferCopy] = useState<LibraryCopy | null>(null);
  const [transferTargetBranchId, setTransferTargetBranchId] = useState<string>('');
  const [transferReason, setTransferReason] = useState('');

  useEffect(() => {
    const refresh = () => {
      setCopies(libraryService.getAllCopies());
      setBooks(libraryService.getAllBooks());
      setBranches(libraryService.getAllBranches());
      setLocations(libraryService.getAllLocations());
    };
    const unsub = libraryService.subscribe(refresh);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (selectedBranchId) {
      setBranchFilter(selectedBranchId);
    }
  }, [selectedBranchId]);

  // Filtered copies
  const filteredCopies = useMemo(() => {
    return copies.filter((c) => {
      if (branchFilter !== 'ALL' && c.branchId !== branchFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (conditionFilter !== 'ALL' && c.condition !== conditionFilter) return false;
      if (preselectedBookId && c.bookId !== preselectedBookId) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        const accessMatch = c.accessionNumber.toLowerCase().includes(q);
        const barcodeMatch = c.barcode.toLowerCase().includes(q);
        const titleMatch = c.bookTitle.toLowerCase().includes(q);
        const locMatch = c.locationSummary?.toLowerCase().includes(q);
        const branchMatch = c.branchName.toLowerCase().includes(q);

        return accessMatch || barcodeMatch || titleMatch || locMatch || branchMatch;
      }

      return true;
    });
  }, [copies, branchFilter, statusFilter, conditionFilter, searchQuery, preselectedBookId]);

  const handleBulkAccession = () => {
    if (!bulkBookId || !bulkBranchId || bulkQuantity < 1) {
      alert('Please select a book, branch, and valid quantity.');
      return;
    }

    libraryService.bulkCreateCopies(
      {
        bookId: bulkBookId,
        branchId: bulkBranchId,
        locationId: bulkLocationId || undefined,
        quantity: bulkQuantity,
        acquisitionSource: bulkSource,
        acquisitionDate: new Date().toISOString().split('T')[0],
        purchasePriceMinor: Math.round(bulkPrice * 100),
        currency: bulkCurrency,
        condition: bulkCondition,
        status: bulkStatus,
        isReferenceOnly: false,
        supplierReference: bulkSupplierRef || undefined,
        notes: bulkNotes || undefined,
      },
      session
    );

    setIsBulkModalOpen(false);
  };

  const handleRelocate = () => {
    if (!relocateCopy || !relocateLocationId) return;
    libraryService.updateCopyLocation(relocateCopy.id, relocateLocationId, session);
    setRelocateCopy(null);
  };

  const handleStatusAction = () => {
    if (!statusActionCopy || !statusActionReason.trim()) {
      alert('Please provide a specific justification or reason for this status change.');
      return;
    }

    if (statusActionType === 'DAMAGED') {
      libraryService.markCopyDamaged(statusActionCopy.id, statusActionReason, session);
    } else if (statusActionType === 'LOST') {
      libraryService.markCopyLost(statusActionCopy.id, statusActionReason, session);
    } else if (statusActionType === 'UNDER_REPAIR') {
      libraryService.sendCopyForRepair(statusActionCopy.id, statusActionReason, session);
    } else if (statusActionType === 'WITHDRAWN') {
      libraryService.withdrawCopy(statusActionCopy.id, statusActionReason, session);
    } else if (statusActionType === 'AVAILABLE') {
      libraryService.returnCopyFromRepair(statusActionCopy.id, 'GOOD', session);
    }

    setStatusActionCopy(null);
    setStatusActionReason('');
  };

  const handleInitiateTransfer = () => {
    if (!transferCopy || !transferTargetBranchId || !transferReason.trim()) {
      alert('Please select target branch and supply a transfer justification.');
      return;
    }

    libraryService.requestTransfer(
      {
        copyId: transferCopy.id,
        toBranchId: transferTargetBranchId,
        reason: transferReason,
      },
      session
    );

    setTransferCopy(null);
    setTransferReason('');
  };

  const handleExportCopies = () => {
    const csvData = libraryService.exportCopiesCsv();
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `TGG_Copies_Register_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search */}
        <div className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Scan barcode, search Accession #, Book Title, or Rack..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Campus Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="ISSUED">Issued On Loan</option>
            <option value="UNDER_REPAIR">Under Repair</option>
            <option value="DAMAGED">Damaged</option>
            <option value="LOST">Lost</option>
            <option value="WITHDRAWN">Withdrawn</option>
            <option value="PROCESSING">Processing</option>
          </select>

          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Conditions</option>
            <option value="NEW">New</option>
            <option value="EXCELLENT">Excellent</option>
            <option value="GOOD">Good</option>
            <option value="FAIR">Fair</option>
            <option value="POOR">Poor</option>
            <option value="DAMAGED">Damaged</option>
            <option value="UNUSABLE">Unusable</option>
          </select>

          <div className="border-l border-slate-200 h-6 mx-1" />

          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setPrintConfig({
                isOpen: true,
                type: 'BULK_BARCODES',
                copies: filteredCopies.slice(0, 30),
              })
            }
            className="gap-1.5"
            title="Print sheet of visible barcode labels"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Barcodes</span>
          </Button>

          <Button variant="outline" size="sm" onClick={handleExportCopies} className="gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsBulkModalOpen(true)}
            className="gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Bulk Accession Copies</span>
          </Button>
        </div>
      </div>

      {/* Copies Summary Count */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          Displaying {filteredCopies.length} physical copies in accession register
        </span>
        <span className="font-medium text-emerald-700">
          Available on shelf:{' '}
          {filteredCopies.filter((c) => c.status === 'AVAILABLE').length} copies
        </span>
      </div>

      {/* Copies Register Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Accession & Barcode</th>
                <th className="py-3 px-4">Book Title</th>
                <th className="py-3 px-4">Branch & Shelf Location</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Acquisition</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCopies.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No physical copies match the current filters.
                  </td>
                </tr>
              ) : (
                filteredCopies.map((copy) => (
                  <tr key={copy.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Accession & Barcode */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                          {copy.accessionNumber}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-1">
                        BC: {copy.barcode}
                      </div>
                    </td>

                    {/* Book Title */}
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-800 line-clamp-1">
                        {copy.bookTitle}
                      </div>
                      {copy.isReferenceOnly && (
                        <span className="text-[10px] bg-amber-100 text-amber-800 font-semibold px-1.5 py-0.2 rounded mt-0.5 inline-block">
                          REFERENCE ONLY
                        </span>
                      )}
                    </td>

                    {/* Branch & Shelf Location */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{copy.branchName}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{copy.locationSummary || 'Unassigned Shelf'}</span>
                      </div>
                    </td>

                    {/* Condition */}
                    <td className="py-3 px-4">
                      <span
                        className={`font-semibold text-[11px] ${
                          copy.condition === 'NEW' || copy.condition === 'EXCELLENT'
                            ? 'text-emerald-700'
                            : copy.condition === 'GOOD'
                            ? 'text-blue-700'
                            : copy.condition === 'FAIR'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {copy.condition}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          copy.status === 'AVAILABLE'
                            ? 'emerald'
                            : copy.status === 'ISSUED'
                            ? 'blue'
                            : copy.status === 'UNDER_REPAIR'
                            ? 'amber'
                            : copy.status === 'DAMAGED' || copy.status === 'LOST'
                            ? 'rose'
                            : 'slate'
                        }
                        size="xs"
                      >
                        {copy.status}
                      </Badge>
                    </td>

                    {/* Acquisition */}
                    <td className="py-3 px-4 text-slate-600 text-[11px]">
                      <div>{copy.acquisitionSource}</div>
                      <div className="text-slate-400">{copy.acquisitionDate}</div>
                    </td>

                    {/* Actions Menu */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            setPrintConfig({
                              isOpen: true,
                              type: 'BARCODE',
                              copy,
                            })
                          }
                          className="h-7 px-2"
                          title="Print Barcode"
                        >
                          <Barcode className="w-3 h-3 text-slate-600" />
                        </Button>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setRelocateCopy(copy);
                            setRelocateLocationId(copy.locationId || '');
                          }}
                          className="h-7 px-2"
                          title="Relocate Shelf"
                        >
                          <MapPin className="w-3 h-3 text-slate-600" />
                        </Button>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setTransferCopy(copy);
                            const otherBranch = branches.find((b) => b.id !== copy.branchId);
                            setTransferTargetBranchId(otherBranch?.id || '');
                          }}
                          className="h-7 px-2"
                          title="Transfer to other campus branch"
                        >
                          <Send className="w-3 h-3 text-slate-600" />
                        </Button>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setStatusActionCopy(copy);
                            setStatusActionType(copy.status === 'UNDER_REPAIR' ? 'AVAILABLE' : 'DAMAGED');
                          }}
                          className="h-7 px-2"
                          title="Update Status / Condition"
                        >
                          <Wrench className="w-3 h-3 text-slate-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Accession Modal */}
      <Modal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title="Bulk Physical Copies Accessioning"
        description="Accession multiple sequential physical copies into branch inventory with auto-generated accession numbers & barcodes."
        size="lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-slate-500">
              Sequential numbers will increment automatically.
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsBulkModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleBulkAccession}>
                Accession {bulkQuantity} Copies
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Book Select */}
          <div>
            <label className="block font-medium text-slate-700 mb-1">Select Book Title *</label>
            <select
              value={bulkBookId}
              onChange={(e) => setBulkBookId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} (by {b.primaryAuthorName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Target Campus Branch *</label>
              <select
                value={bulkBranchId}
                onChange={(e) => setBulkBranchId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Shelf Location Rack</label>
              <select
                value={bulkLocationId}
                onChange={(e) => setBulkLocationId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Unassigned (Temporary Processing)</option>
                {locations
                  .filter((l) => l.branchId === bulkBranchId)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.section} &gt; {l.rack} &gt; {l.shelf} ({l.code})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                min={1}
                max={50}
                value={bulkQuantity}
                onChange={(e) => setBulkQuantity(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Acquisition Source</label>
              <select
                value={bulkSource}
                onChange={(e) => setBulkSource(e.target.value as AcquisitionSource)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="PURCHASED">Purchased</option>
                <option value="DONATION">Donation</option>
                <option value="GOVERNMENT_SCHEME">Govt Scheme</option>
                <option value="EXCHANGE">Exchange</option>
                <option value="REPLACEMENT">Replacement</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Unit Price ($)</label>
              <input
                type="number"
                step="0.01"
                value={bulkPrice}
                onChange={(e) => setBulkPrice(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Initial Condition</label>
              <select
                value={bulkCondition}
                onChange={(e) => setBulkCondition(e.target.value as CopyCondition)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="NEW">New (Pristine)</option>
                <option value="EXCELLENT">Excellent</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair</option>
              </select>
            </div>

            <Input
              label="Supplier / PO Reference"
              placeholder="e.g. PO-2026-904"
              value={bulkSupplierRef}
              onChange={(e) => setBulkSupplierRef(e.target.value)}
            />
          </div>

          <Input
            label="Internal Accessioning Notes"
            placeholder="e.g. Batch delivered for academic term 1 intake."
            value={bulkNotes}
            onChange={(e) => setBulkNotes(e.target.value)}
          />
        </div>
      </Modal>

      {/* Relocate Shelf Location Modal */}
      <Modal
        isOpen={!!relocateCopy}
        onClose={() => setRelocateCopy(null)}
        title={`Relocate Shelf: ${relocateCopy?.bookTitle}`}
        description={`Current Accession: ${relocateCopy?.accessionNumber}. Move this copy to a new section, rack, or shelf.`}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setRelocateCopy(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleRelocate}>
              Confirm Relocation
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Current Location</span>
            <p className="font-semibold text-slate-800 mt-0.5">
              {relocateCopy?.locationSummary || 'Unallocated Shelf'}
            </p>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">New Target Shelf Location *</label>
            <select
              value={relocateLocationId}
              onChange={(e) => setRelocateLocationId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">Select target rack / shelf location</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.branchName} &gt; {l.section} &gt; {l.rack} &gt; {l.shelf} ({l.code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

      {/* Status & Condition Action Modal */}
      <Modal
        isOpen={!!statusActionCopy}
        onClose={() => setStatusActionCopy(null)}
        title={`Update Item Status: [${statusActionCopy?.accessionNumber}]`}
        description={statusActionCopy?.bookTitle}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setStatusActionCopy(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleStatusAction}>
              Apply Status Update
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">New Circulation Status *</label>
            <select
              value={statusActionType}
              onChange={(e) => setStatusActionType(e.target.value as CopyStatus)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="AVAILABLE">Return to Active Circulation (Available)</option>
              <option value="DAMAGED">Flag as Damaged</option>
              <option value="UNDER_REPAIR">Send to Bindery / Repair</option>
              <option value="LOST">Declare Lost</option>
              <option value="WITHDRAWN">Withdraw / Write-off Permanently</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Reason / Condition Notes *</label>
            <textarea
              rows={3}
              placeholder="Provide reason for this status change (e.g. Torn cover spine, water damage on pages 30-45)..."
              value={statusActionReason}
              onChange={(e) => setStatusActionReason(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>
        </div>
      </Modal>

      {/* Inter-Campus Transfer Modal */}
      <Modal
        isOpen={!!transferCopy}
        onClose={() => setTransferCopy(null)}
        title={`Request Inter-Campus Transfer: [${transferCopy?.accessionNumber}]`}
        description={`Origin Branch: ${transferCopy?.branchName}`}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setTransferCopy(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleInitiateTransfer}>
              Dispatch Transfer Request
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Destination Campus Branch *</label>
            <select
              value={transferTargetBranchId}
              onChange={(e) => setTransferTargetBranchId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {branches
                .filter((b) => b.id !== transferCopy?.branchId)
                .map((b) => (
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
              placeholder="e.g. Requested for Grade 10 AP Biology curriculum research project..."
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>
        </div>
      </Modal>

      {/* Print Label Modal */}
      <PrintLabelModal
        isOpen={printConfig.isOpen}
        onClose={() => setPrintConfig({ ...printConfig, isOpen: false })}
        type={printConfig.type}
        copy={printConfig.copy}
        copies={printConfig.copies}
        bookTitle={printConfig.copy?.bookTitle}
        callNumber={printConfig.copy?.locationCode}
      />
    </div>
  );
};
