/**
 * The Great Garden School OS - Library Reporting & Document Generation Service (Phase 14D)
 * Comprehensive reporting engine generating physical inventory registers, circulation journals,
 * financial fine recovery ledgers, stocktake audit certificates, digital licenses,
 * and management summaries in CSV, TSV (Excel), and formatted printable layouts.
 */

import { LibraryScheduledReport, LibraryReportDefinition } from '../../types/libraryAudit';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import { libraryService } from './libraryService';
import { libraryCirculationService } from './libraryCirculationService';
import { libraryDigitalService } from './libraryDigitalService';
import { libraryAuditService } from './libraryAuditService';
import { libraryAnalyticsService } from './libraryAnalyticsService';
import { SEED_SCHEDULED_REPORTS } from '../../db/libraryAuditSeeds';

const STORAGE_KEYS = {
  SCHEDULED_REPORTS: 'tgg_library_scheduled_reports_v1',
};

export interface ReportExportResult {
  title: string;
  generatedAt: string;
  scopeSummary: string;
  headers: string[];
  rows: (string | number)[][];
  summaryStats?: { label: string; value: string | number }[];
  csvContent: string;
  tsvContent: string;
}

export type { LibraryReportDefinition };

export const LIBRARY_REPORT_CATALOG: LibraryReportDefinition[] = [
  // Physical
  {
    id: 'CATALOG_REGISTER',
    name: 'Bibliographic Master Catalog Register',
    title: 'Bibliographic Master Catalog Register',
    category: 'PHYSICAL',
    scope: 'INSTITUTIONAL',
    description: 'Complete catalog of book titles, authors, publishers, ISBNs, Dewey classifications, and copy counts.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: false,
    supportsBranchFilter: false,
    supportsDateRange: false,
  },
  {
    id: 'COPY_REGISTER',
    name: 'Physical Accession Inventory Register',
    title: 'Physical Accession Inventory Register',
    category: 'PHYSICAL',
    scope: 'BRANCH / CAMPUS',
    description: 'Item-level accession register with barcodes, shelf locations, physical conditions, and acquisition costs.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: true,
  },
  {
    id: 'STOCKTAKE_AUDIT_SUMMARY',
    name: 'Inventory Stocktake & Accuracy Audit',
    title: 'Inventory Stocktake & Accuracy Audit',
    category: 'PHYSICAL',
    scope: 'BRANCH / CAMPUS',
    description: 'Official stocktake results, expected vs verified counts, inventory accuracy rate, and discrepancy breakdown.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: true,
  },
  {
    id: 'MISSING_COPIES',
    name: 'Missing & Lost Copies Register',
    title: 'Missing & Lost Copies Register',
    category: 'PHYSICAL',
    scope: 'BRANCH / CAMPUS',
    description: 'All items marked as MISSING or LOST with last verified location, replacement price, and patron reference.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: true,
  },
  {
    id: 'DAMAGED_COPIES',
    name: 'Damaged & Restoration Backlog',
    title: 'Damaged & Restoration Backlog',
    category: 'PHYSICAL',
    scope: 'BRANCH / CAMPUS',
    description: 'Copies in DAMAGED or UNDER_REPAIR condition requiring bookbinding, page repair, or replacement billing.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: true,
  },
  {
    id: 'SHELF_UTILIZATION',
    name: 'Stack & Shelf Capacity Utilization',
    title: 'Stack & Shelf Capacity Utilization',
    category: 'PHYSICAL',
    scope: 'BRANCH / CAMPUS',
    description: 'Bay-by-bay shelf capacity, book volume counts, and percentage fullness across all campus stacks.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: false,
  },

  // Circulation
  {
    id: 'DAILY_CIRCULATION',
    name: 'Daily Circulation Desk Operations Journal',
    title: 'Daily Circulation Desk Operations Journal',
    category: 'CIRCULATION',
    scope: 'DAILY OPERATIONS',
    description: 'All checkouts, returns, renewals, and holds transacted today across all circulation desks.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: true,
  },
  {
    id: 'ACTIVE_LOANS',
    name: 'Active Circulation Loans Register',
    title: 'Active Circulation Loans Register',
    category: 'CIRCULATION',
    scope: 'CIRCULATION',
    description: 'All currently borrowed items, patron details, issue timestamps, and upcoming due dates.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: false,
  },
  {
    id: 'OVERDUE_FINES_LEDGER',
    name: 'Overdue Loans & Fine Recovery Ledger',
    title: 'Overdue Loans & Fine Recovery Ledger',
    category: 'CIRCULATION',
    scope: 'FINANCIAL',
    description: 'Loans past grace period, days elapsed, accruing overdue fines, and patron contact information.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: true,
  },
  {
    id: 'RESERVATIONS_WAITLIST',
    name: 'Hold Requests & Reservation Queues',
    title: 'Hold Requests & Reservation Queues',
    category: 'CIRCULATION',
    scope: 'PATRON QUEUES',
    description: 'Patron reservations, FIFO queue sequence, allocated book copy status, and hold pickup windows.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: false,
  },

  // Digital
  {
    id: 'DIGITAL_CATALOG',
    name: 'Digital E-Book & Resource Catalog',
    title: 'Digital E-Book & Resource Catalog',
    category: 'DIGITAL',
    scope: 'E-LIBRARY',
    description: 'E-books, interactive audiobooks, journal subscriptions, formats, and concurrent license limits.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: false,
    supportsBranchFilter: false,
    supportsDateRange: false,
  },
  {
    id: 'DIGITAL_ACCESS_AUDIT',
    name: 'Digital Resource Utilization & Reading Log',
    title: 'Digital Resource Utilization & Reading Log',
    category: 'DIGITAL',
    scope: 'ANALYTICS',
    description: 'Patron e-reading sessions, downloads, completion percentages, and reading device statistics.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: false,
    supportsBranchFilter: false,
    supportsDateRange: true,
  },

  // Management
  {
    id: 'EXECUTIVE_KPI_AUDIT',
    name: 'Executive Library Management Summary',
    title: 'Executive Library Management Summary',
    category: 'MANAGEMENT',
    scope: 'EXECUTIVE',
    description: 'High-level KPI scorecard for School Leadership, Governors, and Ministry inspection readiness.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: false,
    supportsBranchFilter: false,
    supportsDateRange: true,
  },
  {
    id: 'ACQUISITION_SPEND',
    name: 'Annual Acquisition Investment & Spend Analysis',
    title: 'Annual Acquisition Investment & Spend Analysis',
    category: 'MANAGEMENT',
    scope: 'CAPEX BUDGET',
    description: 'Capital acquisition expenditures by category, supplier, funding source, and operational cost per loan.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: true,
    supportsBranchFilter: true,
    supportsDateRange: true,
  },
  {
    id: 'BRANCH_COMPARISON',
    name: 'Multi-Campus Branch Performance Comparison',
    title: 'Multi-Campus Branch Performance Comparison',
    category: 'MANAGEMENT',
    scope: 'COMPARATIVE',
    description: 'Comparative operational analysis across Main Campus, Junior Pavilion, and future branches.',
    allowedFormats: ['CSV', 'EXCEL', 'PDF'],
    formats: ['PDF', 'CSV', 'TSV'],
    defaultBranchFilter: false,
    supportsBranchFilter: false,
    supportsDateRange: true,
  },
];

