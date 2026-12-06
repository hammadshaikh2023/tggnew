/**
 * The Great Garden School OS - Graduation & Exit Library Clearance (Phase 14B)
 * End-of-year and school departure clearance terminal:
 * - Real-time automated audit of borrowed books, overdue loans, and unsettled fines
 * - Clearance status indicator: CLEARED vs BLOCKED
 * - Official certificate issuance with security verification stamp
 * - Administrative override workflow with mandatory justification
 * - Printable clearance certificate slip
 * - Clearance registry and CSV export
 */

import React, { useState, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Award,
  Printer,
  FileCheck,
  Download,
  AlertTriangle,
  UserCheck,
  Building2,
  Stamp,
  ExternalLink,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { UserSession } from '../../types/auth';
import {
  LibraryClearance,
  LibraryMember,
  LibraryLoan,
  LibraryFine,
} from '../../types/library';
import { libraryCirculationService } from '../../services/library/libraryCirculationService';
import { libraryService } from '../../services/library/libraryService';

interface LibraryClearanceViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const LibraryClearanceView: React.FC<LibraryClearanceViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [members, setMembers] = useState<LibraryMember[]>(libraryService.getAllMembers());
  const [clearances, setClearances] = useState<LibraryClearance[]>(
    libraryCirculationService.getClearances()
  );
  const [loans, setLoans] = useState<LibraryLoan[]>(libraryCirculationService.getLoans());
  const [fines, setFines] = useState<LibraryFine[]>(libraryCirculationService.getFines());

  // Search & Selected Member
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<LibraryMember | null>(null);

  // Override State
  const [overrideAllowed, setOverrideAllowed] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [clearanceError, setClearanceError] = useState<string | null>(null);

  // Certificate Print Modal
  const [certificateClearance, setCertificateClearance] = useState<LibraryClearance | null>(null);

  // Status message
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const refresh = () => {
      setMembers(libraryService.getAllMembers());
      setClearances(libraryCirculationService.getClearances());
      setLoans(libraryCirculationService.getLoans());
      setFines(libraryCirculationService.getFines());
    };
    const unsub = libraryCirculationService.subscribe(refresh);
    return () => unsub();
  }, []);

  // Filtered members for query
  const filteredMembers = searchQuery.trim()
    ? members.filter(
        (m) =>
          m.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.memberNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.admissionNumberOrEmpCode &&
            m.admissionNumberOrEmpCode.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : [];

  // Patron Audit calculation
  const memberActiveLoans = selectedMember
    ? loans.filter(
        (l) =>
          l.memberId === selectedMember.id &&
          (l.status === 'ACTIVE' || l.status === 'OVERDUE' || l.status === 'RECALLED')
      )
    : [];

  const memberOverdueLoans = memberActiveLoans.filter((l) => l.status === 'OVERDUE');
  const memberFines = selectedMember
    ? fines.filter((f) => f.memberId === selectedMember.id && f.outstandingAmountMinor > 0)
    : [];
  const memberOutstandingFineMinor = memberFines.reduce(
    (sum, f) => sum + f.outstandingAmountMinor,
    0
  );

  const isAuditClean =
    memberActiveLoans.length === 0 && memberOutstandingFineMinor === 0;

  // Existing clearance record
  const existingClearance = selectedMember
    ? clearances.find((c) => c.memberId === selectedMember.id && c.status === 'CLEARED')
    : null;

  // Execute Clearance Issuance
  const handleIssueClearance = () => {
    if (!selectedMember) return;

    const res = libraryCirculationService.issueLibraryClearance(
      {
        memberId: selectedMember.id,
        allowAdministrativeOverride: overrideAllowed,
        overrideReason: overrideAllowed ? overrideReason : undefined,
      },
      session
    );

    if (!res.success) {
      setClearanceError(res.error || 'Failed to issue clearance.');
      return;
    }

    setActionMessage({
      type: 'success',
      text: `Library Clearance #${res.clearance?.clearanceNumber} granted to ${selectedMember.fullName}.`,
    });
    setCertificateClearance(res.clearance || null);
    setClearanceError(null);
    setOverrideAllowed(false);
    setOverrideReason('');
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Clearance Number',
      'Status',
      'Patron Name',
      'Member Number',
      'Patron Type',
      'Issued Date',
      'Cleared By',
      'Active Loans at Clearance',
      'Fines Outstanding ($)',
      'Administrative Override',
      'Override Remarks',
    ];
    const rows = clearances.map((c) => [
      c.clearanceNumber,
      c.status,
      `"${c.memberName}"`,
      c.memberNumber,
      c.memberType,
      c.issuedAt?.split('T')[0],
      `"${c.clearedByName}"`,
      c.unreturnedLoansCount,
      (c.unsettledFinesMinor / 100).toFixed(2),
      c.administrativeOverride ? 'YES' : 'NO',
      `"${c.overrideReason || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `library_clearances_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      {actionMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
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

      {/* Terminal Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Member Search & Audit Engine (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Member Search Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Graduation & Exit Clearance Audit</h3>
                <p className="text-xs text-slate-500">
                  Verify zero active loans, zero overdue materials, and settled fine balances.
                </p>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-600">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Enter member name, student ID, admission #, or member card..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-xs text-slate-900 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedMember(null);
                    }}
                    className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Suggestions */}
              {searchQuery && filteredMembers.length > 0 && !selectedMember && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {filteredMembers.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => {
                        setSelectedMember(m);
                        setSearchQuery(`${m.fullName} (${m.memberNumber})`);
                        setClearanceError(null);
                      }}
                      className="p-3 hover:bg-emerald-50 cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{m.fullName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {m.memberNumber} • {m.admissionNumberOrEmpCode} • {m.gradeOrDepartment}
                        </div>
                      </div>
                      <Badge variant="blue" size="xs">
                        Audit
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Patron Audit Findings */}
            {selectedMember && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{selectedMember.fullName}</h4>
                    <p className="text-xs text-slate-500">
                      {selectedMember.memberType} • {selectedMember.gradeOrDepartment} • {selectedMember.campusName}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                      ID: {selectedMember.memberNumber}
                    </p>
                  </div>
                  {existingClearance ? (
                    <Badge variant="emerald" size="sm">
                      ALREADY CLEARED
                    </Badge>
                  ) : isAuditClean ? (
                    <Badge variant="emerald" size="sm">
                      AUDIT PASSED
                    </Badge>
                  ) : (
                    <Badge variant="rose" size="sm">
                      HOLD ACTIVE
                    </Badge>
                  )}
                </div>

                {/* Audit Item Checklist */}
                <div className="space-y-2 text-xs">
                  {/* Check 1: Active Loans */}
                  <div
                    className={`p-3 rounded-xl border flex items-center justify-between ${
                      memberActiveLoans.length === 0
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {memberActiveLoans.length === 0 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold">Active Borrowed Materials: </span>
                        <span>{memberActiveLoans.length} unreturned book(s)</span>
                      </div>
                    </div>
                    <span className="font-bold">
                      {memberActiveLoans.length === 0 ? 'CLEARED' : 'PENDING RETURN'}
                    </span>
                  </div>

                  {/* Check 2: Overdue Loans */}
                  <div
                    className={`p-3 rounded-xl border flex items-center justify-between ${
                      memberOverdueLoans.length === 0
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {memberOverdueLoans.length === 0 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold">Overdue Violations: </span>
                        <span>{memberOverdueLoans.length} overdue record(s)</span>
                      </div>
                    </div>
                    <span className="font-bold">
                      {memberOverdueLoans.length === 0 ? 'CLEARED' : 'OVERDUE'}
                    </span>
                  </div>

                  {/* Check 3: Outstanding Fines */}
                  <div
                    className={`p-3 rounded-xl border flex items-center justify-between ${
                      memberOutstandingFineMinor === 0
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {memberOutstandingFineMinor === 0 ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold">Library Dues & Charges: </span>
                        <span>${(memberOutstandingFineMinor / 100).toFixed(2)} balance</span>
                      </div>
                    </div>
                    <span className="font-bold">
                      {memberOutstandingFineMinor === 0 ? 'CLEARED' : 'DEBT DUE'}
                    </span>
                  </div>
                </div>

                {/* Administrative Override Checkbox */}
                {!isAuditClean && !existingClearance && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2 text-xs">
                    <label className="flex items-center gap-2 font-bold text-amber-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={overrideAllowed}
                        onChange={(e) => setOverrideAllowed(e.target.checked)}
                        className="rounded text-amber-600"
                      />
                      <span>Authorized Staff Override (Clear with Outstanding Obligations)</span>
                    </label>

                    {overrideAllowed && (
                      <div>
                        <label className="text-[11px] font-semibold text-amber-800 block mb-1">
                          Mandatory Administrative Justification:
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Approved by Principal due to special hardship"
                          value={overrideReason}
                          onChange={(e) => setOverrideReason(e.target.value)}
                          className="w-full bg-white border border-amber-300 rounded-lg px-3 py-1.5 text-xs text-slate-900"
                        />
                      </div>
                    )}
                  </div>
                )}

                {clearanceError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{clearanceError}</span>
                  </div>
                )}

                {/* Issuance Action */}
                <div className="flex justify-end gap-2 pt-2">
                  {existingClearance ? (
                    <Button
                      onClick={() => setCertificateClearance(existingClearance)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>View & Print Certificate</span>
                    </Button>
                  ) : (
                    <Button
                      disabled={!isAuditClean && (!overrideAllowed || !overrideReason.trim())}
                      onClick={handleIssueClearance}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 px-5 py-2.5 rounded-xl shadow-xs"
                    >
                      <Award className="w-4 h-4" />
                      <span>Issue Official Library Clearance</span>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Issued Clearance Register (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Issued Clearance Register
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCSV}
                className="text-xs text-slate-600 gap-1"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </Button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto divide-y divide-slate-100 text-xs">
              {clearances.length === 0 ? (
                <div className="text-slate-400 py-6 text-center">
                  No clearance certificates issued yet.
                </div>
              ) : (
                clearances.map((c) => (
                  <div key={c.id} className="pt-2 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{c.memberName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        #{c.clearanceNumber} • {c.issuedAt?.split('T')[0]}
                      </div>
                      {c.administrativeOverride && (
                        <span className="text-[10px] text-amber-700 font-semibold block mt-0.5">
                          Overridden: {c.overrideReason}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="emerald" size="xs">
                        {c.status}
                      </Badge>
                      <button
                        onClick={() => setCertificateClearance(c)}
                        title="Print Certificate"
                        className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Printable Clearance Certificate Modal */}
      {certificateClearance && (
        <Modal
          isOpen={!!certificateClearance}
          onClose={() => setCertificateClearance(null)}
          title="Official Library Clearance Certificate"
          size="md"
        >
          <div className="p-4 space-y-5 text-center text-slate-800">
            {/* Certificate Border Box */}
            <div className="border-4 border-double border-emerald-700 p-6 rounded-2xl bg-emerald-50/30 space-y-4">
              <div className="space-y-1">
                <div className="flex justify-center text-emerald-800">
                  <Award className="w-10 h-10" />
                </div>
                <h2 className="text-base font-extrabold uppercase tracking-widest text-emerald-950">
                  The Great Garden School
                </h2>
                <h3 className="text-xs font-bold text-emerald-800 tracking-wider">
                  LIBRARY CLEARANCE CERTIFICATE
                </h3>
                <p className="text-[10px] font-mono text-slate-500">
                  Certificate Ref: {certificateClearance.clearanceNumber}
                </p>
              </div>

              <div className="py-2 border-t border-b border-emerald-200/80 space-y-2 text-xs">
                <p className="text-slate-600">This certifies that library patron:</p>
                <div className="text-base font-bold text-slate-900">
                  {certificateClearance.memberName}
                </div>
                <div className="text-xs text-slate-500 font-mono">
                  Patron ID: {certificateClearance.memberNumber} • Type:{' '}
                  {certificateClearance.memberType}
                </div>
                <p className="text-slate-600 text-[11px] pt-1">
                  Has satisfied all obligations to the Library Information Department. No books or materials remain on loan, and all circulation dues and fees have been settled.
                </p>
              </div>

              <div className="flex justify-between items-end pt-4 text-[11px] text-slate-600">
                <div className="text-left">
                  <span className="text-slate-400 block text-[10px]">Date Issued:</span>
                  <span className="font-semibold">
                    {certificateClearance.issuedAt?.split('T')[0]}
                  </span>
                </div>

                <div className="text-right">
                  <div className="inline-block border-b border-slate-400 pb-1 font-semibold text-slate-800">
                    {certificateClearance.clearedByName}
                  </div>
                  <span className="text-slate-400 block text-[10px] mt-0.5">
                    Authorized Head Librarian
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCertificateClearance(null)}
              >
                Close
              </Button>
              <Button
                size="sm"
                onClick={() => window.print()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Certificate</span>
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
