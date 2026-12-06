/**
 * The Great Garden School OS - Book Detail Drawer (Phase 14A)
 * Comprehensive bibliographic metadata inspector, edition variants,
 * and physical copies inventory manager.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  Barcode,
  Tag,
  Plus,
  Printer,
  Archive,
  Edit3,
  Calendar,
  Globe,
  MapPin,
  CheckCircle,
  AlertTriangle,
  FileText,
  Copy,
  Hash,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { LibraryBook, LibraryCopy, CopyCondition, CopyStatus } from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { PrintLabelModal } from './PrintLabelModal';
import { UserSession } from '../../types/auth';

interface BookDetailDrawerProps {
  bookId: string | null;
  isOpen: boolean;
  onClose: () => void;
  session?: UserSession | null;
  onOpenAccessionModal?: (bookId: string) => void;
  onOpenEditBookModal?: (book: LibraryBook) => void;
}

export const BookDetailDrawer: React.FC<BookDetailDrawerProps> = ({
  bookId,
  isOpen,
  onClose,
  session,
  onOpenAccessionModal,
  onOpenEditBookModal,
}) => {
  const [book, setBook] = useState<LibraryBook | undefined>(undefined);
  const [copies, setCopies] = useState<LibraryCopy[]>([]);
  const [activeTab, setActiveTab] = useState<'METADATA' | 'COPIES'>('COPIES');
  const [printModalConfig, setPrintModalConfig] = useState<{
    isOpen: boolean;
    type: 'BARCODE' | 'SPINE';
    copy?: LibraryCopy;
  }>({ isOpen: false, type: 'BARCODE' });

  useEffect(() => {
    if (!bookId) {
      setBook(undefined);
      setCopies([]);
      return;
    }

    const loadData = () => {
      const b = libraryService.getBookById(bookId);
      setBook(b);
      setCopies(libraryService.getCopiesByBook(bookId));
    };

    loadData();
    const unsub = libraryService.subscribe(loadData);
    return () => unsub();
  }, [bookId]);

  if (!isOpen || !book) return null;

  const availableCopiesCount = copies.filter((c) => c.status === 'AVAILABLE').length;

  const handleCopyStatusChange = (copyId: string, status: CopyStatus, condition: CopyCondition, reason: string) => {
    libraryService.updateCopyConditionAndStatus(
      copyId,
      {
        newStatus: status,
        newCondition: condition,
        reason,
      },
      session
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
        <div className="w-full max-w-3xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
          {/* Header */}
          <div className="p-6 bg-slate-900 text-white flex items-start justify-between">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2">
                <Badge variant="blue" size="xs">
                  {book.categoryName}
                </Badge>
                {book.isReferenceOnly && (
                  <Badge variant="amber" size="xs">
                    REFERENCE ONLY
                  </Badge>
                )}
                <Badge
                  variant={book.status === 'ACTIVE' ? 'emerald' : 'slate'}
                  size="xs"
                >
                  {book.status}
                </Badge>
              </div>

              <h2 className="text-xl font-bold text-white tracking-tight line-clamp-2">
                {book.title}
              </h2>

              {book.subtitle && (
                <p className="text-xs text-slate-300 italic">{book.subtitle}</p>
              )}

              <p className="text-xs text-emerald-400 font-medium">
                By {book.authorNames.join(', ')}
              </p>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-center py-3 px-6 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Total Stock</span>
              <span className="text-sm font-bold text-slate-800">{copies.length} Copies</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Available</span>
              <span className="text-sm font-bold text-emerald-600">{availableCopiesCount} Copies</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Call Number</span>
              <span className="text-xs font-mono font-bold text-indigo-700 mt-0.5 block">
                {book.callNumber || 'UNASSIGNED'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">ISBN-13</span>
              <span className="text-xs font-mono text-slate-700 mt-0.5 block">
                {book.isbn13 || book.isbn10 || 'N/A'}
              </span>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex border-b border-slate-200 px-6 gap-6 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('COPIES')}
              className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'COPIES'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Barcode className="w-4 h-4" />
              <span>Physical Copies ({copies.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('METADATA')}
              className={`py-3 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'METADATA'
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Bibliographic Metadata</span>
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {activeTab === 'COPIES' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Branch Inventory & Accession Register</h3>
                    <p className="text-xs text-slate-500">
                      Physical copies accessioned with unique barcodes and shelf placements.
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="xs"
                    onClick={() => onOpenAccessionModal && onOpenAccessionModal(book.id)}
                    className="gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Accession New Copy</span>
                  </Button>
                </div>

                {copies.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                    <Barcode className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No physical copies accessioned yet</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Click "Accession New Copy" above to register copies into branch inventories.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                    {copies.map((c) => (
                      <div key={c.id} className="p-4 hover:bg-slate-50/70 transition-colors space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                              {c.accessionNumber}
                            </span>
                            <span className="font-mono text-xs text-slate-600">
                              BC: {c.barcode}
                            </span>
                            <Badge
                              variant={
                                c.status === 'AVAILABLE'
                                  ? 'emerald'
                                  : c.status === 'ISSUED'
                                  ? 'blue'
                                  : c.status === 'UNDER_REPAIR'
                                  ? 'amber'
                                  : c.status === 'DAMAGED' || c.status === 'LOST'
                                  ? 'rose'
                                  : 'slate'
                              }
                              size="xs"
                            >
                              {c.status}
                            </Badge>
                            <span className="text-[11px] text-slate-500 font-medium">
                              Cond: {c.condition}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                setPrintModalConfig({
                                  isOpen: true,
                                  type: 'BARCODE',
                                  copy: c,
                                })
                              }
                              className="gap-1 text-[11px] h-7 px-2"
                              title="Print Barcode Tag"
                            >
                              <Barcode className="w-3 h-3 text-slate-600" />
                              <span>Barcode</span>
                            </Button>

                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                setPrintModalConfig({
                                  isOpen: true,
                                  type: 'SPINE',
                                  copy: c,
                                })
                              }
                              className="gap-1 text-[11px] h-7 px-2"
                              title="Print Spine Label"
                            >
                              <Printer className="w-3 h-3 text-slate-600" />
                              <span>Spine</span>
                            </Button>
                          </div>
                        </div>

                        {/* Shelf Location */}
                        <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="font-medium text-slate-800">{c.branchName}:</span>
                            <span className="text-slate-600 font-mono text-[11px]">
                              {c.locationSummary || 'Unallocated Shelf Rack'}
                            </span>
                          </div>

                          {/* Quick Actions Dropdown / buttons */}
                          <div className="flex items-center gap-2">
                            {c.status === 'AVAILABLE' && (
                              <button
                                onClick={() =>
                                  handleCopyStatusChange(c.id, 'DAMAGED', 'DAMAGED', 'Reported damaged on shelf inspection')
                                }
                                className="text-[11px] text-rose-600 hover:text-rose-800 underline font-medium"
                              >
                                Flag Damaged
                              </button>
                            )}

                            {c.status === 'AVAILABLE' && (
                              <button
                                onClick={() =>
                                  handleCopyStatusChange(c.id, 'LOST', 'POOR', 'Declared lost during stock taking')
                                }
                                className="text-[11px] text-slate-500 hover:text-slate-700 underline font-medium"
                              >
                                Mark Lost
                              </button>
                            )}

                            {c.status === 'DAMAGED' && (
                              <button
                                onClick={() =>
                                  handleCopyStatusChange(c.id, 'UNDER_REPAIR', 'POOR', 'Dispatched to library bindery')
                                }
                                className="text-[11px] text-amber-700 hover:text-amber-900 underline font-medium"
                              >
                                Send to Repair
                              </button>
                            )}

                            {c.status === 'UNDER_REPAIR' && (
                              <button
                                onClick={() =>
                                  handleCopyStatusChange(c.id, 'AVAILABLE', 'GOOD', 'Binding restored and re-shelved')
                                }
                                className="text-[11px] text-emerald-700 hover:text-emerald-900 underline font-medium"
                              >
                                Complete Repair
                              </button>
                            )}
                          </div>
                        </div>

                        {c.notes && (
                          <p className="text-[11px] text-slate-500 italic bg-slate-50 p-1.5 rounded">
                            {c.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'METADATA' && (
              <div className="space-y-6 text-xs">
                {/* Description */}
                {book.description && (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <h4 className="font-bold text-slate-800 mb-1 text-xs uppercase tracking-wide">
                      Synopsis / Abstract
                    </h4>
                    <p className="text-slate-600 leading-relaxed">{book.description}</p>
                  </div>
                )}

                {/* Bibliographic Details Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Primary Author</span>
                    <span className="font-semibold text-slate-800 text-xs">{book.primaryAuthorName}</span>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Co-Authors / Translators</span>
                    <span className="font-semibold text-slate-800 text-xs">
                      {book.authorNames.length > 1 ? book.authorNames.slice(1).join(', ') : 'None'}
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Publisher & Year</span>
                    <span className="font-semibold text-slate-800 text-xs">
                      {book.publisherName || 'Independent'} ({book.publicationYear || 'N/A'})
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Edition / Volume</span>
                    <span className="font-semibold text-slate-800 text-xs">
                      {book.edition || '1st Edition'}
                      {book.seriesName ? ` • ${book.seriesName} (Vol ${book.volumeNumber || 1})` : ''}
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Subject Curriculum Link</span>
                    <span className="font-semibold text-slate-800 text-xs">
                      {book.subjectName || 'General Reading'}
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Language & Pages</span>
                    <span className="font-semibold text-slate-800 text-xs">
                      {book.language} • {book.pageCount ? `${book.pageCount} pages` : 'Pages unrecorded'}
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Dewey Decimal / LCC</span>
                    <span className="font-mono font-bold text-slate-800 text-xs">
                      {book.deweyDecimal || book.callNumber || 'Unassigned'}
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Reading Level / Lexile</span>
                    <span className="font-semibold text-slate-800 text-xs">
                      {book.readingLevel || 'All grade levels'}
                    </span>
                  </div>
                </div>

                {/* Tags */}
                {book.tags && book.tags.length > 0 && (
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold mb-1.5">
                      Thematic Keywords & Tags
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {book.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenEditBookModal && onOpenEditBookModal(book)}
                    className="gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Metadata</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Are you sure you want to archive "${book.title}"?`)) {
                        libraryService.archiveBook(book.id, session);
                      }
                    }}
                    className="text-rose-600 hover:text-rose-800 gap-1.5"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Archive Title</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Print Modal for Spine or Barcode */}
      <PrintLabelModal
        isOpen={printModalConfig.isOpen}
        onClose={() => setPrintModalConfig({ ...printModalConfig, isOpen: false })}
        type={printModalConfig.type}
        copy={printModalConfig.copy}
        bookTitle={book.title}
        callNumber={book.callNumber}
        authorCutter={book.primaryAuthorName.slice(0, 3).toUpperCase()}
        categoryName={book.categoryName}
      />
    </>
  );
};
