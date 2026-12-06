/**
 * The Great Garden School OS - Library Service Layer (Phase 14A)
 * Canonical business logic and persistence engine for multi-campus branches,
 * master catalog, editions, authors, publishers, categories, physical copies,
 * accessioning, barcoding, locations, members, member cards, transfers,
 * and data quality scanning.
 */

import {
  LibraryBranch,
  LibrarySettings,
  LibraryAuthor,
  LibraryPublisher,
  LibraryCategory,
  LibrarySeries,
  LibraryBook,
  LibraryLocation,
  LibraryCopy,
  LibraryMember,
  LibraryMembershipRule,
  LibraryTransfer,
  LibraryAcquisition,
  LibraryDataQualityIssue,
  LibraryInventorySummary,
  MemberType,
  CopyStatus,
  CopyCondition,
  AcquisitionSource,
} from '../../types/library';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_LIBRARY_BRANCHES,
  SEED_LIBRARY_SETTINGS,
  SEED_LIBRARY_AUTHORS,
  SEED_LIBRARY_PUBLISHERS,
  SEED_LIBRARY_CATEGORIES,
  SEED_LIBRARY_SERIES,
  SEED_LIBRARY_LOCATIONS,
  SEED_LIBRARY_BOOKS,
  SEED_LIBRARY_COPIES,
  SEED_LIBRARY_MEMBERS,
  SEED_LIBRARY_RULES,
  SEED_LIBRARY_TRANSFERS,
} from '../../db/librarySeeds';

const STORAGE_KEYS = {
  BRANCHES: 'tgg_library_branches_v1',
  SETTINGS: 'tgg_library_settings_v1',
  AUTHORS: 'tgg_library_authors_v1',
  PUBLISHERS: 'tgg_library_publishers_v1',
  CATEGORIES: 'tgg_library_categories_v1',
  SERIES: 'tgg_library_series_v1',
  BOOKS: 'tgg_library_books_v1',
  LOCATIONS: 'tgg_library_locations_v1',
  COPIES: 'tgg_library_copies_v1',
  MEMBERS: 'tgg_library_members_v1',
  RULES: 'tgg_library_rules_v1',
  TRANSFERS: 'tgg_library_transfers_v1',
  ACQUISITIONS: 'tgg_library_acquisitions_v1',
};

export class LibraryService {
  private static instance: LibraryService;