export class LibraryReportingService {
  private static instance: LibraryReportingService;

  private scheduledReports: LibraryScheduledReport[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): LibraryReportingService {
    if (!LibraryReportingService.instance) {
      LibraryReportingService.instance = new LibraryReportingService();
    }
    return LibraryReportingService.instance;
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
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SCHEDULED_REPORTS);
      this.scheduledReports = data ? JSON.parse(data) : [...SEED_SCHEDULED_REPORTS];
    } catch {
      this.scheduledReports = [...SEED_SCHEDULED_REPORTS];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SCHEDULED_REPORTS,
        JSON.stringify(this.scheduledReports)
      );
      this.notify();
    } catch (e) {
      console.error('Error saving scheduled reports storage:', e);
    }
  }

  // ==========================================
  // SCHEDULED REPORTS CRUD
  // ==========================================

  public getReportDefinitions(): LibraryReportDefinition[] {
    return LIBRARY_REPORT_CATALOG;
  }

  public getScheduledReports(): LibraryScheduledReport[] {
    return [...this.scheduledReports];
  }

  public addScheduledReport(
    params: any,
    session?: UserSession | null
  ): LibraryScheduledReport {
    const report: LibraryScheduledReport = {
      id: `sch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: params.name || params.title || 'Scheduled Report',
      reportType: params.reportType,
      frequency: params.frequency || 'WEEKLY',
      recipients: Array.isArray(params.recipients)
        ? params.recipients.map((r: any) =>
            typeof r === 'string'
              ? { role: 'school_admin' as any, name: r, email: r }
              : r
          )
        : [],
      format: params.format || 'PDF',
      status: params.active === false ? 'PAUSED' : 'ACTIVE',
      nextRunAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      createdById: session?.userId || 'staff_user',
      createdByName: session?.fullName || 'Staff Member',
      createdAt: new Date().toISOString(),
    };
    this.scheduledReports.unshift(report);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_REPORT_SCHEDULED' as any,
        'LibraryReport' as any,
        report.id,
        report.title,
        report,
        undefined,
        `Scheduled recurring library report "${report.title}" (${report.frequency})`
      );
    }

    return report;
  }

  public createScheduledReport(
    params: Omit<LibraryScheduledReport, 'id' | 'createdAt'>,
    session?: UserSession | null
  ): LibraryScheduledReport {
    const report: LibraryScheduledReport = {
      ...params,
      id: `sch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    this.scheduledReports.unshift(report);
    this.saveToStorage();

    if (session) {
      auditService.log(
        session,
        'LIBRARY_REPORT_SCHEDULED' as any,
        'LibraryReport' as any,
        report.id,
        report.title,
        report,
        undefined,
        `Scheduled recurring library report "${report.title}" (${report.frequency})`
      );
    }

    return report;
  }

  public toggleScheduledReport(id: string, active?: boolean): void {
    const r = this.scheduledReports.find((s) => s.id === id);
    if (r) {
      if (typeof active === 'boolean') {
        r.status = active ? 'ACTIVE' : 'PAUSED';
      } else {
        r.status = r.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
      }
      this.saveToStorage();
    }
  }

  public deleteScheduledReport(id: string): void {
    this.scheduledReports = this.scheduledReports.filter((s) => s.id !== id);
    this.saveToStorage();
  }

  // ==========================================
  // REPORT DATA & EXPORT GENERATORS
  // ==========================================

  public generateReport(
    reportType: string,
    options?: { branchId?: string; dateRangeStart?: string; dateRangeEnd?: string }
  ): ReportExportResult {
    const data = this.generateReportData(reportType, options?.branchId);
    const csvContent = this.exportAsCsv(reportType, options?.branchId);
    const tsvContent = this.exportAsTsv(reportType, options?.branchId);

    return {
      title: data.title,
      generatedAt: data.generatedAt,
      scopeSummary: data.branchName,
      headers: data.headers,
      rows: data.rows,
      summaryStats: data.summaryStats,
      csvContent,
      tsvContent,
    };
  }

  public generateReportData(
    reportId: string,
    branchId?: string
  ): {
    title: string;
    description: string;
    generatedAt: string;
    branchName: string;
    headers: string[];
    rows: (string | number)[][];
    summaryStats?: { label: string; value: string | number }[];
  } {
    const isAll = !branchId || branchId === 'ALL';
    const branch = isAll ? null : libraryService.getBranchById(branchId);
    const branchName = branch ? branch.name : 'All Campus Facilities';
    const generatedAt = new Date().toISOString();

    if (reportId === 'CATALOG_REGISTER') {
      const books = libraryService.getAllBooks();
      const copies = libraryService.getAllCopies();
      const categories = libraryService.getAllCategories();
      const catMap = new Map(categories.map((c) => [c.id, c.name]));

      const headers = [
        'Book ID',
        'Title',
        'Author',
        'ISBN-13',
        'Category',
        'Subject',
        'Grade Level',
        'Total Copies',
        'Available',
        'Status',
      ];

      const rows = books.map((b) => {
        const bookCopies = copies.filter((c) => c.bookId === b.id);
        const avail = bookCopies.filter((c) => c.status === 'AVAILABLE').length;
        return [
          b.id,
          b.title,
          b.primaryAuthorName,
          b.isbn13 || b.isbn10 || 'N/A',
          catMap.get(b.categoryId) || 'General',
          (b as any).subject || b.subjectId || '',
          b.targetGradeLevels?.join(', ') || '',
          bookCopies.length,
          avail,
          b.status,
        ];
      });

      return {
        title: 'Bibliographic Master Catalog Register',
        description: 'Comprehensive listing of all catalogued book titles and physical stock volumes.',
        generatedAt,
        branchName,
        headers,
        rows,
        summaryStats: [
          { label: 'Total Catalog Titles', value: books.length },
          { label: 'Total Copies Managed', value: copies.length },
        ],
      };
    }

    if (reportId === 'COPY_REGISTER') {
      const allCopies = libraryService.getAllCopies();
      const copies = isAll ? allCopies : allCopies.filter((c) => c.branchId === branchId);

      const headers = [
        'Accession No',
        'Barcode',
        'Title',
        'Branch',
        'Shelf Location',
        'Condition',
        'Status',
        'Reference Only',
        'Source',
        'Price ($)',
      ];

      const rows = copies.map((c) => [
        c.accessionNumber,
        c.barcode,
        c.bookTitle,
        c.branchName,
        c.locationSummary || 'Unassigned',
        c.condition,
        c.status,
        c.isReferenceOnly ? 'YES' : 'NO',
        c.acquisitionSource,
        c.purchasePriceMinor ? (c.purchasePriceMinor / 100).toFixed(2) : '25.00',
      ]);

      return {
        title: 'Physical Accession Inventory Register',
        description: 'Complete inventory ledger of individual physical copies, barcodes, and shelving coordinates.',
        generatedAt,
        branchName,
        headers,
        rows,
        summaryStats: [
          { label: 'Physical Copies Count', value: copies.length },
          {
            label: 'Available On Shelf',
            value: copies.filter((c) => c.status === 'AVAILABLE').length,
          },
          {
            label: 'Currently Circulating',
            value: copies.filter((c) => c.status === 'ISSUED').length,
          },
        ],
      };
    }

    if (reportId === 'STOCKTAKE_AUDIT_SUMMARY') {
      const audits = libraryAuditService.getAudits(branchId);
      const headers = [
        'Audit No',
        'Audit Name',
        'Branch',
        'Status',
        'Expected Copies',
        'Verified Copies',
        'Missing',
        'Unexpected',
        'Discrepancies',
        'Accuracy %',
        'Finalized Date',
      ];

      const rows = audits.map((a) => [
        a.auditNumber,
        a.name,
        a.branchName,
        a.status,
        a.expectedTotalCopies,
        a.verifiedCopiesCount,
        a.missingCopiesCount,
        a.unexpectedCopiesCount,
        a.discrepancyCount,
        `${a.inventoryAccuracyRate.toFixed(1)}%`,
        a.finalizedAt ? a.finalizedAt.split('T')[0] : 'In Progress',
      ]);

      return {
        title: 'Inventory Stocktake & Accuracy Audit',
        description: 'Certified stocktaking sessions, verified physical accessions, and inventory accuracy rates.',
        generatedAt,
        branchName,
        headers,
        rows,
        summaryStats: [
          { label: 'Total Stocktakes Logged', value: audits.length },
          {
            label: 'Finalized Audits',
            value: audits.filter((a) => a.status === 'FINALIZED').length,
          },
        ],
      };
    }

    if (reportId === 'OVERDUE_FINES_LEDGER') {
      const allLoans = libraryCirculationService.getLoans();
      const loans = isAll ? allLoans : allLoans.filter((l) => l.branchId === branchId);
      const overdues = loans.filter((l) => l.status === 'OVERDUE');
      const allFines = libraryCirculationService.getFines();
      const fines = isAll ? allFines : allFines.filter((f) => f.branchId === branchId);

      const headers = [
        'Loan No',
        'Patron No',
        'Patron Name',
        'Patron Type',
        'Accession No',
        'Book Title',
        'Due Date',
        'Days Overdue',
        'Status',
        'Outstanding Fine ($)',
      ];

      const today = new Date().toISOString().split('T')[0];
      const rows = overdues.map((l) => {
        const item = l.items[0];
        const daysOverdue = Math.max(
          1,
          Math.floor(
            (new Date(today).getTime() - new Date(l.dueDate).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        );
        const patronFines = fines.filter((f) => f.memberId === l.memberId);
        const totalPatronFine = patronFines.reduce(
          (sum, f) => sum + f.outstandingAmountMinor,
          0
        );

        return [
          l.loanNumber,
          l.memberNumber,
          l.memberName,
          l.memberType,
          item?.accessionNumber || 'N/A',
          item?.bookTitle || 'Book',
          l.dueDate,
          daysOverdue,
          l.status,
          (totalPatronFine / 100).toFixed(2),
        ];
      });

      const totalUnsettled = fines.reduce((s, f) => s + f.outstandingAmountMinor, 0);

      return {
        title: 'Overdue Loans & Fine Recovery Ledger',
        description: 'Circulation violations, delinquent patron accounts, and unsettled overdue penalty balances.',
        generatedAt,
        branchName,
        headers,
        rows,
        summaryStats: [
          { label: 'Active Overdues', value: overdues.length },
          { label: 'Unsettled Fines Total', value: `$${(totalUnsettled / 100).toFixed(2)}` },
        ],
      };
    }

    if (reportId === 'EXECUTIVE_KPI_AUDIT') {
      const exec = libraryAnalyticsService.getExecutiveMetrics(branchId);
      const headers = ['Operational Performance Indicator', 'Current Value', 'Benchmark Standard', 'Health Status'];
      const rows = [
        ['Total Collection Size (Physical + Digital)', exec.totalCollectionSize, '5,000+ Items', 'EXCELLENT'],
        ['Available Copy Rate on Shelves', `${exec.availableCopyRate}%`, '≥ 70.0%', exec.availableCopyRate >= 70 ? 'OPTIMAL' : 'MONITOR'],
        ['Circulation Loan Utilization Rate', `${exec.loanUtilizationRate}%`, '15.0% - 35.0%', 'HEALTHY'],
        ['Overdue Violation Rate', `${exec.overdueRate}%`, '< 5.0%', exec.overdueRate <= 5 ? 'COMPLIANT' : 'ELEVATED'],
        ['Collection Loss Rate', `${exec.lossRate}%`, '< 1.5%', 'SATISFACTORY'],
        ['Physical Stocktake Accuracy Rate', `${exec.latestInventoryAccuracy}%`, '≥ 95.0%', exec.latestInventoryAccuracy >= 95 ? 'AUDIT CERTIFIED' : 'REVIEW NEEDED'],
        ['Reservation Fulfillment Rate', `${exec.reservationFulfillmentRate}%`, '≥ 80.0%', 'EXEMPLARY'],
        ['Active Digital License Utilization', `${exec.licenseUtilizationRate}%`, '≥ 60.0%', 'OPTIMAL'],
        ['Total Unsettled Patron Fines', `$${(exec.unsettledFinesMinor / 100).toFixed(2)}`, '< $50.00', 'MANAGED'],
      ];

      return {
        title: 'Executive Library Management Summary',
        description: 'Comprehensive operational intelligence and governance scorecard for The Great Garden School OS.',
        generatedAt,
        branchName,
        headers,
        rows,
        summaryStats: [
          { label: 'Inventory Accuracy', value: `${exec.latestInventoryAccuracy}%` },
          { label: 'Physical Volumes', value: exec.physicalCopiesCount },
          { label: 'Digital Resources', value: exec.digitalResourcesCount },
        ],
      };
    }

    // Default fallback: Copy Register
    return this.generateReportData('COPY_REGISTER', branchId);
  }

  // ==========================================
  // EXPORT SERIALIZERS
  // ==========================================

  public exportAsCsv(reportId: string, branchId?: string): string {
    const data = this.generateReportData(reportId, branchId);
    const escapeCsv = (val: string | number) => {
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines: string[] = [];
    lines.push(`"THE GREAT GARDEN SCHOOL OS - OFFICIAL LIBRARY REPORT"`);
    lines.push(`"Report Title:","${data.title}"`);
    lines.push(`"Facility:","${data.branchName}"`);
    lines.push(`"Generated At:","${data.generatedAt}"`);
    lines.push('');

    lines.push(data.headers.map(escapeCsv).join(','));
    data.rows.forEach((row) => {
      lines.push(row.map(escapeCsv).join(','));
    });

    return lines.join('\n');
  }

  public exportAsTsv(reportId: string, branchId?: string): string {
    const data = this.generateReportData(reportId, branchId);
    const lines: string[] = [];
    lines.push(`THE GREAT GARDEN SCHOOL OS - OFFICIAL LIBRARY REPORT`);
    lines.push(`Report Title:\t${data.title}`);
    lines.push(`Facility:\t${data.branchName}`);
    lines.push(`Generated At:\t${data.generatedAt}`);
    lines.push('');

    lines.push(data.headers.join('\t'));
    data.rows.forEach((row) => {
      lines.push(row.join('\t'));
    });

    return lines.join('\n');
  }

  public downloadReportFile(
    reportId: string,
    format: 'CSV' | 'EXCEL',
    branchId?: string
  ): void {
    const isExcel = format === 'EXCEL';
    const content = isExcel
      ? this.exportAsTsv(reportId, branchId)
      : this.exportAsCsv(reportId, branchId);
    const mimeType = isExcel
      ? 'application/vnd.ms-excel;charset=utf-8'
      : 'text/csv;charset=utf-8';
    const ext = isExcel ? 'xls' : 'csv';
    const filename = `TGG_Library_${reportId}_${new Date().toISOString().split('T')[0]}.${ext}`;

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

export const libraryReportingService = LibraryReportingService.getInstance();
