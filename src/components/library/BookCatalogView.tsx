/**
 * The Great Garden School OS - Book Catalog View (Phase 14A)
 * Master bibliographic repository with search, multi-faceted filtering,
 * duplicate detection, ISBN verification, and cataloging workflows.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Filter,
  Download,
  BookOpen,
  Barcode,
  Layers,
  CheckCircle,
  AlertTriangle,
  FileText,
  Tag,
  Grid,
  List,
  Sparkles,
  Bookmark,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { LibraryBook, LibraryBranch, LibraryCategory, BookFormat } from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { BookDetailDrawer } from './BookDetailDrawer';
import { UserSession } from '../../types/auth';

interface BookCatalogViewProps {
  session?: UserSession | null;
  selectedBranchId?: string;
  onOpenAccessionModal?: (bookId: string) => void;
}

export const BookCatalogView: React.FC<BookCatalogViewProps> = ({
  session,
  selectedBranchId,
  onOpenAccessionModal,
}) => {
  const [books, setBooks] = useState<LibraryBook[]>(libraryService.getAllBooks());
  const [branches, setBranches] = useState<LibraryBranch[]>(libraryService.getAllBranches());
  const [categories, setCategories] = useState<LibraryCategory[]>(libraryService.getAllCategories());

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedFormat, setSelectedFormat] = useState<string>('ALL');
  const [referenceOnlyFilter, setReferenceOnlyFilter] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'TABLE' | 'GRID'>('TABLE');

  // Drawer / Selection State
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Add/Edit Book Modal State
  const [isAddBookModalOpen, setIsAddBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [primaryAuthor, setPrimaryAuthor] = useState('');
  const [coAuthors, setCoAuthors] = useState('');
  const [publisher, setPublisher] = useState('');
  const [pubYear, setPubYear] = useState<number>(new Date().getFullYear());
  const [edition, setEdition] = useState('');
  const [seriesName, setSeriesName] = useState('');
  const [volumeNumber, setVolumeNumber] = useState<number | undefined>(undefined);
  const [categoryId, setCategoryId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [callNumber, setCallNumber] = useState('');
  const [deweyDecimal, setDeweyDecimal] = useState('');
  const [isbn13, setIsbn13] = useState('');
  const [isbn10, setIsbn10] = useState('');
  const [format, setFormat] = useState<BookFormat>('HARDCOVER');
  const [language, setLanguage] = useState('English');
  const [readingLevel, setReadingLevel] = useState('');
  const [pageCount, setPageCount] = useState<number | undefined>(undefined);
  const [isReferenceOnly, setIsReferenceOnly] = useState(false);
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');

  // Real-time validation & duplicate warnings
  const [duplicateWarning, setDuplicateWarning] = useState<LibraryBook[]>([]);
  const [isbnValidation, setIsbnValidation] = useState<{ isValid: boolean; type?: string; error?: string } | null>(null);

  // Initial copies to accession on create
  const [initialCopiesQuantity, setInitialCopiesQuantity] = useState<number>(0);
  const [initialBranchId, setInitialBranchId] = useState<string>(branches[0]?.id || '');

  useEffect(() => {
    const refresh = () => {
      setBooks(libraryService.getAllBooks());
      setBranches(libraryService.getAllBranches());
      setCategories(libraryService.getAllCategories());
    };
    const unsub = libraryService.subscribe(refresh);
    return () => unsub();
  }, []);

  // Filtered Books
  const filteredBooks = useMemo(() => {
    return libraryService.searchBooks({
      query: searchQuery || undefined,
      categoryId: selectedCategory !== 'ALL' ? selectedCategory : undefined,
      branchId: selectedBranchId !== 'ALL' ? selectedBranchId : undefined,
      format: selectedFormat !== 'ALL' ? selectedFormat : undefined,
      referenceOnly: referenceOnlyFilter ? true : undefined,
    });
  }, [searchQuery, selectedCategory, selectedBranchId, selectedFormat, referenceOnlyFilter, books]);

  // Live duplicate detector & ISBN validator
  useEffect(() => {
    if (!isAddBookModalOpen) return;

    if (title.trim().length >= 3) {
      const authors = primaryAuthor ? [primaryAuthor] : [];
      const dups = libraryService.detectDuplicateBooks(
        title,
        authors,
        isbn13 || isbn10,
        editingBook?.id
      );
      setDuplicateWarning(dups);
    } else {
      setDuplicateWarning([]);
    }

    if (isbn13.trim()) {
      setIsbnValidation(libraryService.validateIsbn(isbn13));
    } else if (isbn10.trim()) {
      setIsbnValidation(libraryService.validateIsbn(isbn10));
    } else {
      setIsbnValidation(null);
    }
  }, [title, primaryAuthor, isbn13, isbn10, isAddBookModalOpen, editingBook]);

  const openCreateModal = () => {
    setEditingBook(null);
    setTitle('');
    setSubtitle('');
    setPrimaryAuthor('');
    setCoAuthors('');
    setPublisher('');
    setPubYear(new Date().getFullYear());
    setEdition('1st Edition');
    setSeriesName('');
    setVolumeNumber(undefined);
    setCategoryId(categories[0]?.id || '');
    setSubjectName('');
    setCallNumber('');
    setDeweyDecimal('');
    setIsbn13('');
    setIsbn10('');
    setFormat('HARDCOVER');
    setLanguage('English');
    setReadingLevel('');
    setPageCount(undefined);
    setIsReferenceOnly(false);
    setTags('');
    setDescription('');
    setInitialCopiesQuantity(2);
    setInitialBranchId(selectedBranchId && selectedBranchId !== 'ALL' ? selectedBranchId : branches[0]?.id || '');
    setIsAddBookModalOpen(true);
  };

  const openEditModal = (book: LibraryBook) => {
    setEditingBook(book);
    setTitle(book.title);
    setSubtitle(book.subtitle || '');
    setPrimaryAuthor(book.primaryAuthorName);
    setCoAuthors(book.authorNames.slice(1).join(', '));
    setPublisher(book.publisherName || '');
    setPubYear(book.publicationYear || new Date().getFullYear());
    setEdition(book.edition || '');
    setSeriesName(book.seriesName || '');
    setVolumeNumber(book.volumeNumber);
    setCategoryId(book.categoryId);
    setSubjectName(book.subjectName || '');
    setCallNumber(book.callNumber || '');
    setDeweyDecimal(book.deweyDecimal || '');
    setIsbn13(book.isbn13 || '');
    setIsbn10(book.isbn10 || '');
    setFormat(book.format);
    setLanguage(book.language);
    setReadingLevel(book.readingLevel || '');
    setPageCount(book.pageCount);
    setIsReferenceOnly(book.isReferenceOnly);
    setTags(book.tags.join(', '));
    setDescription(book.description || '');
    setInitialCopiesQuantity(0);
    setIsAddBookModalOpen(true);
  };

  const handleSaveBook = () => {
    if (!title.trim() || !primaryAuthor.trim() || !categoryId) {
      alert('Please provide book Title, Primary Author, and Category.');
      return;
    }

    const cat = categories.find((c) => c.id === categoryId);
    const categoryName = cat?.name || 'General';

    const authorNamesList = [primaryAuthor.trim()];
    if (coAuthors.trim()) {
      coAuthors
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean)
        .forEach((a) => authorNamesList.push(a));
    }

    const tagsList = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editingBook) {
      libraryService.updateBook(
        editingBook.id,
        {
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          primaryAuthorName: primaryAuthor.trim(),
          authorNames: authorNamesList,
          publisherName: publisher.trim() || undefined,
          publicationYear: pubYear || undefined,
          edition: edition.trim() || undefined,
          seriesName: seriesName.trim() || undefined,
          volumeNumber: volumeNumber || undefined,
          categoryId,
          categoryName,
          subjectName: subjectName.trim() || undefined,
          callNumber: callNumber.trim() || undefined,
          deweyDecimal: deweyDecimal.trim() || undefined,
          isbn13: isbn13.trim() || undefined,
          isbn10: isbn10.trim() || undefined,
          format,
          language,
          readingLevel: readingLevel.trim() || undefined,
          pageCount: pageCount || undefined,
          isReferenceOnly,
          tags: tagsList,
          description: description.trim() || undefined,
        },
        session
      );
    } else {
      const { book } = libraryService.createBook(
        {
          organizationId: branches[0]?.organizationId || 'org_tgg_main',
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          primaryAuthorName: primaryAuthor.trim(),
          authorNames: authorNamesList,
          authorIds: [],
          publisherName: publisher.trim() || undefined,
          publicationYear: pubYear || undefined,
          edition: edition.trim() || undefined,
          seriesName: seriesName.trim() || undefined,
          volumeNumber: volumeNumber || undefined,
          categoryId,
          categoryName,
          subjectName: subjectName.trim() || undefined,
          callNumber: callNumber.trim() || undefined,
          deweyDecimal: deweyDecimal.trim() || undefined,
          isbn13: isbn13.trim() || undefined,
          isbn10: isbn10.trim() || undefined,
          format,
          language,
          readingLevel: readingLevel.trim() || undefined,
          pageCount: pageCount || undefined,
          isReferenceOnly,
          status: 'ACTIVE',
          tags: tagsList,
          description: description.trim() || undefined,
        },
        session
      );

      // Accession initial copies if requested
      if (initialCopiesQuantity > 0 && initialBranchId) {
        libraryService.bulkCreateCopies(
          {
            bookId: book.id,
            branchId: initialBranchId,
            quantity: initialCopiesQuantity,
            acquisitionSource: 'PURCHASED',
            acquisitionDate: new Date().toISOString().split('T')[0],
            currency: 'USD',
            condition: 'NEW',
            status: 'AVAILABLE',
            isReferenceOnly: book.isReferenceOnly,
            notes: 'Initial accession during title cataloging',
          },
          session
        );
      }
    }

    setIsAddBookModalOpen(false);
  };

  const handleExportCsv = () => {
    const csvData = libraryService.exportCatalogCsv();
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `TGG_Library_Catalog_${new Date().toISOString().split('T')[0]}.csv`);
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
            placeholder="Search by Title, Author, ISBN, Category, or Accession #..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Formats</option>
            <option value="HARDCOVER">Hardcover</option>
            <option value="PAPERBACK">Paperback</option>
            <option value="SPIRAL_BOUND">Spiral Bound</option>
            <option value="BOARD_BOOK">Board Book</option>
            <option value="PERIODICAL">Periodical</option>
            <option value="BRAILLE">Braille</option>
          </select>

          <label className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 cursor-pointer hover:bg-slate-100">
            <input
              type="checkbox"
              checked={referenceOnlyFilter}
              onChange={(e) => setReferenceOnlyFilter(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>Reference Only</span>
          </label>

          <div className="border-l border-slate-200 h-6 mx-1" />

          {/* View Toggle */}
          <div className="flex border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
            <button
              onClick={() => setViewMode('TABLE')}
              className={`p-2 transition-colors ${
                viewMode === 'TABLE' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('GRID')}
              className={`p-2 transition-colors ${
                viewMode === 'GRID' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Grid Card View"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={handleExportCsv} className="gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </Button>

          <Button variant="primary" size="sm" onClick={openCreateModal} className="gap-1.5">
            <Plus className="w-4 h-4" />
            <span>Add Book Title</span>
          </Button>
        </div>
      </div>

      {/* Book Count Indicator */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>Showing {filteredBooks.length} titles in catalog</span>
        {selectedBranchId && selectedBranchId !== 'ALL' && (
          <span className="font-medium text-emerald-700">
            Filtered by branch: {branches.find((b) => b.id === selectedBranchId)?.name}
          </span>
        )}
      </div>

      {/* Content Rendering (Table vs Grid) */}
      {filteredBooks.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200 shadow-xs">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700">No books found matching criteria</p>
          <p className="text-xs text-slate-500 mt-1">Try clearing search filters or catalog a new book title.</p>
        </div>
      ) : viewMode === 'TABLE' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Title & Details</th>
                  <th className="py-3 px-4">Author(s)</th>
                  <th className="py-3 px-4">Category / Subject</th>
                  <th className="py-3 px-4">Call # / Dewey</th>
                  <th className="py-3 px-4">ISBN-13 / 10</th>
                  <th className="py-3 px-4">Stock & Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBooks.map((b) => {
                  const bookCopies = libraryService.getCopiesByBook(b.id);
                  const available = bookCopies.filter((c) => c.status === 'AVAILABLE').length;

                  return (
                    <tr
                      key={b.id}
                      onClick={() => {
                        setSelectedBookId(b.id);
                        setIsDrawerOpen(true);
                      }}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-800 text-xs group-hover:text-emerald-700 transition-colors line-clamp-1">
                          {b.title}
                        </div>
                        {b.subtitle && (
                          <div className="text-[11px] text-slate-500 italic line-clamp-1">{b.subtitle}</div>
                        )}
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono">
                            {b.format}
                          </span>
                          {b.isReferenceOnly && (
                            <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-semibold">
                              REF ONLY
                            </span>
                          )}
                          {b.edition && (
                            <span className="text-[10px] text-slate-500">{b.edition}</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-700">
                        <div className="font-medium">{b.primaryAuthorName}</div>
                        {b.authorNames.length > 1 && (
                          <div className="text-[10px] text-slate-400">
                            +{b.authorNames.length - 1} co-authors
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <Badge variant="blue" size="xs">
                          {b.categoryName}
                        </Badge>
                        {b.subjectName && (
                          <div className="text-[10px] text-slate-500 mt-1">{b.subjectName}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-medium text-slate-700 text-xs">
                        {b.callNumber || b.deweyDecimal || (
                          <span className="text-slate-400 italic font-sans text-[11px]">Unassigned</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-600 text-[11px]">
                        {b.isbn13 || b.isbn10 || '—'}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-bold text-xs ${
                              available > 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {available} / {bookCopies.length}
                          </span>
                          <span className="text-[11px] text-slate-500">available</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBookId(b.id);
                            setIsDrawerOpen(true);
                          }}
                          className="text-xs"
                        >
                          Details
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBooks.map((b) => {
            const bookCopies = libraryService.getCopiesByBook(b.id);
            const available = bookCopies.filter((c) => c.status === 'AVAILABLE').length;

            return (
              <div
                key={b.id}
                onClick={() => {
                  setSelectedBookId(b.id);
                  setIsDrawerOpen(true);
                }}
                className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-500 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="blue" size="xs">
                      {b.categoryName}
                    </Badge>
                    {b.isReferenceOnly && (
                      <Badge variant="amber" size="xs">
                        REF ONLY
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-800 text-sm line-clamp-2">{b.title}</h3>
                    <p className="text-xs text-emerald-700 font-medium mt-0.5">By {b.primaryAuthorName}</p>
                  </div>

                  {b.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">{b.description}</p>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase">Call Number</span>
                    <span className="font-mono font-bold text-slate-700 text-[11px]">
                      {b.callNumber || 'GEN-01'}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase">Copies</span>
                    <span className="font-bold text-emerald-700 text-xs">
                      {available} / {bookCopies.length} on shelf
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Book Detail Drawer */}
      <BookDetailDrawer
        bookId={selectedBookId}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        session={session}
        onOpenAccessionModal={onOpenAccessionModal}
        onOpenEditBookModal={openEditModal}
      />

      {/* Add / Edit Book Modal */}
      <Modal
        isOpen={isAddBookModalOpen}
        onClose={() => setIsAddBookModalOpen(false)}
        title={editingBook ? `Edit Catalog Record: ${editingBook.title}` : 'Catalog New Book / Bibliographic Title'}
        description="Add a master title record with ISBN checksum verification and automated duplicate candidate detection."
        size="xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-slate-500">
              * Required fields: Title, Primary Author, Category.
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsAddBookModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveBook}>
                {editingBook ? 'Update Bibliographic Record' : 'Save & Catalog Title'}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {/* Duplicate Warning Alert */}
          {duplicateWarning.length > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Possible Duplicate Title Detected!</p>
                <p className="mt-0.5">
                  A title with similar wording or matching author already exists:{' '}
                  <span className="font-semibold">{duplicateWarning[0].title}</span> by{' '}
                  {duplicateWarning[0].primaryAuthorName}.
                </p>
              </div>
            </div>
          )}

          {/* Section 1: Core Bibliographic Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Book Title *"
                placeholder="e.g. Principles of Quantum Mechanics"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Subtitle (Optional)"
                placeholder="e.g. An In-Depth Introduction for Higher Secondary & Advanced Placement"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </div>

            <Input
              label="Primary Author *"
              placeholder="e.g. R. Shankar"
              value={primaryAuthor}
              onChange={(e) => setPrimaryAuthor(e.target.value)}
              required
            />

            <Input
              label="Co-Authors / Translators (Comma-separated)"
              placeholder="e.g. David J. Griffiths, Edward Witten"
              value={coAuthors}
              onChange={(e) => setCoAuthors(e.target.value)}
            />

            <Input
              label="Publisher"
              placeholder="e.g. Springer Science & Business Media"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Pub. Year"
                type="number"
                value={pubYear}
                onChange={(e) => setPubYear(Number(e.target.value))}
              />
              <Input
                label="Edition"
                placeholder="e.g. 2nd Edition"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
              />
            </div>
          </div>

          {/* Section 2: ISBN & Classification Numbers */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                Standard Identifiers & Call Numbers
              </h4>
              {isbnValidation && (
                <div className="flex items-center gap-1 text-xs">
                  {isbnValidation.isValid ? (
                    <span className="text-emerald-700 flex items-center gap-1 font-semibold">
                      <CheckCircle className="w-3.5 h-3.5" /> Valid {isbnValidation.type} Checksum
                    </span>
                  ) : (
                    <span className="text-rose-600 flex items-center gap-1 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" /> {isbnValidation.error}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="ISBN-13"
                placeholder="e.g. 978-0306447907"
                value={isbn13}
                onChange={(e) => setIsbn13(e.target.value)}
              />
              <Input
                label="ISBN-10"
                placeholder="e.g. 0306447908"
                value={isbn10}
                onChange={(e) => setIsbn10(e.target.value)}
              />
              <Input
                label="Dewey Decimal (DDC)"
                placeholder="e.g. 530.12"
                value={deweyDecimal}
                onChange={(e) => setDeweyDecimal(e.target.value)}
              />
              <Input
                label="Call Number / Shelf Mark"
                placeholder="e.g. 530.12 SHA"
                value={callNumber}
                onChange={(e) => setCallNumber(e.target.value)}
              />
            </div>
          </div>

          {/* Section 3: Categories & Curricular Classification */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Academic Subject Link"
              placeholder="e.g. Physics / Science"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
            />

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Physical Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as BookFormat)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="HARDCOVER">Hardcover</option>
                <option value="PAPERBACK">Paperback</option>
                <option value="SPIRAL_BOUND">Spiral Bound</option>
                <option value="BOARD_BOOK">Board Book</option>
                <option value="PERIODICAL">Periodical</option>
                <option value="BRAILLE">Braille</option>
              </select>
            </div>

            <Input
              label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            />

            <Input
              label="Reading Level / Lexile"
              placeholder="e.g. Grades 9-12 / 1150L"
              value={readingLevel}
              onChange={(e) => setReadingLevel(e.target.value)}
            />

            <Input
              label="Page Count"
              type="number"
              placeholder="e.g. 676"
              value={pageCount || ''}
              onChange={(e) => setPageCount(Number(e.target.value) || undefined)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Tags / Keywords (Comma-separated)"
              placeholder="e.g. physics, quantum, stem, textbooks"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isReferenceOnly}
                  onChange={(e) => setIsReferenceOnly(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Reference Item (In-library study only, no home loans)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Synopsis / Description
            </label>
            <textarea
              rows={3}
              placeholder="Brief summary of the publication's content and pedagogical purpose..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Section 4: Optional Initial Copy Accessioning (for new books only) */}
          {!editingBook && (
            <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wide">
                    Initial Physical Copies Accessioning
                  </h4>
                  <p className="text-[11px] text-emerald-700">
                    Automatically generate accession registers and barcodes for immediate stock intake.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-emerald-900 mb-1">Target Branch</label>
                  <select
                    value={initialBranchId}
                    onChange={(e) => setInitialBranchId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-emerald-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-emerald-900 mb-1">Quantity of Copies</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={initialCopiesQuantity}
                    onChange={(e) => setInitialCopiesQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-white border border-emerald-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