  private branches: LibraryBranch[] = [];
  private settings: LibrarySettings = SEED_LIBRARY_SETTINGS;
  private authors: LibraryAuthor[] = [];
  private publishers: LibraryPublisher[] = [];
  private categories: LibraryCategory[] = [];
  private series: LibrarySeries[] = [];
  private books: LibraryBook[] = [];
  private locations: LibraryLocation[] = [];
  private copies: LibraryCopy[] = [];
  private members: LibraryMember[] = [];
  private rules: LibraryMembershipRule[] = [];
  private transfers: LibraryTransfer[] = [];
  private acquisitions: LibraryAcquisition[] = [];

  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): LibraryService {
    if (!LibraryService.instance) {
      LibraryService.instance = new LibraryService();
    }
    return LibraryService.instance;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  private loadFromStorage() {
    if (typeof localStorage === 'undefined') {
      this.branches = [...SEED_LIBRARY_BRANCHES];
      this.settings = { ...SEED_LIBRARY_SETTINGS };
      this.authors = [...SEED_LIBRARY_AUTHORS];
      this.publishers = [...SEED_LIBRARY_PUBLISHERS];
      this.categories = [...SEED_LIBRARY_CATEGORIES];
      this.series = [...SEED_LIBRARY_SERIES];
      this.books = [...SEED_LIBRARY_BOOKS];
      this.locations = [...SEED_LIBRARY_LOCATIONS];
      this.copies = [...SEED_LIBRARY_COPIES];
      this.members = [...SEED_LIBRARY_MEMBERS];
      this.rules = [...SEED_LIBRARY_RULES];
      this.transfers = [...SEED_LIBRARY_TRANSFERS];
      this.acquisitions = [];
      return;
    }
    try {
      const branchesData = localStorage.getItem(STORAGE_KEYS.BRANCHES);
      this.branches = branchesData ? JSON.parse(branchesData) : [...SEED_LIBRARY_BRANCHES];

      const settingsData = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      this.settings = settingsData ? JSON.parse(settingsData) : { ...SEED_LIBRARY_SETTINGS };

      const authorsData = localStorage.getItem(STORAGE_KEYS.AUTHORS);
      this.authors = authorsData ? JSON.parse(authorsData) : [...SEED_LIBRARY_AUTHORS];

      const pubData = localStorage.getItem(STORAGE_KEYS.PUBLISHERS);
      this.publishers = pubData ? JSON.parse(pubData) : [...SEED_LIBRARY_PUBLISHERS];

      const catData = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      this.categories = catData ? JSON.parse(catData) : [...SEED_LIBRARY_CATEGORIES];

      const serData = localStorage.getItem(STORAGE_KEYS.SERIES);
      this.series = serData ? JSON.parse(serData) : [...SEED_LIBRARY_SERIES];

      const booksData = localStorage.getItem(STORAGE_KEYS.BOOKS);
      this.books = booksData ? JSON.parse(booksData) : [...SEED_LIBRARY_BOOKS];

      const locData = localStorage.getItem(STORAGE_KEYS.LOCATIONS);
      this.locations = locData ? JSON.parse(locData) : [...SEED_LIBRARY_LOCATIONS];

      const copiesData = localStorage.getItem(STORAGE_KEYS.COPIES);
      this.copies = copiesData ? JSON.parse(copiesData) : [...SEED_LIBRARY_COPIES];

      const memData = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      this.members = memData ? JSON.parse(memData) : [...SEED_LIBRARY_MEMBERS];

      const rulesData = localStorage.getItem(STORAGE_KEYS.RULES);
      this.rules = rulesData ? JSON.parse(rulesData) : [...SEED_LIBRARY_RULES];

      const transfersData = localStorage.getItem(STORAGE_KEYS.TRANSFERS);
      this.transfers = transfersData ? JSON.parse(transfersData) : [...SEED_LIBRARY_TRANSFERS];

      const acqData = localStorage.getItem(STORAGE_KEYS.ACQUISITIONS);
      this.acquisitions = acqData ? JSON.parse(acqData) : [];
    } catch (e) {
      console.error('Error loading library data from storage:', e);
      this.resetToDefaults();
    }
  }

  private saveToStorage() {
    if (typeof localStorage === 'undefined') {
      this.notify();
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.BRANCHES, JSON.stringify(this.branches));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      localStorage.setItem(STORAGE_KEYS.AUTHORS, JSON.stringify(this.authors));
      localStorage.setItem(STORAGE_KEYS.PUBLISHERS, JSON.stringify(this.publishers));
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(this.categories));
      localStorage.setItem(STORAGE_KEYS.SERIES, JSON.stringify(this.series));
      localStorage.setItem(STORAGE_KEYS.BOOKS, JSON.stringify(this.books));
      localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(this.locations));
      localStorage.setItem(STORAGE_KEYS.COPIES, JSON.stringify(this.copies));
      localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(this.members));
      localStorage.setItem(STORAGE_KEYS.RULES, JSON.stringify(this.rules));
      localStorage.setItem(STORAGE_KEYS.TRANSFERS, JSON.stringify(this.transfers));
      localStorage.setItem(STORAGE_KEYS.ACQUISITIONS, JSON.stringify(this.acquisitions));
      this.notify();
    } catch (e) {
      console.error('Error saving library data to storage:', e);
    }
  }

  public resetToDefaults() {
    this.branches = [...SEED_LIBRARY_BRANCHES];
    this.settings = { ...SEED_LIBRARY_SETTINGS };
    this.authors = [...SEED_LIBRARY_AUTHORS];
    this.publishers = [...SEED_LIBRARY_PUBLISHERS];
    this.categories = [...SEED_LIBRARY_CATEGORIES];
    this.series = [...SEED_LIBRARY_SERIES];
    this.books = [...SEED_LIBRARY_BOOKS];
    this.locations = [...SEED_LIBRARY_LOCATIONS];
    this.copies = [...SEED_LIBRARY_COPIES];
    this.members = [...SEED_LIBRARY_MEMBERS];
    this.rules = [...SEED_LIBRARY_RULES];
    this.transfers = [...SEED_LIBRARY_TRANSFERS];
    this.acquisitions = [];
    this.saveToStorage();
  }

  // ==========================================
  // BRANCHES
  // ==========================================
  public getAllBranches(): LibraryBranch[] {
    return [...this.branches];
  }

  public getBranchById(id: string): LibraryBranch | undefined {
    return this.branches.find((b) => b.id === id);
  }

  public createBranch(
    branch: Omit<LibraryBranch, 'id' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LibraryBranch {
    const newBranch: LibraryBranch = {
      ...branch,
      id: `branch_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.branches.push(newBranch);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_BRANCH_CREATED',
        'LibraryBranch',
        newBranch.id,
        `Created new library branch ${newBranch.name} (${newBranch.code})`
      );
    }

    return newBranch;
  }

  public updateBranch(
    id: string,
    updates: Partial<LibraryBranch>,
    session?: UserSession | null
  ): LibraryBranch | null {
    const idx = this.branches.findIndex((b) => b.id === id);
    if (idx === -1) return null;

    this.branches[idx] = {
      ...this.branches[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_BRANCH_UPDATED',
        'LibraryBranch',
        id,
        `Updated library branch details for ${this.branches[idx].name}`
      );
    }

    return this.branches[idx];
  }

  // ==========================================
  // SETTINGS
  // ==========================================
  public getSettings(): LibrarySettings {
    return { ...this.settings };
  }

  public updateSettings(
    updates: Partial<LibrarySettings>,
    session?: UserSession | null
  ): LibrarySettings {
    this.settings = {
      ...this.settings,
      ...updates,
      updatedAt: new Date().toISOString(),
      updatedBy: session?.fullName || 'Administrator',
    };
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_SETTINGS_UPDATED',
        'LibrarySettings',
        this.settings.id,
        'Updated central library configurations & circulation policies'
      );
    }

    return this.settings;
  }

  // ==========================================
  // IDENTIFIER GENERATORS
  // ==========================================
  public generateNextAccessionNumber(): string {
    const prefix = this.settings.accessionNumberPrefix || 'TGG-LIB-';
    let maxNum = 0;
    this.copies.forEach((c) => {
      if (c.accessionNumber && c.accessionNumber.startsWith(prefix)) {
        const numPart = parseInt(c.accessionNumber.replace(prefix, ''), 10);
        if (!isNaN(numPart) && numPart > maxNum) {
          maxNum = numPart;
        }
      }
    });
    const nextNum = maxNum + 1;
    return `${prefix}${String(nextNum).padStart(6, '0')}`;
  }

  public generateNextBarcode(): string {
    const prefix = this.settings.barcodePrefix || 'TGG-BC-';
    let maxNum = 0;
    this.copies.forEach((c) => {
      if (c.barcode && c.barcode.startsWith(prefix)) {
        const numPart = parseInt(c.barcode.replace(prefix, ''), 10);
        if (!isNaN(numPart) && numPart > maxNum) {
          maxNum = numPart;
        }
      }
    });
    const nextNum = maxNum + 1;
    return `${prefix}${String(nextNum).padStart(6, '0')}`;
  }

  public generateNextMemberNumber(type: MemberType): string {
    let prefix = this.settings.memberNumberPrefixStudent;
    if (type === 'TEACHER') prefix = this.settings.memberNumberPrefixTeacher;
    if (type === 'STAFF') prefix = this.settings.memberNumberPrefixStaff;
    if (type === 'ADMIN') prefix = 'LIB-ADM-';

    let maxNum = 0;
    this.members.forEach((m) => {
      if (m.memberNumber && m.memberNumber.startsWith(prefix)) {
        const numPart = parseInt(m.memberNumber.replace(prefix, ''), 10);
        if (!isNaN(numPart) && numPart > maxNum) {
          maxNum = numPart;
        }
      }
    });
    const nextNum = maxNum + 1;
    return `${prefix}${String(nextNum).padStart(6, '0')}`;
  }

  // ==========================================
  // ISBN VALIDATOR & NORMALIZER
  // ==========================================
  public normalizeIsbn(isbn: string): string {
    return isbn.replace(/[- ]/g, '').toUpperCase();
  }

  public validateIsbn(isbn: string): { isValid: boolean; type?: 'ISBN-10' | 'ISBN-13'; error?: string } {
    if (!isbn) return { isValid: false, error: 'ISBN cannot be empty' };
    const clean = this.normalizeIsbn(isbn);

    if (clean.length === 10) {
      let sum = 0;
      for (let i = 0; i < 9; i++) {
        const digit = parseInt(clean[i], 10);
        if (isNaN(digit)) return { isValid: false, error: 'Invalid characters in ISBN-10' };
        sum += digit * (10 - i);
      }
      const lastChar = clean[9];
      const checkDigit = lastChar === 'X' ? 10 : parseInt(lastChar, 10);
      if (isNaN(checkDigit)) return { isValid: false, error: 'Invalid check digit in ISBN-10' };
      sum += checkDigit;

      const isValid = sum % 11 === 0;
      return { isValid, type: 'ISBN-10', error: isValid ? undefined : 'ISBN-10 checksum mismatch' };
    }

    if (clean.length === 13) {
      let sum = 0;
      for (let i = 0; i < 12; i++) {
        const digit = parseInt(clean[i], 10);
        if (isNaN(digit)) return { isValid: false, error: 'Invalid characters in ISBN-13' };
        sum += digit * (i % 2 === 0 ? 1 : 3);
      }
      const lastDigit = parseInt(clean[12], 10);
      if (isNaN(lastDigit)) return { isValid: false, error: 'Invalid check digit in ISBN-13' };
      const remainder = sum % 10;
      const expected = remainder === 0 ? 0 : 10 - remainder;

      const isValid = lastDigit === expected;
      return { isValid, type: 'ISBN-13', error: isValid ? undefined : 'ISBN-13 checksum mismatch' };
    }

    return { isValid: false, error: 'ISBN must be 10 or 13 digits' };
  }

  // ==========================================
  // AUTHORS, PUBLISHERS, CATEGORIES, SERIES
  // ==========================================
  public getAllAuthors(): LibraryAuthor[] {
    return [...this.authors];
  }

  public createAuthor(author: Omit<LibraryAuthor, 'id' | 'createdAt' | 'updatedAt'>): LibraryAuthor {
    const newAuthor: LibraryAuthor = {
      ...author,
      id: `auth_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.authors.push(newAuthor);
    this.saveToStorage();
    return newAuthor;
  }

  public updateAuthor(id: string, updates: Partial<LibraryAuthor>): LibraryAuthor | null {
    const idx = this.authors.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    this.authors[idx] = { ...this.authors[idx], ...updates, updatedAt: new Date().toISOString() };
    this.saveToStorage();
    return this.authors[idx];
  }

  public getAllPublishers(): LibraryPublisher[] {
    return [...this.publishers];
  }

  public createPublisher(pub: Omit<LibraryPublisher, 'id' | 'createdAt' | 'updatedAt'>): LibraryPublisher {
    const newPub: LibraryPublisher = {
      ...pub,
      id: `pub_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.publishers.push(newPub);
    this.saveToStorage();
    return newPub;
  }

  public updatePublisher(id: string, updates: Partial<LibraryPublisher>): LibraryPublisher | null {
    const idx = this.publishers.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.publishers[idx] = { ...this.publishers[idx], ...updates, updatedAt: new Date().toISOString() };
    this.saveToStorage();
    return this.publishers[idx];
  }

  public getAllCategories(): LibraryCategory[] {
    return [...this.categories].sort((a, b) => a.displayOrder - b.displayOrder);
  }

  public createCategory(cat: Omit<LibraryCategory, 'id' | 'createdAt' | 'updatedAt'>): LibraryCategory {
    const newCat: LibraryCategory = {
      ...cat,
      id: `cat_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.categories.push(newCat);
    this.saveToStorage();
    return newCat;
  }

  public updateCategory(id: string, updates: Partial<LibraryCategory>): LibraryCategory | null {
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.categories[idx] = { ...this.categories[idx], ...updates, updatedAt: new Date().toISOString() };
    this.saveToStorage();
    return this.categories[idx];
  }

  public getAllSeries(): LibrarySeries[] {
    return [...this.series];
  }

  public createSeries(ser: Omit<LibrarySeries, 'id' | 'createdAt' | 'updatedAt'>): LibrarySeries {
    const newSeries: LibrarySeries = {
      ...ser,
      id: `ser_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.series.push(newSeries);
    this.saveToStorage();
    return newSeries;
  }

  // ==========================================
  // LOCATIONS (Branch -> Section -> Rack -> Shelf -> Position)
  // ==========================================
  public getAllLocations(): LibraryLocation[] {
    return [...this.locations];
  }

  public getLocationsByBranch(branchId: string): LibraryLocation[] {
    return this.locations.filter((loc) => loc.branchId === branchId);
  }

  public createLocation(
    loc: Omit<LibraryLocation, 'id'>,
    session?: UserSession | null
  ): LibraryLocation {
    const newLoc: LibraryLocation = {
      ...loc,
      id: `loc_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    };
    this.locations.push(newLoc);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_LOCATION_CREATED',
        'LibraryLocation',
        newLoc.id,
        `Created library location tag ${newLoc.code} (${newLoc.section} - ${newLoc.shelf})`
      );
    }
    return newLoc;
  }

  public updateLocation(
    id: string,
    updates: Partial<LibraryLocation>,
    session?: UserSession | null
  ): LibraryLocation | null {
    const idx = this.locations.findIndex((l) => l.id === id);
    if (idx === -1) return null;
    this.locations[idx] = { ...this.locations[idx], ...updates };
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_LOCATION_UPDATED',
        'LibraryLocation',
        id,
        `Updated location shelf structure ${this.locations[idx].code}`
      );
    }
    return this.locations[idx];
  }

  // ==========================================
  // BOOKS & CATALOG MANAGEMENT
  // ==========================================
  public getAllBooks(): LibraryBook[] {
    return [...this.books];
  }

  public getBookById(id: string): LibraryBook | undefined {
    return this.books.find((b) => b.id === id);
  }

  public searchBooks(params: {
    query?: string;
    categoryId?: string;
    subjectId?: string;
    branchId?: string;
    status?: string;
    format?: string;
    language?: string;
    referenceOnly?: boolean;
  }): LibraryBook[] {
    let result = [...this.books];

    if (params.query) {
      const q = params.query.toLowerCase().trim();
      result = result.filter((b) => {
        const titleMatch = b.title.toLowerCase().includes(q);
        const subMatch = b.subtitle?.toLowerCase().includes(q);
        const authorMatch = b.authorNames.some((a) => a.toLowerCase().includes(q));
        const pubMatch = b.publisherName?.toLowerCase().includes(q);
        const isbn10Match = b.isbn10?.toLowerCase().includes(q);
        const isbn13Match = b.isbn13?.toLowerCase().includes(q);
        const catMatch = b.categoryName.toLowerCase().includes(q);
        const tagMatch = b.tags.some((t) => t.toLowerCase().includes(q));
        const subjectMatch = b.subjectName?.toLowerCase().includes(q);

        // Also check if query matches any physical copy accession number or barcode
        const matchingCopies = this.copies.filter(
          (c) =>
            c.bookId === b.id &&
            (c.accessionNumber.toLowerCase().includes(q) || c.barcode.toLowerCase().includes(q))
        );

        return (
          titleMatch ||
          subMatch ||
          authorMatch ||
          pubMatch ||
          isbn10Match ||
          isbn13Match ||
          catMatch ||
          tagMatch ||
          subjectMatch ||
          matchingCopies.length > 0
        );
      });
    }

    if (params.categoryId) {
      result = result.filter((b) => b.categoryId === params.categoryId);
    }

    if (params.subjectId) {
      result = result.filter((b) => b.subjectId === params.subjectId);
    }

    if (params.status) {
      result = result.filter((b) => b.status === params.status);
    }

    if (params.format) {
      result = result.filter((b) => b.format === params.format);
    }

    if (params.language) {
      result = result.filter((b) => b.language.toLowerCase() === params.language!.toLowerCase());
    }

    if (params.referenceOnly !== undefined) {
      result = result.filter((b) => b.isReferenceOnly === params.referenceOnly);
    }

    if (params.branchId) {
      const branchCopies = this.copies.filter((c) => c.branchId === params.branchId);
      const bookIdsWithBranchCopies = new Set(branchCopies.map((c) => c.bookId));
      result = result.filter((b) => bookIdsWithBranchCopies.has(b.id));
    }

    return result;
  }

  public detectDuplicateBooks(
    title: string,
    authorNames: string[],
    isbn?: string,
    excludeId?: string
  ): LibraryBook[] {
    const normTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanIsbn = isbn ? this.normalizeIsbn(isbn) : '';

    return this.books.filter((b) => {
      if (excludeId && b.id === excludeId) return false;

      // Check ISBN match
      if (cleanIsbn) {
        if (b.isbn10 && this.normalizeIsbn(b.isbn10) === cleanIsbn) return true;
        if (b.isbn13 && this.normalizeIsbn(b.isbn13) === cleanIsbn) return true;
      }

      // Check normalized title similarity + author overlap
      const otherNormTitle = b.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (normTitle && otherNormTitle && (normTitle.includes(otherNormTitle) || otherNormTitle.includes(normTitle))) {
        const hasAuthorOverlap = authorNames.some((a) =>
          b.authorNames.some((ba) => ba.toLowerCase().trim() === a.toLowerCase().trim())
        );
        if (hasAuthorOverlap) return true;
      }

      return false;
    });
  }

  public createBook(
    bookData: Omit<LibraryBook, 'id' | 'normalizedTitle' | 'createdAt' | 'updatedAt' | 'createdById' | 'createdByName'>,
    session?: UserSession | null
  ): { book: LibraryBook; duplicates: LibraryBook[] } {
    const duplicates = this.detectDuplicateBooks(
      bookData.title,
      bookData.authorNames,
      bookData.isbn13 || bookData.isbn10
    );

    const newBook: LibraryBook = {
      ...bookData,
      id: `bk_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      normalizedTitle: bookData.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim(),
      possibleDuplicateOfId: duplicates.length > 0 ? duplicates[0].id : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdById: session?.userId || 'usr_system',
      createdByName: session?.fullName || 'Administrator',
    };

    this.books.unshift(newBook);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_BOOK_CREATED',
        'LibraryBook',
        newBook.id,
        `Cataloged new book title: "${newBook.title}" by ${newBook.primaryAuthorName} (${newBook.isbn13 || 'No ISBN'})`
      );
    }

    return { book: newBook, duplicates };
  }

  public updateBook(
    id: string,
    updates: Partial<LibraryBook>,
    session?: UserSession | null
  ): LibraryBook | null {
    const idx = this.books.findIndex((b) => b.id === id);
    if (idx === -1) return null;

    const old = this.books[idx];
    const normalized = updates.title
      ? updates.title.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()
      : old.normalizedTitle;

    this.books[idx] = {
      ...old,
      ...updates,
      normalizedTitle: normalized,
      updatedAt: new Date().toISOString(),
    };

    // If title changed, update copy records denormalized title
    if (updates.title && updates.title !== old.title) {
      this.copies.forEach((c) => {
        if (c.bookId === id) {
          c.bookTitle = updates.title!;
        }
      });
    }

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_BOOK_UPDATED',
        'LibraryBook',
        id,
        `Updated bibliographic catalog record for "${this.books[idx].title}"`
      );
    }

    return this.books[idx];
  }

  public archiveBook(id: string, session?: UserSession | null): boolean {
    const book = this.books.find((b) => b.id === id);
    if (!book) return false;
    book.status = 'ARCHIVED';
    book.updatedAt = new Date().toISOString();
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_BOOK_ARCHIVED',
        'LibraryBook',
        id,
        `Archived catalog book title "${book.title}"`
      );
    }
    return true;
  }

  // ==========================================
  // PHYSICAL COPIES
  // ==========================================
  public getAllCopies(): LibraryCopy[] {
    return [...this.copies];
  }

  public getCopiesByBook(bookId: string): LibraryCopy[] {
    return this.copies.filter((c) => c.bookId === bookId);
  }

  public getCopiesByBranch(branchId: string): LibraryCopy[] {
    return this.copies.filter((c) => c.branchId === branchId);
  }

  public getCopyById(id: string): LibraryCopy | undefined {
    return this.copies.find((c) => c.id === id);
  }

  public getCopyByAccession(accessionNumber: string): LibraryCopy | undefined {
    return this.copies.find(
      (c) => c.accessionNumber.trim().toLowerCase() === accessionNumber.trim().toLowerCase()
    );
  }

  public getCopyByBarcode(barcode: string): LibraryCopy | undefined {
    return this.copies.find(
      (c) => c.barcode.trim().toLowerCase() === barcode.trim().toLowerCase()
    );
  }

  public updateCopy(
    copyId: string,
    updates: Partial<LibraryCopy>,
    session?: UserSession | null
  ): LibraryCopy | null {
    const idx = this.copies.findIndex((c) => c.id === copyId);
    if (idx === -1) return null;
    this.copies[idx] = {
      ...this.copies[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.saveToStorage();
    if (session) {
      auditService.log(
        session,
        'LIBRARY_COPY_UPDATED',
        'LibraryCopy',
        copyId,
        `Updated physical copy [${this.copies[idx].accessionNumber}] details`
      );
    }
    return this.copies[idx];
  }

  public createCopy(
    copyData: Omit<LibraryCopy, 'id' | 'accessionNumber' | 'barcode' | 'createdAt' | 'updatedAt'> & {
      customAccessionNumber?: string;
      customBarcode?: string;
    },
    session?: UserSession | null
  ): LibraryCopy {
    const accessionNumber = copyData.customAccessionNumber || this.generateNextAccessionNumber();
    const barcode = copyData.customBarcode || this.generateNextBarcode();

    const newCopy: LibraryCopy = {
      ...copyData,
      id: `cpy_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      accessionNumber,
      barcode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.copies.unshift(newCopy);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_COPY_CREATED',
        'LibraryCopy',
        newCopy.id,
        `Accessioned new physical copy [${newCopy.accessionNumber}] for "${newCopy.bookTitle}" at ${newCopy.branchName}`
      );
    }

    return newCopy;
  }

  public bulkCreateCopies(
    params: {
      bookId: string;
      branchId: string;
      locationId?: string;
      quantity: number;
      acquisitionSource: AcquisitionSource;
      acquisitionDate: string;
      purchasePriceMinor?: number;
      currency: string;
      condition: CopyCondition;
      status: CopyStatus;
      isReferenceOnly: boolean;
      supplierReference?: string;
      notes?: string;
    },
    session?: UserSession | null
  ): LibraryCopy[] {
    const book = this.getBookById(params.bookId);
    if (!book) throw new Error('Book not found');

    const branch = this.getBranchById(params.branchId);
    if (!branch) throw new Error('Branch not found');

    const location = params.locationId ? this.locations.find((l) => l.id === params.locationId) : undefined;
    const locationSummary = location
      ? `${branch.name} > ${location.section} > ${location.rack} > ${location.shelf}`
      : undefined;

    const created: LibraryCopy[] = [];

    for (let i = 0; i < params.quantity; i++) {
      const accessionNumber = this.generateNextAccessionNumber();
      const barcode = this.generateNextBarcode();

      const copy: LibraryCopy = {
        id: `cpy_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 4)}`,
        organizationId: branch.organizationId,
        bookId: book.id,
        bookTitle: book.title,
        branchId: branch.id,
        branchName: branch.name,
        locationId: location?.id,
        locationCode: location?.code,
        locationSummary,
        accessionNumber,
        barcode,
        acquisitionSource: params.acquisitionSource,
        acquisitionDate: params.acquisitionDate,
        supplierReference: params.supplierReference,
        purchasePriceMinor: params.purchasePriceMinor,
        currency: params.currency,
        condition: params.condition,
        status: params.status,
        isReferenceOnly: params.isReferenceOnly,
        notes: params.notes,
        receivedDate: params.acquisitionDate,
        receivedBy: session?.fullName || 'Staff Member',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.copies.unshift(copy);
      created.push(copy);
    }

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_COPY_CREATED',
        'LibraryCopy',
        book.id,
        `Bulk accessioned ${params.quantity} physical copies for "${book.title}" at ${branch.name}`
      );
    }

    return created;
  }

  public updateCopyLocation(
    copyId: string,
    newLocationId: string,
    session?: UserSession | null
  ): LibraryCopy | null {
    const copy = this.copies.find((c) => c.id === copyId);
    if (!copy) return null;

    const newLoc = this.locations.find((l) => l.id === newLocationId);
    if (!newLoc) return null;

    const oldSummary = copy.locationSummary;
    const newSummary = `${newLoc.branchName} > ${newLoc.section} > ${newLoc.rack} > ${newLoc.shelf}`;

    if (!copy.locationHistory) copy.locationHistory = [];
    copy.locationHistory.unshift({
      id: `lh_${Date.now()}`,
      copyId,
      oldLocationSummary: oldSummary,
      newLocationSummary: newSummary,
      changedBy: session?.fullName || 'Librarian',
      changedAt: new Date().toISOString(),
      reason: 'Physical shelf rearrangement',
    });

    copy.locationId = newLoc.id;
    copy.locationCode = newLoc.code;
    copy.locationSummary = newSummary;
    copy.branchId = newLoc.branchId;
    copy.branchName = newLoc.branchName;
    copy.updatedAt = new Date().toISOString();

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_COPY_RELOCATED',
        'LibraryCopy',
        copyId,
        `Relocated copy [${copy.accessionNumber}] from "${oldSummary || 'Unassigned'}" to "${newSummary}"`
      );
    }

    return copy;
  }

  public updateCopyConditionAndStatus(
    copyId: string,
    params: {
      newCondition: CopyCondition;
      newStatus: CopyStatus;
      reason: string;
      notes?: string;
    },
    session?: UserSession | null
  ): LibraryCopy | null {
    const copy = this.copies.find((c) => c.id === copyId);
    if (!copy) return null;

    if (!copy.conditionHistory) copy.conditionHistory = [];
    copy.conditionHistory.unshift({
      id: `ch_${Date.now()}`,
      copyId,
      previousCondition: copy.condition,
      newCondition: params.newCondition,
      previousStatus: copy.status,
      newStatus: params.newStatus,
      changedBy: session?.fullName || 'Staff Member',
      changedAt: new Date().toISOString(),
      reason: params.reason,
      notes: params.notes,
    });

    copy.condition = params.newCondition;
    copy.status = params.newStatus;
    if (params.notes) copy.notes = params.notes;
    copy.updatedAt = new Date().toISOString();

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_COPY_STATUS_CHANGED',
        'LibraryCopy',
        copyId,
        `Updated copy [${copy.accessionNumber}] status to ${params.newStatus} (${params.newCondition}): ${params.reason}`
      );
    }

    return copy;
  }

  public markCopyDamaged(
    copyId: string,
    reason: string,
    session?: UserSession | null
  ): LibraryCopy | null {
    return this.updateCopyConditionAndStatus(
      copyId,
      {
        newCondition: 'DAMAGED',
        newStatus: 'DAMAGED',
        reason,
      },
      session
    );
  }

  public markCopyLost(
    copyId: string,
    reason: string,
    session?: UserSession | null
  ): LibraryCopy | null {
    return this.updateCopyConditionAndStatus(
      copyId,
      {
        newCondition: 'POOR',
        newStatus: 'LOST',
        reason,
      },
      session
    );
  }

  public sendCopyForRepair(
    copyId: string,
    vendorOrNotes: string,
    session?: UserSession | null
  ): LibraryCopy | null {
    return this.updateCopyConditionAndStatus(
      copyId,
      {
        newCondition: 'POOR',
        newStatus: 'UNDER_REPAIR',
        reason: 'Sent for physical binding / repair',
        notes: vendorOrNotes,
      },
      session
    );
  }

  public returnCopyFromRepair(
    copyId: string,
    resolvedCondition: CopyCondition,
    session?: UserSession | null
  ): LibraryCopy | null {
    return this.updateCopyConditionAndStatus(
      copyId,
      {
        newCondition: resolvedCondition,
        newStatus: 'AVAILABLE',
        reason: 'Completed repair work and returned to active shelf circulation.',
      },
      session
    );
  }

  public withdrawCopy(
    copyId: string,
    reason: string,
    session?: UserSession | null
  ): LibraryCopy | null {
    return this.updateCopyConditionAndStatus(
      copyId,
      {
        newCondition: 'UNUSABLE',
        newStatus: 'WITHDRAWN',
        reason,
      },
      session
    );
  }

  // ==========================================
  // INTER-CAMPUS TRANSFERS
  // ==========================================
  public getAllTransfers(): LibraryTransfer[] {
    return [...this.transfers];
  }

  public requestTransfer(
    params: {
      copyId: string;
      toBranchId: string;
      reason: string;
    },
    session?: UserSession | null
  ): LibraryTransfer {
    const copy = this.getCopyById(params.copyId);
    if (!copy) throw new Error('Copy not found');

    const toBranch = this.getBranchById(params.toBranchId);
    if (!toBranch) throw new Error('Target branch not found');

    const fromBranch = this.getBranchById(copy.branchId);

    const transfer: LibraryTransfer = {
      id: `trans_${Date.now()}`,
      organizationId: copy.organizationId,
      copyId: copy.id,
      bookTitle: copy.bookTitle,
      accessionNumber: copy.accessionNumber,
      fromBranchId: copy.branchId,
      fromBranchName: fromBranch?.name || copy.branchName,
      toBranchId: toBranch.id,
      toBranchName: toBranch.name,
      status: 'REQUESTED',
      requestedBy: session?.fullName || 'Staff Member',
      requestedAt: new Date().toISOString(),
      reason: params.reason,
    };

    this.transfers.unshift(transfer);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_TRANSFER_REQUESTED',
        'LibraryTransfer',
        transfer.id,
        `Requested inter-branch transfer for [${copy.accessionNumber}] to ${toBranch.name}`
      );
    }

    return transfer;
  }

  public approveTransfer(
    transferId: string,
    session?: UserSession | null
  ): LibraryTransfer | null {
    const transfer = this.transfers.find((t) => t.id === transferId);
    if (!transfer) return null;

    transfer.status = 'IN_TRANSIT';
    transfer.approvedBy = session?.fullName || 'Librarian';
    transfer.approvedAt = new Date().toISOString();

    const copy = this.getCopyById(transfer.copyId);
    if (copy) {
      copy.status = 'PROCESSING';
      copy.notes = `In transit to ${transfer.toBranchName}`;
    }

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_TRANSFER_APPROVED',
        'LibraryTransfer',
        transferId,
        `Approved dispatch for transfer [${transfer.accessionNumber}] to ${transfer.toBranchName}`
      );
    }

    return transfer;
  }

  public receiveTransfer(
    transferId: string,
    newLocationId?: string,
    session?: UserSession | null
  ): LibraryTransfer | null {
    const transfer = this.transfers.find((t) => t.id === transferId);
    if (!transfer) return null;

    transfer.status = 'RECEIVED';
    transfer.receivedBy = session?.fullName || 'Recipient Librarian';
    transfer.receivedAt = new Date().toISOString();

    const copy = this.getCopyById(transfer.copyId);
    if (copy) {
      copy.branchId = transfer.toBranchId;
      copy.branchName = transfer.toBranchName;
      copy.status = 'AVAILABLE';
      copy.notes = `Transferred from ${transfer.fromBranchName}`;

      if (newLocationId) {
        const loc = this.locations.find((l) => l.id === newLocationId);
        if (loc) {
          copy.locationId = loc.id;
          copy.locationCode = loc.code;
          copy.locationSummary = `${loc.branchName} > ${loc.section} > ${loc.rack} > ${loc.shelf}`;
        }
      } else {
        copy.locationId = undefined;
        copy.locationCode = undefined;
        copy.locationSummary = `${transfer.toBranchName} (Intake Processing)`;
      }
    }

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_TRANSFER_RECEIVED',
        'LibraryTransfer',
        transferId,
        `Confirmed receipt of transferred copy [${transfer.accessionNumber}] at ${transfer.toBranchName}`
      );
    }

    return transfer;
  }

  public dispatchTransfer(
    transferId: string,
    session?: UserSession | null
  ): LibraryTransfer | null {
    return this.approveTransfer(transferId, session);
  }

  public cancelTransfer(
    transferId: string,
    reason?: string,
    session?: UserSession | null
  ): LibraryTransfer | null {
    const transfer = this.transfers.find((t) => t.id === transferId);
    if (!transfer) return null;

    transfer.status = 'CANCELLED';
    transfer.notes = reason ? `Cancelled: ${reason}` : 'Cancelled';

    const copy = this.getCopyById(transfer.copyId);
    if (copy && copy.status === 'PROCESSING') {
      copy.status = 'AVAILABLE';
      copy.notes = undefined;
    }

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_TRANSFER_CANCELLED' as any,
        'LibraryTransfer',
        transferId,
        `Cancelled transfer of [${transfer.accessionNumber}] to ${transfer.toBranchName}`
      );
    }

    return transfer;
  }

  // ==========================================
  // MEMBERS & CARDS
  // ==========================================
  public registerMember(
    memberData: Omit<LibraryMember, 'id' | 'memberNumber' | 'cardBarcode' | 'cardQrPayload' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LibraryMember {
    return this.createMember(memberData, session);
  }
  // ==========================================
  public getAllMembers(): LibraryMember[] {
    return [...this.members];
  }

  public getMemberById(id: string): LibraryMember | undefined {
    return this.members.find((m) => m.id === id);
  }

  public getMemberByNumber(memberNumber: string): LibraryMember | undefined {
    return this.members.find(
      (m) => m.memberNumber.trim().toLowerCase() === memberNumber.trim().toLowerCase()
    );
  }

  public createMember(
    memberData: Omit<LibraryMember, 'id' | 'memberNumber' | 'cardBarcode' | 'cardQrPayload' | 'createdAt' | 'updatedAt'>,
    session?: UserSession | null
  ): LibraryMember {
    const memberNumber = this.generateNextMemberNumber(memberData.memberType);
    const cardBarcode = `TGG-MEM-${memberNumber.replace(/[^0-9]/g, '').slice(-6)}`;
    const cardQrPayload = `TGG-MEM:${memberData.memberType}:${memberNumber}`;

    const newMember: LibraryMember = {
      ...memberData,
      id: `mem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      memberNumber,
      cardBarcode,
      cardQrPayload,
      cardIssuedDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.members.unshift(newMember);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_MEMBER_CREATED',
        'LibraryMember',
        newMember.id,
        `Enrolled new library member: ${newMember.fullName} (${newMember.memberNumber})`
      );
    }

    return newMember;
  }

  public bulkCreateClassMembers(
    students: { id: string; fullName: string; email?: string; admissionNumber: string; gradeLevel: string }[],
    branchId: string,
    validUntil: string,
    session?: UserSession | null
  ): LibraryMember[] {
    const branch = this.getBranchById(branchId);
    if (!branch) throw new Error('Branch not found');

    const created: LibraryMember[] = [];

    students.forEach((s) => {
      // Check if student is already an active member
      const existing = this.members.find((m) => m.studentId === s.id);
      if (existing) return;

      const memberNumber = this.generateNextMemberNumber('STUDENT');
      const cardBarcode = `TGG-MEM-${memberNumber.replace(/[^0-9]/g, '').slice(-6)}`;
      const cardQrPayload = `TGG-MEM:STUDENT:${memberNumber}`;

      const member: LibraryMember = {
        id: `mem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        organizationId: branch.organizationId,
        campusId: branch.campusId,
        campusName: branch.campusName,
        branchId: branch.id,
        branchName: branch.name,
        memberType: 'STUDENT',
        memberNumber,
        studentId: s.id,
        fullName: s.fullName,
        email: s.email,
        admissionNumberOrEmpCode: s.admissionNumber,
        gradeOrDepartment: s.gradeLevel,
        status: 'ACTIVE',
        validFrom: new Date().toISOString().split('T')[0],
        validUntil,
        expiryType: 'ACADEMIC_YEAR',
        cardBarcode,
        cardQrPayload,
        cardIssuedDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      this.members.unshift(member);
      created.push(member);
    });

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_MEMBER_CREATED',
        'LibraryMember',
        branch.id,
        `Bulk enrolled ${created.length} students into library membership at ${branch.name}`
      );
    }

    return created;
  }

  public updateMemberStatus(
    memberId: string,
    status: LibraryMember['status'],
    reason?: string,
    session?: UserSession | null
  ): LibraryMember | null {
    const member = this.members.find((m) => m.id === memberId);
    if (!member) return null;

    member.status = status;
    if (reason) member.statusReason = reason;
    member.updatedAt = new Date().toISOString();

    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_MEMBER_UPDATED',
        'LibraryMember',
        memberId,
        `Updated library membership for ${member.fullName} (${member.memberNumber}) to ${status}`
      );
    }

    return member;
  }

  // ==========================================
  // MEMBERSHIP RULES
  // ==========================================
  public getAllRules(): LibraryMembershipRule[] {
    return [...this.rules];
  }

  public getRuleByMemberType(type: MemberType): LibraryMembershipRule | undefined {
    return this.rules.find((r) => r.memberType === type && r.status === 'ACTIVE');
  }

  public updateRule(
    id: string,
    updates: Partial<LibraryMembershipRule>,
    session?: UserSession | null
  ): LibraryMembershipRule | null {
    const idx = this.rules.findIndex((r) => r.id === id);
    if (idx === -1) return null;

    this.rules[idx] = { ...this.rules[idx], ...updates };
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_RULE_UPDATED',
        'LibraryRule',
        id,
        `Updated membership circulation rule for ${this.rules[idx].name}`
      );
    }

    return this.rules[idx];
  }

  // ==========================================
  // INVENTORY SUMMARY & ANALYTICS
  // ==========================================
  public getInventorySummary(branchId?: string): LibraryInventorySummary {
    const relevantCopies = branchId
      ? this.copies.filter((c) => c.branchId === branchId)
      : this.copies;
    const relevantMembers = branchId
      ? this.members.filter((m) => m.branchId === branchId)
      : this.members;

    const totalTitles = this.books.length;
    const totalCopies = relevantCopies.length;
    const availableCopies = relevantCopies.filter((c) => c.status === 'AVAILABLE').length;
    const issuedCopies = relevantCopies.filter((c) => c.status === 'ISSUED').length;
    const damagedCopies = relevantCopies.filter((c) => c.status === 'DAMAGED').length;
    const lostCopies = relevantCopies.filter((c) => c.status === 'LOST').length;
    const underRepairCopies = relevantCopies.filter((c) => c.status === 'UNDER_REPAIR').length;
    const withdrawnCopies = relevantCopies.filter((c) => c.status === 'WITHDRAWN').length;
    const processingCopies = relevantCopies.filter((c) => c.status === 'PROCESSING').length;

    const totalMembers = relevantMembers.length;
    const activeMembers = relevantMembers.filter((m) => m.status === 'ACTIVE').length;
    const suspendedMembers = relevantMembers.filter((m) => m.status === 'SUSPENDED').length;
    const expiredMembers = relevantMembers.filter((m) => m.status === 'EXPIRED').length;

    const uncataloguedOrMissingLocationCount = relevantCopies.filter(
      (c) => !c.locationId || !c.locationSummary
    ).length;

    const issues = this.runDataQualityScan();

    return {
      totalTitles,
      totalCopies,
      availableCopies,
      issuedCopies,
      damagedCopies,
      lostCopies,
      underRepairCopies,
      withdrawnCopies,
      processingCopies,
      totalMembers,
      activeMembers,
      suspendedMembers,
      expiredMembers,
      uncataloguedOrMissingLocationCount,
      dataQualityIssuesCount: issues.length,
    };
  }

  // ==========================================
  // DATA QUALITY SCANNER & INTEGRITY CHECKER
  // ==========================================
  public runDataQualityScan(): LibraryDataQualityIssue[] {
    const issues: LibraryDataQualityIssue[] = [];

    // 1. Duplicate ISBN or title candidates in Books
    const isbnMap = new Map<string, LibraryBook[]>();
    this.books.forEach((b) => {
      const isbn = b.isbn13 || b.isbn10;
      if (isbn) {
        const clean = this.normalizeIsbn(isbn);
        if (!isbnMap.has(clean)) isbnMap.set(clean, []);
        isbnMap.get(clean)!.push(b);
      }
    });

    isbnMap.forEach((booksWithSameIsbn, cleanIsbn) => {
      if (booksWithSameIsbn.length > 1) {
        booksWithSameIsbn.forEach((b) => {
          issues.push({
            id: `dq_dup_isbn_${b.id}`,
            severity: 'CRITICAL',
            category: 'CATALOG',
            entityType: 'BOOK',
            entityId: b.id,
            entityLabel: b.title,
            issueCode: 'DUPLICATE_ISBN',
            message: `Identical ISBN (${cleanIsbn}) shared with "${booksWithSameIsbn.find((x) => x.id !== b.id)?.title}".`,
            remediationHint: 'Merge catalog records or verify if one is an edition variation.',
          });
        });
      }
    });

    // 2. Books with missing metadata
    this.books.forEach((b) => {
      if (!b.authorNames || b.authorNames.length === 0) {
        issues.push({
          id: `dq_no_author_${b.id}`,
          severity: 'WARNING',
          category: 'CATALOG',
          entityType: 'BOOK',
          entityId: b.id,
          entityLabel: b.title,
          issueCode: 'MISSING_AUTHOR',
          message: 'Book record has no associated author credited.',
          remediationHint: 'Edit book details and link to an existing or new author profile.',
        });
      }

      if (!b.isbn10 && !b.isbn13) {
        issues.push({
          id: `dq_no_isbn_${b.id}`,
          severity: 'INFO',
          category: 'CATALOG',
          entityType: 'BOOK',
          entityId: b.id,
          entityLabel: b.title,
          issueCode: 'MISSING_ISBN',
          message: 'No ISBN recorded for title (common for classical or locally published texts).',
          remediationHint: 'Add ISBN if available, or confirm as unnumbered catalog item.',
        });
      }
    });

    // 3. Copies without physical location
    this.copies.forEach((c) => {
      if (!c.locationId || !c.locationSummary) {
        issues.push({
          id: `dq_no_loc_${c.id}`,
          severity: 'WARNING',
          category: 'COPY',
          entityType: 'COPY',
          entityId: c.id,
          entityLabel: `${c.bookTitle} (${c.accessionNumber})`,
          issueCode: 'UNALLOCATED_SHELF',
          message: `Physical copy [${c.accessionNumber}] is accessioned but has no assigned shelf rack.`,
          remediationHint: 'Assign to a specific branch Section, Rack, and Shelf position.',
        });
      }

      if (c.status === 'DAMAGED' || c.status === 'UNDER_REPAIR') {
        issues.push({
          id: `dq_damaged_${c.id}`,
          severity: 'INFO',
          category: 'COPY',
          entityType: 'COPY',
          entityId: c.id,
          entityLabel: `${c.bookTitle} (${c.accessionNumber})`,
          issueCode: 'COPY_NEEDS_ATTENTION',
          message: `Copy is flagged as ${c.status}.`,
          remediationHint: 'Complete bindery repairs or withdraw if beyond restoration.',
        });
      }

      if (c.status === 'LOST') {
        issues.push({
          id: `dq_lost_${c.id}`,
          severity: 'WARNING',
          category: 'COPY',
          entityType: 'COPY',
          entityId: c.id,
          entityLabel: `${c.bookTitle} (${c.accessionNumber})`,
          issueCode: 'LOST_COPY_PENDING_ACTION',
          message: `Copy has been reported lost and is unrecoverable on shelf.`,
          remediationHint: 'Initiate replacement purchase or withdraw copy from active register.',
        });
      }
    });

    // 4. Members with expired validity
    const nowStr = new Date().toISOString().split('T')[0];
    this.members.forEach((m) => {
      if (m.status === 'ACTIVE' && m.validUntil < nowStr) {
        issues.push({
          id: `dq_mem_expired_${m.id}`,
          severity: 'WARNING',
          category: 'MEMBER',
          entityType: 'MEMBER',
          entityId: m.id,
          entityLabel: `${m.fullName} (${m.memberNumber})`,
          issueCode: 'EXPIRED_MEMBERSHIP',
          message: `Active membership expired on ${m.validUntil}.`,
          remediationHint: 'Renew membership validity period or transition status to EXPIRED.',
        });
      }
    });

    return issues;
  }

  // ==========================================
  // EXPORT ENGINE
  // ==========================================
  public exportCatalogCsv(): string {
    const headers = [
      'ID',
      'Title',
      'Subtitle',
      'ISBN-13',
      'ISBN-10',
      'Primary Author',
      'All Authors',
      'Publisher',
      'Category',
      'Subject',
      'Language',
      'Edition',
      'Year',
      'Format',
      'Reading Level',
      'Status',
      'Total Copies',
      'Available Copies',
    ];

    const rows = this.books.map((b) => {
      const copies = this.getCopiesByBook(b.id);
      const available = copies.filter((c) => c.status === 'AVAILABLE').length;

      return [
        b.id,
        `"${b.title.replace(/"/g, '""')}"`,
        `"${(b.subtitle || '').replace(/"/g, '""')}"`,
        b.isbn13 || '',
        b.isbn10 || '',
        `"${b.primaryAuthorName.replace(/"/g, '""')}"`,
        `"${b.authorNames.join(', ').replace(/"/g, '""')}"`,
        `"${(b.publisherName || '').replace(/"/g, '""')}"`,
        `"${b.categoryName.replace(/"/g, '""')}"`,
        `"${(b.subjectName || '').replace(/"/g, '""')}"`,
        b.language,
        `"${(b.edition || '').replace(/"/g, '""')}"`,
        b.publicationYear || '',
        b.format,
        `"${(b.readingLevel || '').replace(/"/g, '""')}"`,
        b.status,
        copies.length,
        available,
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }

  public exportCopiesCsv(): string {
    const headers = [
      'Copy ID',
      'Accession Number',
      'Barcode',
      'Book Title',
      'Branch',
      'Location Code',
      'Location Summary',
      'Condition',
      'Status',
      'Reference Only',
      'Acquisition Source',
      'Acquisition Date',
      'Currency',
      'Purchase Price',
    ];

    const rows = this.copies.map((c) => {
      const price = c.purchasePriceMinor !== undefined ? (c.purchasePriceMinor / 100).toFixed(2) : '';
      return [
        c.id,
        c.accessionNumber,
        c.barcode,
        `"${c.bookTitle.replace(/"/g, '""')}"`,
        `"${c.branchName.replace(/"/g, '""')}"`,
        c.locationCode || '',
        `"${(c.locationSummary || '').replace(/"/g, '""')}"`,
        c.condition,
        c.status,
        c.isReferenceOnly ? 'YES' : 'NO',
        c.acquisitionSource,
        c.acquisitionDate,
        c.currency,
        price,
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }

  public exportMembersCsv(): string {
    const headers = [
      'Member ID',
      'Member Number',
      'Full Name',
      'Member Type',
      'Grade / Dept',
      'Branch',
      'Status',
      'Valid From',
      'Valid Until',
      'Barcode',
    ];

    const rows = this.members.map((m) => {
      return [
        m.id,
        m.memberNumber,
        `"${m.fullName.replace(/"/g, '""')}"`,
        m.memberType,
        `"${(m.gradeOrDepartment || '').replace(/"/g, '""')}"`,
        `"${m.branchName.replace(/"/g, '""')}"`,
        m.status,
        m.validFrom,
        m.validUntil,
        m.cardBarcode,
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }
}

export const libraryService = LibraryService.getInstance();
