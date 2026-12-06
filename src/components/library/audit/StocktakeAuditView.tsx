/**
 * The Great Garden School OS - Library Stocktake & Inventory Audit View (Phase 14D)
 * Comprehensive physical stocktake management:
 * - Multi-stage audit lifecycle (DRAFT -> COUNTING -> REVIEW -> FINALIZED)
 * - Rapid physical barcode scanning terminal with duplicate scan and unexpected item detection
 * - Offline counting queue support with sync
 * - Discrepancy management with recounts and authorized resolution adjustments
 * - Inventory freeze enforcement and certified accuracy finalization
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck,
  Barcode,
  Search,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Unlock,
  RotateCcw,
  FileSpreadsheet,
  Building2,
  Layers,
  ArrowRight,
  ShieldCheck,
  WifiOff,
  Wifi,
  Eye,
  Check,
  X,
  RefreshCw,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { libraryAuditService } from '../../../services/library/libraryAuditService';
import { libraryService } from '../../../services/library/libraryService';
import {
  LibraryInventoryAudit,
  LibraryInventorySnapshotItem,
  LibraryInventoryVerification,
  LibraryInventoryDiscrepancy,
  AuditScopeType,
  CopyCondition,
  DiscrepancyResolutionAction,
} from '../../../types/library';
import { UserSession } from '../../../types/auth';

interface StocktakeAuditViewProps {
  session?: UserSession | null;
  selectedBranchId: string;
}

export const StocktakeAuditView: React.FC<StocktakeAuditViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [audits, setAudits] = useState<LibraryInventoryAudit[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isFinalizeModalOpen, setIsFinalizeModalOpen] = useState(false);
  const [waiverJustification, setWaiverJustification] = useState('');

  // Active Audit Detail Sub-state
  const [activeSubTab, setActiveSubTab] = useState<'TERMINAL' | 'SNAPSHOT' | 'DISCREPANCIES' | 'VERIFICATIONS'>('TERMINAL');
  const [scanInput, setScanInput] = useState('');
  const [observedCondition, setObservedCondition] = useState<CopyCondition>('GOOD');
  const [actualLocationInput, setActualLocationInput] = useState('');
  const [scanNotes, setScanNotes] = useState('');
  const [lastScanResult, setLastScanResult] = useState<{
    success: boolean;
    isDuplicate: boolean;
    isUnexpected: boolean;
    message: string;
  } | null>(null);

  // Filters for Snapshot & Discrepancies
  const [snapshotFilter, setSnapshotFilter] = useState<string>('ALL');
  const [snapshotSearch, setSnapshotSearch] = useState('');
  const [discrepancyFilter, setDiscrepancyFilter] = useState<string>('ALL');

  // Recount / Resolve modal state
  const [selectedDiscrepancy, setSelectedDiscrepancy] = useState<LibraryInventoryDiscrepancy | null>(null);
  const [resolutionAction, setResolutionAction] = useState<DiscrepancyResolutionAction>('UPDATE_LOCATION');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [recountNotes, setRecountNotes] = useState('');
  const [assignedAuditor, setAssignedAuditor] = useState('');
  const [isRecountModalOpen, setIsRecountModalOpen] = useState(false);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);

  // New Audit Form
  const [newAuditName, setNewAuditName] = useState('');
  const [newAuditBranchId, setNewAuditBranchId] = useState('');
  const [newAuditScopeType, setNewAuditScopeType] = useState<AuditScopeType>('ENTIRE_BRANCH');
  const [newAuditCategory, setNewAuditCategory] = useState('');
  const [newAuditSection, setNewAuditSection] = useState('');
  const [newAuditFreeze, setNewAuditFreeze] = useState(true);
  const [newAuditNotes, setNewAuditNotes] = useState('');

  const branches = useMemo(() => libraryService.getAllBranches(), []);
  const categories = useMemo(() => libraryService.getAllCategories(), []);

  // Reload audits data
  const loadData = () => {
    const list = libraryAuditService.getAudits(selectedBranchId !== 'ALL' ? selectedBranchId : undefined);
    setAudits(list);
    if (selectedAuditId && !list.some((a) => a.id === selectedAuditId)) {
      setSelectedAuditId(list[0]?.id || null);
    } else if (!selectedAuditId && list.length > 0) {
      // Pick first active or latest audit
      const active = list.find((a) => a.status === 'COUNTING' || a.status === 'OPEN') || list[0];
      setSelectedAuditId(active.id);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = libraryAuditService.subscribe(loadData);
    return () => unsub();
  }, [selectedBranchId]);

  const activeAudit = useMemo(
    () => audits.find((a) => a.id === selectedAuditId),
    [audits, selectedAuditId]
  );

  const snapshotItems = useMemo(() => {
    if (!selectedAuditId) return [];
    return libraryAuditService.getSnapshotItems(selectedAuditId);
  }, [selectedAuditId, audits]);

  const verifications = useMemo(() => {
    if (!selectedAuditId) return [];
    return libraryAuditService.getVerifications(selectedAuditId);
  }, [selectedAuditId, audits]);

  const discrepancies = useMemo(() => {
    if (!selectedAuditId) return [];
    return libraryAuditService.getDiscrepancies(selectedAuditId);
  }, [selectedAuditId, audits]);

  // Handle barcode verification scan
  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAudit || !scanInput.trim()) return;

    try {
      const res = libraryAuditService.verifyScan(
        activeAudit.id,
        {
          barcodeOrAccession: scanInput.trim(),
          method: 'BARCODE_SCAN',
          observedCondition,
          actualLocationSummary: actualLocationInput.trim() || undefined,
          notes: scanNotes.trim() || undefined,
        },
        session
      );

      setLastScanResult({
        success: res.success,
        isDuplicate: res.isDuplicate,
        isUnexpected: res.isUnexpected,
        message: res.message,
      });

      setScanInput('');
      setScanNotes('');
    } catch (err: any) {
      setLastScanResult({
        success: false,
        isDuplicate: false,
        isUnexpected: false,
        message: err?.message || 'Verification scan failed',
      });
    }
  };

  // Quick test scan helper for demoing barcodes
  const handleQuickDemoScan = (code: string) => {
    setScanInput(code);
  };

  // Open / Start audit counting
  const handleStartCounting = (auditId: string) => {
    try {
      libraryAuditService.openAudit(auditId, session);
      setSelectedAuditId(auditId);
    } catch (err: any) {
      alert(err?.message || 'Failed to open stocktake audit');
    }
  };

  // Create Audit
  const handleCreateAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const branchId = newAuditBranchId || branches[0]?.id;
    if (!branchId || !newAuditName.trim()) {
      alert('Audit title and branch are required');
      return;
    }

    try {
      const audit = libraryAuditService.createAudit(
        {
          branchId,
          name: newAuditName.trim(),
          startDate: new Date().toISOString().split('T')[0],
          scope: {
            scopeType: newAuditScopeType,
            categoryId: newAuditScopeType === 'CATEGORY' ? newAuditCategory : undefined,
            categoryName:
              newAuditScopeType === 'CATEGORY'
                ? categories.find((c) => c.id === newAuditCategory)?.name
                : undefined,
            section: newAuditSection || undefined,
            description: `Audit scope: ${newAuditScopeType}`,
          },
          freezeActive: newAuditFreeze,
          notes: newAuditNotes,
        },
        session
      );

      setIsCreateModalOpen(false);
      setNewAuditName('');
      setNewAuditNotes('');
      setSelectedAuditId(audit.id);
    } catch (err: any) {
      alert(err?.message || 'Failed to create stocktake audit');
    }
  };

  // Finalize Audit
  const handleFinalizeSubmit = () => {
    if (!activeAudit) return;
    try {
      libraryAuditService.finalizeAudit(
        activeAudit.id,
        {
          waiverJustification: waiverJustification.trim() || undefined,
        },
        session
      );
      setIsFinalizeModalOpen(false);
      setWaiverJustification('');
    } catch (err: any) {
      alert(err?.message || 'Failed to finalize audit');
    }
  };

  // Recount submission
  const handleRecountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDiscrepancy) return;
    try {
      libraryAuditService.requestRecount(
        selectedDiscrepancy.id,
        recountNotes || 'Second auditor verification requested.',
        assignedAuditor || 'Second Auditor',
        session
      );
      setIsRecountModalOpen(false);
      setSelectedDiscrepancy(null);
      setRecountNotes('');
    } catch (err: any) {
      alert(err?.message || 'Failed to request recount');
    }
  };

  // Resolve discrepancy submission
  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDiscrepancy) return;
    if (!resolutionNotes.trim()) {
      alert('Please provide resolution notes or administrative justification.');
      return;
    }

    try {
      libraryAuditService.resolveDiscrepancy(
        selectedDiscrepancy.id,
        resolutionAction,
        resolutionNotes.trim(),
        session
      );
      setIsResolveModalOpen(false);
      setSelectedDiscrepancy(null);
      setResolutionNotes('');
    } catch (err: any) {
      alert(err?.message || 'Failed to resolve discrepancy');
    }
  };

  // Filtered snapshot items
  const filteredSnapshots = useMemo(() => {
    return snapshotItems.filter((s) => {
      if (snapshotFilter === 'VERIFIED' && s.verificationStatus !== 'VERIFIED') return false;
      if (snapshotFilter === 'NOT_VERIFIED' && s.verificationStatus !== 'NOT_VERIFIED') return false;
      if (
        snapshotFilter === 'DISCREPANCY' &&
        s.verificationStatus !== 'CONDITION_MISMATCH' &&
        s.verificationStatus !== 'WRONG_LOCATION' &&
        s.verificationStatus !== 'WRONG_BRANCH' &&
        s.verificationStatus !== 'MISSING'
      )
        return false;

      if (snapshotSearch) {
        const q = snapshotSearch.toLowerCase();
        return (
          s.bookTitle.toLowerCase().includes(q) ||
          s.accessionNumber.toLowerCase().includes(q) ||
          s.barcode.toLowerCase().includes(q) ||
          (s.locationSummary && s.locationSummary.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [snapshotItems, snapshotFilter, snapshotSearch]);

  // Filtered discrepancies
  const filteredDiscrepancies = useMemo(() => {
    return discrepancies.filter((d) => {
      if (discrepancyFilter === 'OPEN' && d.status !== 'OPEN' && d.status !== 'UNDER_REVIEW') return false;
      if (discrepancyFilter === 'RESOLVED' && d.status !== 'RESOLVED' && d.status !== 'WAIVED') return false;
      return true;
    });
  }, [discrepancies, discrepancyFilter]);

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Inventory Audits & Physical Stocktakes</h2>
            <Badge variant="emerald" size="xs">
              Phase 14D Stocktake Engine
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Certified baseline stock counting, handheld barcode verifications, discrepancy recount workflows, and institutional accuracy auditing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>New Stocktake Audit</span>
          </Button>
        </div>
      </div>

      {/* Audit Selector Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {audits.map((a) => {
          const isSelected = a.id === selectedAuditId;
          return (
            <div
              key={a.id}
              onClick={() => setSelectedAuditId(a.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer text-left ${
                isSelected
                  ? 'bg-emerald-50/40 border-emerald-600 shadow-xs ring-1 ring-emerald-500'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                    {a.auditNumber}
                  </span>
                  <h3 className="text-xs font-bold text-slate-900 line-clamp-1 mt-0.5">{a.name}</h3>
                  <span className="text-[11px] text-slate-500 block mt-0.5">{a.branchName}</span>
                </div>
                <Badge
                  variant={
                    a.status === 'FINALIZED'
                      ? 'emerald'
                      : a.status === 'COUNTING'
                      ? 'blue'
                      : a.status === 'REVIEW'
                      ? 'amber'
                      : 'slate'
                  }
                  size="xs"
                >
                  {a.status}
                </Badge>
              </div>

              {/* Progress Bar & Stats */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-700">
                    {a.verifiedCopiesCount} / {a.expectedTotalCopies}
                  </span>
                  <span className="text-slate-400">verified</span>
                </div>
                <div className="flex items-center gap-1 font-bold text-emerald-700">
                  <span>{a.inventoryAccuracyRate.toFixed(1)}%</span>
                  <span className="text-[10px] font-normal text-slate-500">acc</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Audit Workspace */}
      {activeAudit ? (
        <div className="space-y-4">
          {/* Active Audit Banner */}
          <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-emerald-400">
                    {activeAudit.auditNumber}
                  </span>
                  <h3 className="text-base font-bold text-white">{activeAudit.name}</h3>
                  <Badge
                    variant={
                      activeAudit.status === 'FINALIZED'
                        ? 'emerald'
                        : activeAudit.status === 'COUNTING'
                        ? 'blue'
                        : 'amber'
                    }
                    size="xs"
                  >
                    {activeAudit.status}
                  </Badge>
                  {activeAudit.freezeActive && (
                    <span className="inline-flex items-center gap-1 text-[11px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-medium border border-amber-500/30">
                      <Lock className="w-3 h-3" />
                      Inventory Freeze Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Facility: <strong className="text-white">{activeAudit.branchName}</strong> | Scope:{' '}
                  <strong className="text-white">{activeAudit.scope.scopeType}</strong>{' '}
                  {activeAudit.scope.categoryName && `(${activeAudit.scope.categoryName})`}{' '}
                  {activeAudit.scope.section && `(${activeAudit.scope.section})`} | Started:{' '}
                  {activeAudit.startDate}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                {activeAudit.status === 'DRAFT' && (
                  <Button
                    onClick={() => handleStartCounting(activeAudit.id)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold py-2 px-3 rounded-xl flex items-center gap-1.5"
                  >
                    <Barcode className="w-4 h-4" />
                    <span>Open & Snapshot Copies</span>
                  </Button>
                )}

                {activeAudit.status === 'COUNTING' && (
                  <Button
                    onClick={() => setIsFinalizeModalOpen(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2 px-3 rounded-xl flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Review & Finalize Audit</span>
                  </Button>
                )}

                {activeAudit.status === 'FINALIZED' && (
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-950/80 px-3 py-1.5 rounded-xl border border-emerald-800/60">
                    <CheckCircle2 className="w-4 h-4" />
                    Finalized by {activeAudit.finalizedByName} on{' '}
                    {activeAudit.finalizedAt ? activeAudit.finalizedAt.split('T')[0] : 'N/A'}
                  </span>
                )}
              </div>
            </div>

            {/* Live Progress KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-4 pt-4 border-t border-slate-800 text-xs">
              <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Expected</span>
                <span className="text-lg font-bold text-white mt-0.5 block">
                  {activeAudit.expectedTotalCopies}
                </span>
              </div>
              <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                <span className="text-[10px] text-emerald-400 uppercase tracking-wider block">Verified</span>
                <span className="text-lg font-bold text-emerald-400 mt-0.5 block">
                  {activeAudit.verifiedCopiesCount}
                </span>
              </div>
              <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                <span className="text-[10px] text-rose-400 uppercase tracking-wider block">Missing</span>
                <span className="text-lg font-bold text-rose-400 mt-0.5 block">
                  {activeAudit.missingCopiesCount}
                </span>
              </div>
              <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                <span className="text-[10px] text-amber-400 uppercase tracking-wider block">Unexpected</span>
                <span className="text-lg font-bold text-amber-400 mt-0.5 block">
                  {activeAudit.unexpectedCopiesCount}
                </span>
              </div>
              <div className="bg-slate-800/60 p-2.5 rounded-xl border border-slate-700/60">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Discrepancies</span>
                <span className="text-lg font-bold text-amber-300 mt-0.5 block">
                  {activeAudit.discrepancyCount} ({activeAudit.resolvedDiscrepancyCount} res)
                </span>
              </div>
              <div className="bg-emerald-950/60 p-2.5 rounded-xl border border-emerald-800/60">
                <span className="text-[10px] text-emerald-300 uppercase tracking-wider block">Accuracy Rate</span>
                <span className="text-lg font-bold text-emerald-300 mt-0.5 block">
                  {activeAudit.inventoryAccuracyRate.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Sub-Navigation Tabs */}
          <div className="flex border-b border-slate-200 gap-1 text-xs font-semibold">
            <button
              onClick={() => setActiveSubTab('TERMINAL')}
              className={`py-2.5 px-4 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSubTab === 'TERMINAL'
                  ? 'border-emerald-600 text-emerald-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Barcode className="w-4 h-4" />
              <span>Scanning Terminal</span>
            </button>

            <button
              onClick={() => setActiveSubTab('SNAPSHOT')}
              className={`py-2.5 px-4 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSubTab === 'SNAPSHOT'
                  ? 'border-emerald-600 text-emerald-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Snapshot Items ({snapshotItems.length})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('DISCREPANCIES')}
              className={`py-2.5 px-4 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSubTab === 'DISCREPANCIES'
                  ? 'border-emerald-600 text-emerald-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Discrepancies ({discrepancies.length})</span>
            </button>

            <button
              onClick={() => setActiveSubTab('VERIFICATIONS')}
              className={`py-2.5 px-4 border-b-2 flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSubTab === 'VERIFICATIONS'
                  ? 'border-emerald-600 text-emerald-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              <span>Audit Log ({verifications.length})</span>
            </button>
          </div>

          {/* Subtab 1: SCANNING TERMINAL */}
          {activeSubTab === 'TERMINAL' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Scan Input Box */}
              <div className="lg:col-span-2 space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Barcode className="w-4 h-4 text-emerald-600" />
                      Rapid Physical Accession Scanner
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Scan barcodes or enter accession numbers using handheld USB/Bluetooth optical scanners or manual keying.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {activeAudit.status !== 'COUNTING' && activeAudit.status !== 'OPEN' ? (
                      <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          Scanning terminal is inactive because audit status is <strong>{activeAudit.status}</strong>.
                          Re-open or select an active stocktake to record verification events.
                        </span>
                      </div>
                    ) : (
                      <form onSubmit={handleScanSubmit} className="space-y-3">
                        <div>
                          <label className="text-xs font-semibold text-slate-700 block mb-1">
                            Barcode or Accession Number <span className="text-rose-500">*</span>
                          </label>
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                              <input
                                type="text"
                                value={scanInput}
                                onChange={(e) => setScanInput(e.target.value)}
                                placeholder="Scan copy barcode (e.g. TGG9780132350884-01) or type accession number..."
                                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono font-medium"
                                autoFocus
                              />
                            </div>
                            <Button
                              type="submit"
                              disabled={!scanInput.trim()}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 rounded-xl text-xs"
                            >
                              Verify Scan
                            </Button>
                          </div>
                        </div>

                        {/* Condition & Shelf Overrides */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                              Observed Physical Condition
                            </label>
                            <select
                              value={observedCondition}
                              onChange={(e) => setObservedCondition(e.target.value as CopyCondition)}
                              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            >
                              <option value="NEW">NEW - Pristine / Like New</option>
                              <option value="GOOD">GOOD - Clean / Standard Wear</option>
                              <option value="FAIR">FAIR - Edge Wear / Light Marks</option>
                              <option value="POOR">POOR - Heavy Wear / Binding Intact</option>
                              <option value="DAMAGED">DAMAGED - Water Damage / Torn Pages</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                              Observed Shelf Location (Optional)
                            </label>
                            <input
                              type="text"
                              value={actualLocationInput}
                              onChange={(e) => setActualLocationInput(e.target.value)}
                              placeholder="e.g. Rack R1, Shelf S2"
                              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                            Auditor Notes (Optional)
                          </label>
                          <input
                            type="text"
                            value={scanNotes}
                            onChange={(e) => setScanNotes(e.target.value)}
                            placeholder="e.g. Scanned during afternoon shelf walk, rear barcode sticker slightly scratched"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>
                      </form>
                    )}

                    {/* Scan Feedback Banner */}
                    {lastScanResult && (
                      <div
                        className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
                          lastScanResult.isDuplicate
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : lastScanResult.isUnexpected
                            ? 'bg-purple-50 border-purple-200 text-purple-900'
                            : lastScanResult.success
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-rose-50 border-rose-200 text-rose-900'
                        }`}
                      >
                        {lastScanResult.success ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <span className="font-bold block">
                            {lastScanResult.isDuplicate
                              ? 'Duplicate Scan Detected'
                              : lastScanResult.isUnexpected
                              ? 'Unexpected Item Scanned'
                              : lastScanResult.success
                              ? 'Item Verified Successfully'
                              : 'Verification Error'}
                          </span>
                          <p className="mt-0.5">{lastScanResult.message}</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Quick Barcode Demo Picker */}
                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Quick Test Barcodes (Click to Populate Terminal)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {snapshotItems.slice(0, 4).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleQuickDemoScan(s.barcode)}
                          className="p-2 rounded-lg bg-slate-50 border border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 text-left cursor-pointer transition-all flex items-center justify-between"
                        >
                          <div>
                            <span className="font-mono font-bold text-[11px] text-slate-800 block">
                              {s.barcode}
                            </span>
                            <span className="text-[10px] text-slate-500 line-clamp-1">{s.bookTitle}</span>
                          </div>
                          <Badge
                            variant={s.verificationStatus === 'VERIFIED' ? 'emerald' : 'slate'}
                            size="xs"
                          >
                            {s.verificationStatus}
                          </Badge>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Real-time Verification Stream */}
              <div className="space-y-4">
                <Card className="h-full flex flex-col">
                  <CardHeader className="py-3.5 border-b border-slate-100">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        Live Verification Stream
                      </CardTitle>
                      <span className="text-[11px] font-mono text-slate-500">
                        {verifications.length} scanned
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0 flex-1 overflow-y-auto max-h-[480px] divide-y divide-slate-100">
                    {verifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No verification events recorded yet for this session.
                      </div>
                    ) : (
                      verifications.slice(0, 10).map((v) => (
                        <div key={v.id} className="p-3 text-xs hover:bg-slate-50/80 transition-colors">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono font-semibold text-slate-800 text-[11px]">
                                {v.accessionNumber}
                              </span>
                              <h4 className="font-medium text-slate-900 line-clamp-1 mt-0.5">
                                {v.bookTitle}
                              </h4>
                            </div>
                            <Badge
                              variant={v.isDuplicateScan ? 'amber' : v.isUnexpected ? 'purple' : 'emerald'}
                              size="xs"
                            >
                              {v.isDuplicateScan ? 'Duplicate' : v.isUnexpected ? 'Unexpected' : 'Verified'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                            <span>{v.observedCondition}</span>
                            <span>•</span>
                            <span>{v.verifiedByName}</span>
                            <span>•</span>
                            <span>{v.verifiedAt ? v.verifiedAt.substring(11, 16) : ''}</span>
                          </div>
                          {v.notes && <p className="text-[10px] text-slate-500 italic mt-1">{v.notes}</p>}
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Subtab 2: SNAPSHOT ITEMS */}
          {activeSubTab === 'SNAPSHOT' && (
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-sm font-bold">Audit Scope Accession Snapshot</CardTitle>
                    <CardDescription className="text-xs">
                      Immutable baseline inventory records frozen when stocktake audit was opened.
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={snapshotSearch}
                        onChange={(e) => setSnapshotSearch(e.target.value)}
                        placeholder="Filter by title, barcode, accession..."
                        className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <select
                      value={snapshotFilter}
                      onChange={(e) => setSnapshotFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none font-medium"
                    >
                      <option value="ALL">All Items ({snapshotItems.length})</option>
                      <option value="VERIFIED">Verified Clean</option>
                      <option value="NOT_VERIFIED">Not Yet Verified</option>
                      <option value="DISCREPANCY">Discrepancies Only</option>
                    </select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                      <th className="py-2.5 px-3 font-mono">Accession No</th>
                      <th className="py-2.5 px-3">Title & Primary Author</th>
                      <th className="py-2.5 px-3">Barcode</th>
                      <th className="py-2.5 px-3">Expected Location</th>
                      <th className="py-2.5 px-3">Condition</th>
                      <th className="py-2.5 px-3">Verification Status</th>
                      <th className="py-2.5 px-3">Auditor & Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredSnapshots.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          No snapshot copies match the selected filter.
                        </td>
                      </tr>
                    ) : (
                      filteredSnapshots.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                            {s.accessionNumber}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-slate-900 block">{s.bookTitle}</span>
                            <span className="text-[10px] text-slate-500">{s.primaryAuthorName}</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{s.barcode}</td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {s.actualLocationSummary || s.locationSummary || 'Unspecified'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-medium text-slate-700">
                              {s.observedCondition || s.expectedCondition}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <Badge
                              variant={
                                s.verificationStatus === 'VERIFIED'
                                  ? 'emerald'
                                  : s.verificationStatus === 'NOT_VERIFIED'
                                  ? 'slate'
                                  : s.verificationStatus === 'CONDITION_MISMATCH' ||
                                    s.verificationStatus === 'WRONG_LOCATION'
                                  ? 'amber'
                                  : 'rose'
                              }
                              size="xs"
                            >
                              {s.verificationStatus}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                            {s.verifiedByName ? (
                              <>
                                <span>{s.verifiedByName}</span>
                                <span className="block text-[10px] text-slate-400">
                                  {s.verifiedAt?.split('T')[1]?.substring(0, 5)}
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-400 italic">Pending</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {/* Subtab 3: DISCREPANCIES */}
          {activeSubTab === 'DISCREPANCIES' && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        Discrepancy Investigation & Reconciliation
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Physical mismatches (Missing items, condition changes, wrong shelving coordinates, unexpected copies) requiring recount or authorized resolution.
                      </CardDescription>
                    </div>

                    <select
                      value={discrepancyFilter}
                      onChange={(e) => setDiscrepancyFilter(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none font-medium"
                    >
                      <option value="ALL">All Discrepancies ({discrepancies.length})</option>
                      <option value="OPEN">Unresolved / Under Review</option>
                      <option value="RESOLVED">Resolved & Waived</option>
                    </select>
                  </div>
                </CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                        <th className="py-2.5 px-3">Discrepancy Type</th>
                        <th className="py-2.5 px-3">Item / Accession</th>
                        <th className="py-2.5 px-3">Expected State</th>
                        <th className="py-2.5 px-3">Observed State</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDiscrepancies.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            No physical discrepancies found for this filter.
                          </td>
                        </tr>
                      ) : (
                        filteredDiscrepancies.map((d) => (
                          <tr key={d.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-3">
                              <Badge
                                variant={
                                  d.severity === 'CRITICAL'
                                    ? 'rose'
                                    : d.severity === 'HIGH'
                                    ? 'amber'
                                    : 'slate'
                                }
                                size="xs"
                              >
                                {d.type.replace(/_/g, ' ')}
                              </Badge>
                              {d.recountRequested && (
                                <span className="block text-[10px] text-indigo-600 font-semibold mt-0.5">
                                  Recount #{d.recountCount} requested
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <span className="font-mono font-bold text-slate-900 block">
                                {d.accessionNumber || 'Unknown'}
                              </span>
                              <span className="text-slate-600 text-[11px] line-clamp-1">{d.bookTitle}</span>
                            </td>
                            <td className="py-3 px-3 text-slate-600 text-[11px]">{d.expectedValue}</td>
                            <td className="py-3 px-3 text-slate-900 font-medium text-[11px]">
                              {d.observedValue}
                            </td>
                            <td className="py-3 px-3">
                              <Badge
                                variant={
                                  d.status === 'RESOLVED' || d.status === 'WAIVED'
                                    ? 'emerald'
                                    : d.status === 'UNDER_REVIEW'
                                    ? 'amber'
                                    : 'rose'
                                }
                                size="xs"
                              >
                                {d.status}
                              </Badge>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {d.status !== 'RESOLVED' && d.status !== 'WAIVED' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedDiscrepancy(d);
                                        setIsRecountModalOpen(true);
                                      }}
                                      className="px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 rounded border border-indigo-200 cursor-pointer"
                                    >
                                      Request Recount
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedDiscrepancy(d);
                                        if (d.type === 'WRONG_LOCATION') {
                                          setResolutionAction('UPDATE_LOCATION');
                                        } else if (d.type === 'CONDITION_MISMATCH') {
                                          setResolutionAction('UPDATE_CONDITION');
                                        } else {
                                          setResolutionAction('WAIVE_WITH_REASON');
                                        }
                                        setIsResolveModalOpen(true);
                                      }}
                                      className="px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 rounded border border-emerald-200 cursor-pointer"
                                    >
                                      Resolve
                                    </button>
                                  </>
                                )}
                                {(d.status === 'RESOLVED' || d.status === 'WAIVED') && (
                                  <span className="text-[11px] text-slate-400">
                                    Resolved by {d.resolvedByName}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Subtab 4: VERIFICATIONS AUDIT LOG */}
          {activeSubTab === 'VERIFICATIONS' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-bold">Verification Events Audit Log</CardTitle>
                <CardDescription className="text-xs">
                  Immutable ledger of every barcode scan, manual accession entry, and duplicate scan attempt.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-slate-500 font-semibold text-[11px]">
                      <th className="py-2.5 px-3">Timestamp</th>
                      <th className="py-2.5 px-3">Accession No</th>
                      <th className="py-2.5 px-3">Book Title</th>
                      <th className="py-2.5 px-3">Method</th>
                      <th className="py-2.5 px-3">Condition</th>
                      <th className="py-2.5 px-3">Auditor</th>
                      <th className="py-2.5 px-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {verifications.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          No verification log entries found.
                        </td>
                      </tr>
                    ) : (
                      verifications.map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                            {v.verifiedAt.replace('T', ' ').substring(0, 19)}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                            {v.accessionNumber}
                          </td>
                          <td className="py-2.5 px-3 text-slate-900">{v.bookTitle}</td>
                          <td className="py-2.5 px-3 text-slate-600">{v.method}</td>
                          <td className="py-2.5 px-3 text-slate-700">{v.observedCondition}</td>
                          <td className="py-2.5 px-3 text-slate-700">{v.verifiedByName}</td>
                          <td className="py-2.5 px-3 text-slate-500 italic text-[11px]">
                            {v.isDuplicateScan && (
                              <span className="text-amber-600 font-semibold mr-1">[Duplicate]</span>
                            )}
                            {v.isUnexpected && (
                              <span className="text-purple-600 font-semibold mr-1">[Unexpected]</span>
                            )}
                            {v.notes || 'Clean verification'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      ) : (
        <Card className="p-8 text-center text-slate-400 text-xs">
          Select or create a stocktake audit session above to view items and record scans.
        </Card>
      )}

      {/* CREATE AUDIT MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-600" />
                Initialize Stocktake Audit Session
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAudit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Audit Session Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newAuditName}
                  onChange={(e) => setNewAuditName(e.target.value)}
                  placeholder="e.g. Term 1 Comprehensive STEM Stocktake"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Campus Branch</label>
                  <select
                    value={newAuditBranchId}
                    onChange={(e) => setNewAuditBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Audit Scope</label>
                  <select
                    value={newAuditScopeType}
                    onChange={(e) => setNewAuditScopeType(e.target.value as AuditScopeType)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="ENTIRE_BRANCH">Entire Branch Stacks</option>
                    <option value="CATEGORY">Curricular Category</option>
                    <option value="SECTION">Library Section / Bay</option>
                  </select>
                </div>
              </div>

              {newAuditScopeType === 'CATEGORY' && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Target Category</label>
                  <select
                    value={newAuditCategory}
                    onChange={(e) => setNewAuditCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="">Select Category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {newAuditScopeType === 'SECTION' && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Target Section Name</label>
                  <input
                    type="text"
                    value={newAuditSection}
                    onChange={(e) => setNewAuditSection(e.target.value)}
                    placeholder="e.g. Section A - Stacks"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="freezeActive"
                  checked={newAuditFreeze}
                  onChange={(e) => setNewAuditFreeze(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="freezeActive" className="text-slate-700 font-medium cursor-pointer">
                  Activate Inventory Freeze on Scope Copies (Blocks transfers and deletions during count)
                </label>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Session Notes / Instructions</label>
                <textarea
                  value={newAuditNotes}
                  onChange={(e) => setNewAuditNotes(e.target.value)}
                  rows={2}
                  placeholder="Instructions for auditors or recount parameters..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 rounded-xl"
                >
                  Create Audit Session
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECOUNT REQUEST MODAL */}
      {isRecountModalOpen && selectedDiscrepancy && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-indigo-600" />
              Request Independent Recount
            </h3>
            <p className="text-slate-500">
              Assign a second auditor to conduct a blind physical verification of copy{' '}
              <strong className="text-slate-800">{selectedDiscrepancy.accessionNumber}</strong> (
              {selectedDiscrepancy.bookTitle}).
            </p>

            <form onSubmit={handleRecountSubmit} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Assigned Second Auditor</label>
                <input
                  type="text"
                  value={assignedAuditor}
                  onChange={(e) => setAssignedAuditor(e.target.value)}
                  placeholder="e.g. Senior Librarian Marcus Reed"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Recount Notes & Location Clues</label>
                <textarea
                  value={recountNotes}
                  onChange={(e) => setRecountNotes(e.target.value)}
                  rows={3}
                  placeholder="Check reshelving trolley, staff desk, or adjacent bays..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsRecountModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
                >
                  Dispatch Recount Request
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESOLVE DISCREPANCY MODAL */}
      {isResolveModalOpen && selectedDiscrepancy && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Authorize Discrepancy Resolution
            </h3>
            <p className="text-slate-500">
              Resolve discrepancy for{' '}
              <strong className="text-slate-800">{selectedDiscrepancy.accessionNumber}</strong> (
              {selectedDiscrepancy.bookTitle}) with documented administrative adjustment.
            </p>

            <form onSubmit={handleResolveSubmit} className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Resolution Action</label>
                <select
                  value={resolutionAction}
                  onChange={(e) => setResolutionAction(e.target.value as DiscrepancyResolutionAction)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                >
                  <option value="UPDATE_LOCATION">Update Permanent Shelf Location</option>
                  <option value="UPDATE_CONDITION">Update Physical Condition Rating</option>
                  <option value="MARK_LOST">Mark Copy as Lost in Inventory</option>
                  <option value="WAIVE_WITH_REASON">Waive with Administrative Reason</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Justification / Adjustment Notes <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={3}
                  placeholder="State physical finding, location update, or authorization reason..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsResolveModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl"
                >
                  Confirm & Apply Resolution
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FINALIZE AUDIT MODAL */}
      {isFinalizeModalOpen && activeAudit && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4 text-xs">
            <div className="flex items-center gap-2 text-indigo-700">
              <ShieldCheck className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900">
                Finalize Stocktake & Lock Inventory Audit
              </h3>
            </div>
            <p className="text-slate-600">
              Finalizing audit <strong>{activeAudit.auditNumber}</strong> ({activeAudit.name}) will:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
              <li>Mark all remaining unverified copies as <strong>MISSING</strong>.</li>
              <li>Release inventory freeze locks across all physical items in this scope.</li>
              <li>Calculate and seal the permanent official accuracy score (currently {activeAudit.inventoryAccuracyRate.toFixed(1)}%).</li>
              <li>Record immutable institutional audit log entry with Chief Librarian signature.</li>
            </ul>

            {activeAudit.discrepancyCount > activeAudit.resolvedDiscrepancyCount && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-2">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>
                    {activeAudit.discrepancyCount - activeAudit.resolvedDiscrepancyCount} Unresolved
                    Discrepancies Remain
                  </span>
                </div>
                <p className="text-[11px]">
                  To finalize this audit with outstanding discrepancies, you must provide an authorized administrative waiver justification.
                </p>
                <textarea
                  value={waiverJustification}
                  onChange={(e) => setWaiverJustification(e.target.value)}
                  rows={2}
                  placeholder="Administrative waiver justification (e.g. Approved by Board of Governors / Principal)..."
                  className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs focus:outline-none"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFinalizeModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleFinalizeSubmit}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl"
              >
                Seal & Finalize Audit
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
