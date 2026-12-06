/**
 * The Great Garden School OS - Library Reservations & Hold Shelf (Phase 14B)
 * Management of book hold requests, FIFO queue allocation, and hold expiration:
 * - Real-time queue positions (1, 2, 3...)
 * - Hold Shelf status (Ready for Pickup with countdown expiration)
 * - Immediate checkout from hold shelf
 * - Create new patron reservation with quota enforcement
 * - Cancel hold with automated reallocation to next patron
 * - CSV export
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  RotateCcw,
  Plus,
  Trash2,
  Download,
  Filter,
  Layers,
  Sparkles,
  ArrowRight,
  User,
  Inbox,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { UserSession } from '../../types/auth';
import {
  LibraryReservation,
  ReservationStatus,
  LibraryBook,
  LibraryMember,
} from '../../types/library';
import { libraryCirculationService } from '../../services/library/libraryCirculationService';
import { libraryService } from '../../services/library/libraryService';

interface ReservationsViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const ReservationsView: React.FC<ReservationsViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [reservations, setReservations] = useState<LibraryReservation[]>(
    libraryCirculationService.getReservations()
  );
  const [books, setBooks] = useState<LibraryBook[]>(libraryService.getAllBooks());
  const [members, setMembers] = useState<LibraryMember[]>(libraryService.getAllMembers());

  const [statusFilter, setStatusFilter] = useState<ReservationStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [reservationNotes, setReservationNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Status message
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const refresh = () => {
      setReservations(libraryCirculationService.getReservations());
      setBooks(libraryService.getAllBooks());
      setMembers(libraryService.getAllMembers());
    };
    const unsub1 = libraryCirculationService.subscribe(refresh);
    const unsub2 = libraryService.subscribe(refresh);
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  // Filter reservations
  const filteredReservations = reservations.filter((r) => {
    if (selectedBranchId !== 'ALL' && r.branchId && r.branchId !== selectedBranchId) return false;
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = r.reservationNumber.toLowerCase().includes(q);
      const matchBook = r.bookTitle.toLowerCase().includes(q);
      const matchMember = r.memberName.toLowerCase().includes(q) || r.memberNumber.toLowerCase().includes(q);
      if (!matchNum && !matchBook && !matchMember) return false;
    }
    return true;
  });

  const todayStr = new Date().toISOString().split('T')[0];

  // Actions
  const handleCreateReservation = () => {
    if (!selectedBookId) {
      setFormError('Please select a catalog book title.');
      return;
    }
    if (!selectedMemberId) {
      setFormError('Please select an active library member.');
      return;
    }

    const branch = selectedBranchId !== 'ALL' ? selectedBranchId : undefined;
    const res = libraryCirculationService.createReservation(
      {
        bookId: selectedBookId,
        memberIdentifier: selectedMemberId,
        branchId: branch,
        notes: reservationNotes || undefined,
      },
      session
    );

    if (!res.success) {
      setFormError(res.error || 'Failed to place reservation.');
      return;
    }

    setActionMessage({
      type: 'success',
      text: `Reservation #${res.reservation?.reservationNumber} created. Queue position: ${res.reservation?.queuePosition}.`,
    });
    setIsNewModalOpen(false);
    setSelectedBookId('');
    setSelectedMemberId('');
    setReservationNotes('');
    setFormError(null);
  };

  const handleCancelReservation = (resId: string) => {
    const res = libraryCirculationService.cancelReservation(resId, session);
    if (res.success) {
      setActionMessage({ type: 'success', text: 'Reservation cancelled.' });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Failed to cancel reservation.' });
    }
  };

  const handleFulfillImmediate = (resId: string) => {
    const res = libraryCirculationService.fulfillReservation(resId, session);
    if (res.success) {
      setActionMessage({
        type: 'success',
        text: `Hold fulfilled! Loan #${res.loan?.loanNumber} created and book issued to ${res.loan?.memberName}.`,
      });
    } else {
      setActionMessage({ type: 'error', text: res.error || 'Failed to fulfill reservation.' });
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Reservation Number',
      'Status',
      'Book Title',
      'Patron Name',
      'Member Number',
      'Queue Position',
      'Allocated Accession',
      'Requested Date',
      'Hold Expires At',
      'Branch',
    ];
    const rows = filteredReservations.map((r) => [
      r.reservationNumber,
      r.status,
      `"${r.bookTitle}"`,
      `"${r.memberName}"`,
      r.memberNumber,
      r.queuePosition,
      r.allocatedAccessionNumber || '',
      r.requestedAt,
      r.holdExpiresAt || '',
      `"${r.branchName || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `library_reservations_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const availableCount = reservations.filter((r) => r.status === 'AVAILABLE').length;
  const queuedCount = reservations.filter((r) => r.status === 'QUEUED' || r.status === 'REQUESTED').length;

  return (
    <div className="space-y-6">
      {/* Banner / Message */}
      {actionMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span className="font-semibold">{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-xs font-bold opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Control Bar: Filters, New Button, CSV */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by reservation #, book, or patron..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              onClick={() => {
                setIsNewModalOpen(true);
                setFormError(null);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 px-4 py-2 rounded-xl shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Place New Reservation</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="text-xs text-slate-700 gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </Button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 text-xs">
          {(
            [
              { id: 'ALL', label: 'All Reservations', count: reservations.length },
              { id: 'AVAILABLE', label: 'Ready for Pickup (Hold Shelf)', count: availableCount },
              { id: 'QUEUED', label: 'Waiting Queues', count: queuedCount },
              {
                id: 'FULFILLED',
                label: 'Fulfilled History',
                count: reservations.filter((r) => r.status === 'FULFILLED').length,
              },
              {
                id: 'CANCELLED',
                label: 'Cancelled',
                count: reservations.filter((r) => r.status === 'CANCELLED').length,
              },
              {
                id: 'EXPIRED',
                label: 'Expired Holds',
                count: reservations.filter((r) => r.status === 'EXPIRED').length,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? tab.id === 'AVAILABLE'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  statusFilter === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Reservations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Reservation #</th>
                <th className="py-3 px-4">Catalog Title</th>
                <th className="py-3 px-4">Patron & Contact</th>
                <th className="py-3 px-4">Queue Position</th>
                <th className="py-3 px-4">Hold Status & Expiration</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No reservations found.
                  </td>
                </tr>
              ) : (
                filteredReservations.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 align-top">
                      <div className="font-mono font-bold text-slate-900">{r.reservationNumber}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {r.requestedAt?.split('T')[0]}
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top">
                      <div className="font-bold text-slate-900 line-clamp-1">{r.bookTitle}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        By {r.primaryAuthorName || 'Unknown'}
                      </div>
                      {r.allocatedAccessionNumber && (
                        <div className="text-[10px] text-emerald-700 font-mono font-semibold mt-0.5">
                          Allocated Copy: {r.allocatedAccessionNumber}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 align-top">
                      <div className="font-semibold text-slate-900">{r.memberName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {r.memberNumber} • {r.memberType}
                      </div>
                    </td>

                    <td className="py-3 px-4 align-top">
                      {r.status === 'AVAILABLE' ? (
                        <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded text-[11px]">
                          At Hold Shelf
                        </span>
                      ) : r.status === 'QUEUED' || r.status === 'REQUESTED' ? (
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-800 text-[10px] flex items-center justify-center">
                            #{r.queuePosition}
                          </span>
                          <span>In Queue</span>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    <td className="py-3 px-4 align-top">
                      <Badge
                        variant={
                          r.status === 'AVAILABLE'
                            ? 'emerald'
                            : r.status === 'QUEUED'
                            ? 'amber'
                            : r.status === 'FULFILLED'
                            ? 'blue'
                            : 'slate'
                        }
                        size="xs"
                      >
                        {r.status}
                      </Badge>
                      {r.holdExpiresAt && (
                        <div className="text-[11px] text-slate-600 mt-1">
                          Expires: <span className="font-semibold">{r.holdExpiresAt}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 align-top text-right space-x-1 whitespace-nowrap">
                      {r.status === 'AVAILABLE' && (
                        <Button
                          size="sm"
                          onClick={() => handleFulfillImmediate(r.id)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-1 gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Issue Book</span>
                        </Button>
                      )}

                      {(r.status === 'QUEUED' ||
                        r.status === 'REQUESTED' ||
                        r.status === 'AVAILABLE') && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCancelReservation(r.id)}
                          className="text-xs px-2.5 py-1 text-rose-700 border-rose-200 hover:bg-rose-50"
                        >
                          Cancel Hold
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Reservation Modal */}
      {isNewModalOpen && (
        <Modal
          isOpen={isNewModalOpen}
          onClose={() => setIsNewModalOpen(false)}
          title="Place New Book Reservation / Hold"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Select Book Catalog Title:
              </label>
              <select
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
              >
                <option value="">-- Choose Title --</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} (by {b.primaryAuthorName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Select Library Member / Patron:
              </label>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
              >
                <option value="">-- Choose Member --</option>
                {members
                  .filter((m) => m.status === 'ACTIVE')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.memberNumber} • {m.memberType})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Hold Notes / Reason:
              </label>
              <input
                type="text"
                placeholder="e.g. Required reading for Term 2 Literature essay"
                value={reservationNotes}
                onChange={(e) => setReservationNotes(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsNewModalOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleCreateReservation}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                Confirm Hold Request
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
