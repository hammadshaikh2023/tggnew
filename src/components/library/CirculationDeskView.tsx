/**
 * The Great Garden School OS - Library Circulation Desk (Phase 14B)
 * High-throughput operational terminal for librarians:
 * - Check Out / Issue by physical copy barcode or accession number
 * - Real-time patron validation (quotas, expired cards, blocking overdue fines)
 * - Quick Return with condition grading, automated overdue fine calculation, and reservation hold detection
 * - Printable loan receipt slips
 * - Daily transaction stream
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  Barcode,
  UserCheck,
  BookOpen,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  Printer,
  RotateCcw,
  ArrowRight,
  ShieldAlert,
  HelpCircle,
  Tag,
  FileText,
  DollarSign,
  Layers,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { UserSession } from '../../types/auth';
import {
  LibraryMember,
  LibraryCopy,
  LibraryLoan,
  CopyCondition,
  LibraryFine,
  LibraryReservation,
} from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { libraryCirculationService } from '../../services/library/libraryCirculationService';

interface CirculationDeskViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const CirculationDeskView: React.FC<CirculationDeskViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [activeMode, setActiveMode] = useState<'ISSUE' | 'RETURN'>('ISSUE');

  // Members & Copies catalog
  const [members, setMembers] = useState<LibraryMember[]>(libraryService.getAllMembers());
  const [copies, setCopies] = useState<LibraryCopy[]>(libraryService.getAllCopies());
  const [loans, setLoans] = useState<LibraryLoan[]>(libraryCirculationService.getLoans());

  // Circulation Desk State: Issue
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<LibraryMember | null>(null);
  const [memberDropdownOpen, setMemberDropdownOpen] = useState(false);

  const [copySearchQuery, setCopySearchQuery] = useState('');
  const [selectedCopy, setSelectedCopy] = useState<LibraryCopy | null>(null);
  const [copyDropdownOpen, setCopyDropdownOpen] = useState(false);

  const [customDueDate, setCustomDueDate] = useState('');
  const [issueNotes, setIssueNotes] = useState('');
  const [issueSuccessLoan, setIssueSuccessLoan] = useState<LibraryLoan | null>(null);
  const [issueError, setIssueError] = useState<string | null>(null);

  // Circulation Desk State: Return
  const [returnInput, setReturnInput] = useState('');
  const [scannedReturnLoan, setScannedReturnLoan] = useState<LibraryLoan | null>(null);
  const [returnCondition, setReturnCondition] = useState<CopyCondition>('GOOD');
  const [conditionNotes, setConditionNotes] = useState('');
  const [returnSuccessInfo, setReturnSuccessInfo] = useState<{
    loan: LibraryLoan;
    fine?: LibraryFine;
    nextReservation?: LibraryReservation;
  } | null>(null);
  const [returnError, setReturnError] = useState<string | null>(null);

  // Print Slip Modal
  const [slipLoan, setSlipLoan] = useState<LibraryLoan | null>(null);

  useEffect(() => {
    const refresh = () => {
      setMembers(libraryService.getAllMembers());
      setCopies(libraryService.getAllCopies());
      setLoans(libraryCirculationService.getLoans());
    };
    const unsub1 = libraryService.subscribe(refresh);
    const unsub2 = libraryCirculationService.subscribe(refresh);
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  // Filtered members for query
  const filteredMembers = memberSearchQuery.trim()
    ? members.filter(
        (m) =>
          m.fullName.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
          m.memberNumber.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
          (m.cardBarcode && m.cardBarcode.toLowerCase().includes(memberSearchQuery.toLowerCase())) ||
          (m.admissionNumberOrEmpCode &&
            m.admissionNumberOrEmpCode.toLowerCase().includes(memberSearchQuery.toLowerCase()))
      )
    : [];

  // Filtered copies for query
  const filteredCopies = copySearchQuery.trim()
    ? copies.filter(
        (c) =>
          c.accessionNumber.toLowerCase().includes(copySearchQuery.toLowerCase()) ||
          (c.barcode && c.barcode.toLowerCase().includes(copySearchQuery.toLowerCase())) ||
          c.bookTitle.toLowerCase().includes(copySearchQuery.toLowerCase())
      )
    : [];

  // Handle member selection
  const handleSelectMember = (mem: LibraryMember) => {
    setSelectedMember(mem);
    setMemberSearchQuery(`${mem.fullName} (${mem.memberNumber})`);
    setMemberDropdownOpen(false);
    setIssueError(null);
  };

  // Handle copy selection
  const handleSelectCopy = (cpy: LibraryCopy) => {
    setSelectedCopy(cpy);
    setCopySearchQuery(`${cpy.bookTitle} [${cpy.accessionNumber}]`);
    setCopyDropdownOpen(false);
    setIssueError(null);
  };

  // Perform Issue
  const handleExecuteIssue = () => {
    if (!selectedMember) {
      setIssueError('Please select an authorized library patron.');
      return;
    }
    if (!selectedCopy) {
      setIssueError('Please enter or select a physical copy to issue.');
      return;
    }

    const branch = selectedBranchId !== 'ALL' ? selectedBranchId : selectedCopy.branchId;
    const res = libraryCirculationService.issueCopy(
      {
        copyIdentifier: selectedCopy.id,
        memberIdentifier: selectedMember.id,
        branchId: branch,
        customDueDate: customDueDate || undefined,
        notes: issueNotes || undefined,
      },
      session
    );

    if (!res.success) {
      setIssueError(res.error || 'Failed to complete checkout.');
      return;
    }

    setIssueSuccessLoan(res.loan || null);
    setIssueError(null);
    setSelectedCopy(null);
    setCopySearchQuery('');
    setIssueNotes('');
    setCustomDueDate('');
  };

  // Handle Return Scan / Search
  const handleLookupReturn = (searchKey?: string) => {
    const key = (searchKey || returnInput).trim().toLowerCase();
    if (!key) return;

    setReturnError(null);
    setReturnSuccessInfo(null);

    // Find active loan matching this copy or barcode or loan number
    const activeLoan = loans.find(
      (l) =>
        (l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED') &&
        (l.loanNumber.toLowerCase() === key ||
          l.items.some(
            (i) =>
              i.copyId.toLowerCase() === key ||
              i.accessionNumber.toLowerCase() === key ||
              (i.barcode && i.barcode.toLowerCase() === key)
          ))
    );

    if (!activeLoan) {
      setReturnError(`No active loan record located for "${returnInput}". Check accession number or barcode.`);
      setScannedReturnLoan(null);
      return;
    }

    setScannedReturnLoan(activeLoan);
    const item = activeLoan.items[0];
    if (item) {
      setReturnCondition(item.issueCondition || 'GOOD');
    }
  };

  // Perform Return
  const handleExecuteReturn = () => {
    if (!scannedReturnLoan) return;

    const copyItem = scannedReturnLoan.items[0];
    if (!copyItem) return;

    const res = libraryCirculationService.returnCopy(
      {
        copyIdentifier: copyItem.copyId,
        returnCondition,
        conditionNotes,
      },
      session
    );

    if (!res.success) {
      setReturnError(res.error || 'Failed to process return.');
      return;
    }

    setReturnSuccessInfo({
      loan: res.loan!,
      fine: res.fineAssessed,
      nextReservation: res.nextReservation,
    });
    setScannedReturnLoan(null);
    setReturnInput('');
    setConditionNotes('');
    setReturnError(null);
  };

  // Member stats for Selected Member
  const activeLoansForMember = selectedMember
    ? loans.filter(
        (l) =>
          l.memberId === selectedMember.id &&
          (l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED')
      )
    : [];

  const overdueLoansForMember = activeLoansForMember.filter((l) => l.status === 'OVERDUE');
  const rules = libraryService.getAllRules();
  const patronRule = selectedMember
    ? rules.find((r) => r.memberType === selectedMember.memberType && r.status === 'ACTIVE')
    : null;
  const maxQuota = selectedMember?.maxLoansOverride || patronRule?.maxActiveLoans || 3;
  const quotaReached = activeLoansForMember.length >= maxQuota;

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6">
      {/* Top Mode Header */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100">
            <Barcode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Circulation Desk Terminal</h2>
            <p className="text-xs text-slate-500">
              Manual barcode and accession number entry with instant patron validation and hold routing.
            </p>
          </div>
        </div>

        {/* Mode Switcher Buttons */}
        <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-semibold">
          <button
            onClick={() => {
              setActiveMode('ISSUE');
              setIssueError(null);
            }}
            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeMode === 'ISSUE'
                ? 'bg-white text-emerald-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
            <span>Check Out (Issue)</span>
          </button>
          <button
            onClick={() => {
              setActiveMode('RETURN');
              setReturnError(null);
            }}
            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeMode === 'RETURN'
                ? 'bg-white text-indigo-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
            <span>Check In (Return)</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ISSUE (CHECK OUT) WORKFLOW */}
      {/* ======================================================== */}
      {activeMode === 'ISSUE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Form & Scanners (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Step 1: Member Identification */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">
                    1
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">Identify Library Patron</h3>
                </div>
                {selectedMember && (
                  <button
                    onClick={() => {
                      setSelectedMember(null);
                      setMemberSearchQuery('');
                    }}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                  >
                    Clear Patron
                  </button>
                )}
              </div>

              {/* Patron Lookup Input */}
              <div className="relative">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-600">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Enter card barcode, member # (e.g. LIB-STU-000001), student ID, or name..."
                    value={memberSearchQuery}
                    onChange={(e) => {
                      setMemberSearchQuery(e.target.value);
                      setMemberDropdownOpen(true);
                    }}
                    onFocus={() => setMemberDropdownOpen(true)}
                    className="w-full bg-transparent text-xs text-slate-900 focus:outline-none"
                  />
                  {memberSearchQuery && (
                    <button
                      onClick={() => {
                        setMemberSearchQuery('');
                        setSelectedMember(null);
                      }}
                      className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Autocomplete Dropdown */}
                {memberDropdownOpen && filteredMembers.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {filteredMembers.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMember(m)}
                        className="p-3 hover:bg-emerald-50/50 cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 flex items-center gap-2">
                            <span>{m.fullName}</span>
                            <Badge
                              variant={
                                m.memberType === 'STUDENT'
                                  ? 'blue'
                                  : m.memberType === 'TEACHER'
                                  ? 'emerald'
                                  : 'purple'
                              }
                              size="xs"
                            >
                              {m.memberType}
                            </Badge>
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {m.memberNumber} • {m.admissionNumberOrEmpCode || 'No ID'} •{' '}
                            {m.gradeOrDepartment}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                          Select
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Patron Card */}
              {selectedMember && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{selectedMember.fullName}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {selectedMember.gradeOrDepartment} • {selectedMember.campusName}
                      </p>
                    </div>
                    <Badge
                      variant={selectedMember.status === 'ACTIVE' ? 'emerald' : 'rose'}
                      size="xs"
                    >
                      {selectedMember.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200 text-center">
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">Active Loans</span>
                      <span
                        className={`text-sm font-bold ${
                          quotaReached ? 'text-rose-600' : 'text-slate-800'
                        }`}
                      >
                        {activeLoansForMember.length} / {maxQuota}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">Overdue Books</span>
                      <span
                        className={`text-sm font-bold ${
                          overdueLoansForMember.length > 0 ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {overdueLoansForMember.length}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">Card Valid Until</span>
                      <span className="text-xs font-semibold text-slate-700">
                        {selectedMember.validUntil || 'Lifetime'}
                      </span>
                    </div>
                  </div>

                  {quotaReached && (
                    <div className="flex items-center gap-2 p-2 bg-amber-50 rounded-lg text-amber-800 text-xs border border-amber-200">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>Borrowing limit reached ({maxQuota} items). Return existing items first.</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Physical Copy Identification */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">
                    2
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">Scan or Enter Physical Copy</h3>
                </div>
                {selectedCopy && (
                  <button
                    onClick={() => {
                      setSelectedCopy(null);
                      setCopySearchQuery('');
                    }}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                  >
                    Clear Copy
                  </button>
                )}
              </div>

              {/* Physical Copy Lookup Input */}
              <div className="relative">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-600">
                  <Barcode className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Enter accession # (e.g. TGG-LIB-000001), barcode, or title..."
                    value={copySearchQuery}
                    onChange={(e) => {
                      setCopySearchQuery(e.target.value);
                      setCopyDropdownOpen(true);
                    }}
                    onFocus={() => setCopyDropdownOpen(true)}
                    className="w-full bg-transparent text-xs text-slate-900 focus:outline-none"
                  />
                  {copySearchQuery && (
                    <button
                      onClick={() => {
                        setCopySearchQuery('');
                        setSelectedCopy(null);
                      }}
                      className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Copy Search Dropdown */}
                {copyDropdownOpen && filteredCopies.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {filteredCopies.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => handleSelectCopy(c)}
                        className="p-3 hover:bg-indigo-50/50 cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-900 flex items-center gap-2">
                            <span>{c.bookTitle}</span>
                            <Badge
                              variant={
                                c.status === 'AVAILABLE'
                                  ? 'emerald'
                                  : c.status === 'ISSUED'
                                  ? 'blue'
                                  : 'rose'
                              }
                              size="xs"
                            >
                              {c.status}
                            </Badge>
                            {c.isReferenceOnly && (
                              <Badge variant="rose" size="xs">
                                Reference
                              </Badge>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            Acc: {c.accessionNumber} • BC: {c.barcode || 'N/A'} • {c.branchName}
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                          Select
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Copy Card */}
              {selectedCopy && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{selectedCopy.bookTitle}</h4>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        Accession: {selectedCopy.accessionNumber} • Barcode: {selectedCopy.barcode}
                      </p>
                    </div>
                    <Badge
                      variant={selectedCopy.status === 'AVAILABLE' ? 'emerald' : 'rose'}
                      size="xs"
                    >
                      {selectedCopy.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">
                        Location / Stacks
                      </span>
                      <span className="text-slate-800 font-medium text-xs truncate block">
                        {selectedCopy.locationSummary || 'Main Stacks Rack'}
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">Condition</span>
                      <span className="text-slate-800 font-medium text-xs flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        {selectedCopy.condition}
                      </span>
                    </div>
                  </div>

                  {selectedCopy.status !== 'AVAILABLE' && (
                    <div className="flex items-center gap-2 p-2 bg-rose-50 rounded-lg text-rose-800 text-xs border border-rose-200">
                      <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>
                        This physical copy is currently marked {selectedCopy.status} and cannot be checked out.
                      </span>
                    </div>
                  )}

                  {selectedCopy.isReferenceOnly && (
                    <div className="flex items-center gap-2 p-2 bg-rose-50 rounded-lg text-rose-800 text-xs border border-rose-200">
                      <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>Reference Copy: Non-circulating item. For in-library consultation only.</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 3: Loan Parameters */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h3 className="text-sm font-bold text-slate-900">Loan Due Date & Special Instructions</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Custom Return Due Date (Optional Override)
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={customDueDate}
                    onChange={(e) => setCustomDueDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Default rule: {patronRule?.loanPeriodDays || 14} days from checkout.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Librarian Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Science project special permission"
                    value={issueNotes}
                    onChange={(e) => setIssueNotes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Error Message */}
              {issueError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Checkout Blocked: </span>
                    {issueError}
                  </div>
                </div>
              )}

              {/* Issue Action Button */}
              <div className="flex justify-end pt-2">
                <Button
                  onClick={handleExecuteIssue}
                  disabled={!selectedMember || !selectedCopy || selectedCopy.status !== 'AVAILABLE'}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-xs gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Issue Book</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Right Column: Loan Confirmation Receipt & Desk Summary (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            {/* Success Receipt Banner */}
            {issueSuccessLoan && (
              <div className="bg-emerald-50 border-2 border-emerald-300 p-5 rounded-2xl shadow-xs space-y-4 animate-in fade-in">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-emerald-600 text-white rounded-xl">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-emerald-900 text-sm">Issue Successful!</h4>
                      <p className="text-xs text-emerald-700">
                        Loan Record #{issueSuccessLoan.loanNumber}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSlipLoan(issueSuccessLoan)}
                    className="bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Slip</span>
                  </Button>
                </div>

                <div className="p-3 bg-white rounded-xl border border-emerald-200 text-xs space-y-2 text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Patron:</span>
                    <span className="font-bold text-slate-900">{issueSuccessLoan.memberName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Title:</span>
                    <span className="font-semibold text-slate-800">
                      {issueSuccessLoan.items[0]?.bookTitle}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Accession #:</span>
                    <span className="font-mono text-slate-800">
                      {issueSuccessLoan.items[0]?.accessionNumber}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-emerald-900">
                    <span>Return Due Date:</span>
                    <span className="text-sm">{issueSuccessLoan.dueDate}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Desk Transactions */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Active Desk Stream (Recent Issues)
                </h3>
                <span className="text-[11px] text-slate-400 font-mono">Real-time</span>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto divide-y divide-slate-100 text-xs">
                {loans.slice(0, 6).map((l) => (
                  <div key={l.id} className="pt-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">{l.items[0]?.bookTitle}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {l.memberName} • Due: {l.dueDate}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={
                          l.status === 'ACTIVE'
                            ? 'emerald'
                            : l.status === 'OVERDUE'
                            ? 'rose'
                            : 'slate'
                        }
                        size="xs"
                      >
                        {l.status}
                      </Badge>
                      <button
                        onClick={() => setSlipLoan(l)}
                        title="Print Loan Slip"
                        className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* RETURN (CHECK IN) WORKFLOW */}
      {/* ======================================================== */}
      {activeMode === 'RETURN' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Return Scanner Form (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-100 text-indigo-800 rounded-xl">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Check In Physical Book</h3>
                  <p className="text-xs text-slate-500">
                    Scan or type the physical copy accession number, copy barcode, or loan number.
                  </p>
                </div>
              </div>

              {/* Fast Scanner Input */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="Scan accession # (e.g. TGG-LIB-000003) or barcode & press Enter..."
                    value={returnInput}
                    onChange={(e) => setReturnInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleLookupReturn();
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                </div>
                <Button
                  onClick={() => handleLookupReturn()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 text-xs rounded-xl shadow-xs"
                >
                  Locate Loan
                </Button>
              </div>

              {/* Error Message */}
              {returnError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{returnError}</span>
                </div>
              )}

              {/* Scanned Loan Detail & Return Inspection */}
              {scannedReturnLoan && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                        Loan #{scannedReturnLoan.loanNumber}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm mt-1">
                        {scannedReturnLoan.items[0]?.bookTitle}
                      </h4>
                      <p className="text-xs text-slate-500">
                        Borrower: <span className="font-semibold text-slate-800">{scannedReturnLoan.memberName}</span> ({scannedReturnLoan.memberNumber})
                      </p>
                    </div>
                    <Badge
                      variant={scannedReturnLoan.status === 'OVERDUE' ? 'rose' : 'emerald'}
                      size="xs"
                    >
                      {scannedReturnLoan.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs text-slate-700">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">Issue Date</span>
                      <span className="font-semibold">{scannedReturnLoan.issueDate}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">Due Date</span>
                      <span
                        className={`font-semibold ${
                          scannedReturnLoan.dueDate < todayStr ? 'text-rose-600 font-bold' : ''
                        }`}
                      >
                        {scannedReturnLoan.dueDate}
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-semibold block">Accession #</span>
                      <span className="font-mono font-semibold">
                        {scannedReturnLoan.items[0]?.accessionNumber}
                      </span>
                    </div>
                  </div>

                  {/* Overdue Warning & Fine Preview */}
                  {scannedReturnLoan.dueDate < todayStr && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-800">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-rose-600" />
                        <div>
                          <span className="font-bold">Overdue Return: </span>
                          <span>Due date was {scannedReturnLoan.dueDate}.</span>
                        </div>
                      </div>
                      <Badge variant="rose" size="xs">
                        Daily Fine Applied
                      </Badge>
                    </div>
                  )}

                  {/* Physical Condition Selector */}
                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <label className="text-xs font-bold text-slate-800 block">
                      Inspect Physical Return Condition:
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {(['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'] as CopyCondition[]).map(
                        (cond) => (
                          <button
                            key={cond}
                            type="button"
                            onClick={() => setReturnCondition(cond)}
                            className={`p-2 rounded-xl text-xs font-semibold text-center border transition-all cursor-pointer ${
                              returnCondition === cond
                                ? cond === 'DAMAGED'
                                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                  : 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {cond}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {/* Condition Notes */}
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">
                      Inspection Notes / Damage Details (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Spine wear, water marks, missing dust jacket..."
                      value={conditionNotes}
                      onChange={(e) => setConditionNotes(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  {/* Execute Return Action */}
                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setScannedReturnLoan(null)}
                      size="sm"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleExecuteReturn}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-xs gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Complete Return</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Return Success & Reservation Hold Alert (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            {returnSuccessInfo && (
              <div className="bg-indigo-50 border-2 border-indigo-300 p-5 rounded-2xl shadow-xs space-y-4 animate-in fade-in">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-600 text-white rounded-xl">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-indigo-900 text-sm">Return Recorded</h4>
                    <p className="text-xs text-indigo-700">
                      Copy returned and catalog availability updated.
                    </p>
                  </div>
                </div>

                {/* Overdue Fine Notice */}
                {returnSuccessInfo.fine && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-amber-600" />
                        Fine Assessed:
                      </span>
                      <span>${(returnSuccessInfo.fine.amountMinor / 100).toFixed(2)}</span>
                    </div>
                    <p className="text-[11px] text-amber-700">
                      Fine #{returnSuccessInfo.fine.fineNumber} • {returnSuccessInfo.fine.reason}
                    </p>
                  </div>
                )}

                {/* Automated Reservation Hold Alert */}
                {returnSuccessInfo.nextReservation ? (
                  <div className="p-4 bg-emerald-100/70 rounded-xl border border-emerald-300 space-y-2 text-xs text-emerald-950">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                      <Sparkles className="w-4 h-4 text-emerald-700 animate-pulse" />
                      <span>HOLD DETECTED: Route to Hold Shelf</span>
                    </div>
                    <p className="text-xs leading-relaxed">
                      This title is reserved by{' '}
                      <span className="font-bold">{returnSuccessInfo.nextReservation.memberName}</span>{' '}
                      (Reservation #{returnSuccessInfo.nextReservation.reservationNumber}).
                    </p>
                    <p className="text-[11px] text-emerald-800 font-semibold">
                      Hold expiration: {returnSuccessInfo.nextReservation.holdExpiresAt}. Place item in hold pickup bin.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-white rounded-xl border border-indigo-200 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">Shelf Routing: </span>
                    Return copy to main stacks rack (no active hold queues for this title).
                  </div>
                )}
              </div>
            )}

            {/* Tips Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-slate-800 text-xs font-bold">
                <HelpCircle className="w-4 h-4 text-slate-400" />
                <span>Desk Best Practices</span>
              </div>
              <ul className="text-xs text-slate-500 space-y-1.5 list-disc pl-4">
                <li>Always visually inspect condition before completing check-in.</li>
                <li>Overdue fees accrue automatically based on membership type grace policy.</li>
                <li>If a book has a hold, notification is sent to the waiting patron automatically.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Printable Loan Slip Modal */}
      {slipLoan && (
        <Modal
          isOpen={!!slipLoan}
          onClose={() => setSlipLoan(null)}
          title="Library Borrowing Receipt Slip"
          size="md"
        >
          <div className="space-y-4 p-2 text-xs">
            <div className="border-b-2 border-dashed border-slate-300 pb-4 text-center space-y-1">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                THE GREAT GARDEN SCHOOL
              </h2>
              <p className="text-[11px] text-slate-500">Library Circulation Desk Receipt</p>
              <p className="text-[10px] font-mono text-slate-400">
                Loan #{slipLoan.loanNumber} • {slipLoan.issueDate}
              </p>
            </div>

            <div className="space-y-2 text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400 font-semibold">Borrower:</span>
                <span className="font-bold text-slate-900">{slipLoan.memberName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-semibold">Member Number:</span>
                <span className="font-mono">{slipLoan.memberNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-semibold">Branch:</span>
                <span>{slipLoan.branchName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-semibold">Issued By:</span>
                <span>{slipLoan.issuedByName}</span>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-3 space-y-1">
              <div className="font-bold text-slate-900 text-xs">
                {slipLoan.items[0]?.bookTitle}
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                <span>Accession: {slipLoan.items[0]?.accessionNumber}</span>
                <span>Barcode: {slipLoan.items[0]?.barcode}</span>
              </div>
            </div>

            <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex justify-between items-center font-bold text-emerald-900">
              <span>RETURN DUE BY:</span>
              <span className="text-sm">{slipLoan.dueDate}</span>
            </div>

            <p className="text-[10px] text-center text-slate-400 italic">
              Please take good care of library materials and return by the due date to avoid overdue charges.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setSlipLoan(null)}>
                Close
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  window.print();
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
